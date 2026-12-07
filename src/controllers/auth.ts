import type { Request, Response } from "express";
import createError from "http-errors";

import { getAuthUser } from "../middleware/auth.js";
import User from "../models/user.js";
import {
  issueRefreshToken,
  revokeRefreshToken,
  rotateRefreshToken,
} from "../services/refresh-token.js";
import { successResponse } from "../utils/apiResponse.js";
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from "../utils/cookie.js";
import { generateAccessToken } from "../utils/token.js";
import { loginSchema, registerSchema } from "../validators/index.js";

const getRefreshToken = (req: Request): string | null => {
  const cookies = req.cookies as Record<string, unknown> | undefined;
  const token = cookies?.refreshToken;

  return typeof token === "string" && token.length > 0 ? token : null;
};

const setRefreshCookie = (
  res: Response,
  token: string,
  expiresAt: Date,
): void => {
  setRefreshTokenCookie(
    res,
    token,
    Math.max(0, expiresAt.getTime() - Date.now()),
  );
};

export const register = async (req: Request, res: Response) => {
  const input = registerSchema.parse(req.body);

  const user = await User.create({
    name: input.name,
    email: input.email,
    password: input.password,
    role: "User",
    interests: input.interests,
  });

  const accessToken = generateAccessToken(
    user._id.toString(),
    user.role,
    user.tokenVersion ?? 0,
  );
  const refreshToken = await issueRefreshToken(user._id);

  setRefreshCookie(res, refreshToken.token, refreshToken.expiresAt);

  return successResponse(res, 201, "Registration successful", {
    user,
    accessToken,
  });
};

export const login = async (req: Request, res: Response) => {
  const input = loginSchema.parse(req.body);

  const user = await User.findOne({ email: input.email }).select("+password");

  if (!user || !(await user.comparePassword(input.password))) {
    throw createError(401, "Invalid email or password");
  }

  const accessToken = generateAccessToken(
    user._id.toString(),
    user.role,
    user.tokenVersion ?? 0,
  );
  const refreshToken = await issueRefreshToken(user._id);

  setRefreshCookie(res, refreshToken.token, refreshToken.expiresAt);

  return successResponse(res, 200, "Login successful", {
    user,
    accessToken,
  });
};

export const refresh = async (req: Request, res: Response) => {
  const token = getRefreshToken(req);

  if (!token) {
    throw createError(401, "Refresh token is required");
  }

  try {
    const rotated = await rotateRefreshToken(token);
    const accessToken = generateAccessToken(
      rotated.user._id.toString(),
      rotated.user.role,
      rotated.user.tokenVersion ?? 0,
    );

    setRefreshCookie(res, rotated.token, rotated.expiresAt);

    return successResponse(res, 200, "Token refreshed successfully", {
      user: rotated.user,
      accessToken,
    });
  } catch (error) {
    clearRefreshTokenCookie(res);
    throw error;
  }
};

export const logout = async (req: Request, res: Response) => {
  const token = getRefreshToken(req);

  if (token) {
    await revokeRefreshToken(token);
  }

  clearRefreshTokenCookie(res);

  return successResponse(res, 200, "Logged out successfully", null);
};

export const me = async (req: Request, res: Response) => {
  const { userId } = getAuthUser(req);
  const user = await User.findById(userId);

  if (!user) {
    throw createError(404, "User not found");
  }

  return successResponse(res, 200, "Current user retrieved", user);
};
