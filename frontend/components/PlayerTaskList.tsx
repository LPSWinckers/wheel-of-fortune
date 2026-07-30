"use client";

import type { Spin } from "@/lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function PlayerTaskList({ spins, onComplete, onDelete }: {
  spins: Spin[];
  onComplete: (spin: Spin) => void;
  onDelete: (spin: Spin) => void;
}) {
  if (!spins.length) {
    return <div className="empty-card compact-empty"><span className="empty-icon">✓</span><p>Deze persoon heeft geen opdrachten in deze selectie.</p></div>;
  }

  return <div className="player-task-list">{spins.map((spin) => <div className="player-task-row" key={spin.id}><span className="task-color-dot" style={{ backgroundColor: spin.segmentStyleSnapshot.backgroundColor }} /><div className="player-task-copy"><strong>{spin.segmentTextSnapshot}</strong><small>{spin.boardNameSnapshot} · {formatDate(spin.spunAt)}</small></div><span className={`status-badge ${spin.status}`}>{spin.status === "open" ? "Te doen" : "Gedaan"}</span><div className="task-row-actions">{spin.status === "open" && <button className="text-button complete-text" onClick={() => onComplete(spin)}>✓ Klaar</button>}<button className="text-button danger-text" onClick={() => onDelete(spin)}>×</button></div></div>)}</div>;
}
