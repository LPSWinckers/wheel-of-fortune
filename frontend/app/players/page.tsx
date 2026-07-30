"use client";

import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { PlayerTaskList } from "@/components/PlayerTaskList";
import { StatusMessage } from "@/components/StatusMessage";
import { api } from "@/lib/api";
import type { Player, Spin } from "@/lib/types";

export default function PlayersPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [spins, setSpins] = useState<Spin[]>([]);
  const [name, setName] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState("");
  const [taskFilter, setTaskFilter] = useState<"all" | "open" | "completed">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  const selectedPlayer = players.find((player) => player.id === selectedPlayerId) ?? null;
  const selectedTasks = useMemo(() => spins.filter((spin) => spin.playerId === selectedPlayerId && (taskFilter === "all" || spin.status === taskFilter)), [spins, selectedPlayerId, taskFilter]);

  async function load() {
    try {
      const [nextPlayers, nextSpins] = await Promise.all([api.getPlayers(), api.getSpins("all")]);
      setPlayers(nextPlayers);
      setSpins(nextSpins);
      setSelectedPlayerId((current) => current && nextPlayers.some((player) => player.id === current) ? current : nextPlayers[0]?.id ?? "");
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Teamleden konden niet worden geladen."); }
    finally { setLoading(false); }
  }
  useEffect(() => { void load(); }, []);

  async function addPlayer(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    try {
      const player = await api.createPlayer(name.trim());
      setPlayers((current) => [...current, player]);
      setSelectedPlayerId(player.id);
      setName("");
      setMessage("Teamlid toegevoegd.");
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Teamlid kon niet worden toegevoegd."); }
  }

  async function savePlayer(player: Player) {
    if (!editingName.trim()) return;
    try {
      const updated = await api.updatePlayer(player.id, editingName.trim());
      setPlayers((current) => current.map((item) => item.id === player.id ? updated : item));
      setEditingId(null);
      setMessage("Naam opgeslagen.");
    } catch (err) { setError(err instanceof Error ? err.message : "Naam kon niet worden opgeslagen."); }
  }

  async function removePlayer(player: Player) {
    if (!window.confirm(`${player.name} definitief verwijderen? Historische spins blijven bestaan.`)) return;
    try {
      await api.deletePlayer(player.id);
      const remaining = players.filter((item) => item.id !== player.id);
      setPlayers(remaining);
      if (selectedPlayerId === player.id) setSelectedPlayerId(remaining[0]?.id ?? "");
      setMessage("Teamlid verwijderd.");
    } catch (err) { setError(err instanceof Error ? err.message : "Teamlid kon niet worden verwijderd."); }
  }

  async function completeSpin(spin: Spin) {
    try {
      const updated = await api.completeSpin(spin.id);
      setSpins((current) => current.map((item) => item.id === updated.id ? updated : item));
    } catch (err) { setError(err instanceof Error ? err.message : "Opdracht kon niet worden voltooid."); }
  }

  async function deleteSpin(spin: Spin) {
    if (!window.confirm("Deze opdracht definitief uit de historie verwijderen?")) return;
    try {
      await api.deleteSpin(spin.id);
      setSpins((current) => current.filter((item) => item.id !== spin.id));
    } catch (err) { setError(err instanceof Error ? err.message : "Opdracht kon niet worden verwijderd."); }
  }

  return <div className="page-shell"><header className="page-header compact-header"><div><p className="eyebrow"><span className="eyebrow-line" /> TEAM</p><h1>Wie zit er <em>aan tafel?</em></h1><p className="page-intro">Kies één teamlid om alle open en afgeronde opdrachten te zien.</p></div><div className="header-stat"><strong>{players.length}</strong><span>teamleden</span></div></header>
    {error && <StatusMessage message={error} error />}{message && <StatusMessage message={message} />}
    {loading ? <div className="loading-card">Teamleden worden geladen…</div> : <>
      <div className="players-layout"><section className="add-player-card card-surface"><p className="card-kicker">NIEUW TEAMLID</p><h2>Voeg iemand toe</h2><p className="card-description">Iedereen die mee kan draaien, hoort hier.</p><form onSubmit={addPlayer} className="add-player-form"><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Naam van het teamlid" aria-label="Naam van het teamlid" /><button className="primary-button" type="submit">Toevoegen <span>→</span></button></form><div className="tip-box"><span>✦</span><p>Tip: selecteer rechts een teamlid om zijn of haar volledige opdrachtenlijst te bekijken.</p></div></section><section className="players-list-card card-surface"><div className="panel-heading"><div><p className="card-kicker">TEAMLEDEN</p><h2>Kies een persoon</h2></div><span className="count-badge">{players.length}</span></div><div className="players-list">{players.map((player, index) => <div className={`player-row ${selectedPlayerId === player.id ? "selected" : ""}`} key={player.id} onClick={() => setSelectedPlayerId(player.id)}><div className="avatar" style={{ background: `hsl(${(index * 67 + 220) % 360} 55% 48%)` }}>{player.name.charAt(0).toUpperCase()}</div>{editingId === player.id ? <div className="inline-edit"><input autoFocus value={editingName} onChange={(event) => setEditingName(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void savePlayer(player); if (event.key === "Escape") setEditingId(null); }} /><button className="text-button" onClick={() => void savePlayer(player)}>Opslaan</button></div> : <><div className="player-copy"><strong>{player.name}</strong><small>{selectedPlayerId === player.id ? "geselecteerd · bekijk opdrachten hieronder" : "beschikbaar voor het rad"}</small></div><div className="row-actions"><button className="text-button" onClick={() => { setEditingId(player.id); setEditingName(player.name); }}>Bewerk</button><button className="text-button danger-text" onClick={() => void removePlayer(player)}>Verwijder</button></div></>}</div>)}</div>{!players.length && <div className="empty-card"><span className="empty-icon">♧</span><p>Voeg je eerste teamlid toe.</p></div>}</section></div>
      {selectedPlayer && <section className="player-tasks-card card-surface"><div className="player-tasks-header"><div><p className="card-kicker">OPDRACHTEN VAN {selectedPlayer.name.toUpperCase()}</p><h2>Wat staat er nog open?</h2></div><div className="filter-tabs">{(["all", "open", "completed"] as const).map((item) => <button className={taskFilter === item ? "active" : ""} key={item} onClick={() => setTaskFilter(item)}>{item === "all" ? "Alles" : item === "open" ? "Te doen" : "Gedaan"}</button>)}</div></div><PlayerTaskList spins={selectedTasks} onComplete={(spin) => void completeSpin(spin)} onDelete={(spin) => void deleteSpin(spin)} /></section>}
    </>}
  </div>;
}
