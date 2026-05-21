import { createGraphProject, processGraphProject } from "../packages/engine2/src";
import { printStats } from "./utils/printStats";
import { saveFile, rootPath } from "./utils/saveFile";


export const runApi1 = async () => {
    const root = rootPath("../out/acs-api1");
    console.log("\n\n\nAnalizando:", root);


    const p = createGraphProject({
        root,
        include: [
            "src/**/*.*",
        ],
        exclude: [
            "**/*.test.ts",
            "node_modules",
            "*/shared/utils/**/*.*",
            "*/shared/constants/**/*.*",
            "*/shared/infra/sql/**/*.*",
            "**/help/logger",
            //"*/file-generator/helpers/*.ts",
        ],
    });

    console.log(`Proyecto configurado\n`);

    const data = processGraphProject(p);
    printStats(data, "Graph");
    saveFile(rootPath("../out/graph-api1.json"), data);
};

runApi1().catch(console.error);
