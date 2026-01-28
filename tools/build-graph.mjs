import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

function readYaml(p) {
  return yaml.load(fs.readFileSync(p, "utf8"));
}

const root = process.cwd();
const configPath = path.join(root, "diagram", "graph.config.yaml");
const config = readYaml(configPath);

const tablesPath = path.join(root, config.wiring.tablesFrom);
const enginesPath = path.join(root, config.wiring.enginesFrom);

const tablesDoc = readYaml(tablesPath);
const enginesDoc = readYaml(enginesPath);

const nodes = [];
const edges = [];

function addNode(id, label, kind) {
  nodes.push({
    id,
    type: "default",
    data: { label, kind },
    position: { x: 0, y: 0 } // layout happens later
  });
}

function addEdge(source, target, rel) {
  edges.push({
    id: `${source}->${target}:${rel}`,
    source,
    target,
    label: rel
  });
}

// tables
for (const t of tablesDoc.tables ?? []) {
  addNode(t.id, t.label ?? t.id, "table");
}

// engines + read/write edges
for (const e of enginesDoc.engines ?? []) {
  addNode(e.id, e.label ?? e.id, "engine");

  for (const r of e.reads ?? []) addEdge(e.id, r, "reads");
  for (const w of e.writes ?? []) addEdge(e.id, w, "writes");
}

const out = {
  meta: {
    generatedAt: new Date().toISOString(),
    layout: config.layout
  },
  nodes,
  edges
};

fs.writeFileSync(path.join(root, "graph.json"), JSON.stringify(out, null, 2), "utf8");
console.log(`Wrote graph.json with ${nodes.length} nodes and ${edges.length} edges.`);
