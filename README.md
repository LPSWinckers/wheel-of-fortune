# Punishment Wheel

Een lokale Nederlandstalige team-app voor het draaien van een gewogen punishment wheel.

## Vereisten

- Python 3.11+
- Node.js 18+
- npm

## Installeren en starten

### Backend

```powershell
python -m venv .venv
.venv\Scripts\Activate.ps1
cd backend
python -m pip install -r requirements.txt
$port = (Get-Content .env | Where-Object { $_ -match '^BACKEND_PORT=' } | Select-Object -First 1) -replace '^BACKEND_PORT=', ''
python -m uvicorn app.main:app --reload --port $port
```

### Frontend

```powershell
cd ..\frontend
npm install
$port = (Get-Content .env | Where-Object { $_ -match '^FRONTEND_PORT=' } | Select-Object -First 1) -replace '^FRONTEND_PORT=', ''
$env:PORT = $port
npm run dev
```

De adressen en poorten staan in `backend/.env` en `frontend/.env`. De backend maakt `backend/db/data.json` automatisch aan vanuit `backend/db/seed.json`.

Je kunt ook de VS Code task **Run application** starten; die start beide servers parallel. De backend-task gebruikt automatisch `.venv/Scripts/python.exe` uit de workspace-root.

## Testen

```powershell
cd backend
pytest

cd ..\frontend
npm run lint
npm run build
```

De frontend gebruikt `NEXT_PUBLIC_API_BASE_URL` uit `frontend/.env`; de backend gebruikt `FRONTEND_ORIGIN` en `BACKEND_PORT` uit `backend/.env`. Kansgewichten mogen decimalen bevatten; de board-editor biedt daarnaast een percentageveld dat de totale kans over de segmenten op 100% houdt.
