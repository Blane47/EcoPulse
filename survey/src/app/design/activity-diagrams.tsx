// Simple UML activity diagrams with swimlanes (one lane per user), hand-drawn SVG
// in the same style as the use case diagram.

type Lane = { name: string; fill: string; stroke: string };
type NodeType = "start" | "action" | "decision" | "end";
type Node = { id: string; lane: number; row: number; type: NodeType; label?: string };
type Edge = { from: string; to: string; label?: string };
type Activity = { lanes: Lane[]; nodes: Node[]; edges: Edge[]; aria: string };

const LANE_W = 300;
const HEADER = 58;
const ROW = 92;
const TOP = HEADER + 40;
const ACTION = { w: 216, h: 52 };
const DECISION = { w: 150, h: 72 };
const INK = "#0f1b33";
const LINE = "#334155";

const BLUE: Omit<Lane, "name"> = { fill: "#eff6ff", stroke: "#2563eb" };
const GREEN: Omit<Lane, "name"> = { fill: "#ecfdf5", stroke: "#059669" };
const SLATE: Omit<Lane, "name"> = { fill: "#f1f5f9", stroke: "#475569" };
const AMBER: Omit<Lane, "name"> = { fill: "#fffbeb", stroke: "#d97706" };

const halfH = (n: Node) => (n.type === "action" ? ACTION.h / 2 : n.type === "decision" ? DECISION.h / 2 : n.type === "end" ? 15 : 13);
const halfW = (n: Node) => (n.type === "action" ? ACTION.w / 2 : n.type === "decision" ? DECISION.w / 2 : 15);

function ActivityDiagram({ lanes, nodes, edges, aria }: Activity) {
  const width = lanes.length * LANE_W;
  const rows = Math.max(...nodes.map((n) => n.row)) + 1;
  const height = TOP + (rows - 1) * ROW + 50;
  const cx = (lane: number) => lane * LANE_W + LANE_W / 2;
  const cy = (row: number) => TOP + row * ROW;
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const edgePath = (a: Node, b: Node) => {
    const ax = cx(a.lane), ay = cy(a.row), bx = cx(b.lane), by = cy(b.row);
    if (b.row < a.row) {
      // Loop back up (a "No" branch): leave the side facing the target lane, go up beside it, enter its side
      const right = b.lane >= a.lane;
      const sx = ax + (right ? halfW(a) : -halfW(a));
      const outX = bx + (right ? 1 : -1) * (halfW(b) + 20);
      const ex = bx + (right ? halfW(b) : -halfW(b));
      return { d: `M${sx},${ay} H${outX} V${by} H${ex}`, lx: sx + (right ? 14 : -14), ly: ay - 8, anchor: right ? "start" : "end" };
    }
    const sy = ay + halfH(a);
    const ey = by - halfH(b);
    if (a.lane === b.lane) return { d: `M${ax},${sy} V${ey}`, lx: ax + 10, ly: (sy + ey) / 2 + 2, anchor: "start" };
    const midY = (sy + ey) / 2;
    return { d: `M${ax},${sy} V${midY} H${bx} V${ey}`, lx: ax + 8, ly: sy + 14, anchor: "start" };
  };

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      style={{ maxWidth: width, minWidth: 640, fontFamily: "Inter, system-ui, sans-serif" }}
      role="img"
      aria-label={aria}
    >
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={LINE} />
        </marker>
      </defs>
      <rect width={width} height={height} fill="#fff" />

      {/* Swimlanes */}
      {lanes.map((l, i) => (
        <g key={l.name}>
          <rect x={i * LANE_W} y={0} width={LANE_W} height={height} fill={i % 2 ? "#fbfcfe" : "#fff"} />
          <rect x={i * LANE_W} y={0} width={LANE_W} height={HEADER} fill={l.fill} />
          <text x={cx(i)} y={HEADER / 2 + 6} textAnchor="middle" fill={INK} fontSize={17} fontWeight={700}>
            {l.name}
          </text>
          {i > 0 && <line x1={i * LANE_W} y1={0} x2={i * LANE_W} y2={height} stroke={INK} strokeWidth={1.5} />}
        </g>
      ))}
      <line x1={0} y1={HEADER} x2={width} y2={HEADER} stroke={INK} strokeWidth={1.5} />
      <rect x={1} y={1} width={width - 2} height={height - 2} fill="none" stroke={INK} strokeWidth={2} />

      {/* Flow */}
      {edges.map((e) => {
        const p = edgePath(byId[e.from], byId[e.to]);
        return (
          <g key={`${e.from}-${e.to}`}>
            <path d={p.d} fill="none" stroke={LINE} strokeWidth={1.8} markerEnd="url(#arrow)" />
            {e.label && (
              <text x={p.lx} y={p.ly} textAnchor={p.anchor as "start" | "end"} fill={INK} fontSize={13} fontWeight={700}>
                {e.label}
              </text>
            )}
          </g>
        );
      })}

      {/* Nodes */}
      {nodes.map((n) => {
        const x = cx(n.lane), y = cy(n.row), lane = lanes[n.lane];
        if (n.type === "start") return <circle key={n.id} cx={x} cy={y} r={13} fill={INK} />;
        if (n.type === "end")
          return (
            <g key={n.id}>
              <circle cx={x} cy={y} r={15} fill="#fff" stroke={INK} strokeWidth={2} />
              <circle cx={x} cy={y} r={9} fill={INK} />
            </g>
          );
        const lines = (n.label || "").split("\n");
        const text = lines.map((t, i) => (
          <text key={t} x={x} y={y + 5 + (i - (lines.length - 1) / 2) * 18} textAnchor="middle" fill={INK} fontSize={14.5} fontWeight={500}>
            {t}
          </text>
        ));
        if (n.type === "decision") {
          const w = DECISION.w / 2, h = DECISION.h / 2;
          return (
            <g key={n.id}>
              <path d={`M${x},${y - h} L${x + w},${y} L${x},${y + h} L${x - w},${y} z`} fill="#fff" stroke={lane.stroke} strokeWidth={2} />
              {text}
            </g>
          );
        }
        return (
          <g key={n.id}>
            <rect x={x - ACTION.w / 2} y={y - ACTION.h / 2} width={ACTION.w} height={ACTION.h} rx={16} fill={lane.fill} stroke={lane.stroke} strokeWidth={2} />
            {text}
          </g>
        );
      })}
    </svg>
  );
}

