"use client";

import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { Board, Segment } from "@/lib/types";

type WheelProps = {
  board: Board | null;
  selectedSegmentId?: string | null;
  selectedSpinId?: string | null;
  spinning?: boolean;
};

type Point = { x: number; y: number };

function polar(cx: number, cy: number, radius: number, angle: number): Point {
  const radians = (angle * Math.PI) / 180;
  return { x: cx + radius * Math.cos(radians), y: cy + radius * Math.sin(radians) };
}

function arcPath(startAngle: number, endAngle: number): string {
  const start = polar(250, 250, 218, startAngle);
  const end = polar(250, 250, 218, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;
  return `M 250 250 L ${start.x} ${start.y} A 218 218 0 ${largeArcFlag} 1 ${end.x} ${end.y} Z`;
}

function midAngleFor(board: Board, segmentId: string): number | null {
  const total = board.segments.reduce((sum, segment) => sum + segment.weight, 0);
  let cursor = -90;
  for (const segment of board.segments) {
    const sweep = (segment.weight / total) * 360;
    if (segment.id === segmentId) return cursor + sweep / 2;
    cursor += sweep;
  }
  return null;
}

export function Wheel({ board, selectedSegmentId, selectedSpinId, spinning = false }: WheelProps) {
  const [rotation, setRotation] = useState(0);
  const [animating, setAnimating] = useState(false);
  const [hoveredSegment, setHoveredSegment] = useState<Segment | null>(null);

  useEffect(() => {
    if (!board || !selectedSegmentId) return;
    const midAngle = midAngleFor(board, selectedSegmentId);
    if (midAngle === null) return;

    setAnimating(true);
    setRotation((current) => {
      // The pointer is at -90 degrees (12 o'clock). The backend-selected
      // segment midpoint must end at that exact angle.
      const desired = -90 - midAngle;
      const currentNormalized = ((current % 360) + 360) % 360;
      const delta = ((desired - currentNormalized) + 360) % 360;
      return current + 360 * 5 + delta;
    });
    const timer = window.setTimeout(() => setAnimating(false), 4700);
    return () => window.clearTimeout(timer);
  }, [board, selectedSegmentId, selectedSpinId]);

  const slices = useMemo(() => {
    if (!board) return [];
    const total = board.segments.reduce((sum, segment) => sum + segment.weight, 0);
    let cursor = -90;
    return board.segments.map((segment) => {
      const sweep = (segment.weight / total) * 360;
      const start = cursor;
      const end = cursor + sweep;
      const mid = start + sweep / 2;
      cursor = end;
      return { segment, start, end, mid };
    });
  }, [board]);

  if (!board) {
    return <div className="wheel-empty"><span>◌</span><p>Maak eerst een board aan</p></div>;
  }

  return (
    <div className="wheel-stage" style={{ "--pointer-color": board.pointerColor } as CSSProperties}>
      <div className={`wheel-hover-readout ${hoveredSegment ? "has-value" : ""}`} aria-live="polite">
        <span>VOLLEDIGE OPDRACHT</span>
        <strong>{hoveredSegment?.text ?? "Beweeg over een veld"}</strong>
      </div>
      <div className={`wheel-pointer ${spinning || animating ? "is-active" : ""}`} />
      <div
        className={`wheel-rotor ${animating ? "is-spinning" : ""}`}
        style={{ transform: `rotate(${rotation}deg)`, backgroundColor: board.backgroundColor }}
      >
        <svg className="wheel-svg" viewBox="0 0 500 500" role="img" aria-label={board.name}>
          <circle cx="250" cy="250" r="224" fill={board.backgroundColor} className="wheel-border" />
          {slices.map(({ segment, start, end, mid }) => {
            const labelPoint = polar(250, 250, 137, mid);
            // Radial text points towards the centre of the wheel. The full,
            // normally oriented version is shown in the readout on hover.
            const labelRotation = mid;
            return (
              <g
                key={segment.id}
                className="wheel-segment-group"
                onMouseEnter={() => setHoveredSegment(segment)}
                onMouseLeave={() => setHoveredSegment(null)}
              >
                <path d={arcPath(start, end)} fill={segment.backgroundColor} className="wheel-slice" />
                <text
                  x={labelPoint.x}
                  y={labelPoint.y}
                  fill={segment.textColor}
                  fontSize={Math.max(10, Math.round(segment.fontSize * 0.72))}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${labelRotation} ${labelPoint.x} ${labelPoint.y})`}
                  className="wheel-label"
                >
                  {segment.text.length > 28 ? `${segment.text.slice(0, 26)}…` : segment.text}
                </text>
              </g>
            );
          })}
          <circle cx="250" cy="250" r="32" fill={board.backgroundColor} className="wheel-hub" />
          <circle cx="250" cy="250" r="11" fill={board.pointerColor} />
        </svg>
      </div>
    </div>
  );
}
