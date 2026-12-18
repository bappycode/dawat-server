import type { NextFunction, Request, Response } from "express";
import type { Role } from "../modules/users/user.model.js";
import { AppError } from "../utils/app-error.js";

// Use AFTER `authenticate`. Example: router.get("/", authenticate, authorize("admin"), handler)
export const authorize = (...allowedRoles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError("Authentication required", 401);
    }

    // A user with no role is not allowed anywhere (fail closed)
    if (!req.user.role || !allowedRoles.includes(req.user.role)) {
      throw new AppError("You do not have permission to do this", 403);
    }

    next();
  };
};
