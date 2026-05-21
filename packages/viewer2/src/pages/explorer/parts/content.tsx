import { useEffect, useRef, useCallback, useMemo, useState } from "react";
import CytoscapeComponent from "react-cytoscapejs";
import { useGraph } from "@ctx";
import {
  useGraphElements,
  useGraphStylesheet,
  usePositionHistory,
} from "@ctx/hooks";

// ── Legend ────────────────────────────────────────────────────────────────────

const NODE_LABELS: Record<string, string> = {
  function: "Función pura",
  "function-private": "Función privada",
  method: "Método de clase",
  "method-private": "Método privado",
  class: "Clase",
  hof: "Función de orden superior",
  route: "Ruta HTTP",
  router: "Router (configuración)",
  pipeline: "Pipeline de middlewares",
  lib: "Librería externa",
};

const NODE_ORDER = [
  "function",
  "function-private",
  "method",
  "method-private",
  "class",
  "hof",
  "route",
  "router",
  "pipeline",
  "lib",
] as const;

type NodeLegendSymbol = {
  type: string;
  shape: string;
  bg: string;
  border: string;
  borderStyle?: string;
  polygonPoints?: string;
  label: string;
};

const buildNodeSymbolsFromStylesheet = (
  stylesheet: any[],
): NodeLegendSymbol[] => {
  const byType = new Map<string, NodeLegendSymbol>();

  stylesheet.forEach((entry) => {
    if (!entry?.selector?.startsWith("node[type=")) return;
    const m = /^node\[type="([^"]+)"\]$/.exec(entry.selector);
    if (!m) return;
    const type = m[1];
    const style = entry.style ?? {};
    byType.set(type, {
      type,
      shape: style.shape ?? "ellipse",
      bg: style["background-color"] ?? "#cccccc",
      border: style["border-color"] ?? "#000",
      borderStyle: style["border-style"],
      polygonPoints: style["shape-polygon-points"],
      label: NODE_LABELS[type] ?? type,
    });
  });

  const out: NodeLegendSymbol[] = [];
  NODE_ORDER.forEach((type) => {
    const found = byType.get(type);
    if (found) out.push(found);
  });
  return out;
};

const EDGE_SYMBOLS = [
  {
    color: "#95A5A6",
    dash: "solid",
    arrow: "triangle",
    label: "Llamada / USE (call)",
  },
  {
    color: "#3498DB",
    dash: "dashed",
    arrow: "triangle",
    label: "Middleware (inyección)",
  },
  {
    color: "#9B59B6",
    dash: "solid",
    arrow: "circle",
    label: "Miembro de clase (member)",
  },
  {
    color: "#FFA500",
    dash: "solid",
    arrow: "triangle",
    label: "Fábrica / HOF (factory)",
  },
  {
    color: "#FF6B9D",
    dash: "dotted",
    arrow: "triangle",
    label: "Parámetro (parameter)",
  },
  // {
  //   color: "#fc9e9e",
  //   dash: "dotted",
  //   arrow: "none",
  //   label: "No utilizado (unused)",
  // },
] as const;

