"""FastAPI backend for the scrapSellerAI interactive extraction agent (open-source standalone)."""

from __future__ import annotations

import asyncio
import io
import time
import uuid
import zipfile
from pathlib import Path
from typing import Dict, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

from agent import ScrapExtractorAgent
from byok_client import BYOKLLMClient, PROVIDER_METADATA
from models import (
    ExtractionRequest,
    ExtractionResult,
    JobStatusResponse,
    JobStep,
)

BACKEND_DIR = Path(__file__).resolve().parent
OUTPUTS_DIR = BACKEND_DIR / "outputs"
OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)

app = FastAPI(title="scrapSellerAI Agent API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Ephemeral in-memory job store (BYOK keys are never stored in jobs)
_JOBS: Dict[str, JobStatusResponse] = {}
_JOB_START_TIME: Dict[str, float] = {}
_JOB_DIR_MAP: Dict[str, Path] = {}


def _materialize_module(base_dir: Path, result: ExtractionResult) -> Path:
    mod_dir = (base_dir / result.module_name).resolve()
    if base_dir.resolve() not in mod_dir.parents:
        raise ValueError("Invalid module directory name")
    mod_dir.mkdir(parents=True, exist_ok=True)

    (mod_dir / "README.md").write_text(result.readme_md, encoding="utf-8")
    for f in result.files:
        target = (mod_dir / f.path).resolve()
        if mod_dir not in target.parents:
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(f.content, encoding="utf-8")

    return mod_dir


def _with_live_timings(job_id: str, job: JobStatusResponse) -> JobStatusResponse:
    started = _JOB_START_TIME.get(job_id)
    if started is not None and job.status in ("queued", "running"):
        elapsed = round(max(0.0, time.monotonic() - started), 1)
        job.elapsed_seconds = elapsed
        if job.estimated_total_seconds is not None:
            job.remaining_seconds_estimate = max(0, int(round(job.estimated_total_seconds - elapsed)))
    elif job.status == "completed":
        job.remaining_seconds_estimate = 0
    return job


@app.get("/api/health")
def health() -> Dict[str, str]:
    return {"status": "ok", "service": "scrapSellerAI"}


@app.get("/api/providers")
def list_providers() -> Dict[str, object]:
    return {"providers": PROVIDER_METADATA}


async def _run_job(job_id: str, req: ExtractionRequest) -> None:
    job = _JOBS[job_id]
    job.status = "running"
    job.progress_pct = 8
    job.current_stage = "Starting extraction..."

    async def on_step(stage: str, message: str, pct: int, eta: Optional[int]) -> None:
        job.steps.append(JobStep(stage=stage, message=message, status="done"))
        job.progress_pct = max(job.progress_pct, min(99, pct))
        job.current_stage = message
        if eta is not None:
            job.estimated_total_seconds = eta

    try:
        llm = BYOKLLMClient(req.byok)
        llm.validate()
        agent = ScrapExtractorAgent(llm)
        result = await agent.run(req, on_step=on_step)

        job_out_dir = OUTPUTS_DIR / job_id
        mod_dir = _materialize_module(job_out_dir, result)
        _JOB_DIR_MAP[job_id] = mod_dir

        elapsed = round(max(0.0, time.monotonic() - _JOB_START_TIME.get(job_id, time.monotonic())), 1)
        job.elapsed_seconds = elapsed
        job.remaining_seconds_estimate = 0
        job.progress_pct = 100
        job.current_stage = f"Completed in {elapsed:.1f}s"
        job.result = result
        job.download_ready = True
        job.status = "completed"
        job.steps.append(
            JobStep(
                stage="package",
                message=f"Packaged module '{result.module_name}' for download in {elapsed:.1f}s.",
                status="done",
            )
        )
    except Exception as exc:
        job.status = "failed"
        job.error = str(exc)
        job.current_stage = "Failed"
        job.steps.append(JobStep(stage="error", message=str(exc), status="error"))


@app.post("/api/jobs", response_model=JobStatusResponse)
async def create_extraction_job(req: ExtractionRequest) -> JobStatusResponse:
    # Validate BYOK credentials immediately before starting background job
    try:
        BYOKLLMClient(req.byok).validate()
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    if req.source_type != "pasted" and not req.source_location.strip():
        raise HTTPException(status_code=400, detail="source_location is required for github/local extraction.")

    job_id = uuid.uuid4().hex[:12]
    _JOB_START_TIME[job_id] = time.monotonic()
    job = JobStatusResponse(
        job_id=job_id,
        status="queued",
        progress_pct=5,
        current_stage="Queued — preparing repository scan...",
        estimated_total_seconds=15 if req.source_type == "pasted" else 22,
        steps=[JobStep(stage="queued", message="Extraction job queued.", status="done")],
    )
    _JOBS[job_id] = job
    asyncio.create_task(_run_job(job_id, req))
    return job


@app.get("/api/jobs/{job_id}", response_model=JobStatusResponse)
def get_job(job_id: str) -> JobStatusResponse:
    job = _JOBS.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return _with_live_timings(job_id, job)


@app.get("/api/jobs/{job_id}/download")
def download_job_zip(job_id: str) -> StreamingResponse:
    mod_dir = _JOB_DIR_MAP.get(job_id)
    job = _JOBS.get(job_id)
    if not mod_dir or not mod_dir.exists() or not job or not job.result:
        raise HTTPException(status_code=404, detail="Module archive not available")

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for fp in sorted(mod_dir.rglob("*")):
            if fp.is_file():
                arcname = f"{job.result.module_name}/{fp.relative_to(mod_dir).as_posix()}"
                zf.write(fp, arcname=arcname)
    buf.seek(0)
    filename = f"{job.result.module_name}.zip"
    return StreamingResponse(
        buf,
        media_type="application/zip",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
