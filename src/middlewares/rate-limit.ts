import type { NextFunction, Request, Response } from "express";
import { ChatLimit } from "../modules/ai/chat-limit.model.js";
import { AppError } from "../utils/app-error.js";

const messagesPerMinute = 10;
const minuteInMs = 60_000;

// Stops one visitor from using up the free Gemini quota.
// The count is kept in the database because Vercel runs several copies of the API, which share no memory.
export const limitChat = async (req: Request, _res: Response, next: NextFunction) => {
  const minute = Math.floor(Date.now() / minuteInMs);

  // Adds 1 to this visitor's counter (creating it first if needed) in ONE database step,
  // so requests that arrive together cannot slip past the limit
  const counter = await ChatLimit.findOneAndUpdate(
    { _id: `${req.ip}:${minute}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((minute + 1) * minuteInMs) } },
    { upsert: true, returnDocument: "after" },
  ).orFail();

  if (counter.count > messagesPerMinute) {
    throw new AppError("Too many messages. Please wait a minute and try again.", 429);
  }
  next();
};
