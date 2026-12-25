"""Automated tests for scrapSellerAI standalone open-source agent backend."""

from __future__ import annotations

import asyncio
import json
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from agent import ScrapExtractorAgent
from byok_client import BYOKLLMClient
from main import app
from models import BYOKConfig, ExtractionRequest


class TestScrapAgentBackend(unittest.TestCase):
    def test_providers_and_no_private_vault_routes(self):
        client = TestClient(app)
        resp = client.get("/api/providers")
        self.assertEqual(resp.status_code, 200)
        ids = [p["id"] for p in resp.json()["providers"]]
        self.assertIn("bedrock", ids)
        self.assertIn("gemini", ids)
        self.assertIn("openai", ids)
        self.assertEqual(client.post("/api/vault/search", json={"query": "ocr"}).status_code, 404)

    def test_agent_eta_progress_and_on_the_fly_suggestions(self):
        with tempfile.TemporaryDirectory() as src_tmp, tempfile.TemporaryDirectory() as tgt_tmp:
            src = Path(src_tmp)
            (src / "app").mkdir()
            for i in range(12):
                (src / "app" / f"mod_{i}.py").write_text(f"def fn_{i}(): return {i}", encoding="utf-8")
            (src / "app" / "ocr.py").write_text("def run_ocr(img): return 'text'", encoding="utf-8")
            (src / "app" / "mailer.py").write_text("def send_mail(): pass", encoding="utf-8")

            tgt = Path(tgt_tmp)
            (tgt / "pyproject.toml").write_text("[project]\nname='target-app'\ndependencies=['fastapi']", encoding="utf-8")

            call_count = {"n": 0}
            progress_events = []

            async def mock_llm(sys_p: str, user_p: str, json_mode: bool) -> str:
                call_count["n"] += 1
                if "other_modules" in sys_p:
                    return json.dumps(
                        {
                            "estimated_seconds": 31,
                            "complexity": "medium",
                            "files": ["app/ocr.py"],
                            "other_modules": [
                                {
                                    "name": "email-sender",
                                    "description": "SMTP email helper spotted during scan",
                                    "files": ["app/mailer.py"],
                                    "reason": "Useful notification component",
                                    "recommended_prompt": "Extract the email sender module",
                                }
                            ],
                        }
                    )
                return json.dumps(
                    {
                        "module_name": "ocr-module",
                        "summary": "Isolated OCR module.",
                        "stack": ["python", "fastapi"],
                        "keywords": ["ocr", "pdf"],
                        "integration_notes": ["Copy into services/ocr/"],
                        "suggested_modules": [
                            {
                                "name": "auth-guard",
                                "description": "JWT auth middleware",
                                "files": ["app/mod_1.py"],
                                "reason": "Matches target FastAPI app",
                                "recommended_prompt": "Extract the JWT auth middleware",
                            }
                        ],
                        "files": [{"path": "ocr_service.py", "content": "def extract_text(b: bytes) -> str: return 'ok'\n"}],
                        "readme_md": "# ocr-module\n\nUsage instructions.",
                    }
                )

            async def on_step(stage: str, message: str, pct: int, eta):
                progress_events.append((stage, pct, eta))

            llm = BYOKLLMClient(BYOKConfig(provider="openai", api_key="test-key"), transport_override=mock_llm)
            agent = ScrapExtractorAgent(llm)

            res_target = asyncio.run(
                agent.run(
                    ExtractionRequest(
                        source_type="local",
                        source_location=str(src),
                        target_repo=str(tgt),
                        module_prompt="I want the OCR module",
                        byok=BYOKConfig(provider="openai", api_key="test-key"),
                    ),
                    on_step=on_step,
                )
            )
            self.assertEqual(call_count["n"], 2)
            self.assertEqual(res_target.suggestion_mode, "target_fit")
            self.assertEqual([m.name for m in res_target.suggested_modules], ["auth-guard", "email-sender"])
            # Verify initial ETA + LLM-refined ETA (31s) + monotonic progress percentages
            self.assertTrue(any(stage == "estimate" and eta is not None for stage, _, eta in progress_events))
            self.assertTrue(any(stage == "locate_module" and eta == 31 for stage, _, eta in progress_events))
            pcts = [p for _, p, _ in progress_events]
            self.assertEqual(pcts, sorted(pcts))

    def test_byok_validation_rejects_missing_key(self):
        client = TestClient(app)
        resp = client.post(
            "/api/jobs",
            json={
                "source_type": "github",
                "source_location": "https://github.com/example/repo",
                "module_prompt": "OCR module",
                "byok": {"provider": "openai", "api_key": ""},
            },
        )
        self.assertEqual(resp.status_code, 400)


if __name__ == "__main__":
    unittest.main()
