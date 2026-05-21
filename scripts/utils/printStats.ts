import path from "path";
import { GraphData } from "../../packages/engine/src";
import { fileURLToPath } from "url";

export function printStats(data: GraphData, title: string) {
    const nodesByType = data.nodes.reduce<Record<string, number>>((acc, n) => {
        acc[n.type] = (acc[n.type] ?? 0) + 1;
        return acc;
    }, {});

    const edgesByType = data.edges.reduce<Record<string, number>>((acc, e) => {
        acc[e.type] = (acc[e.type] ?? 0) + 1;
        return acc;
    }, {});

    console.log(`Stats: ${title}`);
    console.log(`   Nodes : ${data.nodes.length}`);
    Object.entries(nodesByType).sort().forEach(([type, count]) =>
        console.log(`     ${type.padEnd(12)} ${count}`)
    );
    console.log(`   Edges : ${data.edges.length}`);
    Object.entries(edgesByType).sort().forEach(([type, count]) =>
        console.log(`     ${type.padEnd(12)} ${count}`)
    );
}