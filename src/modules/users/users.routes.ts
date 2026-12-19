import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate.js";
import { getMe } from "./users.controller.js";

export const usersRoutes = Router();

// Any signed-in user can read their own details
usersRoutes.get("/me", authenticate, getMe);
