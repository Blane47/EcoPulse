// Simple deployment / architecture diagram: three apps, one API on AWS, one database.
// Matches infra/terraform (App Runner for the API, S3 + CloudFront for the dashboard).

const W = 1040;
const H = 660;
const INK = "#0f1b33";
const LINE = "#334155";

type Box = { x: number; y: number; w: number; h: number };

function Card({ b, title, sub, fill, stroke, dark }: { b: Box; title: string; sub: string; fill: string; stroke: string; dark?: boolean }) {
  return (
    <g>
      <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={14} fill={fill} stroke={stroke} strokeWidth={2} />
      <text x={b.x + b.w / 2} y={b.y + b.h / 2 - 4} textAnchor="middle" fill={dark ? "#fff" : INK} fontSize={17} fontWeight={700}>{title}</text>
      <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 18} textAnchor="middle" fill={dark ? "#dbeafe" : "#475569"} fontSize={13}>{sub}</text>
    </g>
  );
}

const Arrow = ({ d }: { d: string }) => <path d={d} fill="none" stroke={LINE} strokeWidth={1.8} markerEnd="url(#arch-arrow)" />;

export default function ArchitectureDiagram() {
  const resident: Box = { x: 60, y: 30, w: 260, h: 92 };
  const collector: Box = { x: 390, y: 30, w: 260, h: 92 };
  const web: Box = { x: 720, y: 30, w: 260, h: 92 };
  const aws: Box = { x: 140, y: 205, w: 860, h: 230 };
  const api: Box = { x: 340, y: 280, w: 300, h: 100 };
  const site: Box = { x: 760, y: 280, w: 200, h: 100 };
  const db = { cx: 490, top: 520, w: 260, h: 100 };
  const bottom = (b: Box) => b.y + b.h;

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width="100%"
      style={{ maxWidth: W, minWidth: 760, fontFamily: "Inter, system-ui, sans-serif" }}
      role="img"
      aria-label="Architecture: resident app, collector app and web dashboard talk to one EcoPulse API on AWS App Runner, which stores data in a MongoDB Atlas database; the dashboard is served from S3 and CloudFront"
    >
      <defs>
        <marker id="arch-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={LINE} />
        </marker>
      </defs>
      <rect width={W} height={H} fill="#fff" />

      {/* Clients */}
      <Card b={resident} title="Resident app" sub="Community users · Android / iOS" fill="#eff6ff" stroke="#2563eb" />
      <Card b={collector} title="Collector app" sub="Workers · Android / iOS" fill="#f1f5f9" stroke="#475569" />
      <Card b={web} title="Web dashboard" sub="HYSACAM staff · Trash Vallet" fill="#ecfdf5" stroke="#059669" />

      {/* AWS boundary */}
      <rect x={aws.x} y={aws.y} width={aws.w} height={aws.h} rx={18} fill="#fbfcfe" stroke="#64748b" strokeWidth={2} strokeDasharray="8 6" />
      <text x={aws.x + 20} y={aws.y + 30} fill={INK} fontSize={15} fontWeight={700}>AWS cloud</text>

      <Card b={api} title="EcoPulse API" sub="Node.js + Express · AWS App Runner" fill="#2563eb" stroke="#1d4ed8" dark />
      <Card b={site} title="Dashboard files" sub="S3 + CloudFront" fill="#fff" stroke="#64748b" />

      {/* Requests */}
      <Arrow d={`M${resident.x + resident.w / 2},${bottom(resident)} L${api.x + 40},${api.y - 2}`} />
      <Arrow d={`M${collector.x + collector.w / 2 - 20},${bottom(collector)} V${api.y - 2}`} />
      <Arrow d={`M${web.x + 60},${bottom(web)} L${api.x + api.w - 40},${api.y - 2}`} />
      <Arrow d={`M${site.x + site.w / 2},${bottom(web)} V${site.y - 2}`} />
      <text x={collector.x + collector.w / 2 - 8} y={bottom(collector) + 52} fill={INK} fontSize={13} fontWeight={600}>HTTPS · JSON</text>
      <text x={site.x + site.w / 2 + 10} y={bottom(web) + 52} fill={INK} fontSize={13} fontWeight={600}>loads the site</text>

      {/* Database */}
      <Arrow d={`M${db.cx},${bottom(api)} V${db.top - 2}`} />
      <text x={db.cx + 10} y={bottom(api) + 74} fill={INK} fontSize={13} fontWeight={600}>reads / writes</text>
      <g>
        <path
          d={`M${db.cx - db.w / 2},${db.top + 14} V${db.top + db.h - 14} A${db.w / 2},14 0 0 0 ${db.cx + db.w / 2},${db.top + db.h - 14} V${db.top + 14}`}
          fill="#f1f5f9" stroke="#475569" strokeWidth={2}
        />
        <ellipse cx={db.cx} cy={db.top + 14} rx={db.w / 2} ry={14} fill="#e2e8f0" stroke="#475569" strokeWidth={2} />
        <text x={db.cx} y={db.top + 58} textAnchor="middle" fill={INK} fontSize={17} fontWeight={700}>Database</text>
        <text x={db.cx} y={db.top + 80} textAnchor="middle" fill="#475569" fontSize={13}>MongoDB Atlas</text>
      </g>
    </svg>
  );
}
