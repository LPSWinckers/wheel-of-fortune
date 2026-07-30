from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, status

from app.models import Player, PlayerCreate, PlayerUpdate
from app.storage.json_store import JsonStore


router = APIRouter(prefix="/players", tags=["players"])


def store_for(request: Request) -> JsonStore:
    return request.app.state.store


@router.get("", response_model=list[Player])
def list_players(request: Request) -> list[dict]:
    return store_for(request).read()["players"]


@router.post("", response_model=Player, status_code=status.HTTP_201_CREATED)
def create_player(payload: PlayerCreate, request: Request) -> dict:
    player = {
        "id": str(uuid4()),
        "name": payload.name,
        "createdAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
    }

    def add(data: dict) -> dict:
        if any(item["name"].casefold() == payload.name.casefold() for item in data["players"]):
            raise HTTPException(status_code=409, detail="Er bestaat al een teamlid met deze naam")
        data["players"].append(player)
        return player

    return store_for(request).update(add)


@router.patch("/{player_id}", response_model=Player)
def update_player(player_id: str, payload: PlayerUpdate, request: Request) -> dict:
    def update(data: dict) -> dict:
        player = next((item for item in data["players"] if item["id"] == player_id), None)
        if player is None:
            raise HTTPException(status_code=404, detail="Teamlid niet gevonden")
        if any(
            item["id"] != player_id and item["name"].casefold() == payload.name.casefold()
            for item in data["players"]
        ):
            raise HTTPException(status_code=409, detail="Er bestaat al een teamlid met deze naam")
        player["name"] = payload.name
        return player

    return store_for(request).update(update)


@router.delete("/{player_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_player(player_id: str, request: Request) -> None:
    def delete(data: dict) -> None:
        original = len(data["players"])
        data["players"] = [item for item in data["players"] if item["id"] != player_id]
        if len(data["players"]) == original:
            raise HTTPException(status_code=404, detail="Teamlid niet gevonden")
        return None

    store_for(request).update(delete)
