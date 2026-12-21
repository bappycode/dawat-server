import type { Request, Response } from "express";
import { sendResponse } from "../../utils/send-response.js";
import { ContactMessage } from "./contact-message.model.js";
import type { ContactBody } from "./contact.validation.js";

export const postContact = async (_req: Request, res: Response) => {
  const message: ContactBody = res.locals.body; // already checked and cleaned by validate()
  await ContactMessage.create(message);

  sendResponse(res, { statusCode: 201, message: "Message sent" });
};
