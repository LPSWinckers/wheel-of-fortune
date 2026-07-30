"use client";

import { useEffect, useMemo, useState } from "react";
import { StatusMessage } from "@/components/StatusMessage";
import { api } from "@/lib/api";
import type { Player, Spin } from "@/lib/types";

function formatDate(value: string) { return new Intl.DateTimeFormat("nl-NL", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)); }

export default function HistoryPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [spins, setSpins] = useState<Spin[]>([]);
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [filter, setFilter] = useState<"all" | "open" | "completed">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [nextPlayers, nextSpins] = await Promise.all([api.getPlayers(), api.getSpins("all")]);
      setPlayers(nextPlayers);
      setSpins(nextSpins);
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Historie kon niet worden geladen."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  const visible = useMemo(() => spins.filter((spin) => (!selectedPlayerId || spin.playerId === selectedPlayerId) && (filter === "all" || spin.status === filter) && `${spin.playerNameSnapshot} ${spin.segmentTextSnapshot} ${spin.boardNameSnapshot}`.toLowerCase().includes(search.toLowerCase())), [spins, selectedPlayerId, filter, search]);
  const selectedPlayer = players.find((player) => player.id === selectedPlayerId);

  async function complete(spin: Spin) { try { const updated = await api.completeSpin(spin.id); setSpins((current) => current.map((item) => item.id === updated.id ? updated : item)); } catch (err) { setError(err instanceof Error ? err.message : "Opdracht kon niet worden voltooid."); } }
  async function remove(spin: Spin) { if (!window.confirm("Deze spin definitief uit de historie verwijderen?")) return; try { await api.deleteSpin(spin.id); setSpins((current) => current.filter((item) => item.id !== spin.id)); } catch (err) { setError(err instanceof Error ? err.message : "Spin kon niet worden verwijderd."); } }

  return <div className="page-shell"><header className="page-header compact-header"><div><p className="eyebrow"><span className="eyebrow-line" /> ARCHIEF</p><h1>De geschiedenis <em>liegt niet.</em></h1><p className="page-intro">Bekijk per persoon wat er nog moet gebeuren en wat al is gedaan.</p></div><div className="header-stat"><strong>{visible.length}</strong><span>{selectedPlayer ? selectedPlayer.name : "zichtbaar"}</span></div></header>{error && <StatusMessage message={error} error />}
    <section className="history-card card-surface"><div className="history-toolbar"><div className="history-filters"><div className="filter-tabs">{(["all", "open", "completed"] as const).map((item) => <button className={filter === item ? "active" : ""} key={item} onClick={() => setFilter(item)}>{item === "all" ? "Alles" : item === "open" ? "Te doen" : "Gedaan"}</button>)}</div><label className="person-filter"><span>Persoon</span><select value={selectedPlayerId} onChange={(event) => setSelectedPlayerId(event.target.value)}><option value="">Iedereen</option>{players.map((player) => <option value={player.id} key={player.id}>{player.name}</option>)}</select></label></div><label className="search-field"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Zoek in historie…" /></label></div>{loading ? <div className="loading-card">Historie wordt geladen…</div> : visible.length ? <div className="history-table-wrap"><table className="history-table"><thead><tr><th>Speler</th><th>Opdracht</th><th>Board</th><th>Gedraaid op</th><th>Status</th><th aria-label="Acties" /></tr></thead><tbody>{visible.map((spin) => <tr key={spin.id}><td><div className="table-person"><span className="table-avatar">{spin.playerNameSnapshot.charAt(0)}</span><strong>{spin.playerNameSnapshot}</strong></div></td><td><div className="table-task"><span style={{ backgroundColor: spin.segmentStyleSnapshot.backgroundColor }} /><span>{spin.segmentTextSnapshot}</span></div></td><td className="muted-cell">{spin.boardNameSnapshot}</td><td className="muted-cell">{formatDate(spin.spunAt)}</td><td><span className={`status-badge ${spin.status}`}>{spin.status === "open" ? "Te doen" : "Gedaan"}</span></td><td><div className="table-actions">{spin.status === "open" && <button className="text-button complete-text" onClick={() => void complete(spin)}>✓ Voltooi</button>}<button className="text-button danger-text" onClick={() => void remove(spin)}>× Verwijder</button></div></td></tr>)}</tbody></table></div> : <div className="empty-history"><span>↺</span><h3>Geen opdrachten gevonden</h3><p>Er is geen opdracht voor deze persoon en filter.</p></div>}</section>
  </div>;
}
