import {
    Node,
    CallExpression,
    Identifier,
    PropertyAccessExpression,
    StringLiteral,
    ArrayLiteralExpression,
    ArrowFunction,
    ExportAssignment,
    FunctionDeclaration,
    FunctionExpression,
    ImportClause,
    ImportDeclaration,
    ImportSpecifier,
    SyntaxKind,
    VariableDeclaration,
} from "ts-morph";
import { createNodeId, hashText, resolveRefOrFactory, processPipelineArg, scanCalls } from "./common";
import type { ParamVisitor, NextVisitor } from "./types";

// ── detect express() / Router() initialisers ──────────────────────────────────

const ROUTE_METHODS = new Set(["get", "post", "put", "delete", "patch", "options", "head", "use"]);

const isExpressRouterOrApp = (init: Node): boolean => {
    if (!Node.isCallExpression(init)) return false;
    const expr = (init as CallExpression).getExpression();

    if (Node.isIdentifier(expr)) {
        const sym = (expr as Identifier).getSymbol()?.getAliasedSymbol()
            ?? (expr as Identifier).getSymbol();
        const decl = sym?.getDeclarations()?.[0];
        if (decl) {
            const fp = decl.getSourceFile().getFilePath().replace(/\\/g, "/");
            if (fp.includes("/express/") || fp.includes("/express.")) return true;
        }
        const name = (expr as Identifier).getText();
        if (name === "express" || name === "Router") return true;
    }
    if (Node.isPropertyAccessExpression(expr)) {
        if ((expr as PropertyAccessExpression).getName() === "Router") return true;
    }

    return false;
};

// ── normalized route declaration ─────────────────────────────────────────────

type RouteDecl = {
    method: string;   // "GET" | "POST" | ... | "USE"
    path: string;     // "" / "*" for use-without-path
    pipeline: Node[]; // flat ordered list of all middleware/handler args
};

/**
 * Recursively resolve a single pipeline node to its leaf callables.
 * Handles inline ArrayLiteralExpression and Identifiers whose declaration
 * (VariableDeclaration or ExportAssignment) is an array — arbitrarily deep.
 * Every returned element is guaranteed to be a non-array callable leaf.
 */
const resolveToLeaves = (node: Node, p: ParamVisitor): Node[] => {
    if (Node.isArrayLiteralExpression(node)) {
        return (node as ArrayLiteralExpression).getElements()
            .flatMap(el => resolveToLeaves(el as Node, p));
    }
    if (Node.isIdentifier(node)) {
        const sym = (node as Identifier).getSymbol()?.getAliasedSymbol()
            ?? (node as Identifier).getSymbol();
        const decl = sym?.getDeclarations()?.[0];
        if (decl) {
            if (Node.isVariableDeclaration(decl)) {
                const init = (decl as VariableDeclaration).getInitializer();
                if (init && Node.isArrayLiteralExpression(init))
                    return (init as ArrayLiteralExpression).getElements()
                        .flatMap(el => resolveToLeaves(el as Node, p));
            } else if (Node.isExportAssignment(decl)) {
                const expr = (decl as ExportAssignment).getExpression();
                if (Node.isArrayLiteralExpression(expr))
                    return (expr as ArrayLiteralExpression).getElements()
                        .flatMap(el => resolveToLeaves(el as Node, p));
            }
        }
    }
    return [node];
};

const normalizeRouteCall = (callExpr: CallExpression, method: string, p: ParamVisitor): RouteDecl | undefined => {
    const args = callExpr.getArguments() as Node[];
    if (args.length === 0) return undefined;

    if (method === "use") {
        if (Node.isStringLiteral(args[0])) {
            return { method: "USE", path: (args[0] as StringLiteral).getLiteralValue(), pipeline: args.slice(1).flatMap(a => resolveToLeaves(a, p)) };
        }
        return { method: "USE", path: "*", pipeline: args.flatMap(a => resolveToLeaves(a, p)) };
    }

    // HTTP verbs: first arg must be a string path
    if (!Node.isStringLiteral(args[0])) return undefined;
    const pipeline = args.slice(1).flatMap(a => resolveToLeaves(a, p));
    if (pipeline.length === 0) return undefined;
    return { method: method.toUpperCase(), path: (args[0] as StringLiteral).getLiteralValue(), pipeline };
};

