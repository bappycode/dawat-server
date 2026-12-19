import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { authorize } from "../../middlewares/authorize.js";
import { validate } from "../../middlewares/validate.js";
import { getProfile, saveProfile } from "./manager-profiles.controller.js";
import { saveProfileBodySchema } from "./manager-profiles.validation.js";

export const managerProfilesRoutes = Router();

// Only a signed-in catering manager can read or change their own business profile
managerProfilesRoutes.use(authenticate, authorize("manager"));

managerProfilesRoutes.get("/", getProfile);
managerProfilesRoutes.patch("/", validate("body", saveProfileBodySchema), saveProfile);
