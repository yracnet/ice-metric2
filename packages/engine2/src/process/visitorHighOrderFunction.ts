import {
    Node,
    FunctionDeclaration,
    ArrowFunction,
    FunctionExpression,
    ObjectLiteralExpression,
    PropertyAssignment,
} from "ts-morph";
import { createNodeId } from "./common";
import type { NextVisitor, ParamVisitor } from "./types";

// ── HOF detection ─────────────────────────────────────────────────────────────

/**
 * Returns true if the function's return type itself has call signatures,
 * i.e.  `() => (req, res) => void`  or  `(opts) => RequestHandler`.
 */
const returnsFunction = (fn: FunctionDeclaration | ArrowFunction | FunctionExpression): boolean => {
    try {
        const returnType = fn.getReturnType();
        return returnType.getCallSignatures().length > 0;
    } catch {
        return false;
    }
};

// ── register a single HOF node ────────────────────────────────────────────────

const registerHof = (
    p: ParamVisitor,
    name: string,
    fn: FunctionDeclaration | ArrowFunction | FunctionExpression,
): void => {
    const file = p.project.getRelativePath(p.source);
    const id = createNodeId(name, fn, "function");  // same key as visitorPureFunction — hof wins via addNode dedup
    p.builder.addNode(id, {
        name,
        type: "hof",
        file,
        line: fn.getStartLineNumber()
    });
};

// ── public entry point ────────────────────────────────────────────────────────

/**
 * Registers every function declaration that RETURNS a function type as a "hof"
 * node.  Must run BEFORE visitorPureFunction so that addNode's dedup guard
 * preserves the "hof" type (pureFunction's attempt to register as "function"
 * is silently skipped since the id already exists).
 *
 * Edge emission (factory edges) is handled automatically in processCalleeRef
 * which checks calleeNode.type === "hof" and uses "factory" instead of "call".
 */
export const visitorHighOrderFunction: NextVisitor = (p, _next) => {
    const file = p.project.getRelativePath(p.source);

    p.source.getFunctions().forEach((fn) => {
        if (!returnsFunction(fn)) return;
        const name = fn.getName();
        if (!name) return;
        registerHof(p, name, fn);
    });

    p.source.getVariableDeclarations().forEach((varDecl) => {
        const name = varDecl.getName();
        const init = varDecl.getInitializer();
        if (!init) return;

        if (Node.isArrowFunction(init) || Node.isFunctionExpression(init)) {
            if (!returnsFunction(init as ArrowFunction | FunctionExpression)) return;
            registerHof(p, name, init as ArrowFunction | FunctionExpression);
        } else if (Node.isObjectLiteralExpression(init)) {
            (init as ObjectLiteralExpression).getProperties().forEach(prop => {
                if (!Node.isPropertyAssignment(prop)) return;
                const propName = (prop as PropertyAssignment).getName();
                const propInit = (prop as PropertyAssignment).getInitializer();
                if (!propInit || (!Node.isArrowFunction(propInit) && !Node.isFunctionExpression(propInit))) return;
                if (!returnsFunction(propInit as ArrowFunction | FunctionExpression)) return;
                registerHof(p, propName, propInit as ArrowFunction | FunctionExpression);
            });
        }
    });

    p.source.getExportAssignments().forEach((assignment) => {
        if (assignment.isExportEquals()) return;
        const expr = assignment.getExpression();
        if (Node.isArrowFunction(expr) || Node.isFunctionExpression(expr)) {
            if (!returnsFunction(expr as ArrowFunction | FunctionExpression)) return;
            registerHof(p, "default", expr as ArrowFunction | FunctionExpression);
        }
    });
};
