// Simplified UML class diagram: the seven core classes, their key attributes and
// operations, and how they relate. Drawn from server/models; hand-drawn SVG.

type Cls = { id: string; name: string; col: number; row: number; head: string; stroke: string; attrs: string[]; ops: string[] };
type Assoc = { a: string; b: string; name: string; ma: string; mb: string; via?: [number, number][]; nameSeg?: number };

const BW = 240;
const BH = 182;
const COLS = [190, 520, 850];
const ROWS = [40, 330, 620];
const W = 1040;
const H = ROWS[2] + BH + 30;
const INK = "#0f1b33";
const LINE = "#334155";
const NEUTRAL = { head: "#f1f5f9", stroke: "#64748b" };

const CLASSES: Cls[] = [
  { id: "report", name: "Report", col: 0, row: 0, ...NEUTRAL, attrs: ["photo: Image", "location: GPS", "zone: String", "status: String"], ops: ["assign(worker)", "reviewProof()"] },
  { id: "user", name: "CommunityUser", col: 1, row: 0, head: "#dbeafe", stroke: "#2563eb", attrs: ["name: String", "phone: String", "zone: String"], ops: ["reportBin()", "requestPickup()"] },
  { id: "pickup", name: "PickupRequest", col: 2, row: 0, ...NEUTRAL, attrs: ["address: String", "wasteType: String", "fee: Number", "status: String"], ops: ["accept()", "rate(stars)"] },
  { id: "bin", name: "Bin", col: 0, row: 1, ...NEUTRAL, attrs: ["binId: String", "location: GPS", "fillLevel: Number", "status: String"], ops: ["markCollected()"] },
  { id: "worker", name: "Worker", col: 1, row: 1, head: "#e2e8f0", stroke: "#475569", attrs: ["name: String", "email: String", "zone: String", "onDuty: Boolean"], ops: ["submitProof()", "advanceJob()"] },
  { id: "operator", name: "Operator (e.g. Trash Vallet)", col: 2, row: 1, head: "#fef3c7", stroke: "#d97706", attrs: ["businessName: String", "zonesServed: String[]", "pricing: Fees", "status: String"], ops: ["register()", "setPricing()"] },
  { id: "staff", name: "HYSACAM Staff", col: 1, row: 2, head: "#d1fae5", stroke: "#059669", attrs: ["name: String", "email: String", "role: String"], ops: ["approveOperator()", "assignReport()"] },
];

const box = (c: Cls) => ({ x: COLS[c.col] - BW / 2, y: ROWS[c.row], cx: COLS[c.col], cy: ROWS[c.row] + BH / 2 });

const ASSOCS: Assoc[] = [
  { a: "user", b: "report", name: "submits", ma: "1", mb: "0..*" },
  { a: "user", b: "pickup", name: "requests", ma: "1", mb: "0..*" },
  { a: "report", b: "bin", name: "about", ma: "0..*", mb: "0..1" },
  { a: "worker", b: "report", name: "collects", ma: "0..1", mb: "0..*" },
  { a: "worker", b: "bin", name: "looks after", ma: "0..1", mb: "0..*" },
  { a: "worker", b: "operator", name: "works for", ma: "0..*", mb: "0..1" },
  { a: "operator", b: "pickup", name: "receives", ma: "1", mb: "0..*" },
  { a: "worker", b: "pickup", name: "completes", ma: "0..1", mb: "0..*" },
  { a: "staff", b: "operator", name: "approves", ma: "1", mb: "0..*" },
  { a: "staff", b: "report", name: "reviews", ma: "1", mb: "0..*", via: [[22, ROWS[2] + BH / 2], [22, ROWS[0] + BH / 2]], nameSeg: 0 },
];

// Where the line from a box's centre towards (tx, ty) leaves the box
function clip(c: Cls, tx: number, ty: number): [number, number] {
  const { cx, cy } = box(c);
  const dx = tx - cx, dy = ty - cy;
  const t = Math.min(dx ? BW / 2 / Math.abs(dx) : Infinity, dy ? BH / 2 / Math.abs(dy) : Infinity);
  return [cx + dx * t, cy + dy * t];
}

