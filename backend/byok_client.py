"""BYOK LLM client supporting OpenAI, Azure OpenAI, Anthropic, Gemini, Groq, Bedrock, and Ollama."""

from __future__ import annotations

import asyncio
import json
import re
from typing import Any, Awaitable, Callable, Dict, Optional

import httpx

from models import BYOKConfig

DEFAULT_MODELS: Dict[str, str] = {
    "openai": "gpt-4o-mini",
    "azure_openai": "gpt-4o-mini",
    "anthropic": "claude-3-5-sonnet-20241022",
    "gemini": "gemini-2.0-flash",
    "groq": "llama-3.3-70b-versatile",
    "bedrock": "anthropic.claude-3-5-sonnet-20240620-v1:0",
    "ollama": "llama3.1",
}

PROVIDER_METADATA = [
    {
        "id": "openai",
        "label": "OpenAI",
        "default_model": DEFAULT_MODELS["openai"],
        "fields": ["api_key", "model", "base_url"],
    },
    {
        "id": "azure_openai",
        "label": "Azure OpenAI",
        "default_model": DEFAULT_MODELS["azure_openai"],
        "fields": ["api_key", "endpoint", "model", "api_version"],
    },
    {
        "id": "anthropic",
        "label": "Anthropic (Claude)",
        "default_model": DEFAULT_MODELS["anthropic"],
        "fields": ["api_key", "model", "base_url"],
    },
    {
        "id": "gemini",
        "label": "Google Gemini",
        "default_model": DEFAULT_MODELS["gemini"],
        "fields": ["api_key", "model"],
    },
    {
        "id": "groq",
        "label": "Groq",
        "default_model": DEFAULT_MODELS["groq"],
        "fields": ["api_key", "model"],
    },
    {
        "id": "bedrock",
        "label": "AWS Bedrock",
        "default_model": DEFAULT_MODELS["bedrock"],
        "fields": ["aws_access_key_id", "aws_secret_access_key", "aws_session_token", "aws_region", "model"],
    },
    {
        "id": "ollama",
        "label": "Ollama / OpenAI-Compatible",
        "default_model": DEFAULT_MODELS["ollama"],
        "fields": ["base_url", "model", "api_key"],
    },
]


