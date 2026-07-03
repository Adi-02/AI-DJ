# Tempo - AI DJ prototype

A small full-stack prototype for selecting a song and receiving similar-track recommendations.

## Run with Docker Compose

From the project root:

```powershell
docker compose up --build
```

Then open:

- Frontend: `http://localhost:5173`
- API: `http://localhost:8000`
- Interactive API documentation: `http://localhost:8000/docs`

Stop both services with:

```powershell
docker compose down
```

The frontend is built with Vite and served by Nginx. The backend runs with Uvicorn. The
browser calls the API through port `8000` on the host, so this works on Docker Desktop
without an additional proxy.

## Run locally without Docker

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

## Current scope

- In-memory demo catalogue
- Track selection
- Similar-track recommendations
- BPM, key, genre, and mood metadata
- Lightweight hybrid ranking on the backend

The next backend step is replacing the in-memory catalogue with PostgreSQL and pgvector.

