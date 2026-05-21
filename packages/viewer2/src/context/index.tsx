import { createContext, useContext, useState, useRef } from "react";
import type { MutableRefObject } from "react";
import type { Core as CyCore } from "cytoscape";

// ── domain types ──────────────────────────────────────────────────────────────

export interface GraphNode {
  id: string;
  name?: string;
  label?: string;
  type?: string;
  file?: string;
  line?: number;
  [key: string]: unknown;
}

export interface GraphEdge {
  id?: string;
  from: string;
  to: string;
  type?: string;
  label?: string;
  name?: string;
  weight?: number;
}

export interface Position {
  x: number;
  y: number;
}

export type PositionMap = Record<string, Position>;

// ── context value ─────────────────────────────────────────────────────────────

export interface GraphContextValue {
  nodes: GraphNode[];
  setNodes: React.Dispatch<React.SetStateAction<GraphNode[]>>;
  edges: GraphEdge[];
  setEdges: React.Dispatch<React.SetStateAction<GraphEdge[]>>;
  roots: string[];
  setRoots: React.Dispatch<React.SetStateAction<string[]>>;
  hidden: Set<string>;
  setHidden: React.Dispatch<React.SetStateAction<Set<string>>>;
  position: PositionMap;
  setPosition: React.Dispatch<React.SetStateAction<PositionMap>>;
  /** Shared mutable container for position undo/redo stacks — consumed by usePositionHistory() */
  posHistoryRef: MutableRefObject<{
    past: PositionMap[];
    future: PositionMap[];
    cur: PositionMap;
  }>;
  /** Ids of nodes currently selected in Cytoscape */
  selected: Set<string>;
  setSelected: React.Dispatch<React.SetStateAction<Set<string>>>;
  /** Mutable ref to the live Cytoscape instance — set by GraphCanvas */
  cyRef: MutableRefObject<CyCore | null>;
}

const GraphContext = createContext<GraphContextValue | null>(null);

// ── provider ──────────────────────────────────────────────────────────────────

export interface InitData {
  nodes?: GraphNode[];
  edges?: GraphEdge[];
  roots?: string[];
}

export const GraphProvider = ({
  initData,
  children,
}: {
  initData?: InitData;
  children: React.ReactNode;
}) => {
  const [nodes, setNodes] = useState<GraphNode[]>(initData?.nodes ?? []);
  const [edges, setEdges] = useState<GraphEdge[]>(initData?.edges ?? []);
  const [roots, setRoots] = useState<string[]>(initData?.roots ?? []);
  const [hidden, setHidden] = useState<Set<string>>(
    () => new Set((initData?.nodes ?? []).map((n) => n.id)),
  );
  const [position, setPosition] = useState<PositionMap>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const posHistoryRef = useRef<{
    past: PositionMap[];
    future: PositionMap[];
    cur: PositionMap;
  }>({
    past: [],
    future: [],
    cur: {},
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const cyRef = useRef<CyCore | null>(null) as MutableRefObject<CyCore | null>;

  return (
    <GraphContext.Provider
      value={{
        nodes,
        setNodes,
        edges,
        setEdges,
        roots,
        setRoots,
        hidden,
        setHidden,
        position,
        setPosition,
        posHistoryRef,
        selected,
        setSelected,
        cyRef,
      }}
    >
      {children}
    </GraphContext.Provider>
  );
};

// ── hook ──────────────────────────────────────────────────────────────────────

export const useGraph = (): GraphContextValue => {
  const ctx = useContext(GraphContext);
  if (!ctx) throw new Error("useGraph must be used inside <GraphProvider>");
  return ctx;
};
