"""Core AI extraction & target-adaptation agent for scrapSellerAI."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Awaitable, Callable, Dict, List, Optional, Tuple

from byok_client import BYOKLLMClient
from models import ExtractionRequest, ExtractionResult, GeneratedFile, SuggestedModule
from repo_analyzer import (
    RepoSnapshot,
    expand_import_closure,
    heuristic_file_search,
    load_pasted_files,
    load_repo,
)

# Signature: (stage, message, progress_pct, estimated_total_seconds)
StepCallback = Callable[[str, str, int, Optional[int]], Awaitable[None]]

PROVIDER_SPEED_MULTIPLIER: Dict[str, float] = {
    "groq": 0.65,
    "gemini": 0.85,
    "openai": 1.0,
    "azure_openai": 1.0,
    "anthropic": 1.15,
    "bedrock": 1.2,
    "ollama": 1.5,
}


def estimate_extraction_seconds(
    *,
    file_count: int,
    total_source_chars: int,
    has_target: bool,
    provider: str,
    is_github: bool,
) -> int:
    """Compute a realistic approximate duration (in seconds) for the extraction pipeline."""
    base = 8.0
    if is_github:
        base += 4.0
    if file_count > 10:
        base += 5.0  # first LLM file-selection + time-estimate pass
    if has_target:
        base += 6.0
    size_factor = min(18.0, (total_source_chars / 4000.0) * 1.5)
    mult = PROVIDER_SPEED_MULTIPLIER.get(provider, 1.0)
    return max(8, min(120, int(round((base + size_factor) * mult))))


def _slugify_module_name(raw: str) -> str:
    cleaned = re.sub(r"[^a-z0-9\-]+", "-", (raw or "extracted-module").lower()).strip("-")
    return cleaned or "extracted-module"


def _sanitize_rel_path(rel_path: str) -> str:
    cleaned = (rel_path or "").strip().replace("\\", "/").lstrip("/")
    parts = [p for p in Path(cleaned).parts if p not in ("..", ".", "")]
    return "/".join(parts) or "module_file.txt"


def _parse_suggested_modules(raw_list: object, fallback_reason: str) -> List[SuggestedModule]:
    if not isinstance(raw_list, list):
        return []
    out: List[SuggestedModule] = []
    seen = set()
    for item in raw_list:
        if not isinstance(item, dict):
            continue
        name = str(item.get("name") or "").strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        desc = str(item.get("description") or "").strip()
        files = [str(f) for f in item.get("files", []) if isinstance(f, str)][:6]
        reason = str(item.get("reason") or fallback_reason).strip()
        prompt = str(item.get("recommended_prompt") or f"Extract the {name} module").strip()
        out.append(
            SuggestedModule(
                name=name,
                description=desc or f"Reusable {name} module found in the source repository.",
                files=files,
                reason=reason,
                recommended_prompt=prompt,
            )
        )
    return out[:6]


def _merge_suggestions(
    primary: List[SuggestedModule],
    secondary: List[SuggestedModule],
    limit: int = 5,
) -> List[SuggestedModule]:
    merged: List[SuggestedModule] = []
    seen = set()
    for item in [*primary, *secondary]:
        key = item.name.lower().strip()
        if key and key not in seen:
            seen.add(key)
            merged.append(item)
        if len(merged) >= limit:
            break
    return merged


class ScrapExtractorAgent:
    """Inspects a source repo (+ optional target repo) and synthesizes an isolated, ready-to-use module."""

    def __init__(self, llm: BYOKLLMClient) -> None:
        self.llm = llm

    async def run(
        self,
        req: ExtractionRequest,
        *,
        on_step: Optional[StepCallback] = None,
    ) -> ExtractionResult:
        async def emit(stage: str, message: str, pct: int, eta: Optional[int] = None) -> None:
            if on_step is not None:
                await on_step(stage, message, pct, eta)

        source_snap: Optional[RepoSnapshot] = None
        target_snap: Optional[RepoSnapshot] = None
        try:
            # 1. Load source repo
            await emit("load_source", "Loading and indexing source repository...", 12)
            if req.source_type == "pasted":
                if not req.pasted_files:
                    raise ValueError("Please provide at least one pasted file.")
                source_snap = load_pasted_files([f.model_dump() for f in req.pasted_files])
            else:
                source_snap = load_repo(req.source_location)

            if not source_snap.files:
                raise ValueError("No readable code/config files found in the source repository.")

            total_bytes = sum(f.size_bytes for f in source_snap.files.values())
            has_target = bool(req.target_repo and req.target_repo.strip())
            initial_eta = estimate_extraction_seconds(
                file_count=len(source_snap.files),
                total_source_chars=total_bytes,
                has_target=has_target,
                provider=req.byok.provider,
                is_github=(req.source_type == "github"),
            )
            await emit(
                "estimate",
                f"Indexed {len(source_snap.files)} source files. Estimated time: ~{initial_eta}s.",
                24,
                initial_eta,
            )

            # 2. Load optional target repo BEFORE file selection so target context informs on-the-fly suggestions
            target_profile = ""
            if has_target and req.target_repo:
                await emit("load_target", "Inspecting target repository structure and stack...", 34, initial_eta)
                target_snap = load_repo(req.target_repo)
                target_profile = self._build_target_profile(target_snap)
                await emit(
                    "load_target",
                    f"Analyzed target repository ({len(target_snap.files)} files).",
                    42,
                    initial_eta,
                )

            # 3. 1st LLM step: locate module files, refine approximate time estimate, and spot other modules on the fly
            await emit("locate_module", "AI step 1: estimating complexity, locating module files, and scanning dependencies...", 48, initial_eta)
            selected_paths, spotted_modules, llm_eta = await self._select_relevant_files(
                source_snap,
                req.module_prompt,
                target_profile=target_profile,
                baseline_eta=initial_eta,
            )
            effective_eta = llm_eta or initial_eta
            full_paths = expand_import_closure(source_snap, selected_paths, max_extra=8)
            await emit(
                "locate_module",
                f"Selected {len(full_paths)} file(s) (~{effective_eta}s est.): {', '.join(full_paths[:5])}",
                62,
                effective_eta,
            )

            # 4. Read selected files within token budget
            source_bundle = self._build_source_bundle(source_snap, full_paths)

            # 5. Extract, isolate, customize for target, and write README + suggestions in the same pass
            await emit("synthesize", "AI step 2: isolating module, adapting code, and writing README.md...", 72, effective_eta)
            result = await self._synthesize_module(
                module_prompt=req.module_prompt,
                source_bundle=source_bundle,
                source_manifests=source_snap.manifests,
                selected_paths=full_paths,
                target_profile=target_profile,
                forced_name=req.output_folder_name,
                spotted_modules=spotted_modules,
                repo_map=source_snap.render_compact_map(max_files=80),
            )
            await emit("synthesize", f"Generated module '{result.module_name}' with {len(result.files)} file(s).", 94, effective_eta)
            return result
        finally:
            if source_snap is not None:
                source_snap.cleanup()
            if target_snap is not None:
                target_snap.cleanup()

    async def _select_relevant_files(
        self,
        snap: RepoSnapshot,
        module_prompt: str,
        *,
        target_profile: str = "",
        baseline_eta: int = 20,
    ) -> Tuple[List[str], List[SuggestedModule], Optional[int]]:
        if len(snap.files) <= 10:
            # Small repos skip extra file-selection LLM call; refine baseline ETA directly
            small_chars = sum(f.size_bytes for f in snap.files.values())
            small_eta = max(6, min(baseline_eta, 8 + int(small_chars / 5000)))
            return list(snap.files.keys()), [], small_eta

        repo_map = snap.render_compact_map(max_files=220)
        has_target = bool(target_profile.strip())
        suggestion_instruction = (
            "Also note up to 4 OTHER reusable modules you spot in this source repo that would specifically benefit or integrate well into the TARGET REPO."
            if has_target
            else "Also note up to 4 OTHER reusable, standalone modules you spot while scanning this source repo that the user could scrape next."
        )

        system = (
            "You are a senior software architect locating files for a requested module while scanning a repository.\n"
            "First estimate the approximate remaining time in seconds (`estimated_seconds`, integer between 8 and 120) needed to extract and adapt this module.\n"
            f"{suggestion_instruction}\n"
            "Return ONLY valid JSON:\n"
            "{\n"
            '  "estimated_seconds": 25,\n'
            '  "complexity": "low" | "medium" | "high",\n'
            '  "files": ["exact/relative/path", ...],\n'
            '  "other_modules": [\n'
            '    {"name": "short-name", "description": "1-sentence summary", "files": ["path/a.py"], "reason": "why useful", "recommended_prompt": "Extract the ... module"}\n'
            "  ]\n"
            "}"
        )
        target_ctx = f"\n\nTarget repo context:\n{target_profile[:4000]}" if has_target else ""
        user = (
            f"Requested module: {module_prompt}\n\n"
            f"Source repository files & symbols:\n{repo_map}"
            f"{target_ctx}\n\n"
            "Estimate time, pick 1 to 10 files for the requested module, and jot down other useful modules spotted in the same scan."
        )
        spotted: List[SuggestedModule] = []
        llm_eta: Optional[int] = None
        try:
            data = await self.llm.complete_json(system, user)
            raw_eta = data.get("estimated_seconds")
            if isinstance(raw_eta, (int, float)) and 5 <= int(raw_eta) <= 180:
                llm_eta = int(raw_eta)
            picked = [p for p in data.get("files", []) if isinstance(p, str) and p in snap.files]
            spotted = _parse_suggested_modules(
                data.get("other_modules"),
                "Fits target repository stack" if has_target else "Spotted in source repository",
            )
            if picked:
                return picked[:10], spotted, llm_eta
        except Exception:
            pass

        fallback = heuristic_file_search(snap, module_prompt, limit=8)
        return fallback or list(snap.files.keys())[:6], spotted, llm_eta

    def _build_source_bundle(self, snap: RepoSnapshot, paths: List[str], max_total_chars: int = 55_000) -> str:
        blocks: List[str] = []
        used = 0
        for rel in paths:
            content = snap.read_file(rel, max_chars=14_000)
            if not content:
                continue
            block = f"=== FILE: {rel} ===\n{content}\n"
            if used + len(block) > max_total_chars and blocks:
                break
            blocks.append(block)
            used += len(block)
        return "\n".join(blocks)

    def _build_target_profile(self, snap: RepoSnapshot) -> str:
        manifests_text = "\n".join(
            f"--- {name} ---\n{txt[:2000]}" for name, txt in list(snap.manifests.items())[:5]
        )
        return (
            f"Target Repo File Tree:\n{snap.render_compact_map(max_files=120)}\n\n"
            f"Target Repo Manifests:\n{manifests_text}"
        )

    async def _synthesize_module(
        self,
        *,
        module_prompt: str,
        source_bundle: str,
        source_manifests: Dict[str, str],
        selected_paths: List[str],
        target_profile: str,
        forced_name: Optional[str],
        spotted_modules: List[SuggestedModule],
        repo_map: str,
    ) -> ExtractionResult:
        has_target = bool(target_profile.strip())
        manifests_excerpt = "\n".join(f"--- {k} ---\n{v[:1500]}" for k, v in list(source_manifests.items())[:3])

        suggestion_rule = (
            "5. While reviewing the code, list up to 4 OTHER modules from the source repo in `suggested_modules` that would specifically add value to the TARGET REPO."
            if has_target
            else "5. While reviewing the code, list up to 4 OTHER reusable modules in `suggested_modules` that the user can also scrape from this source repo."
        )

        system = (
            "You are scrapSellerAI, an expert modular code extraction agent. "
            "Your job is to extract the requested module from source code into a clean, self-contained, reusable folder.\n"
            "Rules:\n"
            "1. Include ALL code, schemas, prompts, and helpers needed so the module works independently (no broken local imports).\n"
            "2. NEVER include hardcoded API keys, secrets, passwords, or private data; use environment variables and include a .env.example if needed.\n"
            "3. Include a minimal requirements.txt or package.json for external dependencies.\n"
            "4. If a TARGET REPO is provided, adapt the extracted module's structure, imports, types, and config conventions to fit the target repo with minimal effort, and write exact target-repo integration instructions in README.md.\n"
            f"{suggestion_rule}\n"
            "6. Output ONLY valid JSON matching:\n"
            "{\n"
            '  "module_name": "kebab-case-name",\n'
            '  "summary": "1-2 sentence summary",\n'
            '  "stack": ["python" | "typescript" | "react" | ...],\n'
            '  "keywords": ["kw1", "kw2", ...],\n'
            '  "integration_notes": ["step 1", "step 2"],\n'
            '  "suggested_modules": [{"name": "other-module", "description": "what it does", "files": ["path.py"], "reason": "why useful", "recommended_prompt": "Extract the ... module"}],\n'
            '  "files": [{"path": "relative/path.py", "content": "full file content"}],\n'
            '  "readme_md": "# Module Title\\nDetailed usage and integration README..."\n'
            "}"
        )

        target_block = (
            f"\n\n### TARGET REPOSITORY (Customize module & integration guide for this repo!)\n{target_profile}"
            if has_target
            else "\n\n### TARGET REPOSITORY\nNone specified — produce a clean, framework-agnostic standalone module."
        )
        map_hint = f"\n\n### SOURCE OVERVIEW\n{repo_map}" if not spotted_modules else ""

        user = (
            f"### USER REQUEST\n{module_prompt}\n\n"
            f"### SOURCE MANIFESTS\n{manifests_excerpt}\n\n"
            f"### SOURCE FILES\n{source_bundle}"
            f"{map_hint}"
            f"{target_block}"
        )

        data = await self.llm.complete_json(system, user)
        mod_name = _slugify_module_name(forced_name or data.get("module_name") or "extracted-module")
        readme = str(data.get("readme_md") or f"# {mod_name}\n\nExtracted module.")

        files: List[GeneratedFile] = []
        seen_paths = set()
        for f in data.get("files", []):
            if not isinstance(f, dict):
                continue
            rel = _sanitize_rel_path(str(f.get("path") or ""))
            if rel.lower() == "readme.md" or rel in seen_paths:
                continue
            seen_paths.add(rel)
            files.append(GeneratedFile(path=rel, content=str(f.get("content") or "")))

        synth_suggestions = _parse_suggested_modules(
            data.get("suggested_modules"),
            "Recommended for your target repository" if has_target else "Also available to scrape in source repo",
        )
        combined_suggestions = _merge_suggestions(synth_suggestions, spotted_modules, limit=5)

        return ExtractionResult(
            module_name=mod_name,
            summary=str(data.get("summary") or f"Extracted module for: {module_prompt}"),
            source_files_used=selected_paths,
            target_adapted=has_target,
            integration_notes=[str(n) for n in data.get("integration_notes", [])],
            readme_md=readme,
            files=files,
            keywords=[str(k) for k in data.get("keywords", [])],
            stack=[str(s).lower() for s in data.get("stack", [])],
            suggestion_mode="target_fit" if has_target else "source_discover",
            suggested_modules=combined_suggestions,
        )
