import { graphBuilder } from "../builder";
import { GraphProject } from "../types";
import { visitorClassMethod } from "./visitorClassMethod";
import { visitorPureFunction } from "./visitorPureFunction";
import { visitorHighOrderFunction } from "./visitorHighOrderFunction";
import { visitorExpressRouter } from "./visitorExpressRouter";
import { NextVisitor } from "./types";


const sourceVisitor: NextVisitor = ({ source, project, builder }, nextVisitor) => {
    // HOF must run before pureFunction so "hof" nodes are registered first
    // (addNode's dedup guard keeps "hof" type when pureFunction tries to overwrite with "function")
    visitorClassMethod({ source, project, builder }, nextVisitor);
    visitorHighOrderFunction({ source, project, builder }, nextVisitor);
    visitorPureFunction({ source, project, builder }, nextVisitor);
    visitorExpressRouter({ source, project, builder }, nextVisitor);
}

export const processGraphProject = (project: GraphProject) => {
    const builder = graphBuilder();
    project.sourceFiles.forEach(source => {
        // Mark visited before processing to prevent re-entrant calls from scanCalls.
        project.markVisited(project.getRelativePath(source));
        sourceVisitor({ source, project, builder }, sourceVisitor);
    });
    builder.resolvePendingEdges();
    return builder.build();
}