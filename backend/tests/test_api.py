from __future__ import annotations

import json
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


def make_client(tmp_path: Path) -> tuple[TestClient, Path]:
    seed = Path(__file__).parents[1] / "db" / "seed.json"
    data_path = tmp_path / "data.json"
    return TestClient(create_app(data_path=data_path, seed_path=seed)), data_path


def test_seed_is_copied_on_first_start(tmp_path: Path) -> None:
    client, data_path = make_client(tmp_path)
    response = client.get("/api/players")
    assert response.status_code == 200
    assert len(response.json()) == 3
    assert data_path.exists()


def test_board_and_player_crud(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    created_player = client.post("/api/players", json={"name": "Nieuw teamlid"})
    assert created_player.status_code == 201
    player_id = created_player.json()["id"]

    created_board = client.post(
        "/api/boards",
        json={
            "name": "Nieuw board",
            "segments": [
                {"text": "Eén", "weight": 1},
                {"text": "Twee", "weight": 3}
            ]
        },
    )
    assert created_board.status_code == 201
    board_id = created_board.json()["id"]

    assert client.patch(f"/api/players/{player_id}", json={"name": "Hernoemd"}).status_code == 200
    assert client.patch(f"/api/boards/{board_id}", json={"name": "Board 2"}).status_code == 200
    assert client.delete(f"/api/players/{player_id}").status_code == 204
    assert client.delete(f"/api/boards/{board_id}").status_code == 204


def test_spin_complete_and_delete(tmp_path: Path, monkeypatch) -> None:
    client, data_path = make_client(tmp_path)
    monkeypatch.setattr("app.api.spins.random.choices", lambda population, weights, k: [population[-1]])
    players = client.get("/api/players").json()
    boards = client.get("/api/boards").json()

    spin = client.post(
        "/api/spins",
        json={"playerId": players[0]["id"], "boardId": boards[0]["id"]},
    )
    assert spin.status_code == 201
    spin_id = spin.json()["id"]
    assert spin.json()["status"] == "open"
    assert spin.json()["segmentTextSnapshot"] == boards[0]["segments"][-1]["text"]
    assert len(client.get("/api/spins?status=open").json()) == 1

    completed = client.patch(f"/api/spins/{spin_id}", json={"status": "completed"})
    assert completed.status_code == 200
    assert completed.json()["completedAt"] is not None
    assert client.get("/api/spins?status=open").json() == []
    assert len(client.get("/api/spins?status=completed").json()) == 1

    assert client.delete(f"/api/spins/{spin_id}").status_code == 204
    assert client.get("/api/spins").json() == []
    assert json.loads(data_path.read_text(encoding="utf-8"))["spins"] == []


def test_historical_snapshot_survives_player_and_board_delete(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    player = client.get("/api/players").json()[0]
    board = client.get("/api/boards").json()[0]
    spin = client.post("/api/spins", json={"playerId": player["id"], "boardId": board["id"]}).json()

    assert client.delete(f"/api/players/{player['id']}").status_code == 204
    assert client.delete(f"/api/boards/{board['id']}").status_code == 204
    historical = client.get("/api/spins").json()[0]
    assert historical["id"] == spin["id"]
    assert historical["playerNameSnapshot"] == player["name"]
    assert historical["boardNameSnapshot"] == board["name"]


def test_validation_errors_are_clear(tmp_path: Path) -> None:
    client, _ = make_client(tmp_path)
    assert client.post("/api/players", json={"name": "   "}).status_code == 422
    assert client.post(
        "/api/boards",
        json={"name": "Te weinig", "segments": [{"text": "Eén"}]},
    ).status_code == 422
    board_id = client.get("/api/boards").json()[0]["id"]
    assert client.patch(f"/api/boards/{board_id}", json={"segments": None}).status_code == 422
    assert client.post("/api/spins", json={"playerId": "missing", "boardId": "missing"}).status_code == 404
