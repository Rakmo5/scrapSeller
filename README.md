# scrapSellerAI

Interactive 3D **Bring-Your-Own-Key (BYOK)** code-extraction agent set inside Doctor Strange's **177A Bleecker Street Sanctum Sanctorum**. Point it at any source GitHub repository or local project, optionally specify a target repository, choose what module you want in natural language, and channel your own LLM key to forge an isolated, ready-to-integrate module folder + `README.md` + downloadable `.zip`.

## Features

- **Interactive 3D Storyline (Three.js)**: Step up to 177A Bleecker Street as Spider-Man, enter the Sanctum Rotunda to meet Doctor Strange, provide your repository specs and BYOK credentials, watch real-time Step-1 ETA & spell-casting progress, and export your forged module.
- **Multi-Provider BYOK (In-Memory Only)**: Supports OpenAI, Azure OpenAI, Anthropic (Claude), Google Gemini, Groq, AWS Bedrock, and Ollama / OpenAI-compatible endpoints without persisting credentials.
- **Zero-Extra-Token On-the-Fly Suggestions**: Recommends additional useful modules spotted while reading the source repository (tailored to your target repo if provided, or top standalone scrap candidates).
- **UI Branches Preserved**: Check out `fe-simple`, `fe-3d-forge`, `fe-wizard-v1`, `fe-wizard-manor`, or `main` (Sanctum Sanctorum + Spider-Man & Doctor Strange).

## Quick Start

### 1. Backend (FastAPI)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.