// Reporting a full bin: the free municipal service run by HYSACAM
const REPORT: Activity = {
  aria: "Activity diagram: a community user reports a full bin, HYSACAM assigns a worker, the worker collects it with photo proof, HYSACAM approves and the user is notified",
  lanes: [
    { name: "Community user", ...BLUE },
    { name: "HYSACAM", ...GREEN },
    { name: "Worker", ...SLATE },
  ],
  nodes: [
    { id: "s", lane: 0, row: 0, type: "start" },
    { id: "report", lane: 0, row: 1, type: "action", label: "Report a full bin\n(photo + location)" },
    { id: "review", lane: 1, row: 2, type: "action", label: "Review the report" },
    { id: "assign", lane: 1, row: 3, type: "action", label: "Assign nearest worker" },
    { id: "receive", lane: 2, row: 4, type: "action", label: "Receive job on phone" },
    { id: "collect", lane: 2, row: 5, type: "action", label: "Collect the waste" },
    { id: "proof", lane: 2, row: 6, type: "action", label: "Send photo proof" },
    { id: "ok", lane: 1, row: 7, type: "decision", label: "Proof OK?" },
    { id: "close", lane: 1, row: 8, type: "action", label: "Mark report collected" },
    { id: "notify", lane: 0, row: 9, type: "action", label: "Notified: bin cleared" },
    { id: "e", lane: 0, row: 10, type: "end" },
  ],
  edges: [
    { from: "s", to: "report" },
    { from: "report", to: "review" },
    { from: "review", to: "assign" },
    { from: "assign", to: "receive" },
    { from: "receive", to: "collect" },
    { from: "collect", to: "proof" },
    { from: "proof", to: "ok" },
    { from: "ok", to: "close", label: "Yes" },
    { from: "ok", to: "collect", label: "No" },
    { from: "close", to: "notify" },
    { from: "notify", to: "e" },
  ],
};

// On-demand pickup: the paid, door-to-door service run by a private operator
const PICKUP: Activity = {
  aria: "Activity diagram: a community user requests a pickup, Trash Vallet accepts and assigns a worker, the worker collects the trash and takes cash, and the user rates the service",
  lanes: [
    { name: "Community user", ...BLUE },
    { name: "Trash Vallet", ...AMBER },
    { name: "Worker", ...SLATE },
  ],
  nodes: [
    { id: "s", lane: 0, row: 0, type: "start" },
    { id: "request", lane: 0, row: 1, type: "action", label: "Choose operator and\nrequest pickup (fee shown)" },
    { id: "accept", lane: 1, row: 2, type: "decision", label: "Accept?" },
    { id: "assign", lane: 1, row: 3, type: "action", label: "Assign a worker" },
    { id: "travel", lane: 2, row: 4, type: "action", label: "Go to the address" },
    { id: "collect", lane: 2, row: 5, type: "action", label: "Collect the trash" },
    { id: "cash", lane: 2, row: 6, type: "action", label: "Receive cash payment" },
    { id: "done", lane: 2, row: 7, type: "action", label: "Mark job completed" },
    { id: "rate", lane: 0, row: 8, type: "action", label: "Rate the service" },
    { id: "e", lane: 0, row: 9, type: "end" },
  ],
  edges: [
    { from: "s", to: "request" },
    { from: "request", to: "accept" },
    { from: "accept", to: "assign", label: "Yes" },
    { from: "accept", to: "request", label: "No" },
    { from: "assign", to: "travel" },
    { from: "travel", to: "collect" },
    { from: "collect", to: "cash" },
    { from: "cash", to: "done" },
    { from: "done", to: "rate" },
    { from: "rate", to: "e" },
  ],
};

export const ReportActivityDiagram = () => <ActivityDiagram {...REPORT} />;
export const PickupActivityDiagram = () => <ActivityDiagram {...PICKUP} />;
