import jwt, { type SignOptions } from "jsonwebtoken";
import { randomUUID } from "node:crypto";

import { env } from "../config/env.js";
import type {
  AccessTokenPayload,
  RefreshTokenPayload,
  UserRole,
} from "../types/auth.js";

const isUserRole = (value: unknown): value is UserRole =>
  value === "User" || value === "Admin";

export const generateAccessToken = (
  userId: string,
  role: UserRole,
  tokenVersion: number,
): string => {
  const payload: AccessTokenPayload = { userId, role, tokenVersion };

  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    algorithm: "HS256",
    expiresIn:
      env.JWT_ACCESS_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  });
};

export const generateRefreshToken = (
  userId: string,
): { token: string; tokenId: string; expiresAt: Date } => {
  const tokenId = randomUUID();
  const token = jwt.sign(
    { userId, tokenId } satisfies RefreshTokenPayload,
    env.JWT_REFRESH_SECRET,
    {
      algorithm: "HS256",
      expiresIn:
        env.JWT_REFRESH_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
    },
  );

  const decoded = jwt.decode(token);

  if (
    !decoded ||
    typeof decoded === "string" ||
    typeof decoded.exp !== "number"
  ) {
    throw new Error("Generated refresh token is missing an expiry claim");
  }

  return {
    token,
    tokenId,
    expiresAt: new Date(decoded.exp * 1000),
  };
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    !isUserRole(decoded.role) ||
    typeof decoded.tokenVersion !== "number" ||
    !Number.isSafeInteger(decoded.tokenVersion) ||
    decoded.tokenVersion < 0
  ) {
    throw new Error("Invalid access token payload");
  }

  return {
    userId: decoded.userId,
    role: decoded.role,
    tokenVersion: decoded.tokenVersion,
  };
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET, {
    algorithms: ["HS256"],
  });

  if (
    typeof decoded === "string" ||
    typeof decoded.userId !== "string" ||
    typeof decoded.tokenId !== "string"
  ) {
    throw new Error("Invalid refresh token payload");
  }

  return { userId: decoded.userId, tokenId: decoded.tokenId };
};
