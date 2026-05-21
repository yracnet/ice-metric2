import { useCallback } from "react";
import { useGraph } from "./index";
import { STYLESHEET } from "./cyStyle";
import type { GraphNode, GraphEdge, PositionMap } from "./index";

// ── pure utilities ────────────────────────────────────────────────────────────

/** BFS: all descendant ids reachable following from→to edges */
export function computeDescendants(nodeId: string, edges: GraphEdge[]): string[] {
    const visited = new Set<string>();
    const queue = [nodeId];
    while (queue.length) {
        const id = queue.shift()!;
        if (visited.has(id)) continue;
        visited.add(id);
        edges.forEach((e) => { if (e.from === id) queue.push(e.to); });
    }
    visited.delete(nodeId);
    return [...visited];
}

/** Direct child ids of a node */
export function getChildIds(nodeId: string, edges: GraphEdge[]): string[] {
    return edges.filter((e) => e.from === nodeId).map((e) => e.to);
}

// ── derived/computed hooks ────────────────────────────────────────────────────

/** Cytoscape elements array (nodes + edges), nodes carry current position if known */
export const useGraphElements = () => {
    const { nodes, edges, position } = useGraph();
    const MIN_EDGE_WIDTH = 2;
    const MAX_EDGE_WIDTH = 8;

    const weightValues = edges
        .map((e) => Number(e.weight))
        .filter((w) => Number.isFinite(w));

    const minWeight = weightValues.length ? Math.min(...weightValues) : 0;
    const maxWeight = weightValues.length ? Math.max(...weightValues) : 1;

    const toEdgeWidth = (weight?: number) => {
        const w = Number(weight);
        if (!Number.isFinite(w)) return MIN_EDGE_WIDTH;
        if (maxWeight <= minWeight) return (MIN_EDGE_WIDTH + MAX_EDGE_WIDTH) / 2;
        const t = Math.max(0, Math.min(1, (w - minWeight) / (maxWeight - minWeight)));
        const width = MIN_EDGE_WIDTH + t * (MAX_EDGE_WIDTH - MIN_EDGE_WIDTH);
        return Number(width.toFixed(2));
    };

    return [
        ...nodes.map((n) => ({
            group: "nodes" as const,
            data: { ...n },
            ...(position[n.id] ? { position: position[n.id] } : {}),
        })),
        ...edges.map((e, i) => ({
            group: "edges" as const,
            data: {
                id: e.id ?? `e${i}`,
                source: e.from,
                target: e.to,
                type: e.type,
                name: e.name,
                weight: e.weight,
                edgeWidth: toEdgeWidth(e.weight),
                label: e.label,
            },
        })),
    ];
};

export const useGraphStylesheet = () => STYLESHEET;

// ── action hooks ──────────────────────────────────────────────────────────────

/** Toggle visibility of a node; hiding cascades to all descendants */
export const useToggleHidden = () => {
    const { edges, setHidden } = useGraph();
    return useCallback((id: string) => {
        setHidden((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
                computeDescendants(id, edges).forEach((d) => next.add(d));
            }
            return next;
        });
    }, [edges, setHidden]);
};

export const useShowAll = () => {
    const { setHidden } = useGraph();
    return useCallback(() => setHidden(new Set()), [setHidden]);
};

export const useHideAll = () => {
    const { nodes, setHidden } = useGraph();
    return useCallback(() => setHidden(new Set(nodes.map((n) => n.id))), [nodes, setHidden]);
};

// ── snapshot types ────────────────────────────────────────────────────────────

interface LegacySnapshot {
    elements: Array<{
        group: "nodes" | "edges";
        data: Record<string, unknown>;
        position?: { x: number; y: number };
    }>;
    roots?: string[];
    _meta?: { hidden?: string[] };
}

interface NewSnapshot {
    nodes?: GraphNode[];
    edges?: GraphEdge[];
    roots?: string[];
    position?: PositionMap;
    hidden?: string[];
}

type Snapshot = LegacySnapshot | NewSnapshot;

/** Restore full snapshot — handles two formats:
 *  - New: { nodes, edges, roots, position, hidden }
 *  - Legacy: { elements: [{group,data,position},...], _meta: { hidden } }
 */
