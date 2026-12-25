"""Pydantic schemas for the scrapSellerAI extraction agent."""

from __future__ import annotations

from typing import List, Literal, Optional
from pydantic import BaseModel, Field


ProviderName = Literal[
    "openai",
    "azure_openai",
    "anthropic",
    "gemini",
    "groq",
    "bedrock",
    "ollama",
]


class BYOKConfig(BaseModel):
    provider: ProviderName
    api_key: str = ""
    model: str = ""
    base_url: str = ""
    endpoint: str = ""
    api_version: str = "2024-02-15-preview"
    aws_region: str = "us-east-1"
    aws_access_key_id: str = ""
    aws_secret_access_key: str = ""
    aws_session_token: str = ""


class PastedSourceFile(BaseModel):
    path: str
    content: str


class ExtractionRequest(BaseModel):
    source_type: Literal["github", "local", "pasted"] = "github"
    source_location: str = ""  # GitHub URL or local path
    pasted_files: List[PastedSourceFile] = Field(default_factory=list)
    target_repo: Optional[str] = None  # Optional GitHub URL or local path
    module_prompt: str = Field(..., min_length=3)
    byok: BYOKConfig
    output_folder_name: Optional[str] = None


class GeneratedFile(BaseModel):
    path: str
    content: str


class SuggestedModule(BaseModel):
    name: str
    description: str
    files: List[str] = Field(default_factory=list)
    reason: str = ""
    recommended_prompt: str = ""


class ExtractionResult(BaseModel):
    module_name: str
    summary: str
    source_files_used: List[str] = Field(default_factory=list)
    target_adapted: bool = False
    integration_notes: List[str] = Field(default_factory=list)
    readme_md: str
    files: List[GeneratedFile] = Field(default_factory=list)
    keywords: List[str] = Field(default_factory=list)
    stack: List[str] = Field(default_factory=list)
    suggestion_mode: Literal["target_fit", "source_discover"] = "source_discover"
    suggested_modules: List[SuggestedModule] = Field(default_factory=list)


class JobStep(BaseModel):
    stage: str
    message: str
    status: Literal["pending", "running", "done", "error"] = "done"


class JobStatusResponse(BaseModel):
    job_id: str
    status: Literal["queued", "running", "completed", "failed"]
    progress_pct: int = 0
    current_stage: str = "Queued"
    estimated_total_seconds: Optional[int] = None
    elapsed_seconds: float = 0.0
    remaining_seconds_estimate: Optional[int] = None
    steps: List[JobStep] = Field(default_factory=list)
    error: Optional[str] = None
    result: Optional[ExtractionResult] = None
    download_ready: bool = False
