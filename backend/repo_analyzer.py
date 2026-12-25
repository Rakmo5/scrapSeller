"""Repository cloning, indexing, symbol/import mapping, and target profiling."""

from __future__ import annotations

import ast
import os
import re
import subprocess
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional, Set
from urllib.parse import urlparse

IGNORE_DIRS = {
    ".git", "node_modules", ".venv", "venv", "env", "__pycache__", "dist", "build",
    ".next", ".pytest_cache", ".mypy_cache", "coverage", "htmlcov", "site-packages",
    "Lib", ".run-logs", "uploads", "chroma_db", "qdrant_storage",
}

CODE_EXTENSIONS = {
    ".py", ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
    ".json", ".toml", ".yaml", ".yml", ".md", ".sql", ".sh", ".env.example",
}

MANIFEST_NAMES = {"package.json", "requirements.txt", "pyproject.toml", "tsconfig.json", "README.md", ".env.example"}


@dataclass
class RepoFileSummary:
    rel_path: str
    size_bytes: int
    symbols: List[str] = field(default_factory=list)
    imports: List[str] = field(default_factory=list)


@dataclass
class RepoSnapshot:
    root: Path
    is_temp: bool
    files: Dict[str, RepoFileSummary] = field(default_factory=dict)
    manifests: Dict[str, str] = field(default_factory=dict)
    cleanup_dir: Optional[tempfile.TemporaryDirectory] = None

    def cleanup(self) -> None:
        if self.cleanup_dir is not None:
            try:
                self.cleanup_dir.cleanup()
            except Exception:
                pass

    def render_compact_map(self, max_files: int = 220) -> str:
        lines: List[str] = []
        for idx, (rel, info) in enumerate(sorted(self.files.items())):
            if idx >= max_files:
                lines.append(f"... (+{len(self.files) - max_files} more files)")
                break
            sym = f" | symbols: {', '.join(info.symbols[:8])}" if info.symbols else ""
            lines.append(f"- {rel}{sym}")
        return "\n".join(lines)

    def read_file(self, rel_path: str, max_chars: int = 16_000) -> str:
        norm = rel_path.replace("\\", "/").lstrip("/")
        candidate = (self.root / norm).resolve()
        if self.root.resolve() not in candidate.parents and candidate != self.root.resolve():
            return ""
        if not candidate.is_file():
            return ""
        return candidate.read_text(encoding="utf-8", errors="ignore")[:max_chars]


def is_github_url(value: str) -> bool:
    raw = (value or "").strip()
    if not raw.startswith(("https://", "http://")):
        return False
    parsed = urlparse(raw)
    return parsed.hostname in ("github.com", "www.github.com") and len(parsed.path.strip("/").split("/")) >= 2


def clone_github_repo(url: str) -> RepoSnapshot:
    if not is_github_url(url):
        raise ValueError(f"Only public https://github.com/<owner>/<repo> URLs are supported: {url}")
    clean_url = url.strip().rstrip("/")
    if not clean_url.endswith(".git"):
        clean_url_git = clean_url + ".git"
    else:
        clean_url_git = clean_url

    tmp = tempfile.TemporaryDirectory(prefix="scrapseller_repo_")
    dest = Path(tmp.name) / "repo"
    env = {**os.environ, "GIT_TERMINAL_PROMPT": "0"}
    proc = subprocess.run(
        ["git", "clone", "--depth", "1", "--single-branch", clean_url_git, str(dest)],
        env=env,
        capture_output=True,
        text=True,
        timeout=90,
    )
    if proc.returncode != 0:
        tmp.cleanup()
        err = (proc.stderr or proc.stdout or "git clone failed").strip()
        raise RuntimeError(f"Failed to clone GitHub repository '{url}': {err[:400]}")
    snap = index_directory(dest, is_temp=True)
    snap.cleanup_dir = tmp
    return snap


def open_local_repo(path_str: str) -> RepoSnapshot:
    p = Path(path_str).expanduser().resolve()
    if not p.exists() or not p.is_dir():
        raise ValueError(f"Local source/target path does not exist or is not a directory: {path_str}")
    return index_directory(p, is_temp=False)


def load_repo(location: str) -> RepoSnapshot:
    loc = (location or "").strip()
    if not loc:
        raise ValueError("Repository location is empty.")
    if loc.startswith(("https://", "http://")):
        return clone_github_repo(loc)
    return open_local_repo(loc)


def load_pasted_files(files: List[Dict[str, str]]) -> RepoSnapshot:
    tmp = tempfile.TemporaryDirectory(prefix="scrapseller_pasted_")
    root = Path(tmp.name)
    for item in files:
        rel = (item.get("path") or "snippet.py").strip().replace("\\", "/").lstrip("/")
        if ".." in Path(rel).parts:
            continue
        target = (root / rel).resolve()
        if root.resolve() not in target.parents and target != root.resolve():
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(item.get("content") or "", encoding="utf-8")
    snap = index_directory(root, is_temp=True)
    snap.cleanup_dir = tmp
    return snap


