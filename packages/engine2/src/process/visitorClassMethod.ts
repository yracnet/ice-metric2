import { Node, Scope, SyntaxKind, ClassDeclaration as TmClassDeclaration } from "ts-morph";
import { NextVisitor, NextClassVisitor, ThisPropInfo } from "./types";
import { GraphProject } from "../types";
import { createNodeId, scanCalls } from "./common";

// ── build `this.prop → concrete class` map from constructor / field initializers ──

const buildThisPropMap = (
    classDecl: TmClassDeclaration,
    project: GraphProject,
): Map<string, ThisPropInfo> => {
    const map = new Map<string, ThisPropInfo>();

    const processAssignment = (propName: string, rightExpr: Node) => {
        // Case 1: this.x = new ConcreteClass(...)
        if (Node.isNewExpression(rightExpr)) {
            const classRef = rightExpr.getExpression();
            const sym = Node.isIdentifier(classRef)
                ? (classRef.getSymbol()?.getAliasedSymbol() ?? classRef.getSymbol())
                : undefined;
            const decl = sym?.getDeclarations()?.[0];
            if (decl && Node.isClassDeclaration(decl)) {
                const className = decl.getName();
                if (className)
                    map.set(propName, { className, file: project.getRelativePath(decl.getSourceFile()) });
            }
            return;
        }

        // Case 2: this.x = factory() → follow factory body for the first `new ConcreteClass()`
        if (Node.isCallExpression(rightExpr)) {
            const factoryExpr = rightExpr.getExpression();
            const factorySym = Node.isIdentifier(factoryExpr)
                ? (factoryExpr.getSymbol()?.getAliasedSymbol() ?? factoryExpr.getSymbol())
                : undefined;
            const factoryDecl = factorySym?.getDeclarations()?.[0];
            if (!factoryDecl) return;

            let factoryBody: Node | undefined;
            if (Node.isFunctionDeclaration(factoryDecl)) {
                factoryBody = factoryDecl.getBody() ?? undefined;
            } else if (Node.isVariableDeclaration(factoryDecl)) {
                const init = factoryDecl.getInitializer();
                if (init && (Node.isArrowFunction(init) || Node.isFunctionExpression(init)))
                    factoryBody = init.getBody() as Node | undefined;
            }
            if (!factoryBody) return;

            for (const ne of factoryBody.getDescendantsOfKind(SyntaxKind.NewExpression)) {
                const classRef = ne.getExpression();
                const sym = Node.isIdentifier(classRef)
                    ? (classRef.getSymbol()?.getAliasedSymbol() ?? classRef.getSymbol())
                    : undefined;
                const decl = sym?.getDeclarations()?.[0];
                if (decl && Node.isClassDeclaration(decl)) {
                    const className = decl.getName();
                    if (className) {
                        map.set(propName, { className, file: project.getRelativePath(decl.getSourceFile()) });
                        break;
                    }
                }
            }
        }
    };

    // 1. Constructor body: this.x = ...
    const ctor = classDecl.getConstructors()[0];
    if (ctor) {
        const body = ctor.getBody();
        if (body) {
            for (const stmt of body.getDescendantsOfKind(SyntaxKind.ExpressionStatement)) {
                const expr = stmt.getExpression();
                if (!Node.isBinaryExpression(expr)) continue;
                const left = expr.getLeft();
                const right = expr.getRight();
                if (Node.isPropertyAccessExpression(left) && Node.isThisExpression(left.getExpression()))
                    processAssignment(left.getName(), right);
            }
        }
    }

    // 2. Class property initializers: private x = factory() / new Concrete()
    for (const prop of classDecl.getProperties()) {
        const init = prop.getInitializer();
        if (init) processAssignment(prop.getName(), init);
    }

    return map;
};

// ── class visitor ─────────────────────────────────────────────────────────────

const visitClass: NextVisitor = ({ source, project, builder }, next) => {
    const file = project.getRelativePath(source);
    source.getClasses().forEach((classDecl) => {
        const className = classDecl.getName();
        if (!className) return;

        const classId = createNodeId(className, classDecl, "class");
        builder.addNode(classId, {
            name: className,
            type: "class",
            file,
            line: classDecl.getStartLineNumber(),
        });

        visitMethods({ source, project, builder, className, classId, classDecl }, next);
        visitArrowProps({ source, project, builder, className, classId, classDecl }, next);
    });
};

// ── method visitor (regular methods) ─────────────────────────────────────────

const visitMethods: NextClassVisitor = ({ className, classId, classDecl, project, builder }, next) => {
    const filePath = project.getRelativePath(classDecl.getSourceFile());
    const thisPropertyMap = buildThisPropMap(classDecl, project);
    classDecl.getMethods().forEach((method) => {
        const methodName = method.getName();
        const isPrivate = method.getScope() === Scope.Private;
        const methodType = isPrivate ? "method-private" : "method";
        const methodId = createNodeId(`${className}#${methodName}`, method, methodType);

        builder.addNode(methodId, {
            name: `${className}#${methodName}`,
            type: methodType,
            file: filePath,
            line: method.getStartLineNumber(),
        });

        builder.addEdge(methodId, classId, {
            type: "member",
            name: "member"
        });

        const body = method.getBody();
        if (body) scanCalls(body, methodId, { source: classDecl.getSourceFile(), project, builder, thisPropertyMap }, next);
    });
};

// ── arrow / function-expression property visitor ──────────────────────────────

const visitArrowProps: NextClassVisitor = ({ className, classId, classDecl, project, builder }, next) => {
    const filePath = project.getRelativePath(classDecl.getSourceFile());
    const thisPropertyMap = buildThisPropMap(classDecl, project);
    classDecl.getProperties().forEach((prop) => {
        const propName = prop.getName();
        const init = prop.getInitializer();
        if (!init || (!Node.isArrowFunction(init) && !Node.isFunctionExpression(init))) return;

        const isPrivate = prop.getScope() === Scope.Private;
        const methodType = isPrivate ? "method-private" : "method";
        const methodId = createNodeId(`${className}#${propName}`, prop, methodType);

        builder.addNode(methodId, {
            name: `${className}#${propName}`,
            type: methodType,
            file: filePath,
            line: prop.getStartLineNumber(),
        });

        builder.addEdge(methodId, classId, { type: "member", name: "member" });

        const body = init.getBody();
        if (body) scanCalls(body, methodId, { source: classDecl.getSourceFile(), project, builder, thisPropertyMap }, next);
    });
};

// ── public entry point ────────────────────────────────────────────────────────

export const visitorClassMethod: NextVisitor = (p, next): void => {
    visitClass(p, next);
};
