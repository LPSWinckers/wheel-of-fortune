"use client";

import { useEffect, useState } from "react";
import { StatusMessage } from "@/components/StatusMessage";
import { api, makeSegment } from "@/lib/api";
import type { Board, BoardInput, SegmentInput } from "@/lib/types";

const DEFAULT_COLORS = ["#5B5BD6", "#D45D79", "#287C7A", "#D68B42", "#3D83C6", "#9B5CC4"];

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

function percentageFor(segments: SegmentInput[], index: number) {
  const total = segments.reduce((sum, segment) => sum + segment.weight, 0);
  return total ? Number(((segments[index].weight / total) * 100).toFixed(1)) : 0;
}

function updateSegmentPercentage(current: BoardInput, index: number, rawValue: number): BoardInput {
  const minimum = 0.1;
  const maximum = Math.max(minimum, 100 - (current.segments.length - 1) * minimum);
  const percentage = Math.max(minimum, Math.min(maximum, Number.isFinite(rawValue) ? rawValue : minimum));
  const otherSegments = current.segments.filter((_, itemIndex) => itemIndex !== index);
  const otherWeightTotal = otherSegments.reduce((sum, segment) => sum + segment.weight, 0);
  const remaining = 100 - percentage;
  const distributable = Math.max(0, remaining - minimum * otherSegments.length);

  return {
    ...current,
    segments: current.segments.map((segment, itemIndex) => {
      if (itemIndex === index) return { ...segment, weight: Number(percentage.toFixed(2)) };
      const relativeWeight = otherWeightTotal ? segment.weight / otherWeightTotal : 1 / otherSegments.length;
      return { ...segment, weight: Number((minimum + distributable * relativeWeight).toFixed(2)) };
    })
  };
}

const emptyBoard = (): BoardInput => ({
  name: "Nieuw teamboard",
  backgroundColor: "#16182A",
  pointerColor: "#FFB84D",
  segments: [makeSegment({ backgroundColor: DEFAULT_COLORS[0] }), makeSegment({ text: "Nieuwe uitdaging 2", backgroundColor: DEFAULT_COLORS[1] })]
});

function draftFromBoard(board: Board): BoardInput {
  return {
    name: board.name,
    backgroundColor: board.backgroundColor,
    pointerColor: board.pointerColor,
    segments: board.segments.map(({ id, ...segment }) => ({ id, ...segment }))
  };
}

