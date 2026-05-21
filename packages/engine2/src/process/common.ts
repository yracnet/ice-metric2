//@ts-ignore
import xxhash from "xxhashjs";
import {
    Node,
    SyntaxKind,
    SourceFile,
    CallExpression,
    Identifier,
    PropertyAccessExpression,
    MethodDeclaration,
    ElementAccessExpression,
    ArrayLiteralExpression,
    ObjectLiteralExpression,
    PropertyAssignment,
    ExportAssignment,
    VariableDeclaration,
} from "ts-morph";
import type { EdgeType } from "../builder/types";
import type { ParamVisitor, NextVisitor } from "./types";

/** Canonical ID: deterministic hash of `file:line:name:type`. All other id helpers delegate here. */
export const createNodeId = (name: string, node: Node, type: string = "function") => {
    const file = node.getSourceFile().getFilePath();
    const line = node.getStartLineNumber();
    let text = `${file}:${line}:${name}:${type}`;
    //console.log(">createNodeId>>>", text);
    //text = text.replace('/out/acs-api1/', '/acs-api/');
    //text = text.replace('/out/acs-api2/', '/acs-api/');
    //console.log(">hashText>>>", text);
    return xxhash.h32(text, 0xABCD).toString(16);
}

/** Stable deterministic hash of any plain text string (no AST node required). */
export const hashText = (text: string): string => {
    return xxhash.h32(text, 0xABCD).toString(16);
}


/** @deprecated — kept only for visitorExpressRouterOK.ts reference file. Do not use in new code. */
export const createId = createNodeId as unknown as (text: string) => string;

// ── shared symbol resolution (Identifier | PropertyAccessExpression) ─────────

const resolveConcreteClassFromExpr = (
    expr: Node,
    p: ParamVisitor,
): { className: string; file: string } | undefined => {
    // Direct constructor call: new ConcreteClass(...)
    if (Node.isNewExpression(expr)) {
        const ctorExpr = expr.getExpression();
        if (!Node.isIdentifier(ctorExpr)) return undefined;
        const sym = ctorExpr.getSymbol()?.getAliasedSymbol() ?? ctorExpr.getSymbol();
        const decl = sym?.getDeclarations()?.[0];
        if (decl && Node.isClassDeclaration(decl)) {
            const className = decl.getName();
            if (className) {
                return { className, file: p.project.getRelativePath(decl.getSourceFile()) };
            }
        }
        return undefined;
    }

    // Factory call: getRepo() { return new ConcreteClass(...) }
    if (Node.isCallExpression(expr)) {
        const callee = expr.getExpression();
        if (!Node.isIdentifier(callee)) return undefined;
        const sym = callee.getSymbol()?.getAliasedSymbol() ?? callee.getSymbol();
        const decl = sym?.getDeclarations()?.[0];
        if (!decl) return undefined;

        let body: Node | undefined;
        if (Node.isFunctionDeclaration(decl)) {
            body = decl.getBody() ?? undefined;
        } else if (Node.isVariableDeclaration(decl)) {
            const init = (decl as VariableDeclaration).getInitializer();
            if (init && (Node.isArrowFunction(init) || Node.isFunctionExpression(init))) {
                body = init.getBody();
            }
        }
        if (!body) return undefined;

        for (const ne of body.getDescendantsOfKind(SyntaxKind.NewExpression)) {
            const ctorExpr = ne.getExpression();
            if (!Node.isIdentifier(ctorExpr)) continue;
            const clsSym = ctorExpr.getSymbol()?.getAliasedSymbol() ?? ctorExpr.getSymbol();
            const clsDecl = clsSym?.getDeclarations()?.[0];
            if (clsDecl && Node.isClassDeclaration(clsDecl)) {
                const className = clsDecl.getName();
                if (className) {
                    return { className, file: p.project.getRelativePath(clsDecl.getSourceFile()) };
                }
            }
        }
    }

    return undefined;
};