/** SVG mini-node respecting cytoscape shape */
const NodeShape = ({
  shape,
  bg,
  border,
  borderStyle,
  polygonPoints,
}: {
  shape: string;
  bg: string;
  border: string;
  borderStyle?: string;
  polygonPoints?: string;
}) => {
  const s = 18;
  const sw = 1.5;
  const strokeDasharray = borderStyle === "dashed" ? "3,2" : undefined;
  const common = { fill: bg, stroke: border, strokeWidth: sw, strokeDasharray };
  if (shape === "ellipse")
    return (
      <svg width={s} height={s}>
        <ellipse
          cx={s / 2}
          cy={s / 2}
          rx={s / 2 - 1}
          ry={s / 2 - 2}
          {...common}
        />
      </svg>
    );
  if (shape === "rectangle")
    return (
      <svg width={s} height={s}>
        <rect x={1} y={3} width={s - 2} height={s - 6} {...common} />
      </svg>
    );
  if (shape === "diamond")
    return (
      <svg width={s} height={s}>
        <polygon
          points={`${s / 2},1 ${s - 1},${s / 2} ${s / 2},${s - 1} 1,${s / 2}`}
          {...common}
        />
      </svg>
    );
  if (shape === "pentagon") {
    const cx = s / 2,
      cy = s / 2,
      r = s / 2 - 1;
    const pts = Array.from({ length: 5 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(" ");
    return (
      <svg width={s} height={s}>
        <polygon points={pts} {...common} />
      </svg>
    );
  }
  if (shape === "hexagon") {
    const cx = s / 2,
      cy = s / 2,
      r = s / 2 - 1;
    const pts = Array.from({ length: 6 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 6 - Math.PI / 2;
      return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
    }).join(" ");
    return (
      <svg width={s} height={s}>
        <polygon points={pts} {...common} />
      </svg>
    );
  }
  if (shape === "polygon") {
    const pts = (polygonPoints ?? "-1 0 -0.5 -1 0.5 -1 1 0 0.5 1 -0.5 1")
      .trim()
      .split(/\s+/)
      .map(Number);
    const xy: string[] = [];
    for (let i = 0; i < pts.length - 1; i += 2) {
      const x = pts[i];
      const y = pts[i + 1];
      const sx = 1 + ((x + 1) / 2) * (s - 2);
      const sy = 1 + ((y + 1) / 2) * (s - 2);
      xy.push(`${sx},${sy}`);
    }
    return (
      <svg width={s} height={s}>
        <polygon points={xy.join(" ")} {...common} />
      </svg>
    );
  }
  // circle (router, pipeline)
  return (
    <svg width={s} height={s}>
      <circle cx={s / 2} cy={s / 2} r={s / 2 - 1} {...common} />
    </svg>
  );
};

/** SVG mini-edge line */
const EdgeLine = ({
  color,
  dash,
  arrow,
}: {
  color: string;
  dash: string;
  arrow: string;
}) => {
  const w = 28,
    h = 10,
    mid = h / 2;
  const strokeDash =
    dash === "dashed" ? "4,3" : dash === "dotted" ? "1,3" : undefined;
  return (
    <svg width={w} height={h}>
      <line
        x1={2}
        y1={mid}
        x2={w - 6}
        y2={mid}
        stroke={color}
        strokeWidth={1.5}
        strokeDasharray={strokeDash}
      />
      {arrow === "triangle" && (
        <polygon
          points={`${w - 6},${mid - 3} ${w - 1},${mid} ${w - 6},${mid + 3}`}
          fill={color}
        />
      )}
      {arrow === "circle" && (
        <circle cx={w - 4} cy={mid} r={2.5} fill={color} />
      )}
    </svg>
  );
};

const Legend = ({ nodeSymbols }: { nodeSymbols: NodeLegendSymbol[] }) => {
  const [open, setOpen] = useState(false);
  const baseStyle: React.CSSProperties = {
    position: "absolute",
    bottom: 12,
    left: 12,
    zIndex: 10,
    background: "var(--mantine-color-body)",
    border: "1px solid var(--mantine-color-default-border)",
    borderRadius: 6,
    boxShadow: "0 2px 8px rgba(0,0,0,.15)",
    fontFamily: "var(--mantine-font-family)",
    fontSize: 10,
    userSelect: "none",
    minWidth: 320,
  };
  return (
    <div style={baseStyle}>
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 5,
          width: "100%",
          padding: "4px 8px",
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "var(--mantine-color-dimmed)",
          fontSize: 10,
        }}
      >
        <span style={{ fontSize: 12 }}>{open ? "▾" : "▸"}</span>
        Nomenclatura del grafo
      </button>
      {open && (
        <div
          style={{
            padding: "4px 8px 8px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
            alignItems: "start",
          }}
        >
          <div>
            <div
              style={{
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.4px",
                marginBottom: 4,
                color: "var(--mantine-color-dimmed)",
              }}
            >
              Nodos
            </div>
            {nodeSymbols.map((n) => (
              <div
                key={n.type}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 3,
                }}
              >
                <NodeShape
                  shape={n.shape}
                  bg={n.bg}
                  border={n.border}
                  borderStyle={n.borderStyle}
                  polygonPoints={n.polygonPoints}
                />
                <span
                  style={{
                    color: "var(--mantine-color-text)",
                    lineHeight: 1.3,
                  }}
                >
                  {n.label}
                </span>
              </div>
            ))}
          </div>
          <div>
            <div
              style={{
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.4px",
                marginBottom: 4,
                color: "var(--mantine-color-dimmed)",
              }}
            >
              Aristas
            </div>
            {EDGE_SYMBOLS.map((e) => (
              <div
                key={e.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  marginBottom: 3,
                }}
              >
                <EdgeLine color={e.color} dash={e.dash} arrow={e.arrow} />
                <span
                  style={{
                    color: "var(--mantine-color-text)",
                    lineHeight: 1.3,
                  }}
                >
                  {e.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ── Layout ────────────────────────────────────────────────────────────────────

const LAYOUT = {
  name: "cose",
  animate: false,
  nodeSpacing: 20,
  padding: 30,
  randomize: false,
};

const Content = ({ onNodeClick }: { onNodeClick?: (id: string) => void }) => {
  const { hidden, position, cyRef, setSelected } = useGraph();
  const { setPositionWithHistory } = usePositionHistory();
  const elements = useGraphElements();
  const stylesheet = useGraphStylesheet();
  const nodeSymbols = useMemo(
    () => buildNodeSymbolsFromStylesheet(stylesheet as any[]),
    [stylesheet],
  );
  const initialFitDone = useRef(false);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || Object.keys(position).length === 0) return;
    cy.batch(() => {
      Object.entries(position).forEach(([id, pos]) => {
        const node = cy.getElementById(id);
        if (node.length) node.position(pos);
      });
    });
    if (!initialFitDone.current) {
      initialFitDone.current = true;
      cy.fit(undefined, 30);
    }
  }, [position]);

  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.batch(() => {
      cy.nodes().forEach((n) => {
        n.style("display", hidden.has(n.id()) ? "none" : "element");
      });
      cy.edges().forEach((e) => {
        const hide = hidden.has(e.source().id()) || hidden.has(e.target().id());
        e.style("display", hide ? "none" : "element");
      });
    });
  }, [hidden]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onCy = useCallback(
    (cy: any) => {
      if (cyRef.current === cy) return;
      cyRef.current = cy;

      cy.on("tap", "node", (evt: any) => {
        onNodeClick?.(evt.target.id());
      });

      // Sync selected set whenever box/click selection changes
      cy.on("select unselect", "node", () => {
        const ids = new Set<string>();
        cy.nodes(":selected").forEach((n: any) => ids.add(n.id()));
        setSelected(ids);
      });

      cy.on("layoutstop", () => {
        cy.fit(undefined, 30);
      });

      cy.on("dragfree", "node", () => {
        const pos: Record<string, { x: number; y: number }> = {};
        cy.nodes().forEach((n: any) => {
          pos[n.id()] = { ...n.position() };
        });
        setPositionWithHistory(pos);
      });
    },
    [onNodeClick, setPositionWithHistory, setSelected, cyRef],
  );

  return (
    <div style={{ position: "relative", width: "100%", height: "100dvh" }}>
      <CytoscapeComponent
        cy={onCy}
        elements={elements}
        stylesheet={stylesheet as never}
        layout={LAYOUT}
        boxSelectionEnabled={true}
        style={{
          width: "100%",
          height: "100dvh",
        }}
      />
      <Legend nodeSymbols={nodeSymbols} />
    </div>
  );
};

export default Content;