def strip_json_fences(raw: str) -> str:
    text = (raw or "").strip()
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\s*```$", "", text).strip()
    start = text.find("{")
    end = text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return text[start : end + 1]
    return text


class BYOKLLMClient:
    """Stateless per-request LLM caller; credentials are never persisted or logged."""

    def __init__(
        self,
        config: BYOKConfig,
        *,
        transport_override: Optional[Callable[[str, str, bool], Awaitable[str]]] = None,
    ) -> None:
        self.cfg = config
        self.model = (config.model or DEFAULT_MODELS.get(config.provider, "")).strip()
        self._transport_override = transport_override

    def validate(self) -> None:
        p = self.cfg.provider
        if p == "bedrock":
            if not (self.cfg.aws_access_key_id.strip() and self.cfg.aws_secret_access_key.strip()):
                raise ValueError("AWS Bedrock requires aws_access_key_id and aws_secret_access_key.")
        elif p == "azure_openai":
            if not (self.cfg.api_key.strip() and self.cfg.endpoint.strip() and self.model):
                raise ValueError("Azure OpenAI requires api_key, endpoint, and deployment/model name.")
        elif p == "ollama":
            if not self.model:
                raise ValueError("Ollama/OpenAI-compatible requires a model name.")
        else:
            if not self.cfg.api_key.strip():
                raise ValueError(f"{p} requires an API key.")

    async def complete(self, system_prompt: str, user_prompt: str, *, json_mode: bool = False) -> str:
        if self._transport_override is not None:
            return await self._transport_override(system_prompt, user_prompt, json_mode)

        self.validate()
        p = self.cfg.provider
        if p == "bedrock":
            return await asyncio.to_thread(self._call_bedrock_sync, system_prompt, user_prompt)
        if p == "gemini":
            return await self._call_gemini(system_prompt, user_prompt, json_mode=json_mode)
        if p == "anthropic":
            return await self._call_anthropic(system_prompt, user_prompt)
        return await self._call_openai_compat(system_prompt, user_prompt, json_mode=json_mode)

    async def complete_json(self, system_prompt: str, user_prompt: str) -> Dict[str, Any]:
        raw = await self.complete(system_prompt, user_prompt, json_mode=True)
        cleaned = strip_json_fences(raw)
        return json.loads(cleaned)

    def _call_bedrock_sync(self, system_prompt: str, user_prompt: str) -> str:
        try:
            import boto3  # type: ignore
        except ImportError as exc:
            raise RuntimeError("boto3 is required on the backend for AWS Bedrock BYOK calls.") from exc

        kwargs: Dict[str, Any] = {
            "service_name": "bedrock-runtime",
            "region_name": self.cfg.aws_region.strip() or "us-east-1",
            "aws_access_key_id": self.cfg.aws_access_key_id.strip(),
            "aws_secret_access_key": self.cfg.aws_secret_access_key.strip(),
        }
        if self.cfg.aws_session_token.strip():
            kwargs["aws_session_token"] = self.cfg.aws_session_token.strip()

        client = boto3.client(**kwargs)
        resp = client.converse(
            modelId=self.model,
            system=[{"text": system_prompt}],
            messages=[{"role": "user", "content": [{"text": user_prompt}]}],
            inferenceConfig={"temperature": 0.1, "maxTokens": 4096},
        )
        return resp["output"]["message"]["content"][0]["text"]

    async def _call_gemini(self, system_prompt: str, user_prompt: str, *, json_mode: bool) -> str:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{self.model}:generateContent"
        gen_cfg: Dict[str, Any] = {"temperature": 0.1}
        if json_mode:
            gen_cfg["responseMimeType"] = "application/json"
        payload: Dict[str, Any] = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"parts": [{"text": user_prompt}]}],
            "generationConfig": gen_cfg,
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(url, params={"key": self.cfg.api_key.strip()}, json=payload)
            if resp.status_code >= 400:
                raise RuntimeError(f"Gemini error ({resp.status_code}): {resp.text[:400]}")
            return resp.json()["candidates"][0]["content"]["parts"][0]["text"]

    async def _call_anthropic(self, system_prompt: str, user_prompt: str) -> str:
        base = (self.cfg.base_url.strip() or "https://api.anthropic.com").rstrip("/")
        url = f"{base}/v1/messages"
        headers = {
            "x-api-key": self.cfg.api_key.strip(),
            "anthropic-version": "2023-06-01",
            "content-type": "application/json",
        }
        payload = {
            "model": self.model,
            "max_tokens": 4096,
            "temperature": 0.1,
            "system": system_prompt,
            "messages": [{"role": "user", "content": user_prompt}],
        }
        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code >= 400:
                raise RuntimeError(f"Anthropic error ({resp.status_code}): {resp.text[:400]}")
            blocks = [b.get("text", "") for b in resp.json().get("content", []) if b.get("type") == "text"]
            return "\n".join(blocks).strip()

    async def _call_openai_compat(self, system_prompt: str, user_prompt: str, *, json_mode: bool) -> str:
        p = self.cfg.provider
        headers: Dict[str, str] = {"Content-Type": "application/json"}
        if p == "azure_openai":
            ep = self.cfg.endpoint.strip().rstrip("/")
            api_ver = self.cfg.api_version.strip() or "2024-02-15-preview"
            url = f"{ep}/openai/deployments/{self.model}/chat/completions?api-version={api_ver}"
            headers["api-key"] = self.cfg.api_key.strip()
        else:
            if p == "groq":
                base = self.cfg.base_url.strip() or "https://api.groq.com/openai/v1"
            elif p == "ollama":
                base = self.cfg.base_url.strip() or "http://localhost:11434/v1"
            else:
                base = self.cfg.base_url.strip() or "https://api.openai.com/v1"
            url = f"{base.rstrip('/')}/chat/completions"
            if self.cfg.api_key.strip():
                headers["Authorization"] = f"Bearer {self.cfg.api_key.strip()}"

        payload: Dict[str, Any] = {
            "model": self.model,
            "temperature": 0.1,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        if json_mode and p != "ollama":
            payload["response_format"] = {"type": "json_object"}

        async with httpx.AsyncClient(timeout=120.0) as client:
            resp = await client.post(url, headers=headers, json=payload)
            if resp.status_code >= 400:
                raise RuntimeError(f"{p} error ({resp.status_code}): {resp.text[:400]}")
            return resp.json()["choices"][0]["message"]["content"]
