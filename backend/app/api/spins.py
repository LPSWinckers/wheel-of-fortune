from __future__ import annotations

import random
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.models import Spin, SpinCreate, SpinUpdate
from app.storage.json_store import JsonStore


router = APIRouter(prefix="/spins", tags=["spins"])


def store_for(request: Request) -> JsonStore:
    return request.app.state.store


@router.get("", response_model=list[Spin])
def list_spins(
    request: Request,
    status_filter: str = Query(default="all", alias="status"),
    player_id: str | None = Query(default=None, alias="playerId"),
) -> list[dict]:
    if status_filter not in {"open", "completed", "all"}:
        raise HTTPException(status_code=400, detail="status moet open, completed of all zijn")
    spins = store_for(request).read()["spins"]
    if status_filter != "all":
        spins = [spin for spin in spins if spin["status"] == status_filter]
    if player_id:
        spins = [spin for spin in spins if spin["playerId"] == player_id]
    return sorted(spins, key=lambda spin: spin["spunAt"], reverse=True)


@router.post("", response_model=Spin, status_code=status.HTTP_201_CREATED)
def create_spin(payload: SpinCreate, request: Request) -> dict:
    def spin(data: dict) -> dict:
        player = next((item for item in data["players"] if item["id"] == payload.playerId), None)
        if player is None:
            raise HTTPException(status_code=404, detail="Teamlid niet gevonden")
        board = next((item for item in data["boards"] if item["id"] == payload.boardId), None)
        if board is None:
            raise HTTPException(status_code=404, detail="Board niet gevonden")
        segments = board.get("segments", [])
        if len(segments) < 2:
            raise HTTPException(status_code=400, detail="Een board heeft minimaal twee segmenten nodig")
        if any(segment.get("weight", 0) < 0.1 for segment in segments):
            raise HTTPException(status_code=400, detail="Elk segment moet een gewicht van minimaal 0,1 hebben")

        selected = random.choices(segments, weights=[segment["weight"] for segment in segments], k=1)[0]
        now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        result = {
            "id": str(uuid4()),
            "playerId": player["id"],
            "playerNameSnapshot": player["name"],
            "boardId": board["id"],
            "boardNameSnapshot": board["name"],
            "segmentId": selected["id"],
            "segmentTextSnapshot": selected["text"],
            "segmentStyleSnapshot": {
                "fontSize": selected["fontSize"],
                "textColor": selected["textColor"],
                "backgroundColor": selected["backgroundColor"],
            },
            "status": "open",
            "spunAt": now,
            "completedAt": None,
        }
        data["spins"].append(result)
        return result

    return store_for(request).update(spin)


@router.patch("/{spin_id}", response_model=Spin)
def complete_spin(spin_id: str, payload: SpinUpdate, request: Request) -> dict:
    def update(data: dict) -> dict:
        item = next((spin for spin in data["spins"] if spin["id"] == spin_id), None)
        if item is None:
            raise HTTPException(status_code=404, detail="Spin niet gevonden")
        if item["status"] == "completed":
            raise HTTPException(status_code=400, detail="Deze opdracht is al voltooid")
        item["status"] = payload.status
        item["completedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        return item

    return store_for(request).update(update)


@router.delete("/{spin_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_spin(spin_id: str, request: Request) -> None:
    def delete(data: dict) -> None:
        original = len(data["spins"])
        data["spins"] = [spin for spin in data["spins"] if spin["id"] != spin_id]
        if len(data["spins"]) == original:
            raise HTTPException(status_code=404, detail="Spin niet gevonden")
        return None

    store_for(request).update(delete)
