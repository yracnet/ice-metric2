import { createGraphProject, processGraphProject } from "../packages/engine2/src";
import { printStats } from "./utils/printStats";
import { saveFile, rootPath } from "./utils/saveFile";


export const runApi2 = async () => {
    const root = rootPath("../out/acs-api2");
    console.log("\n\n\nAnalizando:", root);

    const p = createGraphProject({
        root,
        include: [
            ".api/**/*.*",
            "src2/**/*.*"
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
    console.log("\n" + "=".repeat(60));
    saveFile(rootPath("../out/graph-api2.json"), data);
};

runApi2().catch(console.error);
