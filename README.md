# SDR Tours and Travels

Full-stack travel booking, outstation cab request, and Travel Desk management platform divided into two applications:

- `frontend/` — React + Vite customer storefront and Travel Desk admin UI
- `backend/` — FastAPI + SQLite REST API (`/api/v1`)

## Run locally

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```powershell
cd frontend
npm install
npm run dev
```

## Production Deployment

### Option 1: Docker Compose (VPS / Cloud VM)

```bash
docker compose up --build -d
```

- Frontend (Nginx): `http://<server-ip>:8080`
- Backend (FastAPI): `http://<server-ip>:8000`
- Persistent SQLite DB and uploaded tour images are stored in the `backend_data` volume (`/data`).

For a public domain, rebuild the frontend with `VITE_API_BASE_URL=https://api.yourdomain.com/api/v1` and set `CORS_ORIGINS=https://yourdomain.com` on the backend.

### Option 2: Managed Hosting (Vercel / Cloudflare Pages + Render / Railway)

- **Backend (`backend/`)**: Deploy using `backend/Dockerfile` (or `uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Mount a persistent disk at `/data` and set:
  - `DATABASE_PATH=/data/roamly.db`
  - `UPLOAD_DIR=/data/uploads`
  - `CORS_ORIGINS=https://your-frontend-domain.com`
- **Frontend (`frontend/`)**: Deploy `frontend/` to Vercel (`vercel.json` included) or Cloudflare Pages (`public/_redirects` included) with:
  - Build command: `npm run build`
  - Output directory: `dist`
  - Environment variable: `VITE_API_BASE_URL=https://your-backend-domain.com/api/v1`
