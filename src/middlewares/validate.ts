import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

type Source = "query" | "params" | "body";

// Checks one part of the request against a zod schema.
// - Good input: the CLEAN values (right types, unknown keys removed) are saved in
//   res.locals.query / res.locals.params / res.locals.body. Controllers read them from there.
//   We can't write them back into req.query: in Express 5 it is read-only.
// - Bad input: schema.parse throws a ZodError. Express passes it to the error handler,
//   which answers 400 with the list of field errors.
export const validate =
  (source: Source, schema: ZodType) => (req: Request, res: Response, next: NextFunction) => {
    res.locals[source] = schema.parse(req[source]);
    next();
  };
