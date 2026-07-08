"use client";

import { useEffect, useRef, useState } from "react";
import { Job, AgentDefinition, CompanyId } from "@/types";
import { COMPANIES } from "@/lib/agents";
import { useAgentsContext } from "./AgentsProvider";
import PixelCharacter, { CharState } from "./PixelCharacter";

// 5 desks per row, evenly spaced within the company work area; additional
// agents beyond 5 wrap onto further rows within the same company section.
const X_POSITIONS = [10, 140, 270, 400, 530];
const SECTION_BASE_HEIGHT = 205; // fits exactly one row of desks
const DESK_ROW_HEIGHT = 150; // extra height needed per additional row
const COMPANY_AREA_WIDTH = 690;
const REST_AREA_WIDTH = 690;
const OFFICE_WIDTH = COMPANY_AREA_WIDTH + REST_AREA_WIDTH;
// Extra headroom reserved above the very first company section for the
// supply-closet decor (bookshelves + boxes) seen along the office's top wall.
const DECOR_HEIGHT = 46;

const COLOR_ACCENT: Record<string, string> = {
  blue: "#3B82F6",
  purple: "#A855F7",
  green: "#22C55E",
  orange: "#F97316",
  pink: "#EC4899",
  gold: "#F59E0B",
};

function accentFor(agent: AgentDefinition): string {
  return COLOR_ACCENT[agent.color] ?? "#94a3b8";
}

function rowsForCount(count: number): number {
  return Math.max(1, Math.ceil(count / X_POSITIONS.length));
}

function sectionHeightFor(count: number): number {
  return SECTION_BASE_HEIGHT + (rowsForCount(count) - 1) * DESK_ROW_HEIGHT;
}

