import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/app-error.js";
import { RateLimit } from "./rate-limit.model.js";

const minuteInMs = 60_000;

// At most `perMinute` requests a minute from one visitor (IP address), for the public forms that anyone can call.
// The count is kept in the database because Vercel runs several copies of the API, which share no memory.
const limitPerMinute = (name: string, perMinute: number) => async (req: Request, _res: Response, next: NextFunction) => {
  const minute = Math.floor(Date.now() / minuteInMs);

  // Adds 1 to this visitor's counter (creating it first if needed) in ONE database step,
  // so requests that arrive together cannot slip past the limit
  const counter = await RateLimit.findOneAndUpdate(
    { _id: `${name}:${req.ip}:${minute}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((minute + 1) * minuteInMs) } },
    { upsert: true, returnDocument: "after" },
  ).orFail();

  if (counter.count > perMinute) {
    throw new AppError("Too many messages. Please wait a minute and try again.", 429);
  }
  next();
};

export const limitChat = limitPerMinute("chat", 10); // protects the free Gemini quota
export const limitContact = limitPerMinute("contact", 3);