export default function BoardsPage() {
  const [boards, setBoards] = useState<Board[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<BoardInput>(emptyBoard);
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    try {
      const nextBoards = await api.getBoards();
      setBoards(nextBoards);
      if (nextBoards.length && !selectedId) {
        setSelectedId(nextBoards[0].id);
        setDraft(draftFromBoard(nextBoards[0]));
      }
      setError("");
    } catch (err) { setError(err instanceof Error ? err.message : "Boards konden niet worden geladen."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    void load();
    // Board data is intentionally loaded once when this editor opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function selectBoard(board: Board) {
    setSelectedId(board.id);
    setDraft(draftFromBoard(board));
    setIsNew(false);
    setMessage("");
  }

  function startNew() {
    setSelectedId(null);
    setDraft(emptyBoard());
    setIsNew(true);
    setMessage("");
  }

  function updateSegment(index: number, patch: Partial<SegmentInput>) {
    setDraft((current) => ({ ...current, segments: current.segments.map((segment, itemIndex) => itemIndex === index ? { ...segment, ...patch } : segment) }));
  }

  function addSegment() {
    setDraft((current) => ({ ...current, segments: [...current.segments, makeSegment({ backgroundColor: DEFAULT_COLORS[current.segments.length % DEFAULT_COLORS.length], text: `Nieuwe uitdaging ${current.segments.length + 1}` })] }));
  }

  function removeSegment(index: number) {
    if (draft.segments.length <= 2) return;
    setDraft((current) => ({ ...current, segments: current.segments.filter((_, itemIndex) => itemIndex !== index) }));
  }

  function moveSegment(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= draft.segments.length) return;
    setDraft((current) => {
      const segments = [...current.segments];
      [segments[index], segments[target]] = [segments[target], segments[index]];
      return { ...current, segments };
    });
  }

  async function save() {
    setError("");
    if (!draft.name.trim() || draft.segments.some((segment) => !segment.text.trim())) {
      setError("Geef het board en elk segment een naam.");
      return;
    }
    setSaving(true);
    try {
      const saved = isNew || !selectedId ? await api.createBoard(draft) : await api.updateBoard(selectedId, draft);
      setBoards((current) => isNew || !selectedId ? [...current, saved] : current.map((board) => board.id === saved.id ? saved : board));
      setSelectedId(saved.id);
      setDraft(draftFromBoard(saved));
      setIsNew(false);
      setMessage("Board opgeslagen.");
    } catch (err) { setError(err instanceof Error ? err.message : "Board kon niet worden opgeslagen."); }
    finally { setSaving(false); }
  }

  async function remove() {
    if (!selectedId || !window.confirm("Dit board definitief verwijderen? Historische spins blijven bestaan.")) return;
    try {
      await api.deleteBoard(selectedId);
      const remaining = boards.filter((board) => board.id !== selectedId);
      setBoards(remaining);
      if (remaining[0]) selectBoard(remaining[0]);
      else startNew();
      setMessage("Board verwijderd.");
    } catch (err) { setError(err instanceof Error ? err.message : "Board kon niet worden verwijderd."); }
  }

  return (
    <div className="page-shell">
      <header className="page-header compact-header"><div><p className="eyebrow"><span className="eyebrow-line" /> CONFIGURATIE</p><h1>Maak het rad <em>eigen.</em></h1><p className="page-intro">Geef iedere afspraak een plek op het wiel.</p></div><button className="primary-button" onClick={startNew}>+ Nieuw board</button></header>
      {error && <StatusMessage message={error} error />}{message && <StatusMessage message={message} />}
      {loading ? <div className="loading-card">Boards worden geladen…</div> : (
        <div className="boards-layout">
          <aside className="board-list-panel card-surface"><div className="panel-heading"><div><p className="card-kicker">JOUW BOARDS</p><h2>Ontwerpen</h2></div><span className="count-badge">{boards.length}</span></div><div className="board-list">{boards.map((board) => <button className={`board-list-item ${selectedId === board.id && !isNew ? "active" : ""}`} key={board.id} onClick={() => selectBoard(board)}><span className="mini-wheel" style={{ background: miniWheelBackground(board) }} /><span><strong>{board.name}</strong><small>{board.segments.length} segmenten</small></span><span className="chevron">›</span></button>)}</div>{!boards.length && <p className="muted-copy">Nog geen boards. Maak er hierboven één aan.</p>}</aside>
          <section className="editor-panel card-surface"><div className="editor-header"><div><p className="card-kicker">{isNew ? "NIEUW BOARD" : "BOARD EDITOR"}</p><h2>{draft.name || "Naamloos board"}</h2></div>{!isNew && selectedId && <button className="text-button danger-text" onClick={() => void remove()}>Verwijder board</button>}</div>
            <div className="editor-form"><label className="field-label">Boardnaam<input value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} placeholder="Bijv. Vrijdagmiddagrad" /></label><div className="color-fields"><label className="field-label">Achtergrond<span className="color-input"><input type="color" value={draft.backgroundColor} onChange={(event) => setDraft((current) => ({ ...current, backgroundColor: event.target.value }))} /><code>{draft.backgroundColor}</code></span></label><label className="field-label">Wijzerkleur<span className="color-input"><input type="color" value={draft.pointerColor} onChange={(event) => setDraft((current) => ({ ...current, pointerColor: event.target.value }))} /><code>{draft.pointerColor}</code></span></label></div></div>
            <div className="segments-header"><div><p className="card-kicker">WIELVELDEN</p><h3>De uitdagingen</h3></div><button className="secondary-button" onClick={addSegment}>+ Segment toevoegen</button></div>
            <div className="segment-editor-list">{draft.segments.map((segment, index) => <div className="segment-editor" key={segment.id ?? index}><div className="segment-number" style={{ backgroundColor: segment.backgroundColor }}>{String(index + 1).padStart(2, "0")}</div><div className="segment-main-fields"><label className="field-label">Tekst<input value={segment.text} onChange={(event) => updateSegment(index, { text: event.target.value })} /></label><div className="segment-settings"><label className="field-label small-field">Kansgewicht<input type="number" min={0.1} max={100} step={0.1} value={segment.weight} onChange={(event) => updateSegment(index, { weight: Math.max(0.1, Math.min(100, Number(event.target.value) || 0.1)) })} /></label><label className="field-label small-field">Kanspercentage<input type="number" min={0.1} max={Math.max(0.1, 100 - (draft.segments.length - 1) * 0.1)} step={0.1} value={percentageFor(draft.segments, index)} onChange={(event) => setDraft((current) => updateSegmentPercentage(current, index, Number(event.target.value)))} /></label><label className="field-label small-field">Tekstgrootte<input type="number" min={12} max={48} value={segment.fontSize} onChange={(event) => updateSegment(index, { fontSize: Math.max(12, Math.min(48, Number(event.target.value) || 12)) })} /></label><label className="field-label color-field-label">Kleur<input type="color" value={segment.backgroundColor} onChange={(event) => updateSegment(index, { backgroundColor: event.target.value })} /></label><label className="field-label color-field-label">Tekst<input type="color" value={segment.textColor} onChange={(event) => updateSegment(index, { textColor: event.target.value })} /></label></div></div><div className="segment-actions"><button className="tiny-button" onClick={() => moveSegment(index, -1)} disabled={index === 0} aria-label="Omhoog">↑</button><button className="tiny-button" onClick={() => moveSegment(index, 1)} disabled={index === draft.segments.length - 1} aria-label="Omlaag">↓</button><button className="tiny-button remove-segment" onClick={() => removeSegment(index)} disabled={draft.segments.length <= 2} aria-label="Verwijder segment">×</button></div></div>)}</div>
            <div className="editor-footer"><span className="muted-copy">{draft.segments.length} segmenten · gewicht en percentage bepalen samen de kans</span><button className="primary-button" onClick={() => void save()} disabled={saving}>{saving ? "Opslaan…" : "Board opslaan"}</button></div>
          </section>
        </div>
      )}
    </div>
  );
}
