import type { Response } from "express";

type SendResponseOptions = {
  statusCode?: number;
  message: string;
  data?: unknown;
  meta?: object;
};

export const sendResponse = (
  res: Response,
  { statusCode = 200, message, data, meta }: SendResponseOptions,
) => {
  res.status(statusCode).json({ success: true, message, data, meta });
};
