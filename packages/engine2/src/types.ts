import { Project as TMProject, SourceFile } from "ts-morph";


export type GraphProject = {
    root: string;
    sourceFiles: SourceFile[];
    project: TMProject;
    getRelativePath: (source: SourceFile) => string;
    isVisited: (relPath: string) => boolean;
    markVisited: (relPath: string) => void;
}