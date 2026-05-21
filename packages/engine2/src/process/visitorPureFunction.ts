import {
    Node,
    FunctionDeclaration,
    ArrowFunction,
    FunctionExpression,
    ObjectLiteralExpression,
    PropertyAssignment,
    VariableDeclaration,
} from "ts-morph";
import { createNodeId, scanCalls } from "./common";
import { NextVisitor, ParamVisitor } from "./types";

// ── pass 1: register a single function node ───────────────────────────────────

const registerFn = (
    file: string,
    fn: FunctionDeclaration | ArrowFunction | FunctionExpression,
    name: string,
    nodeType: "function" | "function-private",
    p: ParamVisitor,
): string => {
    const id = createNodeId(name, fn, nodeType);
    p.builder.addNode(id, { name, type: nodeType, file, line: fn.getStartLineNumber() });
    return id;
};

const isExportedVarDecl = (varDecl: VariableDeclaration): boolean => {
    const stmt = varDecl.getVariableStatement();
    return stmt ? stmt.hasExportKeyword() : false;
};

// ── per-function processing (declare + scan) ──────────────────────────────────

const processFunctionDeclaration = (
    p: ParamVisitor,
    fn: FunctionDeclaration,
    next: NextVisitor,
): void => {
    const name = fn.getName();
    if (!name) return;
    const file = p.project.getRelativePath(p.source);
    const nodeType: "function" | "function-private" = fn.isExported() ? "function" : "function-private";
    const id = registerFn(file, fn, name, nodeType, p);
    const body = fn.getBody();
    if (body) scanCalls(body, id, p, next);
};

const processArrowOrFunctionExpr = (
    p: ParamVisitor,
    name: string,
    fn: ArrowFunction | FunctionExpression,
    isPublic: boolean,
    next: NextVisitor,
): void => {
    const file = p.project.getRelativePath(p.source);
    const nodeType: "function" | "function-private" = isPublic ? "function" : "function-private";
    const id = registerFn(file, fn, name, nodeType, p);
    const body = fn.getBody();
    if (body) scanCalls(body, id, p, next);
};

// ── public entry point ────────────────────────────────────────────────────────

export const visitorPureFunction: NextVisitor = (p, next) => {
    p.source.getFunctions().forEach((fn) => {
        processFunctionDeclaration(p, fn, next);
    });

    p.source.getVariableDeclarations().forEach((varDecl) => {
        const name = varDecl.getName();
        const init = varDecl.getInitializer();
        if (!init) return;
        const isPublic = isExportedVarDecl(varDecl as VariableDeclaration);

        if (Node.isArrowFunction(init) || Node.isFunctionExpression(init)) {
            processArrowOrFunctionExpr(p, name, init as ArrowFunction | FunctionExpression, isPublic, next);
        } else if (Node.isObjectLiteralExpression(init)) {
            // e.g. export const controller = { method: (req, res) => { ... } }
            (init as ObjectLiteralExpression).getProperties().forEach(prop => {
                if (!Node.isPropertyAssignment(prop)) return;
                const propName = (prop as PropertyAssignment).getName();
                const propInit = (prop as PropertyAssignment).getInitializer();
                if (!propInit || (!Node.isArrowFunction(propInit) && !Node.isFunctionExpression(propInit))) return;
                processArrowOrFunctionExpr(p, propName, propInit as ArrowFunction | FunctionExpression, isPublic, next);
            });
        }
    });

    // Handle `export default () => {}` and `export default function() {}`
    p.source.getExportAssignments().forEach((assignment) => {
        if (assignment.isExportEquals()) return; // skip `export = x`
        const expr = assignment.getExpression();
        if (Node.isArrowFunction(expr) || Node.isFunctionExpression(expr)) {
            processArrowOrFunctionExpr(p, "default", expr as ArrowFunction | FunctionExpression, true, next);
        } else if (Node.isFunctionDeclaration(expr)) {
            const file = p.project.getRelativePath(p.source);
            const id = registerFn(file, expr, "default", "function", p);
            const body = (expr as FunctionDeclaration).getBody();
            if (body) scanCalls(body, id, p, next);
        }
    });
};