// Deterministic per-agent stagger so idle characters don't all bob in lockstep.
function idleDelay(companyId: CompanyId, agentRole: string): string {
  const seed = `${companyId}-${agentRole}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  return `-${(hash % 28) / 10}s`;
}

// Deterministic per-agent seed so resting agents wander at different speeds/paces.
function roamSeed(companyId: CompanyId, agentRole: string): number {
  const seed = `${companyId}-${agentRole}-roam`;
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  return hash;
}

function agentState(jobs: Job[], companyId: CompanyId, agentRole: string): CharState {
  const relevant = jobs.filter((j) => j.companyId === companyId && j.agentRole === agentRole);
  if (relevant.some((j) => j.status === "running")) return "typing";
  if (relevant.some((j) => j.status === "queued")) return "idle";
  return "walking";
}

// Every agent without active/queued work heads to the break room — except
// executive department agents (e.g. Sirikorn), who stay at their desk.
function getRestingAgents(jobs: Job[], agents: AgentDefinition[]): AgentDefinition[] {
  return agents.filter((a) => a.department !== "executive" && agentState(jobs, a.companyId, a.role) === "walking");
}

function Monitor({ active, accentColor }: { active: boolean; accentColor: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div
        style={{
          width: 36,
          height: 26,
          background: active ? "#0f172a" : "#1e293b",
          border: `2px solid ${active ? accentColor : "#334155"}`,
          borderRadius: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          overflow: "hidden",
        }}>
        {active && (
          <>
            <div
              style={{
                position: "absolute",
                top: 4,
                left: 4,
                right: 4,
                height: 2,
                background: accentColor,
                opacity: 0.6,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 9,
                left: 4,
                right: 6,
                height: 2,
                background: accentColor,
                opacity: 0.4,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 14,
                left: 4,
                right: 8,
                height: 2,
                background: accentColor,
                opacity: 0.3,
              }}
            />
          </>
        )}
      </div>
      <div style={{ width: 4, height: 4, background: "#334155" }} />
      <div style={{ width: 14, height: 3, background: "#334155" }} />
    </div>
  );
}

function StatusBadge({ state, accentColor, away }: { state: CharState; accentColor: string; away?: boolean }) {
  const color = away ? "#6B7280" : state === "typing" ? accentColor : state === "idle" ? "#FBBF24" : "#6B7280";
  const label = away ? "resting" : state === "typing" ? "working" : state === "idle" ? "queued" : "idle";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
      <div
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: color,
          boxShadow: state === "typing" ? `0 0 6px ${color}` : "none",
        }}
        className={state === "typing" ? "pulse-dot" : ""}
      />
      <span style={{ fontSize: 10, color, fontFamily: "monospace", letterSpacing: "0.05em" }}>{label}</span>
    </div>
  );
}

function DeskStation({
  agent,
  jobs,
  x,
  y,
  resting,
}: {
  agent: AgentDefinition;
  jobs: Job[];
  x: number;
  y: number;
  resting: boolean;
}) {
  const state = agentState(jobs, agent.companyId, agent.role);
  const accent = accentFor(agent);
  const active = state === "typing";

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 0,
        opacity: resting ? 0.45 : 1,
      }}>
      {/* Character — seated, overlapping the chair below */}
      <div style={{ marginBottom: -6, height: 13 * 4, position: "relative", zIndex: 1 }}>
        {!resting && (
          <PixelCharacter
            agentRole={agent.role}
            companyId={agent.companyId}
            state={state}
            className={state === "typing" ? "char-typing" : "char-idle"}
            style={state === "typing" ? undefined : { animationDelay: idleDelay(agent.companyId, agent.role) }}
          />
        )}
      </div>

      {/* Chair back */}
      <div
        style={{
          width: 44,
          height: 6,
          background: "#334155",
          borderRadius: "3px 3px 0 0",
          border: "1px solid #475569",
        }}
      />
      {/* Chair seat */}
      <div style={{ width: 44, height: 6, background: "#1e293b", border: "1px solid #475569" }} />

      {/* Desk surface */}
      <div
        style={{
          width: 100,
          height: 12,
          background: "#292524",
          border: `1px solid ${active ? accent + "88" : "#44403c"}`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          boxShadow: active ? `0 0 8px ${accent}33` : "none",
        }}>
        <div style={{ width: 28, height: 6, background: "#1c1917", borderRadius: 1 }} />
        <div style={{ width: 6, height: 6, background: "#1c1917", borderRadius: 1 }} />
      </div>

      {/* Desk front */}
      <div style={{ width: 100, height: 8, background: "#1c1917", border: "1px solid #292524", borderTop: "none" }} />

      {/* Monitor (overlaid on desk) */}
      <div style={{ position: "absolute", top: 52, left: "50%", transform: "translateX(-50%)" }}>
        <Monitor active={active} accentColor={accent} />
      </div>

      {/* Label */}
      <div style={{ marginTop: 6, textAlign: "center" }}>
        <div style={{ fontSize: 11, color: "#e2e8f0", fontFamily: "monospace", fontWeight: 600 }}>
          {agent.icon} {agent.name}
        </div>
        <div style={{ marginTop: 3 }}>
          <StatusBadge state={state} accentColor={accent} away={resting} />
        </div>
      </div>
    </div>
  );
}

function Plant() {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 1 }}>
        <div style={{ width: 6, height: 14, background: "#16A34A", borderRadius: "60% 10% 60% 10%" }} />
        <div style={{ width: 6, height: 18, background: "#22C55E", borderRadius: "10% 60% 10% 60%" }} />
        <div style={{ width: 6, height: 14, background: "#16A34A", borderRadius: "60% 10% 60% 10%" }} />
      </div>
      <div
        style={{
          width: 20,
          height: 12,
          background: "#92400e",
          borderRadius: "2px 2px 6px 6px",
          border: "1px solid #451a03",
        }}
      />
    </div>
  );
}

// Shared pixel-grid SVG helper for the chunkier, sprite-like furniture below
// (matches the 4px-per-cell grid PixelCharacter uses for its sprites).
const FP = 4;
function FR({ x, y, w, h, c, rx }: { x: number; y: number; w: number; h: number; c: string; rx?: number }) {
  return <rect x={x * FP} y={y * FP} width={w * FP} height={h * FP} fill={c} rx={rx} />;
}

const BOOK_COLORS = ["#dc2626", "#f59e0b", "#22c55e", "#3b82f6", "#a855f7", "#ec4899", "#14b8a6", "#eab308"];

function Bookshelf() {
  return (
    <svg width={10 * FP} height={9 * FP} style={{ imageRendering: "pixelated" }}>
      <FR x={0} y={0} w={10} h={9} c="#3f2616" />
      <FR x={0} y={0} w={10} h={1} c="#2c1810" />
      <FR x={0} y={0} w={1} h={9} c="#2c1810" />
      <FR x={9} y={0} w={1} h={9} c="#2c1810" />
      <FR x={0} y={3} w={10} h={1} c="#2c1810" />
      <FR x={0} y={6} w={10} h={1} c="#2c1810" />
      {[1, 4, 7].map((rowY, ri) =>
        Array.from({ length: 8 }).map((_, i) => (
          <FR key={`${rowY}-${i}`} x={1 + i} y={rowY} w={1} h={2} c={BOOK_COLORS[(ri * 3 + i) % BOOK_COLORS.length]} />
        )),
      )}
    </svg>
  );
}

function WaterCooler() {
  return (
    <svg width={5 * FP} height={11 * FP} style={{ imageRendering: "pixelated" }}>
      <FR x={1} y={0} w={3} h={4} c="#38bdf8" rx={2} />
      <FR x={2} y={0} w={1} h={1} c="#0ea5e9" />
      <FR x={0} y={4} w={5} h={6} c="#e2e8f0" />
      <FR x={0} y={4} w={5} h={1} c="#cbd5e1" />
      <FR x={0} y={6} w={1} h={1} c="#0f172a" />
      <FR x={0} y={10} w={5} h={1} c="#94a3b8" />
    </svg>
  );
}

function WallClock() {
  return (
    <div
      style={{
        position: "relative",
        width: 22,
        height: 22,
        borderRadius: "50%",
        background: "#f8fafc",
        border: "2px solid #1e293b",
        flexShrink: 0,
      }}>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 1.5,
          height: 7,
          background: "#1e293b",
          transformOrigin: "bottom",
          transform: "translate(-50%, -100%) rotate(20deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 1.5,
          height: 5,
          background: "#1e293b",
          transformOrigin: "bottom",
          transform: "translate(-50%, -100%) rotate(120deg)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 3,
          height: 3,
          borderRadius: "50%",
          background: "#1e293b",
          transform: "translate(-50%, -50%)",
        }}
      />
    </div>
  );
}

function CardboardBoxes() {
  return (
    <svg width={9 * FP} height={7 * FP} style={{ imageRendering: "pixelated" }}>
      <FR x={3} y={0} w={5} h={4} c="#b07d4f" />
      <FR x={3} y={0} w={5} h={1} c="#8a5a32" />
      <FR x={5} y={0} w={1} h={4} c="#8a5a32" />
      <FR x={0} y={3} w={6} h={4} c="#c89361" />
      <FR x={0} y={3} w={6} h={1} c="#8a5a32" />
      <FR x={2} y={3} w={2} h={4} c="#a06a3c" />
    </svg>
  );
}

function Painting() {
  return (
    <svg width={12 * FP} height={9 * FP} style={{ imageRendering: "pixelated" }}>
      <FR x={0} y={0} w={12} h={9} c="#8a5a32" />
      <FR x={1} y={1} w={10} h={7} c="#bfe3f0" />
      <FR x={1} y={5} w={10} h={3} c="#7fb05a" />
      <FR x={8} y={1} w={2} h={2} c="#fde047" rx={2} />
    </svg>
  );
}

// Round meeting table flanked by two armchairs; up to two resting agents sit
// here facing each other instead of roaming the corridor.
function MeetingNook({ seated }: { seated: AgentDefinition[] }) {
  const left = seated[0];
  const right = seated[1];
  return (
    <div style={{ position: "relative", width: 150, height: 90, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: 56,
        }}>
        {left && (
          <div style={{ marginBottom: -6, transform: "scaleX(-1)" }}>
            <PixelCharacter
              agentRole={left.role}
              companyId={left.companyId}
              state="idle"
              className="char-idle"
              style={{ animationDelay: idleDelay(left.companyId, left.role) }}
            />
          </div>
        )}
        <div style={{ width: 30, height: 16, background: "#7c2d3a", border: "1px solid #4c1d24", borderRadius: "4px 4px 0 0" }} />
        {left && (
          <span style={{ fontSize: 8, color: "#94a3b8", fontFamily: "monospace", marginTop: 2, whiteSpace: "nowrap" }}>
            {left.icon} {left.name}
          </span>
        )}
      </div>

      <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ width: 56, height: 30, background: "#8a5a32", border: "1px solid #5b3a1f", borderRadius: "50%" }} />
        <div style={{ width: 10, height: 14, background: "#5b3a1f" }} />
      </div>

      <div
        style={{
          position: "absolute",
          right: 0,
          top: "50%",
          transform: "translateY(-50%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          width: 56,
        }}>
        {right && (
          <div style={{ marginBottom: -6 }}>
            <PixelCharacter
              agentRole={right.role}
              companyId={right.companyId}
              state="idle"
              className="char-idle"
              style={{ animationDelay: idleDelay(right.companyId, right.role) }}
            />
          </div>
        )}
        <div style={{ width: 30, height: 16, background: "#7c2d3a", border: "1px solid #4c1d24", borderRadius: "4px 4px 0 0" }} />
        {right && (
          <span style={{ fontSize: 8, color: "#94a3b8", fontFamily: "monospace", marginTop: 2, whiteSpace: "nowrap" }}>
            {right.icon} {right.name}
          </span>
        )}
      </div>
    </div>
  );
}

// Three-seat couch alongside the meeting table — gives the lounge more
// capacity than just the two table chairs.
function CouchNook({ seated }: { seated: AgentDefinition[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-end" }}>
        {[0, 1, 2].map((i) => {
          const agent = seated[i];
          return (
            <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 30 }}>
              <div style={{ marginBottom: -6, height: 13 * 4, position: "relative" }}>
                {agent && (
                  <PixelCharacter
                    agentRole={agent.role}
                    companyId={agent.companyId}
                    state="idle"
                    className="char-idle"
                    style={{ animationDelay: idleDelay(agent.companyId, agent.role) }}
                  />
                )}
              </div>
              <div
                style={{
                  width: 28,
                  height: 14,
                  background: "#0d9488",
                  border: "1px solid #115e59",
                  borderRadius: i === 0 ? "4px 0 0 0" : i === 2 ? "0 4px 0 0" : 0,
                }}
              />
            </div>
          );
        })}
      </div>
      <div style={{ width: 88, height: 8, background: "#134e4a", border: "1px solid #115e59" }} />
      <div style={{ marginTop: 4, display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center", maxWidth: 100 }}>
        {seated.map((a) => (
          <span key={`${a.companyId}-${a.role}`} style={{ fontSize: 8, color: "#94a3b8", fontFamily: "monospace", whiteSpace: "nowrap" }}>
            {a.icon} {a.name}
          </span>
        ))}
      </div>
    </div>
  );
}

function VendingMachine() {
  return (
    <div
      style={{
        width: 40,
        height: 56,
        background: "#1e293b",
        border: "2px solid #334155",
        borderRadius: 3,
        position: "relative",
        overflow: "hidden",
        flexShrink: 0,
      }}>
      <div
        style={{
          position: "absolute",
          top: 4,
          left: 4,
          right: 4,
          height: 34,
          background: "#0f172a",
          border: "1px solid #334155",
        }}>
        <div
          style={{ width: 8, height: 8, background: "#F59E0B", margin: "4px auto", borderRadius: 1, opacity: 0.8 }}
        />
        <div style={{ width: 8, height: 8, background: "#3B82F6", margin: "0 auto", borderRadius: 1, opacity: 0.8 }} />
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 4,
          left: 4,
          right: 4,
          height: 12,
          background: "#334155",
          borderRadius: 1,
        }}
      />
    </div>
  );
}

// Walks an agent to a new random point inside `boundsRef` every so often,
// pausing briefly between strides so the whole rest area gets used instead
// of a fixed spot.
function useRoamWalk(boundsRef: React.RefObject<HTMLDivElement | null>, seed: number) {
  const [walk, setWalk] = useState({ x: 24, y: 24, duration: 1, facingLeft: false });
  const posRef = useRef({ x: 24, y: 24 });

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const speed = 16 + (seed % 14); // px/s, deterministic per agent
    const pauseMs = 400 + (seed % 9) * 150;

    function step() {
      if (cancelled) return;
      const el = boundsRef.current;
      const width = el?.clientWidth ?? 0;
      const height = el?.clientHeight ?? 0;
      if (width < 40 || height < 40) {
        timeoutId = setTimeout(step, 300);
        return;
      }
      const margin = 24;
      const nx = margin + Math.random() * Math.max(1, width - margin * 2);
      const ny = margin + Math.random() * Math.max(1, height - margin * 2);
      const prev = posRef.current;
      const distance = Math.hypot(nx - prev.x, ny - prev.y);
      const duration = Math.min(6, Math.max(0.8, distance / speed));
      const facingLeft = nx < prev.x;
      posRef.current = { x: nx, y: ny };
      setWalk({ x: nx, y: ny, duration, facingLeft });
      timeoutId = setTimeout(step, duration * 1000 + pauseMs);
    }

    timeoutId = setTimeout(step, (seed % 20) * 50);
    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [boundsRef, seed]);

  return walk;
}

// Total lounge seats: 2 at the meeting table + 3 on the couch.
const LOUNGE_CAPACITY = 5;
// The break corridor is just a quick vending-machine stop — only a handful
// of agents linger there at once. Most resting agents spend their break in
// the lounge instead (seated, or wandering its open floor).
const CORRIDOR_CAPACITY = 3;

// Splits resting agents across the lounge (seated + roaming the open floor)
// and the break corridor, re-rolling who's where every so often so the
// office feels lived-in rather than static. Capacities are randomized per
// page load too, so the rooms aren't always the same headcount.
function useRoomOccupancy(resting: AgentDefinition[]) {
  const [seatCapacity] = useState(() => 1 + Math.floor(Math.random() * LOUNGE_CAPACITY));
  const [corridorCapacity] = useState(() => Math.floor(Math.random() * (CORRIDOR_CAPACITY + 1)));
  const [keys, setKeys] = useState<{ seated: string[]; corridor: string[] }>({ seated: [], corridor: [] });
  const restingRef = useRef(resting);
  restingRef.current = resting;

  useEffect(() => {
    function reroll() {
      const pool = [...restingRef.current];
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const seated = pool.slice(0, seatCapacity).map((a) => `${a.companyId}-${a.role}`);
      const corridor = pool.slice(seatCapacity, seatCapacity + corridorCapacity).map((a) => `${a.companyId}-${a.role}`);
      setKeys({ seated, corridor });
    }
    reroll();
    const id = setInterval(reroll, 25000 + Math.random() * 15000);
    return () => clearInterval(id);
    // Re-roll immediately when the headcount changes (e.g. agents/jobs finish
    // loading after mount, or someone starts/stops resting) — not just on
    // the periodic timer.
  }, [seatCapacity, corridorCapacity, resting.length]);

  const seated = resting.filter((a) => keys.seated.includes(`${a.companyId}-${a.role}`));
  const corridorRoaming = resting.filter((a) => keys.corridor.includes(`${a.companyId}-${a.role}`));
  const loungeRoaming = resting.filter(
    (a) => !keys.seated.includes(`${a.companyId}-${a.role}`) && !keys.corridor.includes(`${a.companyId}-${a.role}`),
  );
  return { seated, loungeRoaming, corridorRoaming };
}

function LoungeSpot({
  agent,
  boundsRef,
}: {
  agent: AgentDefinition;
  boundsRef: React.RefObject<HTMLDivElement | null>;
}) {
  const company = COMPANIES.find((c) => c.id === agent.companyId)!;
  const seed = roamSeed(agent.companyId, agent.role);
  const { x, y, duration, facingLeft } = useRoamWalk(boundsRef, seed);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        transition: `left ${duration}s linear, top ${duration}s linear`,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: 62,
      }}>
      <div
        style={{
          marginBottom: -6,
          position: "relative",
          zIndex: 1,
          transform: facingLeft ? "scaleX(-1)" : undefined,
        }}>
        <PixelCharacter agentRole={agent.role} companyId={agent.companyId} state="walking" className="char-walking" />
      </div>
      {/* Footstep shadow */}
      <div style={{ width: 16, height: 3, background: "#0f172a", borderRadius: "50%", opacity: 0.4 }} />
      <div
        style={{
          marginTop: 4,
          fontSize: 9,
          color: "#94a3b8",
          fontFamily: "monospace",
          textAlign: "center",
          whiteSpace: "nowrap",
        }}>
        {agent.icon} {agent.name}
      </div>
      <div style={{ fontSize: 8, color: company.color, fontFamily: "monospace", opacity: 0.8 }}>{company.name}</div>
    </div>
  );
}

function RestArea({ resting }: { resting: AgentDefinition[] }) {
  const loungeWalkZoneRef = useRef<HTMLDivElement>(null);
  const corridorWalkZoneRef = useRef<HTMLDivElement>(null);
  // Most resting agents hang out in the lounge (seated at the table/couch, or
  // wandering its open floor); only a handful linger in the break corridor.
  const { seated, loungeRoaming, corridorRoaming } = useRoomOccupancy(resting);
  const loungeCount = seated.length + loungeRoaming.length;

  // Both rooms grow with their own crowd so roaming agents have room to
  // spread out instead of stacking on top of each other.
  const loungeRoamRows = Math.max(1, Math.ceil(loungeRoaming.length / 6));
  const loungeMinHeight = Math.min(620, 280 + (loungeRoamRows - 1) * 56);
  const corridorRoamRows = Math.max(1, Math.ceil(corridorRoaming.length / 4));
  const corridorHeight = Math.min(260, 150 + (corridorRoamRows - 1) * 50);

  return (
    <>
      {/* Vertical divider — connects rest area to the workspace */}
      <div
        style={{
          position: "absolute",
          top: 12,
          bottom: 12,
          left: COMPANY_AREA_WIDTH,
          width: 1,
          background: "#1e293b",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 12,
          bottom: 12,
          left: COMPANY_AREA_WIDTH + 1,
          width: REST_AREA_WIDTH - 13,
          display: "flex",
          flexDirection: "column",
        }}>
        {/* Lounge — navy floor, bookshelves, painting, meeting nook + open
            floor where most resting agents spend their break. */}
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: loungeMinHeight,
            borderBottom: "1px solid #1e293b",
            overflow: "hidden",
            backgroundColor: "#1c2f4d",
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}>
          <div style={{ position: "absolute", top: 10, left: 12, display: "flex", gap: 10 }}>
            <Bookshelf />
            <Bookshelf />
            <Bookshelf />
          </div>
          <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)" }}>
            <Painting />
          </div>

          <div style={{ position: "absolute", top: 12, right: 16, textAlign: "right" }}>
            <div
              style={{
                fontSize: 10,
                fontFamily: "monospace",
                fontWeight: 700,
                color: "#7e94bb",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}>
              Lounge
            </div>
            <div style={{ fontSize: 9, fontFamily: "monospace", color: "#5d749e" }}>{loungeCount} relaxing</div>
          </div>

          <div style={{ position: "absolute", top: 62, left: "50%", transform: "translateX(-50%)", display: "flex", alignItems: "flex-end", gap: 36 }}>
            <MeetingNook seated={seated.slice(0, 2)} />
            <CouchNook seated={seated.slice(2, 5)} />
          </div>

          <div ref={loungeWalkZoneRef} style={{ position: "absolute", top: 170, left: 0, right: 0, bottom: 40 }}>
            {resting.length === 0 && (
              <span
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  fontSize: 9,
                  color: "#5d749e",
                  fontFamily: "monospace",
                  textAlign: "center",
                  whiteSpace: "nowrap",
                }}>
                Everyone&apos;s busy right now.
              </span>
            )}
            {loungeRoaming.map((agent) => (
              <LoungeSpot key={`${agent.companyId}-${agent.role}`} agent={agent} boundsRef={loungeWalkZoneRef} />
            ))}
          </div>

          <div style={{ position: "absolute", bottom: 16, left: 18 }}>
            <Plant />
          </div>
          <div style={{ position: "absolute", bottom: 16, right: 18 }}>
            <Plant />
          </div>
        </div>

        {/* Break corridor — tiled floor, vending machine / water cooler /
            clock; just a quick stop for a few agents at a time. */}
        <div
          style={{
            position: "relative",
            height: corridorHeight,
            flexShrink: 0,
            overflow: "hidden",
            backgroundColor: "#ece1c8",
            backgroundImage:
              "linear-gradient(rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.06) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}>
          <div style={{ position: "absolute", top: 12, left: 18, display: "flex", alignItems: "flex-end", gap: 22 }}>
            <VendingMachine />
            <WaterCooler />
            <WallClock />
          </div>

          <div style={{ position: "absolute", top: 12, right: 16, textAlign: "right" }}>
            <div
              style={{
                fontSize: 10,
                fontFamily: "monospace",
                fontWeight: 700,
                color: "#7c5e35",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}>
              Break Corridor
            </div>
            <div style={{ fontSize: 9, fontFamily: "monospace", color: "#9c8a5e" }}>{corridorRoaming.length} on break</div>
          </div>

          <div ref={corridorWalkZoneRef} style={{ position: "absolute", top: 72, left: 0, right: 0, bottom: 0 }}>
            {corridorRoaming.map((agent) => (
              <LoungeSpot key={`${agent.companyId}-${agent.role}`} agent={agent} boundsRef={corridorWalkZoneRef} />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

function CompanySection({
  company,
  agents,
  sectionY,
  jobs,
  isFirst,
}: {
  company: (typeof COMPANIES)[number];
  agents: AgentDefinition[];
  sectionY: number;
  jobs: Job[];
  isFirst: boolean;
}) {
  const decorOffset = isFirst ? DECOR_HEIGHT : 0;
  const deskY = sectionY + 28 + decorOffset;
  const floorHeight = sectionHeightFor(agents.length) + decorOffset;

  return (
    <>
      {/* Wood-plank floor for this company's work area */}
      <div
        style={{
          position: "absolute",
          top: sectionY - 4,
          left: 0,
          width: COMPANY_AREA_WIDTH,
          height: floorHeight + 4,
          backgroundColor: "#9c6b3e",
          backgroundImage: "repeating-linear-gradient(90deg, rgba(0,0,0,0.12) 0 1px, transparent 1px 40px)",
          zIndex: 0,
        }}
      />

      {/* Section separator (not for first section) */}
      {sectionY > 10 && (
        <div
          style={{
            position: "absolute",
            top: sectionY - 6,
            left: 12,
            width: COMPANY_AREA_WIDTH - 24,
            height: 1,
            background: "#1e293b",
          }}
        />
      )}

      {/* Supply-closet decor along the top wall (first section only) */}
      {isFirst && (
        <div style={{ position: "absolute", top: sectionY + 22, left: 220, display: "flex", alignItems: "flex-end", gap: 14 }}>
          <Bookshelf />
          <Bookshelf />
          <CardboardBoxes />
        </div>
      )}

      {/* Company label */}
      <div
        style={{
          position: "absolute",
          top: sectionY,
          left: 15,
          display: "flex",
          alignItems: "center",
          gap: 6,
        }}>
        <div
          style={{
            width: 3,
            height: 12,
            background: company.color,
            borderRadius: 2,
          }}
        />
        <span
          style={{
            fontSize: 10,
            fontFamily: "monospace",
            fontWeight: 700,
            color: company.color,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}>
          {company.name}
        </span>
        <span
          style={{
            fontSize: 9,
            fontFamily: "monospace",
            color: "#475569",
            letterSpacing: "0.05em",
          }}>
          · {company.tagline}
        </span>
      </div>

      {/* Desk stations — wrap into additional rows past 5 agents */}
      {agents.map((agent, index) => {
        const row = Math.floor(index / X_POSITIONS.length);
        const col = index % X_POSITIONS.length;
        return (
          <DeskStation
            key={agent.id}
            agent={agent}
            jobs={jobs}
            x={X_POSITIONS[col]}
            y={deskY + row * DESK_ROW_HEIGHT}
            resting={agent.department !== "executive" && agentState(jobs, agent.companyId, agent.role) === "walking"}
          />
        );
      })}
    </>
  );
}

export default function VirtualOffice({ jobs }: { jobs: Job[] }) {
  const { agents, agentsByCompany } = useAgentsContext();
  const resting = getRestingAgents(jobs, agents);

  let cursorY = 10;
  const sections = COMPANIES.map((company, index) => {
    const companyAgents = agentsByCompany(company.id);
    const sectionY = cursorY;
    const isFirst = index === 0;
    cursorY += sectionHeightFor(companyAgents.length) + (isFirst ? DECOR_HEIGHT : 0);
    return { company, agents: companyAgents, sectionY, isFirst };
  });
  const officeHeight = cursorY + 30;

  return (
    <div
      style={{
        position: "relative",
        width: OFFICE_WIDTH,
        height: officeHeight,
        background: "#0f0f1a",
        border: "2px solid #1e293b",
        borderRadius: 8,
        overflow: "hidden",
      }}>
      {/* Room walls */}
      <div
        style={{ position: "absolute", inset: 0, border: "12px solid #1e293b", borderRadius: 6, pointerEvents: "none", zIndex: 2 }}
      />

      {/* Company sections */}
      {sections.map(({ company, agents, sectionY, isFirst }) => (
        <CompanySection key={company.id} company={company} agents={agents} sectionY={sectionY} jobs={jobs} isFirst={isFirst} />
      ))}

      {/* Rest area, right side, connected to the workspace */}
      <RestArea resting={resting} />

      {/* Floor label */}
      <div
        style={{
          position: "absolute",
          bottom: 10,
          left: "50%",
          transform: "translateX(-50%)",
          fontSize: 10,
          color: "#334155",
          fontFamily: "monospace",
          letterSpacing: "0.2em",
          textTransform: "uppercase",
          whiteSpace: "nowrap",
          zIndex: 1,
        }}>
        AI Agent Office · Floor 1
      </div>
    </div>
  );
}
