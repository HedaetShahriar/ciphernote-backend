import { createHash, timingSafeEqual } from "node:crypto";

import createError from "http-errors";
import type { Types } from "mongoose";

import RefreshToken from "../models/refresh-token.js";
import User from "../models/user.js";
import type { RefreshTokenPayload } from "../types/auth.js";
import {
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/token.js";

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

const hashesMatch = (first: string, second: string): boolean => {
  const a = Buffer.from(first, "utf8");
  const b = Buffer.from(second, "utf8");

  return a.length === b.length && timingSafeEqual(a, b);
};

export const issueRefreshToken = async (
  userId: string | Types.ObjectId,
): Promise<{ token: string; expiresAt: Date }> => {
  const { token, tokenId, expiresAt } = generateRefreshToken(String(userId));

  await RefreshToken.create({
    user: userId,
    tokenId,
    tokenHash: hashToken(token),
    expiresAt,
  });

  return { token, expiresAt };
};

export const rotateRefreshToken = async (token: string) => {
  let payload: RefreshTokenPayload;

  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw createError(401, "Invalid or expired refresh token");
  }

  const record = await RefreshToken.findOneAndDelete({
    tokenId: payload.tokenId,
  });

  if (!record) {
    throw createError(401, "Refresh token has been revoked");
  }

  if (record.user.toString() !== payload.userId) {
    throw createError(401, "Invalid refresh token");
  }

  if (!hashesMatch(hashToken(token), record.tokenHash)) {
    throw createError(401, "Invalid refresh token");
  }

  if (record.expiresAt.getTime() <= Date.now()) {
    throw createError(401, "Refresh token has expired");
  }

  const user = await User.findById(payload.userId);

  if (!user) {
    throw createError(401, "User no longer exists");
  }

  const nextToken = await issueRefreshToken(user._id);

  return { ...nextToken, user };
};

export const revokeRefreshToken = async (token: string): Promise<void> => {
  try {
    const payload = verifyRefreshToken(token);
    await RefreshToken.deleteOne({ tokenId: payload.tokenId });
  } catch {
    // Invalid or expired tokens are already unusable.
  }
};

export const revokeUserRefreshTokens = async (
  userId: string | Types.ObjectId,
): Promise<void> => {
  await RefreshToken.deleteMany({ user: userId });
};
