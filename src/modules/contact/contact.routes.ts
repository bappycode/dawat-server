import { Router } from "express";
import { limitContact } from "../../middlewares/rate-limit.js";
import { validate } from "../../middlewares/validate.js";
import { postContact } from "./contact.controller.js";
import { contactBodySchema } from "./contact.validation.js";

export const contactRoutes = Router();

// Public: anyone can write to us
contactRoutes.post("/", limitContact, validate("body", contactBodySchema), postContact);
