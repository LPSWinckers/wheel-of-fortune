"use client";

import type { Spin } from "@/lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
}

export function SpinList({ spins, onComplete, onDelete, compact = false }: {
  spins: Spin[];
  onComplete?: (spin: Spin) => void;
  onDelete?: (spin: Spin) => void;
  compact?: boolean;
}) {
  if (!spins.length) {
    return <div className="empty-card"><span className="empty-icon">✓</span><p>Geen open opdrachten. De lei is schoon.</p></div>;
  }

  return (
    <div className={`spin-list ${compact ? "compact" : ""}`}>
      {spins.map((spin) => (
        <div className="spin-item" key={spin.id}>
          <div className="spin-item-color" style={{ backgroundColor: spin.segmentStyleSnapshot.backgroundColor }} />
          <div className="spin-item-copy">
            <strong>{spin.segmentTextSnapshot}</strong>
            <span>{spin.playerNameSnapshot} · {formatDate(spin.spunAt)}</span>
          </div>
          <div className="spin-item-actions">
            {onComplete && spin.status === "open" && (
              <button className="icon-button complete-button" onClick={() => onComplete(spin)} title="Markeer als voltooid" aria-label="Markeer als voltooid">✓</button>
            )}
            {onDelete && <button className="icon-button delete-button" onClick={() => onDelete(spin)} title="Verwijder opdracht" aria-label="Verwijder opdracht">×</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
