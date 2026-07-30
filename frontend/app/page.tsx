"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { SpinList } from "@/components/SpinList";
import { StatusMessage } from "@/components/StatusMessage";
import { Wheel } from "@/components/Wheel";
import { api } from "@/lib/api";
import type { Board, Player, Spin } from "@/lib/types";

function miniWheelBackground(board: Board) {
  const total = board.segments.reduce((sum, segment) => sum + segment.weight, 0);
  let cursor = 0;
  const stops = board.segments.map((segment) => {
    const start = cursor;
    cursor += (segment.weight / total) * 360;
    return `${segment.backgroundColor} ${start}deg ${cursor}deg`;
  });
  return `conic-gradient(${stops.join(", ")})`;
}

export default function HomePage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [boards, setBoards] = useState<Board[]>([]);
  const [spins, setSpins] = useState<Spin[]>([]);
  const [boardId, setBoardId] = useState("");
  const [playerId, setPlayerId] = useState("");
  const [spinTarget, setSpinTarget] = useState<Spin | null>(null);
  const [result, setResult] = useState<Spin | null>(null);
  const [loading, setLoading] = useState(true);
  const [spinning, setSpinning] = useState(false);
  const [error, setError] = useState("");

  const board = boards.find((item) => item.id === boardId) ?? null;
  const openSpins = useMemo(() => spins.filter((spin) => spin.status === "open"), [spins]);

  async function load() {
    try {
      const [nextPlayers, nextBoards, nextSpins] = await Promise.all([
        api.getPlayers(),
        api.getBoards(),
        api.getSpins("all")
      ]);
      setPlayers(nextPlayers);
      setBoards(nextBoards);
      setSpins(nextSpins);
      setBoardId((current) => current && nextBoards.some((item) => item.id === current) ? current : "");
      setPlayerId((current) => current && nextPlayers.some((item) => item.id === current) ? current : "");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "De backend is niet bereikbaar.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  function chooseBoard(id: string) {
    setBoardId(id);
    setPlayerId("");
    setSpinTarget(null);
    setResult(null);
    setError("");
  }

  function chooseDifferentBoard() {
    setBoardId("");
    setPlayerId("");
    setSpinTarget(null);
    setResult(null);
  }

  async function spin() {
    if (!playerId || !board?.id || spinning) return;
    setError("");
    setSpinning(true);
    setResult(null);
    try {
      const created = await api.createSpin(playerId, board.id);
      setSpinTarget(created);
      // Keep the result hidden until the wheel's 4.7 second animation is done.
      window.setTimeout(() => {
        setSpinning(false);
        setSpins((current) => [created, ...current]);
        setResult(created);
      }, 4800);
    } catch (err) {
      setSpinning(false);
      setError(err instanceof Error ? err.message : "Draaien is niet gelukt.");
    }
  }

  async function complete(spin: Spin) {
    try {
      const updated = await api.completeSpin(spin.id);
      setSpins((current) => current.map((item) => item.id === updated.id ? updated : item));
      if (result?.id === updated.id) setResult(updated);
      if (spinTarget?.id === updated.id) setSpinTarget(updated);
    } catch (err) { setError(err instanceof Error ? err.message : "Kon de opdracht niet voltooien."); }
  }

  async function remove(spin: Spin) {
    if (!window.confirm("Deze spin definitief verwijderen uit de actieve lijst en historie?")) return;
    try {
      await api.deleteSpin(spin.id);
      setSpins((current) => current.filter((item) => item.id !== spin.id));
      if (result?.id === spin.id) setResult(null);
      if (spinTarget?.id === spin.id) setSpinTarget(null);
    } catch (err) { setError(err instanceof Error ? err.message : "Kon de spin niet verwijderen."); }
  }

  return (
    <div className="page-shell">
      <header className="page-header hero-header">
        <div>
          <p className="eyebrow"><span className="eyebrow-line" /> TEAM RITUALS</p>
          <h1>Wie heeft er vandaag <em>pech?</em></h1>
          <p className="page-intro">Kies een rad. Kies een teamlid. Accepteer je lot.</p>
        </div>
        <div className="header-stamp"><span>v1.0</span><small>lokale modus</small></div>
      </header>

      {error && <StatusMessage message={error} error />}
      {loading ? <div className="loading-card">De teamruimte wordt geladen…</div> : !board ? (
        <section className="board-chooser card-surface">
          <div className="board-chooser-heading">
            <div><p className="card-kicker">STAP 01</p><h2>Kies eerst je rad</h2><p className="card-description">Welk board bepaalt vandaag de regels?</p></div>
            <Link className="text-button" href="/boards">Boards beheren →</Link>
          </div>
          {boards.length ? <div className="board-choice-grid">{boards.map((item) => <button className="board-choice" key={item.id} onClick={() => chooseBoard(item.id)}><span className="choice-wheel" style={{ background: miniWheelBackground(item) }} /><span className="board-choice-copy"><strong>{item.name}</strong><small>{item.segments.length} velden · gewogen</small></span><span className="choice-arrow">→</span></button>)}</div> : <div className="empty-card"><span className="empty-icon">◈</span><p>Nog geen boards. <Link href="/boards">Maak je eerste board aan</Link>.</p></div>}
        </section>
      ) : (
        <>
          <section className="dashboard-grid">
            <div className="wheel-card card-surface">
              <div className="card-topline">
                <div><p className="card-kicker">STAP 02 · LIVE BOARD</p><h2>{board.name}</h2></div>
                <button className="back-board-button" onClick={chooseDifferentBoard}>← Ander rad</button>
              </div>
              <Wheel board={board} selectedSegmentId={spinTarget?.segmentId} selectedSpinId={spinTarget?.id} spinning={spinning} />
              <div className="spin-controls">
                <label className="select-wrap"><span>STAP 03 · Wie draait?</span><select value={playerId} onChange={(event) => { setPlayerId(event.target.value); setResult(null); }} disabled={!players.length || spinning}><option value="" disabled>Kies een teamlid</option>{players.map((item) => <option value={item.id} key={item.id}>{item.name}</option>)}</select></label>
                <div className="spin-helper">{players.length ? "De opdracht wordt meteen aan deze persoon gekoppeld." : <Link href="/players">Voeg eerst teamleden toe →</Link>}</div>
                <button className="primary-button spin-button" onClick={() => void spin()} disabled={!playerId || spinning}>
                  <span className={spinning ? "button-spark spinning-spark" : "button-spark"}>✦</span>{spinning ? "Het rad draait…" : "Draai het rad"}
                </button>
              </div>
            </div>

            <div className="tasks-card card-surface">
              <div className="card-topline"><div><p className="card-kicker">OPENSTAANDE OPDRACHTEN</p><h2>De lijst</h2></div><span className="count-badge">{openSpins.length}</span></div>
              <p className="card-description">Alles wat nog rechtgezet moet worden.</p>
              <SpinList spins={openSpins} onComplete={(spin) => void complete(spin)} onDelete={(spin) => void remove(spin)} />
            </div>
          </section>

          <section className="quote-strip"><span className="quote-mark">“</span><p>Geen schuld zonder gevolg. Geen gevolg zonder een beetje plezier.</p><span className="quote-line" /></section>
        </>
      )}

      {result && <div className="result-modal-backdrop" role="presentation"><div className="result-modal" role="dialog" aria-modal="true" aria-labelledby="result-title"><button className="modal-close" onClick={() => setResult(null)} aria-label="Sluit uitslag">×</button><div className="result-burst" style={{ backgroundColor: result.segmentStyleSnapshot.backgroundColor }}>✦</div><p className="card-kicker">DE UITSLAG IS BINNEN</p><h2 id="result-title">{result.playerNameSnapshot}, jouw opdracht is:</h2><div className="modal-result-text">{result.segmentTextSnapshot}</div><p className="modal-meta">Gedraaid op {new Intl.DateTimeFormat("nl-NL", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(result.spunAt))}</p><button className="primary-button modal-action" onClick={() => setResult(null)}>Begrepen, ik regel het</button></div></div>}
    </div>
  );
}