const resolveExpr = (
    expr: Node,
    p: ParamVisitor,
): { name: string; file: string } | undefined => {
    let identifier: Identifier | undefined;
    let name: string;

    if (Node.isIdentifier(expr)) {
        identifier = expr as Identifier;
        name = identifier.getText();
    } else if (Node.isPropertyAccessExpression(expr)) {
        name = (expr as PropertyAccessExpression).getName();
        identifier = (expr as PropertyAccessExpression).getNameNode();

        // Handle this.property.method() → resolve to concrete class via thisPropertyMap.
        // e.g. this.planRepo.findByCompanyName → PlanRepositoryFirestore#findByCompanyName
        if (p.thisPropertyMap) {
            const objectExpr = (expr as PropertyAccessExpression).getExpression();
            if (Node.isPropertyAccessExpression(objectExpr)) {
                const innerObj = (objectExpr as PropertyAccessExpression).getExpression();
                if (Node.isThisExpression(innerObj)) {
                    const propName = (objectExpr as PropertyAccessExpression).getName();
                    const mapped = p.thisPropertyMap.get(propName);
                    if (mapped) {
                        return { name: `${mapped.className}#${name}`, file: mapped.file };
                    }
                }
            }
        }

        // Handle identifier-held dependency: promptRepo.listByTypes()
        // where promptRepo is initialized from new/factory at module scope.
        const objectExpr = (expr as PropertyAccessExpression).getExpression();
        if (Node.isIdentifier(objectExpr)) {
            const objSym = objectExpr.getSymbol()?.getAliasedSymbol() ?? objectExpr.getSymbol();
            const objDecl = objSym?.getDeclarations()?.[0];
            if (objDecl && Node.isVariableDeclaration(objDecl)) {
                const init = (objDecl as VariableDeclaration).getInitializer();
                if (init) {
                    const concrete = resolveConcreteClassFromExpr(init, p);
                    if (concrete) {
                        return { name: `${concrete.className}#${name}`, file: concrete.file };
                    }
                }
            }
        }
    } else {
        return undefined;
    }

    const localSymbol = identifier.getSymbol();
    const resolvedSymbol = localSymbol?.getAliasedSymbol() ?? localSymbol;
    const decl = resolvedSymbol?.getDeclarations()?.[0];
    const declFile = decl?.getSourceFile();

    if (declFile) {
        let resolvedName = resolvedSymbol?.getName() ?? name;
        // Class methods are registered as ClassName#methodName.
        if (decl && Node.isMethodDeclaration(decl)) {
            const parent = (decl as MethodDeclaration).getParent();
            if (Node.isClassDeclaration(parent)) {
                const className = parent.getName();
                if (className) resolvedName = `${className}#${resolvedName}`;
            }
        }
        return { name: resolvedName, file: p.project.getRelativePath(declFile) };
    }
    return { name, file: p.project.getRelativePath(p.source) };
};

// ── resolve callee name + declaration file via ts-morph symbols ──────────────

export const resolveCallee = (
    call: CallExpression,
    p: ParamVisitor,
): { name: string; file: string } | undefined => resolveExpr(call.getExpression(), p);

/** Resolve any expression (Identifier or PropertyAccess) to its declared {name, file}. */
export const resolveRef = (
    expr: Node,
    p: ParamVisitor,
): { name: string; file: string } | undefined => resolveExpr(expr, p);

/**
 * Like resolveRef, but also handles two additional HOF patterns in pipeline positions:
 *  1. Inline call:    `createMiddleware()` → resolves to createMiddleware
 *  2. Variable alias: `const mw = createMiddleware()` then `mw` → follows through to createMiddleware
 */
export const resolveRefOrFactory = (
    arg: Node,
    p: ParamVisitor,
): { name: string; file: string } | undefined => {
    // 1. Inline HOF call: createMiddleware7()
    if (Node.isCallExpression(arg)) {
        return resolveCallee(arg as CallExpression, p);
    }

    // 2. Variable holding factory result: const mw = createMiddleware10()
    //    Only unwrap when the factory function is user-defined (in project source files),
    //    not a library constructor like express.Router. Library-created objects
    //    (routers, apps) are tracked as the variable itself via resolveExpr below.
    if (Node.isIdentifier(arg)) {
        const sym = (arg as Identifier).getSymbol()?.getAliasedSymbol()
            ?? (arg as Identifier).getSymbol();
        const decl = sym?.getDeclarations()?.[0];
        if (decl && Node.isVariableDeclaration(decl)) {
            const init = (decl as VariableDeclaration).getInitializer();
            if (init && Node.isCallExpression(init)) {
                const factoryRef = resolveCallee(init as CallExpression, p);
                if (
                    factoryRef &&
                    p.project.sourceFiles.some(
                        sf => p.project.getRelativePath(sf) === factoryRef.file,
                    )
                ) {
                    return factoryRef;
                }
            }
        }
    }

    return resolveExpr(arg, p);
};