def _parse_python_info(text: str) -> tuple[List[str], List[str]]:
    symbols: List[str] = []
    imports: List[str] = []
    try:
        tree = ast.parse(text)
    except SyntaxError:
        return symbols, imports
    for node in tree.body:
        if isinstance(node, (ast.ClassDef, ast.FunctionDef, ast.AsyncFunctionDef)):
            symbols.append(node.name)
        elif isinstance(node, ast.Import):
            for alias in node.names:
                imports.append(alias.name)
        elif isinstance(node, ast.ImportFrom) and node.module:
            imports.append(node.module)
    return symbols[:25], imports[:25]


def _parse_js_info(text: str) -> tuple[List[str], List[str]]:
    symbols = re.findall(r"export\s+(?:async\s+)?(?:class|function|interface|type|const)\s+([A-Za-z0-9_]+)", text)
    imports = re.findall(r"""from\s+['"]([^'"]+)['"]""", text)
    return symbols[:25], imports[:25]


def index_directory(root: Path, *, is_temp: bool) -> RepoSnapshot:
    snap = RepoSnapshot(root=root, is_temp=is_temp)
    for dp, dns, fns in os.walk(root):
        dns[:] = sorted(d for d in dns if d not in IGNORE_DIRS and not d.startswith(".venv"))
        for fn in sorted(fns):
            fp = Path(dp) / fn
            rel = fp.relative_to(root).as_posix()
            ext = fp.suffix.lower()
            if ext not in CODE_EXTENSIONS and fn not in MANIFEST_NAMES:
                continue
            try:
                size = fp.stat().st_size
            except OSError:
                continue
            if size > 500_000:
                continue

            text = fp.read_text(encoding="utf-8", errors="ignore")
            symbols: List[str] = []
            imports: List[str] = []
            if ext == ".py":
                symbols, imports = _parse_python_info(text)
            elif ext in (".ts", ".tsx", ".js", ".jsx", ".mjs"):
                symbols, imports = _parse_js_info(text)

            snap.files[rel] = RepoFileSummary(rel_path=rel, size_bytes=size, symbols=symbols, imports=imports)
            if fp.name in MANIFEST_NAMES and len(snap.manifests) < 12 and rel.count("/") <= 2:
                snap.manifests[rel] = text[:4000]
    return snap


def expand_import_closure(snap: RepoSnapshot, seed_paths: List[str], max_extra: int = 8) -> List[str]:
    """Follow local Python/TS relative or module imports to include required helper files."""
    selected: List[str] = [p for p in seed_paths if p in snap.files]
    seen: Set[str] = set(selected)
    queue = list(selected)

    all_paths = list(snap.files.keys())
    while queue and len(selected) < len(seed_paths) + max_extra:
        cur = queue.pop(0)
        info = snap.files.get(cur)
        if not info:
            continue
        cur_dir = Path(cur).parent
        for imp in info.imports:
            candidates: List[str] = []
            if imp.startswith("."):
                joined = (cur_dir / imp).as_posix()
                for ext in ("", ".ts", ".tsx", ".js", ".py", "/index.ts", "/index.tsx"):
                    candidates.append(os.path.normpath(joined + ext).replace("\\", "/"))
            else:
                mod_slash = imp.replace(".", "/")
                for cand in all_paths:
                    if cand.endswith(f"{mod_slash}.py") or cand.endswith(f"{mod_slash}/__init__.py") or cand.endswith(f"{mod_slash}.ts"):
                        candidates.append(cand)
            for cand in candidates:
                if cand in snap.files and cand not in seen:
                    seen.add(cand)
                    selected.append(cand)
                    queue.append(cand)
                    if len(selected) >= len(seed_paths) + max_extra:
                        break
    return selected


def heuristic_file_search(snap: RepoSnapshot, query: str, limit: int = 10) -> List[str]:
    """Deterministic keyword fallback when selecting candidate files."""
    tokens = [t for t in re.findall(r"[a-z0-9_]+", query.lower()) if len(t) > 2]
    scored = []
    for rel, info in snap.files.items():
        haystack = f"{rel} {' '.join(info.symbols)}".lower()
        score = sum(3 if t in rel.lower() else (2 if t in " ".join(info.symbols).lower() else 0) for t in tokens)
        if score > 0:
            scored.append((score, rel))
    scored.sort(key=lambda x: (-x[0], x[1]))
    return [r for _, r in scored[:limit]]
