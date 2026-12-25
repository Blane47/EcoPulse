"use client";

import { useEffect, useRef } from "react";

let ready: Promise<typeof import("mermaid").default> | null = null;
function loadMermaid() {
  ready ??= import("mermaid").then((m) => {
    m.default.initialize({
      startOnLoad: false,
      theme: "base",
      securityLevel: "strict",
      fontFamily: "Inter, Arial, sans-serif",
      themeVariables: {
        primaryColor: "#eff6ff",
        primaryBorderColor: "#2563eb",
        primaryTextColor: "#0f1b33",
        lineColor: "#475569",
        clusterBkg: "#f8fafc",
        clusterBorder: "#cbd5e1",
        fontSize: "15px",
      },
    });
    return m.default;
  });
  return ready;
}

export default function MermaidDiagram({ id, code }: { id: string; code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    loadMermaid()
      .then((mermaid) => mermaid.render(`m-${id}`, code))
      .then(({ svg }) => {
        if (alive && ref.current) {
          ref.current.innerHTML = svg;
          ref.current.dataset.rendered = "true";
        }
      })
      .catch((e) => {
        if (alive && ref.current) {
          ref.current.textContent = "Diagram failed to render: " + String(e?.message ?? e);
          ref.current.dataset.rendered = "error";
        }
      });
    return () => { alive = false; };
  }, [id, code]);
  return <div ref={ref} className="flex justify-center [&_svg]:max-w-full" />;
}
