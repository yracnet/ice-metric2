import type { GraphEdge, GraphNode, PositionMap } from "@ctx";

export interface XY {
    x: number;
    y: number;
}

export interface ShowChildrenPlusParams {
    nodes: GraphNode[];
    edges: GraphEdge[];
    parentId: string;
    parentPosition: XY;
    dx: number;
    dy: number;
    prevPosition: PositionMap;
}

export interface ShowChildrenPlusResult {
    nextPosition: PositionMap;
    descendantIds: string[];
}

export const getDescendantIds = (
    parentId: string,
    edges: Array<{ from: string; to: string }>,
): string[] => {
    const visited = new Set<string>();
    const queue = [parentId];

    while (queue.length > 0) {
        const current = queue.shift()!;
        edges.forEach((e) => {
            if (e.from !== current) return;
            if (visited.has(e.to)) return;
            visited.add(e.to);
            queue.push(e.to);
        });
    }

    return [...visited];
};

/**
 * Common signature for recursive children layout strategies.
 * Strategy v1:
 * - Builds BFS levels from `parentId`
 * - Each level advances X by `dx`
 * - Nodes in same level are centered on parent Y using `dy`
 * - Class nodes with persisted position are preserved
 */
export const showChildrenPlus = (
    params: ShowChildrenPlusParams,
): ShowChildrenPlusResult => {
    const {
        nodes,
        edges,
        parentId,
        parentPosition,
        dx,
        dy,
        prevPosition,
    } = params;

    const descendantIds = getDescendantIds(parentId, edges);
    if (descendantIds.length === 0) {
        return { nextPosition: { ...prevPosition }, descendantIds: [] };
    }

    const descendantSet = new Set(descendantIds);
    const nodeById = new Map(nodes.map((n) => [n.id, n]));

    const levels = new Map<number, string[]>();
    const visited = new Set<string>();
    const queue: Array<{ id: string; depth: number }> = [{ id: parentId, depth: 0 }];

    while (queue.length > 0) {
        const { id, depth } = queue.shift()!;
        const children = edges
            .filter((e) => e.from === id && descendantSet.has(e.to))
            .map((e) => e.to)
            .filter((cid) => !visited.has(cid));

        if (children.length > 0) {
            const lvl = depth + 1;
            const acc = levels.get(lvl) ?? [];
            children.forEach((cid) => {
                visited.add(cid);
                acc.push(cid);
                queue.push({ id: cid, depth: lvl });
            });
            levels.set(lvl, acc);
        }
    }

    const nextPosition: PositionMap = { ...prevPosition };

    Array.from(levels.keys())
        .sort((a, b) => a - b)
        .forEach((level) => {
            const ids = levels.get(level) ?? [];
            const n = ids.length;
            if (n === 0) return;

            const x = parentPosition.x + level * dx;
            const isSkipNode = (node: GraphNode | undefined) => (node?.type === "class" || node?.type === "hof");

            if (n === 1) {
                const onlyId = ids[0];
                const node = nodeById.get(onlyId);
                const keepClass = isSkipNode(node) && !!prevPosition[onlyId];
                if (!keepClass) nextPosition[onlyId] = { x, y: parentPosition.y };
                return;
            }

            ids.forEach((cid, i) => {
                const node = nodeById.get(cid);
                const keepClass = isSkipNode(node) && !!prevPosition[cid];
                if (keepClass) return;
                nextPosition[cid] = {
                    x,
                    y: parentPosition.y + (i - (n - 1) / 2) * dy,
                };
            });
        });

    return { nextPosition, descendantIds };
};
