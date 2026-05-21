import { z, type ZodType } from "zod";
import type { ApiFunction } from "../types";

type MiddlewareOptions = {
    statusCode?: number;
    errorMessage?: string;
};

type RequestSchemas<TParams, TQuery, TBody> = {
    params?: ZodType<TParams>;
    query?: ZodType<TQuery>;
    body?: ZodType<TBody>;
};

export type ValidatedRequest<TParams, TQuery, TBody> = {
    params: TParams;
    query: TQuery;
    body: TBody;
};

export const validateRequestWithSchema = <TParams = Record<string, unknown>, TQuery = Record<string, unknown>, TBody = Record<string, unknown>>(
    schemas: RequestSchemas<TParams, TQuery, TBody>,
    localsKey: string,
    options?: MiddlewareOptions,
): ApiFunction => {
    return (req, res, next) => {
        const paramsParsed = schemas.params
            ? schemas.params.safeParse(req.params ?? {})
            : ({ success: true, data: {} as TParams } as const);
        if (!paramsParsed.success) {
            const firstIssue = paramsParsed.error.issues[0]?.message ?? "Invalid request params";
            res.status(options?.statusCode ?? 400).json({
                error: options?.errorMessage ?? firstIssue,
                segment: "params",
                details: z.flattenError(paramsParsed.error),
            });
            return;
        }

        const queryParsed = schemas.query
            ? schemas.query.safeParse(req.query ?? {})
            : ({ success: true, data: {} as TQuery } as const);
        if (!queryParsed.success) {
            const firstIssue = queryParsed.error.issues[0]?.message ?? "Invalid request query";
            res.status(options?.statusCode ?? 400).json({
                error: options?.errorMessage ?? firstIssue,
                segment: "query",
                details: z.flattenError(queryParsed.error),
            });
            return;
        }

        const bodyParsed = schemas.body
            ? schemas.body.safeParse(req.body ?? {})
            : ({ success: true, data: {} as TBody } as const);
        if (!bodyParsed.success) {
            const firstIssue = bodyParsed.error.issues[0]?.message ?? "Invalid request body";
            res.status(options?.statusCode ?? 400).json({
                error: options?.errorMessage ?? firstIssue,
                segment: "body",
                details: z.flattenError(bodyParsed.error),
            });
            return;
        }

        const validated: ValidatedRequest<TParams, TQuery, TBody> = {
            params: paramsParsed.data,
            query: queryParsed.data,
            body: bodyParsed.data,
        };

        res.locals[localsKey] = validated;
        next();
    };
};

export const validateBodyWithSchema = <T>(
    schema: ZodType<T>,
    localsKey: string,
    options?: MiddlewareOptions,
): ApiFunction => {
    return (req, res, next) => {
        const parsed = schema.safeParse(req.body ?? {});
        if (!parsed.success) {
            const firstIssue = parsed.error.issues[0]?.message ?? "Invalid request body";
            res.status(options?.statusCode ?? 400).json({
                error: options?.errorMessage ?? firstIssue,
                details: z.flattenError(parsed.error),
            });
            return;
        }

        res.locals[localsKey] = parsed.data;
        next();
    };
};

export const transformAndRespondFromLocals = <T>(
    schema: ZodType<T>,
    sourceLocalsKey: string,
    options?: MiddlewareOptions,
): ApiFunction => {
    return (_req, res) => {
        const parsed = schema.safeParse(res.locals[sourceLocalsKey]);
        if (!parsed.success) {
            const firstIssue = parsed.error.issues[0]?.message ?? "Failed to transform result";
            res.status(options?.statusCode ?? 500).json({
                error: options?.errorMessage ?? firstIssue,
                details: z.flattenError(parsed.error),
            });
            return;
        }

        res.status(200).json(parsed.data);
    };
};
