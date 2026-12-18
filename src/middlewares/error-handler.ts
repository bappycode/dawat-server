import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

type FieldError = { field: string; message: string };

const sendError = (res: Response, statusCode: number, message: string, errors?: FieldError[]) => {
  res.status(statusCode).json({ success: false, message, errors });
};

// MongoDB reports a duplicate value on a unique field with the error code 11000
const getDuplicateField = (error: unknown) => {
  if (typeof error !== "object" || error === null) return null;
  if (!("code" in error) || error.code !== 11000) return null;

  const keyPattern = "keyPattern" in error ? (error.keyPattern as object) : {};
  return Object.keys(keyPattern)[0] ?? "value";
};

export const errorHandler = (error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) return next(error);

  if (error instanceof AppError) {
    return sendError(res, error.statusCode, error.message);
  }

  if (error instanceof ZodError) {
    const errors = error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
    return sendError(res, 400, "Validation failed", errors);
  }

  // express.json() throws this when the request body is not valid JSON
  if (error instanceof SyntaxError && "type" in error && error.type === "entity.parse.failed") {
    return sendError(res, 400, "Request body is not valid JSON");
  }

  if (error instanceof mongoose.Error.CastError) {
    return sendError(res, 400, `Invalid value for ${error.path}`);
  }

  const duplicateField = getDuplicateField(error);
  if (duplicateField) {
    return sendError(res, 409, `A record with this ${duplicateField} already exists`);
  }

  // Anything else is a bug: log it, but show the client a safe message
  console.error(error);
  const stack = error instanceof Error ? error.stack : undefined;
  res.status(500).json({
    success: false,
    message: "Something went wrong",
    stack: env.NODE_ENV === "development" ? stack : undefined,
  });
};
