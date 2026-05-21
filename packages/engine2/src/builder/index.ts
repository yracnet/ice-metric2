import path from "path";
import type {
    NodeProps,
    EdgeProps,
    EdgeType,
    NodeData,
    EdgeData,
} from "./types.js";

export type * from "./types.js";

export const graphBuilder = () => {
    const nodes = new Map<string, NodeData>();
    const edges = new Map<string, EdgeData>();
    // secondary index: `${name}::${file}` → nodeId  (O(1) lookup, unique per file)
    const nameFileIndex = new Map<string, string>();
    const pendingEdges: Array<{
        source: string;
        calleeName: string;
        calleeFile: string;
        edgeType?: EdgeType;
    }> = [];

    const addNode = (id: string, props: NodeProps) => {
        if (!nodes.has(id)) {
            nodes.set(id, { id, ...props });
            nameFileIndex.set(`${props.name}::${props.file}`, id);
        }
    }

    const getNode = (id: string): NodeData | undefined => {
        return nodes.get(id);
    }

    /** Lookup a node by its name + the file it was declared in. */
    const findNode = (name: string, file: string): NodeData | undefined => {
        const id = nameFileIndex.get(`${name}::${file}`);
        return id ? nodes.get(id) : undefined;
    }

    const addPendingEdge = (
        source: string,
        calleeName: string,
        calleeFile: string,
        edgeType?: EdgeType,
    ) => {
        pendingEdges.push({ source, calleeName, calleeFile, edgeType });
    }

    const resolvePendingEdges = () => {
        pendingEdges.forEach((pending) => {
            const exact = findNode(pending.calleeName, pending.calleeFile);
            if (!exact) return;
            const targets: NodeData[] = [exact];

            targets.forEach((target) => {
                const edgeType: EdgeType = pending.edgeType
                    ?? (target.type === "hof" ? "factory"
                        : target.type === "router" ? "middleware"
                            : "call");
                addEdge(pending.source, target.id, { type: edgeType, name: edgeType });
            });
        });
        pendingEdges.length = 0;
    }

    const addEdge = (source: string, target: string, props: EdgeProps) => {
        const id = `${source}:${target}`;
        if (!edges.has(id)) {
            edges.set(id, {
                id,
                source,
                target,
                ...props,
            });
        }
        return this;
    }

    const getEdge = (id: string): EdgeData | undefined => {
        return edges.get(id);
    }

    const calcWeight = (fromFile: string, toFile: string): number => {
        const fromDir = path.dirname(fromFile);
        const toDir = path.dirname(toFile);
        const rel = path.relative(fromDir, toDir).replaceAll('\\', '/');
        if (!rel || rel === '.') return 0;
        return rel.split('/').filter((seg) => seg.length > 0 && seg !== '.').length;
    }

    const build = (): any => {
        const nodeList = Array.from(nodes.values());
        const edgeList = Array.from(edges.values());
        const toIds = new Set(nodeList.map(e => e.target));
        const roots = Array.from(nodes.keys())
            .filter(nodeId => !toIds.has(nodeId))
            .map(nodeId => {
                const node = nodes.get(nodeId)!;
                return { id: nodeId, type: node.type };
            });
        return {
            //elements: [...nodes, ...edges],
            nodes: nodeList.map(it => {
                return {
                    id: it.id,
                    name: it.name,
                    label: `${it.name}\n${it.file}:${it.line}`,
                    file: it.file,
                    line: it.line,
                    type: it.type,
                }
            }),
            edges: edgeList.map(it => {
                const from = nodes.get(it.source)!;
                const to = nodes.get(it.target)!;
                const weight = calcWeight(from.file, to.file);
                return {
                    id: it.id,
                    from: it.source,
                    to: it.target,
                    type: it.type,
                    name: it.name,
                    label: `${it.name} [${weight}]`,
                    weight
                }
            }),
            roots,
        };
    }

    return {
        addNode,
        getNode,
        findNode,
        addEdge,
        addPendingEdge,
        resolvePendingEdges,
        getEdge,
        build,
    }
}

export type GraphBuilder = ReturnType<typeof graphBuilder>;
