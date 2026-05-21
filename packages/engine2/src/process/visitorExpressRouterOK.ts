import {
    Node,
    CallExpression,
    Identifier,
    PropertyAccessExpression,
    StringLiteral,
    ArrayLiteralExpression,
    ImportDeclaration,
    ImportClause,
    ImportSpecifier,
    SyntaxKind,
    VariableDeclaration,
    ArrowFunction,
    FunctionExpression,
    FunctionDeclaration,
} from "ts-morph";
import { createId, resolveRef, processCalleeRef } from "./common";
import type { ParamVisitor, NextVisitor } from "./types";

// ── constants ─────────────────────────────────────────────────────────────────

const ROUTE_METHODS = new Set(["get", "post", "put", "delete", "patch", "options", "head", "use"]);

// ── detect express() / Router() ───────────────────────────────────────────────

/** Returns the "express" module specifier if the identifier comes from an express import */
const getExpressModuleSpec = (id: Identifier): string | undefined => {
    const sym = id.getSymbol();
    const decl = sym?.getDeclarations()?.[0];
    if (!decl) return undefined;
    // Default import: `import Express from "express"`
    if (Node.isImportClause(decl)) {
        const importDecl = (decl as ImportClause).getParent();
        if (Node.isImportDeclaration(importDecl))
            return (importDecl as ImportDeclaration).getModuleSpecifierValue();
    }
    // Named import: `import { Router } from "express"`
    if (Node.isImportSpecifier(decl)) {
        const importDecl = (decl as ImportSpecifier).getParent()?.getParent()?.getParent();
        if (importDecl && Node.isImportDeclaration(importDecl))
            return (importDecl as ImportDeclaration).getModuleSpecifierValue();
    }
    // Fallback: resolved declaration file path
    const fp = decl.getSourceFile().getFilePath().replace(/\\/g, "/");
    if (fp.includes("/express/") || fp.includes("/express.")) return "express";
    return undefined;
};

const isExpressRouterOrApp = (init: Node): boolean => {
    if (!Node.isCallExpression(init)) return false;
    const expr = (init as CallExpression).getExpression();
    if (Node.isIdentifier(expr)) {
        const moduleSpec = getExpressModuleSpec(expr as Identifier);
        if (moduleSpec === "express") return true;
        // Fallback: well-known names (case-insensitive for Express/express)
        const name = (expr as Identifier).getText().toLowerCase();
        if (name === "express" || name === "router") return true;
    }
    if (Node.isPropertyAccessExpression(expr)) {
        if ((expr as PropertyAccessExpression).getName() === "Router") return true;
    }
    return false;
};

// ── collect and register router/app var nodes ─────────────────────────────────

const collectRouterNodes = (p: ParamVisitor): Map<string, string> => {
    const file = p.project.getRelativePath(p.source);
    const routerNodeIds = new Map<string, string>();
    p.source.getVariableDeclarations().forEach((varDecl: VariableDeclaration) => {
        const init = varDecl.getInitializer();
        if (!init || !isExpressRouterOrApp(init)) return;
        const name = varDecl.getName();
        const id = createId(`${file}:${varDecl.getStartLineNumber()}:${name}:router`);
        p.builder.addNode(id, { label: name, type: "router", file, line: varDecl.getStartLineNumber() });
        routerNodeIds.set(name, id);
    });
    return routerNodeIds;
};

// ── normalized route declaration ──────────────────────────────────────────────

type RouteDecl = {
    method: string;  // "GET" | "POST" | ... | "USE"
    path: string;    // "" for use-without-path
    pipeline: Node[]; // flat ordered list of all middleware/handler args
};

/** Recursively flatten array literals: [mw1, [mw2, h]] → [mw1, mw2, h] */
const flatten = (nodes: Node[]): Node[] => {
    const result: Node[] = [];
    for (const n of nodes) {
        if (Node.isArrayLiteralExpression(n)) {
            result.push(...flatten((n as ArrayLiteralExpression).getElements() as Node[]));
        } else {
            result.push(n);
        }
    }
    return result;
};

const normalizeRouteCall = (callExpr: CallExpression, method: string): RouteDecl | undefined => {
    const args = callExpr.getArguments() as Node[];
    if (args.length === 0) return undefined;

    if (method === "use") {
        // use([path], ...middlewares)
        if (Node.isStringLiteral(args[0])) {
            return { method: "USE", path: (args[0] as StringLiteral).getLiteralValue(), pipeline: flatten(args.slice(1)) };
        }
        return { method: "USE", path: "*", pipeline: flatten(args) };
    }

    // HTTP verbs: first arg must be a string path
    if (!Node.isStringLiteral(args[0])) return undefined;
    const pipeline = flatten(args.slice(1));
    if (pipeline.length === 0) return undefined;
    return { method: method.toUpperCase(), path: (args[0] as StringLiteral).getLiteralValue(), pipeline };
};

// ── emit route + pipeline into graph ─────────────────────────────────────────

