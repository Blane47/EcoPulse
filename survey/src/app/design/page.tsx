import { DIAGRAMS } from "@/lib/diagrams";
import MermaidDiagram from "./mermaid-diagram";
import KeyFeaturesDiagram from "./key-features";
import { ReportActivityDiagram, PickupActivityDiagram } from "./activity-diagrams";
import ClassDiagram from "./class-diagram";
import ArchitectureDiagram from "./architecture-diagram";

// The simple diagrams shown first; the detailed Mermaid ones follow
const SIMPLE = [
  {
    id: "key-features",
    kind: "Use case diagram",
    title: "EcoPulse at a glance",
    caption: "The four users of the system and their key features. Workers belong either to HYSACAM or to a private operator such as Trash Vallet.",
    Diagram: KeyFeaturesDiagram,
  },
  {
    id: "activity-report",
    kind: "Activity diagram",
    title: "Reporting a full bin (HYSACAM service)",
    caption: "The free municipal service. A worker's photo proof must be approved before the report is closed; a rejected proof goes back to the worker.",
    Diagram: ReportActivityDiagram,
  },
  {
    id: "activity-pickup",
    kind: "Activity diagram",
    title: "On-demand pickup (Trash Vallet service)",
    caption: "The paid, door-to-door service. If the operator declines, the community user can choose another operator.",
    Diagram: PickupActivityDiagram,
  },
  {
    id: "class-simple",
    kind: "Class diagram",
    title: "Core data (simplified)",
    caption: "The seven main classes with their key attributes and operations. A worker with no operator is a HYSACAM worker; one with an operator works for a private service such as Trash Vallet.",
    Diagram: ClassDiagram,
  },
  {
    id: "architecture-simple",
    kind: "Deployment diagram",
    title: "How it is built and where it runs",
    caption: "Three apps share one API, which runs on AWS and stores everything in one database. The web dashboard's files are served from S3 and CloudFront.",
    Diagram: ArchitectureDiagram,
  },
];

export const metadata = { title: "EcoPulse: system design (UML)" };

export default function Design() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <p className="text-sm font-semibold tracking-wider text-brand">ECOPULSE · SYSTEM DESIGN</p>
      <h1 className="font-display text-4xl font-bold">UML diagrams</h1>
      <p className="mt-2 max-w-3xl text-body">
        Who uses EcoPulse and what each of them can do, followed by detailed diagrams drawn from the code in the project
        repository.
      </p>

      {SIMPLE.map(({ id, kind, title, caption, Diagram }, i) => (
        <section key={id} id={id} className="mt-8 scroll-mt-6 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-semibold text-brand">Figure {i + 1} · {kind}</p>
          <h2 className="font-display text-2xl font-bold">{title}</h2>
          <p className="mt-1 text-body">{caption}</p>
          <div className="mt-6 overflow-x-auto" data-diagram={id} data-rendered="true">
            <Diagram />
          </div>
        </section>
      ))}

      <h2 className="mt-14 font-display text-2xl font-bold">Detailed diagrams</h2>
      <nav className="mt-4 flex flex-wrap gap-2">
        {DIAGRAMS.map((d, i) => (
          <a key={d.id} href={`#${d.id}`} className="rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-brand">
            {i + SIMPLE.length + 1}. {d.title}
          </a>
        ))}
      </nav>
      {DIAGRAMS.map((d, i) => (
        <section key={d.id} id={d.id} className="mt-10 scroll-mt-6 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-semibold text-brand">Figure {i + SIMPLE.length + 1} · {d.kind}</p>
          <h2 className="font-display text-2xl font-bold">{d.title}</h2>
          <p className="mt-1 text-body">{d.caption}</p>
          <div className="mt-6 overflow-x-auto" data-diagram={d.id}>
            <MermaidDiagram id={d.id} code={d.code} />
          </div>
        </section>
      ))}
    </main>
  );
}