// ── resolve all callees for a[0]() style element-access calls ────────────────

const resolveElementAccessCallees = (
    call: CallExpression,
    p: ParamVisitor,
): { name: string; file: string }[] => {
    const expr = call.getExpression();
    if (!Node.isElementAccessExpression(expr)) return [];

    const objectExpr = (expr as ElementAccessExpression).getExpression();
    if (!Node.isIdentifier(objectExpr)) return [];

    const localSymbol = (objectExpr as Identifier).getSymbol();
    const resolvedSymbol = localSymbol?.getAliasedSymbol() ?? localSymbol;
    const decl = resolvedSymbol?.getDeclarations()?.[0];
    if (!decl) return [];

    let arrayLiteral: ArrayLiteralExpression | undefined;

    if (Node.isExportAssignment(decl)) {
        const exportExpr = (decl as ExportAssignment).getExpression();
        if (Node.isArrayLiteralExpression(exportExpr)) arrayLiteral = exportExpr as ArrayLiteralExpression;
    } else if (Node.isVariableDeclaration(decl)) {
        const init = (decl as VariableDeclaration).getInitializer();
        if (init && Node.isArrayLiteralExpression(init)) arrayLiteral = init as ArrayLiteralExpression;
    }

    if (!arrayLiteral) return [];

    const fallbackFile = decl.getSourceFile();
    const results: { name: string; file: string }[] = [];
    const elements = arrayLiteral.getElements();

    // If the index argument is a numeric literal, resolve only that element.
    const argExpr = (expr as ElementAccessExpression).getArgumentExpression();
    const staticIndex = Node.isNumericLiteral(argExpr)
        ? parseInt(argExpr.getText(), 10)
        : undefined;
    const targets = staticIndex !== undefined && staticIndex < elements.length
        ? [elements[staticIndex]]
        : elements;

    targets.forEach(element => {
        if (!Node.isIdentifier(element)) return;
        const elemSym = (element as Identifier).getSymbol();
        const resolvedElem = elemSym?.getAliasedSymbol() ?? elemSym;
        const elemDecl = resolvedElem?.getDeclarations()?.[0];
        const elemFile = elemDecl?.getSourceFile() ?? fallbackFile;
        const elemName = resolvedElem?.getName();
        if (elemName) results.push({ name: elemName, file: p.project.getRelativePath(elemFile) });
    });

    return results;
};

// ── apply a single resolved callee: lazy-process its file + add edge ─────────

export const processCalleeRef = (
    callee: { name: string; file: string },
    callerId: string,
    p: ParamVisitor,
    next: NextVisitor,
    edgeTypeOverride?: EdgeType,
): void => {
    const isProjectFile = p.project.sourceFiles.some(
        sf => p.project.getRelativePath(sf) === callee.file,
    );
    if (!isProjectFile) {
        // Library/external call: we intentionally do not create execution edges.
        return;
    }

    let calleeNode = p.builder.findNode(callee.name, callee.file);
    if (!calleeNode && !p.project.isVisited(callee.file)) {
        const calleeSf = p.project.sourceFiles.find(
            sf => p.project.getRelativePath(sf) === callee.file,
        );
        if (calleeSf) {
            p.project.markVisited(callee.file);
            next({ source: calleeSf, project: p.project, builder: p.builder }, next);
        }
        calleeNode = p.builder.findNode(callee.name, callee.file);
    }
    if (!calleeNode) {
        p.builder.addPendingEdge(callerId, callee.name, callee.file, edgeTypeOverride);
        return;
    }
    const edgeType: EdgeType = edgeTypeOverride
        ?? (calleeNode.type === "hof" ? "factory"
            : calleeNode.type === "router" ? "middleware"
                : "call");
    p.builder.addEdge(callerId, calleeNode.id, { type: edgeType, name: edgeType });
};

