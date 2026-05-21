export type NodeType =
    | "function"
    | "function-private"
    | "class"
    | "method"
    | "method-private"
    | "route"
    | "pipeline"
    | "router"
    | "hof"
    | "lib"
    | "nothing";

export type EdgeType =
    | "call"
    | "middleware"
    | "parameter"
    | "factory"
    | "member"
    | "dependency";


export interface NodeProps {
    name: string;
    type: NodeType;
    file: string;
    line: number;
    [key: string]: unknown;
}

export interface EdgeProps {
    type: EdgeType;
    name: string;
    [key: string]: unknown;
}

// ── Graph data model ─────────────────────────────────────────────────────────

export interface NodeData extends NodeProps {
    id: string;
}

export interface EdgeData extends EdgeProps {
    id: string;
    source: string;
    target: string;
}

export interface GraphNode {
    group: "nodes";
    data: NodeData;
}

export interface GraphEdge {
    group: "edges";
    data: EdgeData;
}

export type GraphElement = GraphNode | GraphEdge;

export interface GraphResult {
    elements: GraphElement[];
    nodes: GraphNode[];
    edges: GraphEdge[];
}
