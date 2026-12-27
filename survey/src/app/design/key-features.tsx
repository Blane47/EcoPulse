// One simple UML use case diagram: the four actors and their key features.
// Hand-drawn SVG (Mermaid has no stick-figure actors), so it reads as real UML notation.

type Group = {
  actor: string;
  role: string;
  side: "left" | "right";
  top: boolean;
  fill: string;
  stroke: string;
  cases: string[];
};

const GROUPS: Group[] = [
  {
    actor: "Community user",
    role: "resident app",
    side: "left",
    top: true,
    fill: "#eff6ff",
    stroke: "#2563eb",
    cases: ["Report a full bin", "View collection schedule", "Request a private pickup", "Track and rate a pickup"],
  },
  {
    actor: "HYSACAM",
    role: "municipal service",
    side: "right",
    top: true,
    fill: "#ecfdf5",
    stroke: "#059669",
    cases: ["Monitor bins on the dashboard", "Assign reports to workers", "Review proof of collection", "Approve private operators"],
  },
  {
    actor: "Worker",
    role: "collector app",
    side: "left",
    top: false,
    fill: "#f1f5f9",
    stroke: "#475569",
    cases: ["View assigned jobs", "Mark bin collected with photo", "Accept on-demand pickups"],
  },
  {
    actor: "Trash Vallet",
    role: "private operator",
    side: "right",
    top: false,
    fill: "#fffbeb",
    stroke: "#d97706",
    cases: ["Register on EcoPulse", "Set prices and service zones", "Send pickup jobs to workers"],
  },
];

const W = 1180;
const H = 670;
const BOX = { x: 250, y: 30, w: 680, h: 610 };
const RX = 150;
const RY = 28;
const STEP = 72;
const INK = "#0f1b33";

function Actor({ x, y, name, role }: { x: number; y: number; name: string; role: string }) {
  return (
    <g stroke={INK} strokeWidth={2.2} fill="none" strokeLinecap="round">
      <circle cx={x} cy={y - 40} r={14} fill="#fff" />
      <line x1={x} y1={y - 26} x2={x} y2={y + 8} />
      <line x1={x - 22} y1={y - 14} x2={x + 22} y2={y - 14} />
      <line x1={x} y1={y + 8} x2={x - 16} y2={y + 38} />
      <line x1={x} y1={y + 8} x2={x + 16} y2={y + 38} />
      <text x={x} y={y + 64} textAnchor="middle" stroke="none" fill={INK} fontSize={17} fontWeight={700}>
        {name}
      </text>
      <text x={x} y={y + 84} textAnchor="middle" stroke="none" fill="#64748b" fontSize={13}>
        ({role})
      </text>
    </g>
  );
}

export default function KeyFeaturesDiagram() {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ maxWidth: W, minWidth: 820, fontFamily: "Inter, system-ui, sans-serif" }}
      role="img"
      aria-label="Use case diagram: community users, workers, HYSACAM and Trash Vallet and their key features in EcoPulse"
    >
      <rect width={W} height={H} fill="#fff" />
      {/* System boundary */}
      <rect x={BOX.x} y={BOX.y} width={BOX.w} height={BOX.h} rx={16} fill="#fbfcfe" stroke={INK} strokeWidth={2} />
      <text x={BOX.x + BOX.w / 2} y={BOX.y + 30} textAnchor="middle" fill={INK} fontSize={19} fontWeight={700}>
        EcoPulse
      </text>

      {GROUPS.map((g) => {
        const cx = g.side === "left" ? BOX.x + 180 : BOX.x + BOX.w - 180;
        const firstY = g.top ? 110 : 430;
        const ys = g.cases.map((_, i) => firstY + i * STEP);
        const midY = (ys[0] + ys[ys.length - 1]) / 2;
        const ax = g.side === "left" ? 120 : W - 120;
        const handX = g.side === "left" ? ax + 26 : ax - 26;
        const edgeX = g.side === "left" ? cx - RX : cx + RX;
        return (
          <g key={g.actor}>
            {ys.map((y) => (
              <line key={y} x1={handX} y1={midY - 14} x2={edgeX} y2={y} stroke="#334155" strokeWidth={1.6} />
            ))}
            {g.cases.map((c, i) => (
              <g key={c}>
                <ellipse cx={cx} cy={ys[i]} rx={RX} ry={RY} fill={g.fill} stroke={g.stroke} strokeWidth={2} />
                <text x={cx} y={ys[i] + 5} textAnchor="middle" fill={INK} fontSize={15} fontWeight={500}>
                  {c}
                </text>
              </g>
            ))}
            <Actor x={ax} y={midY} name={g.actor} role={g.role} />
          </g>
        );
      })}
    </svg>
  );
}