// ── library node helper ─────────────────────────────────────────────────────

/** Extract the npm package name from a (possibly relative) file path. */
const extractPackageName = (filePath: string): string => {
    const normalized = filePath.replace(/\\/g, "/");
    const nmIdx = normalized.lastIndexOf("node_modules/");
    if (nmIdx !== -1) {
        const [scope, pkg] = normalized.slice(nmIdx + "node_modules/".length).split("/");
        return scope.startsWith("@") && pkg ? `${scope}/${pkg}` : scope;
    }
    return filePath;
};

/**
 * If the CallExpression's callee originates from a library (node_modules or
 * bare-module-specifier import), return { pkg, name } for lib-node registration.
 * Two detection paths:
 *   1. Symbol resolves to a declaration file inside node_modules.
 *   2. The root identifier (or callee) is a bare-specifier import (no @types needed).
 */
const detectLibCall = (callExpr: CallExpression): { pkg: string; name: string } | undefined => {
    const expr = callExpr.getExpression();
    let ident: Identifier | undefined;
    if (Node.isIdentifier(expr)) {
        ident = expr as Identifier;
    } else if (Node.isPropertyAccessExpression(expr)) {
        ident = (expr as PropertyAccessExpression).getNameNode() as Identifier;
    }
    if (!ident) return undefined;

    // Path 1: symbol resolves to a declaration inside node_modules
    const sym = ident.getSymbol()?.getAliasedSymbol() ?? ident.getSymbol();
    const decl = sym?.getDeclarations()?.[0];
    if (decl) {
        const fp = decl.getSourceFile().getFilePath().replace(/\\/g, "/");
        if (fp.includes("/node_modules/"))
            return { pkg: extractPackageName(fp), name: ident.getText() };
    }

    // Path 2: the root object of the call is a bare-specifier import.
    // Handles libraries with no installed @types (e.g. helmet, swagger-ui-express).
    const rootIdent: Node = Node.isPropertyAccessExpression(expr)
        ? (expr as PropertyAccessExpression).getExpression()
        : ident;
    if (Node.isIdentifier(rootIdent)) {
        const localDecl = (rootIdent as Identifier).getSymbol()?.getDeclarations()?.[0];
        if (localDecl) {
            let moduleSpec: string | undefined;
            if (Node.isImportClause(localDecl)) {
                moduleSpec = ((localDecl as ImportClause).getParent() as ImportDeclaration)
                    .getModuleSpecifierValue();
            } else if (Node.isImportSpecifier(localDecl)) {
                moduleSpec = (localDecl as ImportSpecifier).getImportDeclaration()
                    .getModuleSpecifierValue();
            }
            if (moduleSpec && !moduleSpec.startsWith(".") && !moduleSpec.startsWith("/"))
                return { pkg: moduleSpec, name: ident.getText() };
        }
    }

    return undefined;
};

/**
 * Like processPipelineArg, but also handles:
 *  - inline arrow/function expressions  → registers `inline_N` node + scans body
 *  - library refs                        → registers `type:"lib"` node and stops
 */
