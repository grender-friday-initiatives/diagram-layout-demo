import { useEffect, useState } from "react";
import ReactFlow, { Background, Controls, MiniMap } from "reactflow";
import "reactflow/dist/style.css";
import ELK from "elkjs/lib/elk.bundled.js";
import "./App.css";

type GraphJson = {
  meta: {
    layout?: {
      direction?: "RIGHT" | "LEFT" | "DOWN" | "UP";
      nodeSpacing?: number;
      layerSpacing?: number;
      edgeRouting?: "ORTHOGONAL" | "SPLINES" | string;
    };
  };
  nodes: Array<{
    id: string;
    type: string;
    data: { label: string; kind?: string };
    position: { x: number; y: number };
    width?: number;
    height?: number;
  }>;
  edges: Array<{
    id: string;
    source: string;
    target: string;
    label?: string;
  }>;
};

async function layoutWithElk(nodes: any[], edges: any[], layout: GraphJson["meta"]["layout"]) {
  const elk = new ELK();
  const opts = layout ?? {};

  const elkGraph = {
    id: "root",
    layoutOptions: {
      "elk.algorithm": "layered",
      "elk.direction": opts.direction ?? "RIGHT",
      "elk.spacing.nodeNode": String(opts.nodeSpacing ?? 60),
      "elk.layered.spacing.nodeNodeBetweenLayers": String(opts.layerSpacing ?? 120),
      "elk.edgeRouting": opts.edgeRouting ?? "ORTHOGONAL",
    },
    children: nodes.map((n) => ({
      id: n.id,
      width: n.width ?? 220,
      height: n.height ?? 60,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      sources: [e.source],
      targets: [e.target],
    })),
  };

  const out = await elk.layout(elkGraph);

  const pos = new Map<string, { x: number; y: number }>();
  for (const c of out.children ?? []) pos.set(c.id, { x: c.x ?? 0, y: c.y ?? 0 });

  return {
    nodes: nodes.map((n) => ({ ...n, position: pos.get(n.id) ?? n.position })),
    edges,
  };
}

export default function App() {
  const [graph, setGraph] = useState<GraphJson | null>(null);
  const [nodes, setNodes] = useState<any[]>([]);
  const [edges, setEdges] = useState<any[]>([]);

  useEffect(() => {
    (async () => {
      const res = await fetch(`${import.meta.env.BASE_URL}graph.json`);
      const data = (await res.json()) as GraphJson;
      setGraph(data);

      const styledNodes = data.nodes.map((n) => ({
        ...n,
        style:
          n.data?.kind === "engine"
            ? { border: "1px solid #999", borderRadius: 10, padding: 8 }
            : { border: "1px solid #bbb", borderRadius: 10, padding: 8 },
      }));

      const laidOut = await layoutWithElk(styledNodes, data.edges, data.meta.layout);
      setNodes(laidOut.nodes);
      setEdges(laidOut.edges);
    })();
  }, []);

  return (
    <div className="shell">
      <header className="topbar">
        <div className="title">Diagram Layout Demo</div>
        <div className="actions">
          <button
            onClick={async () => {
              if (!graph) return;
              const laidOut = await layoutWithElk(nodes, edges, graph.meta.layout);
              setNodes(laidOut.nodes);
              setEdges(laidOut.edges);
            }}
          >
            Re-layout
          </button>
        </div>
      </header>

      <div className="canvas">
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
    </div>
  );
}
