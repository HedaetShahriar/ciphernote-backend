import type { Request, RequestHandler } from "express";
import createError from "http-errors";

import User from "../models/user.js";
import type { AccessTokenPayload, UserRole } from "../types/auth.js";
import { verifyAccessToken } from "../utils/token.js";

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization;

  if (!header?.startsWith("Bearer ")) {
    throw createError(401, "Authentication required");
  }

  const token = header.slice("Bearer ".length).trim();

  if (!token) {
    throw createError(401, "Authentication required");
  }

  let payload: AccessTokenPayload;

  try {
    payload = verifyAccessToken(token);
  } catch {
    throw createError(401, "Invalid or expired access token");
  }

  // Verify the user and token version on every request so deletions,
  // password changes, and role changes revoke access immediately.
  const user = await User.findById(payload.userId)
    .select("role tokenVersion")
    .lean();

  if (!user || (user.tokenVersion ?? 0) !== payload.tokenVersion) {
    throw createError(401, "Session is no longer valid");
  }

  req.user = {
    userId: payload.userId,
    role: user.role,
    tokenVersion: user.tokenVersion ?? 0,
  };

  next();
};

export const requireRole = (...roles: UserRole[]): RequestHandler => {
  return (req, _res, next) => {
    if (!req.user) {
      throw createError(401, "Authentication required");
    }

    if (!roles.includes(req.user.role)) {
      throw createError(403, "Forbidden");
    }

    next();
  };
};

export const getAuthUser = (req: Request): AccessTokenPayload => {
  if (!req.user) {
    throw createError(401, "Authentication required");
  }

  return req.user;
};
