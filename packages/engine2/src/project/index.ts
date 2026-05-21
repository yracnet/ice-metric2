import path from "path";
import { globSync } from "glob";
import { Project as TMProject, SourceFile } from "ts-morph";
import { GraphProjectOptions } from "./types";
import { GraphProject } from "../types";

const resolveFiles = (root: string, include: string[], exclude: string[]): string[] => {
    const files = globSync(include, {
        cwd: root,
        ignore: exclude,
    });
    return files.map((f: string) => path.join(root, f));
};

export const createGraphProject = (options: GraphProjectOptions): GraphProject => {
    const includePatterns = options.include || ["src/**/*.ts?(x)"];
    const excludePatterns = options.exclude || ["**/node_modules/**", "**/dist/**"];

    const filePaths = resolveFiles(options.root, includePatterns, excludePatterns);
    console.log(`Archivos resueltos: ${filePaths.length}`);

    const tsProject = new TMProject({
        tsConfigFilePath: path.join(options.root, options.tsConfigPath ?? 'tsconfig.json'),
        compilerOptions: {
            allowJs: true,
            skipLibCheck: true,
        },
    });

    const sourceFiles = tsProject.addSourceFilesAtPaths(filePaths);

    const visited = new Set<string>();

    return {
        root: options.root,
        sourceFiles,
        project: tsProject,
        getRelativePath: (source: SourceFile) =>
            path.relative(options.root, source.getFilePath()).replaceAll('\\', '/'),
        isVisited: (relPath: string) => visited.has(relPath),
        markVisited: (relPath: string) => visited.add(relPath),
    };
};
