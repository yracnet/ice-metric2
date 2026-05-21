import { Project as TMProject, SourceFile } from "ts-morph";

export interface GraphProjectOptions {
    root: string;
    include?: string[];
    exclude?: string[];
    tsConfigPath?: string;
}

export interface GraphProjectContext {
    root: string;
    sourceFiles: SourceFile[];
    project: TMProject;
}
