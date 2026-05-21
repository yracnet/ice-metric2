import { GraphBuilder } from "../builder";
import { GraphProject } from "../types";
import { SourceFile, ClassDeclaration } from "ts-morph";

export type ThisPropInfo = { className: string; file: string };

export type ParamVisitor = {
    source: SourceFile;
    project: GraphProject;
    builder: GraphBuilder;
    /** Maps `this.propName` → concrete class info (built from constructor assignments). */
    thisPropertyMap?: Map<string, ThisPropInfo>;
}

export type NextVisitor = (p: ParamVisitor, next: NextVisitor) => void;

export type ParamClassVisitor = ParamVisitor & {
    className: string;
    classId: string;
    classDecl: ClassDeclaration;
}

export type NextClassVisitor = (p: ParamClassVisitor, next: NextVisitor) => void;