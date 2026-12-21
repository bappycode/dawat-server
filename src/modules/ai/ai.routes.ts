import { Router } from "express";
import { limitChat } from "../../middlewares/rate-limit.js";
import { validate } from "../../middlewares/validate.js";
import { postChat } from "./ai.controller.js";
import { chatBodySchema } from "./ai.validation.js";

export const aiRoutes = Router();

// Public: visitors can ask before they have an account. The limit comes first, so bad requests count too.
aiRoutes.post("/chat", limitChat, validate("body", chatBodySchema), postChat);
