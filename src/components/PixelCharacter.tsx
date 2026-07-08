"use client";

import { AgentRole, CompanyId } from "@/types";

export type CharState = "typing" | "idle" | "walking";

const P = 4;

interface Scheme {
  hair: string;
  skin: string;
  eye: string;
  outfit: string;
  pants: string;
  shoe: string;
}

// Role determines hair/features — same role looks the same across companies.
// Roles are user-defined (see /agents admin UI), so this is a best-effort
// lookup for the original built-in roles with a default for custom ones.
const ROLE_STYLE: Record<string, Pick<Scheme, "hair" | "skin" | "eye" | "shoe">> = {
  coder:      { hair: "#1a1a2e", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827" },
  researcher: { hair: "#7B3F00", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827" },
  analyst:    { hair: "#B8860B", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827" },
  writer:     { hair: "#B22222", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827" },
  marketer:   { hair: "#FF69B4", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827" },
  sirikorn:   { hair: "#E5E7EB", skin: "#FDBCB4", eye: "#0f172a", shoe: "#1c1917" },
};

const DEFAULT_ROLE_STYLE: Pick<Scheme, "hair" | "skin" | "eye" | "shoe"> = {
  hair: "#4B5563", skin: "#FDBCB4", eye: "#0f172a", shoe: "#111827",
};

// Company determines outfit color — like a uniform
const COMPANY_OUTFIT: Record<CompanyId, { outfit: string; pants: string }> = {
  office:     { outfit: "#f59e0b", pants: "#78350f" },
  proterate:  { outfit: "#6366f1", pants: "#312e81" },
  proterateX: { outfit: "#a855f7", pants: "#581c87" },
  trader:    { outfit: "#10b981", pants: "#064e3b" },
};

function R({ x, y, w, h, c }: { x: number; y: number; w: number; h: number; c: string }) {
  return <rect x={x * P} y={y * P} width={w * P} height={h * P} fill={c} />;
}

function CharacterSVG({ scheme, state }: { scheme: Scheme; state: CharState }) {
  const { hair, skin, eye, outfit, pants, shoe } = scheme;
  const typing = state === "typing";
  const walking = state === "walking";

  return (
    <>
      {/* Hair */}
      <R x={2} y={0} w={6} h={2} c={hair} />
      {/* Head (skin) */}
      <R x={2} y={1} w={6} h={4} c={skin} />
      {/* Hair sides */}
      <R x={2} y={1} w={1} h={2} c={hair} />
      <R x={7} y={1} w={1} h={2} c={hair} />
      {/* Eyes */}
      <R x={3} y={3} w={1} h={1} c={eye} />
      <R x={6} y={3} w={1} h={1} c={eye} />
      {/* Neck */}
      <R x={4} y={5} w={2} h={1} c={skin} />
      {/* Body */}
      <R x={2} y={6} w={6} h={3} c={outfit} />
      {/* Arms */}
      {typing ? (
        <>
          <R x={0} y={8} w={2} h={1} c={skin} />
          <R x={8} y={8} w={2} h={1} c={skin} />
        </>
      ) : (
        <>
          {/* Arms resting down, hands settling on the lap */}
          <R x={1} y={7} w={1} h={2} c={skin} />
          <R x={8} y={7} w={1} h={2} c={skin} />
          <R x={2} y={9} w={1} h={1} c={skin} />
          <R x={7} y={9} w={1} h={1} c={skin} />
        </>
      )}
      {walking ? (
        <>
          {/* Legs — mid-stride, one foot forward */}
          <R x={2} y={9} w={2} h={2} c={pants} />
          <R x={6} y={9} w={2} h={3} c={pants} />
          <R x={2} y={11} w={2} h={1} c={shoe} />
          <R x={5} y={12} w={2} h={1} c={shoe} />
        </>
      ) : (
        <>
          {/* Thighs — seated in a chair, shins and feet tucked under the desk */}
          <R x={3} y={9} w={2} h={2} c={pants} />
          <R x={5} y={9} w={2} h={2} c={pants} />
          {/* Shoe tips peeking out from the seat */}
          <R x={2} y={11} w={2} h={1} c={shoe} />
          <R x={6} y={11} w={2} h={1} c={shoe} />
        </>
      )}
    </>
  );
}

export default function PixelCharacter({
  agentRole,
  companyId,
  state,
  className,
  style,
}: {
  agentRole: AgentRole;
  companyId: CompanyId;
  state: CharState;
  className?: string;
  style?: React.CSSProperties;
}) {
  const scheme: Scheme = {
    ...(ROLE_STYLE[agentRole] ?? DEFAULT_ROLE_STYLE),
    ...COMPANY_OUTFIT[companyId],
  };

  return (
    <svg
      width={10 * P}
      height={13 * P}
      className={className}
      style={{ imageRendering: "pixelated", ...style }}
    >
      <CharacterSVG scheme={scheme} state={state} />
    </svg>
  );
}