const shouldTraverseNestedFunction = (node: Node): boolean => {
    const parent = node.getParent();
    if (!parent || !Node.isCallExpression(parent)) return false;

    const isCallbackArg = parent.getArguments().some(arg => arg === node);
    if (!isCallbackArg) return false;

    const callExpr = parent.getExpression();
    if (Node.isIdentifier(callExpr)) {
        const fnName = callExpr.getText();
        return fnName === "setImmediate"
            || fnName === "setTimeout"
            || fnName === "setInterval"
            || fnName === "queueMicrotask";
    }

    if (Node.isPropertyAccessExpression(callExpr)) {
        const objText = callExpr.getExpression().getText();
        const member = callExpr.getName();
        // Traverse callbacks passed to common iterator methods so calls inside
        // `forEach/map/...` bodies are represented in the graph.
        const callbackMethods = new Set([
            "forEach",
            "map",
            "flatMap",
            "filter",
            "reduce",
            "some",
            "every",
            "find",
            "findIndex",
        ]);
        return (objText === "process" && member === "nextTick")
            || callbackMethods.has(member)
            || member === "then"
            || member === "catch"
            || member === "finally";
    }

    return false;
};

// ── process one pipeline arg + all nested call args (HOF config pattern) ────

/**
 * Emit edges for one pipeline slot:
 *   - plain arg          step --call-->    target
 *   - hof var/call       step --factory--> hof
 *                        hof  --parameter--> each arg that is itself a call
 */
export const processPipelineArg = (
    arg: Node,
    stepId: string,
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    const ref = resolveRefOrFactory(arg, p);
    if (!ref) return;

    processCalleeRef(ref, stepId, p, next);

    // If this is an inline HOF call with arguments, emit parameter edges FROM the HOF node.
    if (Node.isCallExpression(arg)) {
        const hofNode = p.builder.findNode(ref.name, ref.file);
        if (hofNode && hofNode.type === "hof") {
            (arg as CallExpression).getArguments().forEach(a => _processParamArg(a, hofNode.id, p, next));
        }
    }
};

/** Recursively emit `parameter` edges from `fromId` for call-expressions inside object/arg trees. */
const _processParamArg = (
    arg: Node,
    fromId: string,
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    if (Node.isCallExpression(arg)) {
        const ref = resolveCallee(arg as CallExpression, p);
        if (ref) processCalleeRef(ref, fromId, p, next, "parameter");
        // recurse into args of nested calls too
        (arg as CallExpression).getArguments().forEach(a => _processParamArg(a, fromId, p, next));
        return;
    }
    if (Node.isObjectLiteralExpression(arg)) {
        (arg as ObjectLiteralExpression).getProperties().forEach(prop => {
            if (!Node.isPropertyAssignment(prop)) return;
            const val = (prop as PropertyAssignment).getInitializer();
            if (val) _processParamArg(val, fromId, p, next);
        });
    }
};

// ── scan a body for call expressions, add edges; lazily process callee files ──

export const scanCalls = (
    body: Node,
    callerId: string,
    p: ParamVisitor,
    next: NextVisitor,
): void => {
    body.forEachDescendant((node, traversal) => {
        if (
            node !== body &&
            (Node.isFunctionDeclaration(node) ||
                Node.isArrowFunction(node) ||
                Node.isFunctionExpression(node) ||
                Node.isMethodDeclaration(node))
        ) {
            if (!shouldTraverseNestedFunction(node)) {
                traversal.skip();
            }
            return;
        }

        if (!Node.isCallExpression(node)) return;

        const call = node as CallExpression;
        const expr = call.getExpression();

        // a[0]() — resolve all array elements statically
        if (Node.isElementAccessExpression(expr)) {
            resolveElementAccessCallees(call, p).forEach(c => processCalleeRef(c, callerId, p, next));
            return;
        }

        const callee = resolveCallee(call, p);
        if (!callee) return;
        processCalleeRef(callee, callerId, p, next);
    });
};