function ClassBox({ c }: { c: Cls }) {
  const { x, y, cx } = box(c);
  const attrTop = y + 40;
  const opsTop = attrTop + c.attrs.length * 20 + 12;
  return (
    <g>
      <rect x={x} y={y} width={BW} height={BH} rx={8} fill="#fff" stroke={c.stroke} strokeWidth={2} />
      <path d={`M${x + 1},${y + 34} V${y + 8} Q${x + 1},${y + 1} ${x + 8},${y + 1} H${x + BW - 8} Q${x + BW - 1},${y + 1} ${x + BW - 1},${y + 8} V${y + 34} z`} fill={c.head} />
      <text x={cx} y={y + 23} textAnchor="middle" fill={INK} fontSize={15} fontWeight={700}>{c.name}</text>
      <line x1={x} y1={y + 34} x2={x + BW} y2={y + 34} stroke={c.stroke} strokeWidth={1.5} />
      {c.attrs.map((a, i) => (
        <text key={a} x={x + 14} y={attrTop + 12 + i * 20} fill={INK} fontSize={13.5}>{a}</text>
      ))}
      <line x1={x} y1={opsTop - 4} x2={x + BW} y2={opsTop - 4} stroke={c.stroke} strokeWidth={1.5} />
      {c.ops.map((o, i) => (
        <text key={o} x={x + 14} y={opsTop + 14 + i * 20} fill="#334155" fontSize={13.5} fontStyle="italic">{o}</text>
      ))}
    </g>
  );
}

// A multiplicity label near end point p of a line heading (ux, uy): always below a
// horizontal line and right of a vertical one, so it never sits on the line's name
const beside = (p: [number, number], ux: number, uy: number, along: number, off: number): [number, number] => {
  let nx = -uy, ny = ux;
  if (ny < -0.01 || (Math.abs(ny) <= 0.01 && nx < 0)) { nx = -nx; ny = -ny; }
  return [p[0] + ux * along + nx * off, p[1] + uy * along + ny * off];
};

function Association({ s }: { s: Assoc }) {
  const A = CLASSES.find((c) => c.id === s.a)!;
  const B = CLASSES.find((c) => c.id === s.b)!;
  const ba = box(A), bb = box(B);
  const first = s.via?.[0] ?? [bb.cx, bb.cy];
  const last = s.via?.[s.via.length - 1] ?? [ba.cx, ba.cy];
  const p0 = clip(A, first[0], first[1]);
  const p1 = clip(B, last[0], last[1]);
  const pts: [number, number][] = [p0, ...(s.via ?? []), p1];
  const unit = (from: [number, number], to: [number, number]) => {
    const dx = to[0] - from[0], dy = to[1] - from[1], len = Math.hypot(dx, dy) || 1;
    return [dx / len, dy / len] as const;
  };
  const [ua, va] = unit(pts[0], pts[1]);
  const [ub, vb] = unit(pts[pts.length - 1], pts[pts.length - 2]);
  // Name goes on the longest segment
  let seg = s.nameSeg ?? 0;
  for (let i = 1; s.nameSeg === undefined && i < pts.length - 1; i++) {
    const len = (k: number) => Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    if (len(i) > len(seg)) seg = i;
  }
  const mid: [number, number] = [(pts[seg][0] + pts[seg + 1][0]) / 2, (pts[seg][1] + pts[seg + 1][1]) / 2];
  const [, vs] = unit(pts[seg], pts[seg + 1]);
  const horizontal = Math.abs(vs) < 0.2;
  const nameAt: [number, number] = horizontal ? [mid[0], mid[1] - 9] : [mid[0] + 10, mid[1]];
  const mA = beside(p0, ua, va, 22, 12);
  const mB = beside(p1, ub, vb, 22, 12);
  return (
    <g>
      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={LINE} strokeWidth={1.6} />
      <text x={nameAt[0]} y={nameAt[1]} textAnchor={horizontal ? "middle" : "start"} fill={INK} fontSize={13} fontWeight={600}>
        {s.name}
      </text>
      <text x={mA[0]} y={mA[1] + 4} textAnchor="middle" fill="#475569" fontSize={12.5}>{s.ma}</text>
      <text x={mB[0]} y={mB[1] + 4} textAnchor="middle" fill="#475569" fontSize={12.5}>{s.mb}</text>
    </g>
  );
}

export default function ClassDiagram() {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ maxWidth: W, minWidth: 760, fontFamily: "Inter, system-ui, sans-serif" }}
      role="img"
      aria-label="Class diagram: CommunityUser, Report, PickupRequest, Bin, Worker, Operator and HYSACAM Staff with their attributes, operations and associations"
    >
      <rect width={W} height={H} fill="#fff" />
      {ASSOCS.map((s) => <Association key={`${s.a}-${s.b}`} s={s} />)}
      {CLASSES.map((c) => <ClassBox key={c.id} c={c} />)}
    </svg>
  );
}
