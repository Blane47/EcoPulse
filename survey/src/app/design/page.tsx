import { DIAGRAMS } from "@/lib/diagrams";
import MermaidDiagram from "./mermaid-diagram";

export const metadata = { title: "EcoPulse: system design (UML)" };

export default function Design() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <p className="text-sm font-semibold tracking-wider text-brand">ECOPULSE · SYSTEM DESIGN</p>
      <h1 className="font-display text-4xl font-bold">UML diagrams</h1>
      <p className="mt-2 max-w-3xl text-body">
        Use case, component, class, sequence, state machine and deployment diagrams for EcoPulse, drawn from the code in the
        project repository.
      </p>
      <nav className="mt-6 flex flex-wrap gap-2">
        {DIAGRAMS.map((d, i) => (
          <a key={d.id} href={`#${d.id}`} className="rounded-full border border-line bg-white px-3 py-1 text-sm hover:border-brand">
            {i + 1}. {d.title}
          </a>
        ))}
      </nav>
      {DIAGRAMS.map((d, i) => (
        <section key={d.id} id={d.id} className="mt-10 scroll-mt-6 rounded-2xl border border-line bg-white p-6">
          <p className="text-sm font-semibold text-brand">Figure {i + 1} · {d.kind}</p>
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
