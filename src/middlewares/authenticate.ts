import type { NextFunction, Request, Response } from "express";
import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { env } from "../config/env.js";
import { type Role, User } from "../modules/users/user.model.js";
import { AppError } from "../utils/app-error.js";

// After `authenticate` runs, every controller can read req.user
declare global {
  namespace Express {
    interface Request {
      user?: { id: string; email: string; role?: Role };
    }
  }
}

// jose downloads the web app's public keys the first time and keeps them (about 10 minutes).
// If a token uses a key we do not know yet, jose fetches the list again (at most every 30 seconds).
const publicKeys = createRemoteJWKSet(new URL(env.AUTH_JWKS_URL));

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

// The token travels in the header "Authorization: Bearer <token>".
// Keeping this in one small function means changing how the token is sent touches only this place.
const getToken = (req: Request) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  return scheme?.toLowerCase() === "bearer" && token ? token : null;
};

// Checks the signature, the expiry, who made the token (issuer) and who it is for (audience)
const verifyToken = async (token: string) => {
  try {
    const { payload } = await jwtVerify(token, publicKeys, {
      issuer: env.AUTH_ISSUER,
      audience: env.AUTH_AUDIENCE,
      algorithms: ["EdDSA"], // only the algorithm Better Auth uses. Nothing else is accepted.
      requiredClaims: ["sub", "exp"],
    });
    return payload;
  } catch (error) {
    // The web app (which publishes the keys) is slow or down. Not the user's fault, so not a 401.
    // jose reports a timeout as JWKSTimeout, and a network failure as a plain TypeError.
    if (error instanceof errors.JWKSTimeout || error instanceof TypeError) {
      console.error("Could not fetch the public keys from", env.AUTH_JWKS_URL, error);
      throw new AppError("Could not reach the login service. Please try again.", 503);
    }
    // Everything else jose rejects (bad signature, expired, wrong issuer ...) is a bad token
    if (error instanceof errors.JOSEError) {
      throw new AppError("Invalid or expired token", 401);
    }
    throw error; // anything else is a real problem on our side (500)
  }
};

// For controllers on routes that use `authenticate`: gives back req.user.
// It can only throw if a route forgot to add `authenticate`.
export const getAuthUser = (req: Request) => {
  if (!req.user) {
    throw new AppError("Authentication required", 401);
  }
  return req.user;
};

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  const token = getToken(req);
  if (!token) {
    throw new AppError("Authentication required", 401);
  }

  const { sub } = await verifyToken(token); // "sub" is the user id

  if (!sub || !OBJECT_ID_PATTERN.test(sub)) {
    throw new AppError("Invalid or expired token", 401);
  }

  // The token only proves WHO the user is. Role and status are read fresh from the database,
  // so an admin's change (new role, suspended account) works on the very next request.
  const user = await User.findById(sub).select("email role status").lean();

  if (!user) {
    throw new AppError("Invalid or expired token", 401);
  }
  if (user.status !== "active") {
    throw new AppError("Your account is suspended", 403);
  }

  req.user = { id: String(user._id), email: user.email, role: user.role };
  next();
};
