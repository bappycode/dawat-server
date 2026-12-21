import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { postChat } from "./ai.controller.js";
import { chatBodySchema } from "./ai.validation.js";

export const aiRoutes = Router();

// Public: visitors can ask before they have an account
aiRoutes.post("/chat", validate("body", chatBodySchema), postChat);
