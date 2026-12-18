import type { Request, Response } from "express";
import mongoose from "mongoose";
import { sendResponse } from "../../utils/send-response.js";

const CONNECTED = 1;

export const getHealth = (_req: Request, res: Response) => {
  const isDatabaseConnected = mongoose.connection.readyState === CONNECTED;

  sendResponse(res, {
    message: "API is running",
    data: {
      uptime: Math.round(process.uptime()),
      time: new Date().toISOString(),
      database: isDatabaseConnected ? "connected" : "disconnected",
    },
  });
};
