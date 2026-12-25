# scrapSellerAI Agent App (Open-Source Standalone)

Interactive BYOK web app that inspects any GitHub repository or local codebase, extracts the requested module along with its internal dependencies, optionally adapts it to a target repository, recommends other useful modules spotted on the fly (with zero extra LLM calls), and generates a tailored `README.md` + downloadable `.zip`.

## Quick Start

### 1. Backend (FastAPI)
```bash
cd scrap_agent/backend
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. Frontend (React + Vite)
```bash
cd scrap_agent/frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.
