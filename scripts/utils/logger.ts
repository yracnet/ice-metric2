import { Edge, Node, GraphData } from "../../packages/engine/src";

export function printEdgesByCallOrder(
    data: GraphData,
    limit: number = -1
) {
    const { nodes, edges, roots } = data;
    const nodeMap = new Map(nodes.map(n => [n.id, n]));

    // from → edges
    const edgesFrom = new Map<string, Edge[]>();
    for (const edge of edges) {
        if (!edgesFrom.has(edge.from)) {
            edgesFrom.set(edge.from, []);
        }
        edgesFrom.get(edge.from)!.push(edge);
    }

    const visited = new Set<string>();
    const rows: any[] = [];

    function walk(nodeId: string): boolean {
        // if (visited.has(nodeId)) return false;
        // visited.add(nodeId);

        const fromNode = nodeMap.get(nodeId);
        const outgoing = edgesFrom.get(nodeId) ?? [];

        for (const edge of outgoing) {
            if (limit !== -1 && rows.length >= limit) {
                return true; // detener todo
            }

            const toNode = nodeMap.get(edge.to);

            rows.push({
                "From File": fromNode?.file,
                "From Type": fromNode?.type,
                "From Label": fromNode?.label,
                "Edge Type": edge.type,
                "To Label": toNode?.label,
                "To Type": toNode?.type,
                "To File": toNode?.file,
            });

            if (walk(edge.to)) {
                return true; // propagar stop hacia arriba
            }
        }

        return false;
    }

    for (const rootId of roots) {
        if (walk(rootId)) break;
    }
    return rows;
}

export function printCallTree(
    data: GraphData,
    limit: number = -1
): string {

    const { nodes, edges, roots } = data;
    const nodeMap = new Map(nodes.map(n => [n.id, n]));

    const edgesFrom = new Map<string, Edge[]>();
    for (const edge of edges) {
        if (!edgesFrom.has(edge.from)) {
            edgesFrom.set(edge.from, []);
        }
        edgesFrom.get(edge.from)!.push(edge);
    }

    const visited = new Set<string>();
    let count = 0;

    const lines: string[] = [];

    function walk(nodeId: string, prefix: string) {
        if (visited.has(nodeId)) return;
        visited.add(nodeId);

        const node = nodeMap.get(nodeId);
        const children = edgesFrom.get(nodeId) ?? [];

        children.forEach((edge, index) => {
            if (limit !== -1 && count >= limit) return;

            const isLast = index === children.length - 1;
            const branch = isLast ? "└─" : "├─";
            const nextPrefix = prefix + (isLast ? "   " : "│  ");

            const toNode = nodeMap.get(edge.to);

            lines.push(
                `${prefix}${branch}${edge.type ?? "call"}→ ${toNode?.type}:${toNode?.label}`
            );

            count++;

            walk(edge.to, nextPrefix);
        });
    }

    for (const rootId of roots) {
        const rootNode = nodeMap.get(rootId);
        lines.push(`${rootNode?.type}:${rootNode?.label}`);
        walk(rootId, "  ");
    }

    return lines.join("\n");
}