const emitRoute = (
    routerNodeId: string,
    decl: RouteDecl,
    callLine: number,
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    const file = p.project.getRelativePath(p.source);

    const routeLabel = decl.method === "USE"
        ? `USE ${decl.path}`.trim()
        : `${decl.method} ${decl.path}`;

    const routeId = createId(`${file}:${callLine}:${routeLabel}`);
    p.builder.addNode(routeId, { label: routeLabel, type: "route", file, line: callLine });
    p.builder.addEdge(routerNodeId, routeId, { type: "middleware", label: "middleware" });

    // Create one pipeline step per item, chained in order.
    const stepIds = decl.pipeline.map((arg, i) => {
        const stepId = createId(`${routeId}:step${i}`);
        p.builder.addNode(stepId, { label: `step${i}`, type: "pipeline", file, line: arg.getStartLineNumber() });
        return stepId;
    });

    stepIds.forEach((stepId, i) => {
        const from = i === 0 ? routeId : stepIds[i - 1];
        p.builder.addEdge(from, stepId, { type: "middleware", label: "middleware" });
    });

    decl.pipeline.forEach((arg, i) => {
        const ref = resolveRef(arg, p);
        if (!ref) return;
        processCalleeRef(ref, stepIds[i], p, next);
    });
};

// ── HOF pattern: doConfig(app) where body calls router.get(...) ───────────────

const processHofCall = (
    callExpr: CallExpression,
    routerNodeIds: Map<string, string>,
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    const args = callExpr.getArguments() as Node[];

    // Find which arg positions are router/app vars.
    const routerArgIndexes: { index: number; nodeId: string }[] = [];
    args.forEach((arg, i) => {
        if (!Node.isIdentifier(arg)) return;
        const nodeId = routerNodeIds.get((arg as Identifier).getText());
        if (nodeId) routerArgIndexes.push({ index: i, nodeId });
    });
    if (routerArgIndexes.length === 0) return;

    // Resolve the callee function declaration.
    const calleeExpr = callExpr.getExpression();
    const calleeSym = (() => {
        if (Node.isIdentifier(calleeExpr)) {
            const s = (calleeExpr as Identifier).getSymbol();
            return s?.getAliasedSymbol() ?? s;
        }
        if (Node.isPropertyAccessExpression(calleeExpr)) {
            const s = (calleeExpr as PropertyAccessExpression).getNameNode().getSymbol();
            return s?.getAliasedSymbol() ?? s;
        }
        return undefined;
    })();
    if (!calleeSym) return;

    calleeSym.getDeclarations().forEach(decl => {
        let fn: FunctionDeclaration | ArrowFunction | FunctionExpression | undefined;
        if (Node.isFunctionDeclaration(decl)) fn = decl as FunctionDeclaration;
        else if (Node.isVariableDeclaration(decl)) {
            const init = (decl as VariableDeclaration).getInitializer();
            if (init && (Node.isArrowFunction(init) || Node.isFunctionExpression(init)))
                fn = init as ArrowFunction | FunctionExpression;
        }
        if (!fn) return;

        routerArgIndexes.forEach(({ index, nodeId }) => {
            const param = fn!.getParameters()[index];
            if (!param) return;
            const paramName = param.getName();

            const body = fn!.getBody();
            if (!body) return;

            (body.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[]).forEach(innerCall => {
                const innerExpr = innerCall.getExpression();
                if (!Node.isPropertyAccessExpression(innerExpr)) return;
                const methodName = (innerExpr as PropertyAccessExpression).getName();
                if (!ROUTE_METHODS.has(methodName.toLowerCase())) return;
                const obj = (innerExpr as PropertyAccessExpression).getExpression();
                if (!Node.isIdentifier(obj) || (obj as Identifier).getText() !== paramName) return;

                const routeDecl = normalizeRouteCall(innerCall, methodName.toLowerCase());
                if (!routeDecl) return;
                emitRoute(nodeId, routeDecl, innerCall.getStartLineNumber(), p, next);
            });
        });
    });
};

// ── public entry point ────────────────────────────────────────────────────────

export const visitorExpressRouter: NextVisitor = (p, next) => {
    const routerNodeIds = collectRouterNodes(p);
    if (routerNodeIds.size === 0) return;

    (p.source.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[]).forEach(callExpr => {
        const expr = callExpr.getExpression();

        // Direct: app.get(...) / router.use(...)
        if (Node.isPropertyAccessExpression(expr)) {
            const methodName = (expr as PropertyAccessExpression).getName();
            if (!ROUTE_METHODS.has(methodName.toLowerCase())) return;
            const obj = (expr as PropertyAccessExpression).getExpression();
            if (!Node.isIdentifier(obj)) return;
            const routerNodeId = routerNodeIds.get((obj as Identifier).getText());
            if (!routerNodeId) return;
            const decl = normalizeRouteCall(callExpr, methodName.toLowerCase());
            if (!decl) return;
            emitRoute(routerNodeId, decl, callExpr.getStartLineNumber(), p, next);
            return;
        }

        // HOF: doConfig(app) / c.doConfig2(app)
        processHofCall(callExpr, routerNodeIds, p, next);
    });
};

