import { ZodError, type ZodType } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Ctx<P> = { params: Promise<P> };

/** Wraps a route handler: maps HttpError/ZodError/unknown to JSON responses. */
export function route<P = Record<string, never>>(fn: (req: Request, params: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const out = await fn(req, await ctx.params);
      return out instanceof Response ? out : Response.json(out);
    } catch (e) {
      // Let Next.js control-flow errors (dynamic bail-out, redirects, not-found) propagate.
      if (typeof e === "object" && e !== null && "digest" in e) throw e;
      if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) return Response.json({ error: "validation", issues: e.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, { status: 400 });
      console.error("[api]", e);
      return Response.json({ error: "internal" }, { status: 500 });
    }
  };
}

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T> {
  const json = await req.json().catch(() => { throw new HttpError(400, "invalid json"); });
  return schema.parse(json);
}