const processPipelineArgWithLib = (
    arg: Node,
    stepId: string,
    p: ParamVisitor,
    next: NextVisitor,
    inlineCounter: { n: number },
): void => {
    // Inline arrow or function expression: (req, res) => ...
    if (Node.isArrowFunction(arg) || Node.isFunctionExpression(arg)) {
        const file = p.project.getRelativePath(p.source);
        const name = `inline_${++inlineCounter.n}`;
        const id = createNodeId(name, arg, "function");
        p.builder.addNode(id, { name, type: "function", file, line: arg.getStartLineNumber() });
        p.builder.addEdge(stepId, id, { type: "call", name: "call" });
        const body = (arg as ArrowFunction | FunctionExpression).getBody();
        if (body) scanCalls(body, id, p, next);
        return;
    }

    // Inline library call: helmet({...}), cors({...}), express.json()
    // Detect via AST declaration path (reliable even when no @types package).
    if (Node.isCallExpression(arg)) {
        const lib = detectLibCall(arg as CallExpression);
        if (lib) {
            const libId = hashText(`${lib.pkg}::${lib.name}`);
            p.builder.addNode(libId, { name: lib.name, type: "lib", file: lib.pkg, line: 0 });
            // Library usage in middleware pipeline: keep relation as non-execution dependency.
            p.builder.addEdge(stepId, libId, { type: "dependency", name: "dependency" });
            return;
        }
    }

    const ref = resolveRefOrFactory(arg, p);
    if (!ref) return;

    const isProjectFile = p.project.sourceFiles.some(
        sf => p.project.getRelativePath(sf) === ref.file,
    );
    if (!isProjectFile) {
        const pkg = extractPackageName(ref.file);
        const libId = hashText(`${pkg}::${ref.name}`);
        p.builder.addNode(libId, { name: ref.name, type: "lib", file: pkg, line: 0 });
        p.builder.addEdge(stepId, libId, { type: "dependency", name: "dependency" });
        return;
    }

    processPipelineArg(arg, stepId, p, next);
};

// ── HOF pattern: configure.serverBefore(server) where body calls server.use(...) ────

const processHofCall = (
    callExpr: CallExpression,
    routerNodeIds: Map<string, string>,
    file: string,
    inlineCounter: { n: number },
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    const args = callExpr.getArguments() as Node[];

    // Find which arg positions hold a known router/app variable.
    const routerArgIndexes: { index: number; nodeId: string }[] = [];
    args.forEach((arg, i) => {
        if (!Node.isIdentifier(arg)) return;
        const nodeId = routerNodeIds.get((arg as Identifier).getText());
        if (nodeId) routerArgIndexes.push({ index: i, nodeId });
    });
    if (routerArgIndexes.length === 0) return;

    // Resolve the callee (handles `fn(app)` and `obj.method?.(app)`).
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

            // Treat the param as a virtual router and emit routes found inside.
            const virtualRouterIds = new Map([[paramName, nodeId]]);

            (body.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[]).forEach(innerCall => {
                const innerExpr = innerCall.getExpression();
                if (!Node.isPropertyAccessExpression(innerExpr)) return;
                const methodName = (innerExpr as PropertyAccessExpression).getName();
                if (!ROUTE_METHODS.has(methodName.toLowerCase())) return;
                const obj = (innerExpr as PropertyAccessExpression).getExpression();
                if (!Node.isIdentifier(obj) || (obj as Identifier).getText() !== paramName) return;

                const routeDecl = normalizeRouteCall(innerCall, methodName.toLowerCase(), p);
                if (!routeDecl || routeDecl.pipeline.length === 0) return;

                const callFile = p.project.getRelativePath(innerCall.getSourceFile());
                const routeLabel = routeDecl.path ? `${routeDecl.method} ${routeDecl.path}` : routeDecl.method;
                const routeId = createNodeId(routeLabel, innerCall, "route");
                p.builder.addNode(routeId, { name: routeLabel, type: "route", file: callFile, line: innerCall.getStartLineNumber() });
                p.builder.addEdge(nodeId, routeId, { type: "middleware", name: "middleware" });

                const stepIds = routeDecl.pipeline.map((arg, i) => {
                    const stepId = createNodeId(`${routeId}:step${i}`, arg, "pipeline");
                    p.builder.addNode(stepId, { name: `step${i}`, type: "pipeline", file: callFile, line: arg.getStartLineNumber() });
                    return stepId;
                });
                stepIds.forEach((stepId, i) => {
                    const from = i === 0 ? routeId : stepIds[i - 1];
                    p.builder.addEdge(from, stepId, { type: "middleware", name: "middleware" });
                });
                routeDecl.pipeline.forEach((arg, i) =>
                    processPipelineArgWithLib(arg, stepIds[i], p, next, inlineCounter)
                );
            });
        });
    });
};

