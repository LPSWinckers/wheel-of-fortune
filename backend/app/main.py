from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.boards import router as boards_router
from app.api.players import router as players_router
from app.api.spins import router as spins_router
from app.storage.json_store import JsonStore


BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")


def create_app(data_path: Path | None = None, seed_path: Path | None = None) -> FastAPI:
    app = FastAPI(title="Punishment Wheel API", version="1.0.0")
    store = JsonStore(
        data_path or BASE_DIR / "db" / "data.json",
        seed_path or BASE_DIR / "db" / "seed.json",
    )
    app.state.store = store

    origins = [
        origin.strip()
        for origin in os.getenv("FRONTEND_ORIGIN", "").split(",")
        if origin.strip()
    ]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(players_router, prefix="/api")
    app.include_router(boards_router, prefix="/api")
    app.include_router(spins_router, prefix="/api")

    @app.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok", "service": "punishment-wheel-api"}

    return app


app = create_app()
