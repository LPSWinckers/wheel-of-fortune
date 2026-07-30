import type { Board, BoardInput, Player, SegmentInput, Spin } from "@/lib/types";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!API_BASE) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL ontbreekt in frontend/.env");
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}/api${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    cache: "no-store"
  });

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(body?.detail ?? "Er ging iets mis met de verbinding.");
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  getPlayers: () => request<Player[]>("/players"),
  createPlayer: (name: string) =>
    request<Player>("/players", { method: "POST", body: JSON.stringify({ name }) }),
  updatePlayer: (id: string, name: string) =>
    request<Player>(`/players/${id}`, { method: "PATCH", body: JSON.stringify({ name }) }),
  deletePlayer: (id: string) => request<void>(`/players/${id}`, { method: "DELETE" }),

  getBoards: () => request<Board[]>("/boards"),
  createBoard: (board: BoardInput) =>
    request<Board>("/boards", { method: "POST", body: JSON.stringify(board) }),
  updateBoard: (id: string, board: Partial<BoardInput>) =>
    request<Board>(`/boards/${id}`, { method: "PATCH", body: JSON.stringify(board) }),
  deleteBoard: (id: string) => request<void>(`/boards/${id}`, { method: "DELETE" }),

  getSpins: (status: "open" | "completed" | "all" = "all", playerId?: string) => {
    const query = new URLSearchParams({ status });
    if (playerId) query.set("playerId", playerId);
    return request<Spin[]>(`/spins?${query.toString()}`);
  },
  createSpin: (playerId: string, boardId: string) =>
    request<Spin>("/spins", { method: "POST", body: JSON.stringify({ playerId, boardId }) }),
  completeSpin: (id: string) =>
    request<Spin>(`/spins/${id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }),
  deleteSpin: (id: string) => request<void>(`/spins/${id}`, { method: "DELETE" })
};

export function makeSegment(overrides: Partial<SegmentInput> = {}): SegmentInput {
  return {
    text: "Nieuwe uitdaging",
    weight: 1,
    fontSize: 18,
    textColor: "#FFFFFF",
    backgroundColor: "#5B5BD6",
    ...overrides
  };
}
