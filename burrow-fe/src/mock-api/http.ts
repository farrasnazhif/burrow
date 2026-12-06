import type { z } from "zod";
import { DomainError, ValidationError } from "@/domain/errors";

/**
 * Error body, same shape as NestJS: `{ statusCode, message, field? }`.
 * `field` names the input to highlight (e.g. 409 "email").
 */
export function errorResponse(error: unknown): Response {
  if (error instanceof DomainError) {
    const field = "field" in error ? error.field : undefined;
    return Response.json({ statusCode: error.status, message: error.message, field }, { status: error.status });
  }
  console.error(error);
  return Response.json({ statusCode: 500, message: "Wumbo bonked his head. Try again in a moment." }, { status: 500 });
}

/** Wraps a route handler so thrown domain errors become JSON responses with the right status. */
export function handle<Ctx>(fn: (req: Request, ctx: Ctx) => Promise<Response> | Response) {
  return async (req: Request, ctx: Ctx) => {
    try {
      return await fn(req, ctx);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** Validate a JSON body like Nest's ValidationPipe (whitelist: unknown keys are stripped). */
export async function parseBody<T>(req: Request, schema: z.ZodType<T>): Promise<T> {
  const result = schema.safeParse(await req.json().catch(() => null));
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new ValidationError(issue.message, issue.path.join(".") || undefined);
  }
  return result.data;
}

export function readCookie(req: Request, name: string): string | null {
  const pair = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(`${name}=`));
  return pair ? decodeURIComponent(pair.slice(name.length + 1)) : null;
}
