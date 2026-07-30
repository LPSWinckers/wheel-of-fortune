from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException, Request, status

from app.models import Board, BoardCreate, BoardUpdate
from app.storage.json_store import JsonStore


router = APIRouter(prefix="/boards", tags=["boards"])


def store_for(request: Request) -> JsonStore:
    return request.app.state.store


def materialize_segments(segments: list) -> list[dict]:
    return [
        {
            "id": segment.id or str(uuid4()),
            "text": segment.text,
            "weight": segment.weight,
            "fontSize": segment.fontSize,
            "textColor": segment.textColor,
            "backgroundColor": segment.backgroundColor,
        }
        for segment in segments
    ]


@router.get("", response_model=list[Board])
def list_boards(request: Request) -> list[dict]:
    return store_for(request).read()["boards"]


@router.get("/{board_id}", response_model=Board)
def get_board(board_id: str, request: Request) -> dict:
    board = next((item for item in store_for(request).read()["boards"] if item["id"] == board_id), None)
    if board is None:
        raise HTTPException(status_code=404, detail="Board niet gevonden")
    return board


@router.post("", response_model=Board, status_code=status.HTTP_201_CREATED)
def create_board(payload: BoardCreate, request: Request) -> dict:
    now = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
    board = {
        "id": str(uuid4()),
        "name": payload.name,
        "backgroundColor": payload.backgroundColor,
        "pointerColor": payload.pointerColor,
        "segments": materialize_segments(payload.segments),
        "createdAt": now,
        "updatedAt": now,
    }

    def add(data: dict) -> dict:
        if any(item["name"].casefold() == payload.name.casefold() for item in data["boards"]):
            raise HTTPException(status_code=409, detail="Er bestaat al een board met deze naam")
        data["boards"].append(board)
        return board

    return store_for(request).update(add)


@router.patch("/{board_id}", response_model=Board)
def update_board(board_id: str, payload: BoardUpdate, request: Request) -> dict:
    changes = payload.model_dump(exclude_unset=True)

    def update(data: dict) -> dict:
        board = next((item for item in data["boards"] if item["id"] == board_id), None)
        if board is None:
            raise HTTPException(status_code=404, detail="Board niet gevonden")
        if "name" in changes and any(
            item["id"] != board_id and item["name"].casefold() == changes["name"].casefold()
            for item in data["boards"]
        ):
            raise HTTPException(status_code=409, detail="Er bestaat al een board met deze naam")
        for key in ("name", "backgroundColor", "pointerColor"):
            if key in changes:
                board[key] = changes[key]
        if "segments" in changes:
            board["segments"] = materialize_segments(payload.segments or [])
        board["updatedAt"] = datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")
        return board

    return store_for(request).update(update)


@router.delete("/{board_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_board(board_id: str, request: Request) -> None:
    def delete(data: dict) -> None:
        original = len(data["boards"])
        data["boards"] = [item for item in data["boards"] if item["id"] != board_id]
        if len(data["boards"]) == original:
            raise HTTPException(status_code=404, detail="Board niet gevonden")
        return None

    store_for(request).update(delete)
