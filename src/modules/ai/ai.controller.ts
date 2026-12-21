import type { Request, Response } from "express";
import { sendResponse } from "../../utils/send-response.js";
import { chat } from "./ai.service.js";
import type { ChatBody } from "./ai.validation.js";

export const postChat = async (_req: Request, res: Response) => {
  const { messages }: ChatBody = res.locals.body; // already checked and cleaned by validate()

  sendResponse(res, { message: "Assistant reply", data: await chat(messages) });
};