// ── collect and register router/app variables as nodes ───────────────────────

const collectRouterNodes = (p: ParamVisitor): Map<string, string> => {
    const file = p.project.getRelativePath(p.source);
    const routerNodeIds = new Map<string, string>();

    p.source.getDescendantsOfKind(SyntaxKind.VariableDeclaration).forEach((varDecl: VariableDeclaration) => {
        const init = varDecl.getInitializer();
        if (!init || !isExpressRouterOrApp(init)) return;

        const name = varDecl.getName();
        const id = createNodeId(name, varDecl, "router");
        p.builder.addNode(id, {
            name,
            type: "router",
            file,
            line: varDecl.getStartLineNumber(),
        });
        routerNodeIds.set(name, id);
    });

    return routerNodeIds;
};

// ── main visitor ──────────────────────────────────────────────────────────────

export const visitorExpressRouter: NextVisitor = (p, next) => {
    const routerNodeIds = collectRouterNodes(p);
    if (routerNodeIds.size === 0) return;

    const file = p.project.getRelativePath(p.source);
    const inlineCounter = { n: 0 };

    (p.source.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[])
        .forEach(callExpr => {
            const expr = callExpr.getExpression();
            if (!Node.isPropertyAccessExpression(expr)) return;

            const methodName = (expr as PropertyAccessExpression).getName();
            if (!ROUTE_METHODS.has(methodName.toLowerCase())) return;

            const objectExpr = (expr as PropertyAccessExpression).getExpression();
            if (!Node.isIdentifier(objectExpr)) return;

            const routerNodeId = routerNodeIds.get((objectExpr as Identifier).getText());
            if (!routerNodeId) return;

            const decl = normalizeRouteCall(callExpr, methodName.toLowerCase(), p);
            if (!decl || decl.pipeline.length === 0) return;

            // ── route node ────────────────────────────────────────────────────
            const routeLabel = decl.path ? `${decl.method} ${decl.path}` : decl.method;
            const routeId = createNodeId(routeLabel, callExpr, "route");
            p.builder.addNode(routeId, {
                name: routeLabel,
                type: "route",
                file,
                line: callExpr.getStartLineNumber(),
            });

            // app/router → route
            p.builder.addEdge(routerNodeId, routeId, { type: "middleware", name: "middleware" });

            // ── pipeline steps (one per middleware/handler arg in order) ──────
            const stepIds: string[] = decl.pipeline.map((arg, i) => {
                const stepId = createNodeId(`${routeId}:step${i}`, arg, "pipeline");
                p.builder.addNode(stepId, { name: `step${i}`, type: "pipeline", file, line: arg.getStartLineNumber() });
                return stepId;
            });

            // route → step0, then step(i) → step(i+1)  (shows execution order)
            stepIds.forEach((stepId, i) => {
                const from = i === 0 ? routeId : stepIds[i - 1];
                p.builder.addEdge(from, stepId, { type: "middleware", name: "next" });
            });

            // each step → callee + nested HOF config args
            decl.pipeline.forEach((arg, i) => processPipelineArgWithLib(arg, stepIds[i], p, next, inlineCounter));
            return; // handled as direct route call
        });

    // HOF calls: configure.serverBefore(server) / doConfig(app)
    (p.source.getDescendantsOfKind(SyntaxKind.CallExpression) as CallExpression[])
        .forEach(callExpr => {
            const expr = callExpr.getExpression();
            // Skip direct router method calls (already handled above)
            if (Node.isPropertyAccessExpression(expr)) {
                const methodName = (expr as PropertyAccessExpression).getName();
                if (ROUTE_METHODS.has(methodName.toLowerCase())) return;
            }
            processHofCall(callExpr, routerNodeIds, file, inlineCounter, p, next);
        });
};

