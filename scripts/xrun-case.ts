#!/usr/bin/env bun

import { createGraphProject, processGraphProject } from "../packages/engine2/src";
import { saveFile, rootPath } from "./utils/saveFile";
import { processCollapseClass3 } from "../packages/viewer/src/pages/main/options/processors/collapseClass3";
import { printStats } from "./utils/printStats";


const caseName = process.argv[2];

if (!caseName) {
    console.error("❌ Uso: bun scripts/run-case.ts <case>");
    console.error("   Ejemplo: bun scripts/run-case.ts case20");
    process.exit(1);
}

const main = async () => {
    console.clear();
    console.log(`Analizando ${caseName}...`);
    const p = createGraphProject({
        root: rootPath("cases"),
        include: [`src/${caseName}/**/*.{ts,js}`],
        exclude: ["**/*.test.ts", "node_modules/*"],
    });
    const data = processGraphProject(p);
    printStats(data, "Graph");
    saveFile(rootPath("packages/viewer/data/graph.json"), data);
    console.log(`\n`);
};

main().catch(console.error);