export const useRestoreSnapshot = () => {
    const { setNodes, setEdges, setRoots, setHidden, setPosition } = useGraph();
    return useCallback((snapshot: Snapshot) => {
        // ── legacy format detection ───────────────────────────────────────────
        if ("elements" in snapshot && Array.isArray(snapshot.elements)) {
            const pos: PositionMap = {};
            const nodes: GraphNode[] = [];
            const edges: GraphEdge[] = [];
            snapshot.elements.forEach((el) => {
                if (el.group === "nodes") {
                    nodes.push(el.data as GraphNode);
                    if (el.position) pos[(el.data as GraphNode).id] = el.position;
                } else if (el.group === "edges") {
                    const d = el.data as Record<string, unknown>;
                    edges.push({
                        id: d.id as string | undefined,
                        from: d.source as string,
                        to: d.target as string,
                        type: d.type as string | undefined,
                        label: d.label as string | undefined,
                        name: d.name as string | undefined,
                        weight: d.weight as number | undefined,
                    });
                }
            });
            setNodes(nodes);
            setEdges(edges);
            setRoots(snapshot.roots ?? []);
            setPosition(pos);
            setHidden(new Set(snapshot._meta?.hidden ?? []));
            return;
        }
        // ── new format ────────────────────────────────────────────────────────
        const snap = snapshot as NewSnapshot;
        if (snap.nodes) setNodes(snap.nodes);
        if (snap.edges) setEdges(snap.edges);
        if (snap.roots) setRoots(snap.roots);
        setPosition(snap.position ?? {});
        setHidden(new Set(snap.hidden ?? []));
    }, [setNodes, setEdges, setRoots, setHidden, setPosition]);
};

/** Serialize current state and trigger browser download */
export const useDownloadSnapshot = () => {
    const { nodes, edges, roots, hidden, position } = useGraph();
    return useCallback(() => {
        const snapshot = { nodes, edges, roots, position, hidden: [...hidden] };
        const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "graph-snapshot.json";
        a.click();
        URL.revokeObjectURL(url);
    }, [nodes, edges, roots, hidden, position]);
};

// ── position history ──────────────────────────────────────────────────────────

/**
 * Provides position state with undo/redo history (up to 50 entries).
 *
 * Usage:
 *   const { position, setPositionWithHistory, undoPosition, redoPosition, canUndo, canRedo } = usePositionHistory();
 *
 * Each call to setPositionWithHistory records the previous state into the shared
 * history stacks (posHistoryRef in context). Calling setPosition directly bypasses
 * history and is intentional (e.g. external snapshot restores).
 *
 * canUndo / canRedo are derived fresh on every render because setPositionWithHistory,
 * undoPosition and redoPosition all call setPosition, which triggers a re-render of
 * all position consumers and therefore gives a consistent snapshot of the stacks.
 */
export const usePositionHistory = () => {
    const { position, setPosition, posHistoryRef } = useGraph();

    const setPositionWithHistory = useCallback(
        (pos: PositionMap | ((prev: PositionMap) => PositionMap)) => {
            const h = posHistoryRef.current;
            const before = h.cur;
            const next = typeof pos === "function" ? pos(before) : pos;
            h.past = [...h.past.slice(-49), before];
            h.future = [];
            h.cur = next;
            setPosition(next);
        },
        [posHistoryRef, setPosition],
    );

    const undoPosition = useCallback(() => {
        const h = posHistoryRef.current;
        if (!h.past.length) return;
        const target = h.past[h.past.length - 1];
        h.past = h.past.slice(0, -1);
        h.future = [h.cur, ...h.future];
        h.cur = target;
        setPosition(target);
    }, [posHistoryRef, setPosition]);

    const redoPosition = useCallback(() => {
        const h = posHistoryRef.current;
        if (!h.future.length) return;
        const target = h.future[0];
        h.future = h.future.slice(1);
        h.past = [...h.past, h.cur];
        h.cur = target;
        setPosition(target);
    }, [posHistoryRef, setPosition]);

    // Derived fresh on every render — safe because any write calls setPosition
    // which triggers a re-render of all position consumers.
    const canUndo = posHistoryRef.current.past.length > 0;
    const canRedo = posHistoryRef.current.future.length > 0;

    return { position, setPositionWithHistory, undoPosition, redoPosition, canUndo, canRedo };
};
