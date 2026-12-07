import type { CookieOptions, Response } from "express";

import { env } from "../config/env.js";

const isProduction = env.NODE_ENV === "production";

const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";
const REFRESH_TOKEN_COOKIE_PATH = "/api/v1/auth";

const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict",
  path: REFRESH_TOKEN_COOKIE_PATH,
};

export const setRefreshTokenCookie = (
  res: Response,
  token: string,
  maxAgeMs: number,
): void => {
  res.cookie(REFRESH_TOKEN_COOKIE_NAME, token, {
    ...baseCookieOptions,
    maxAge: Math.max(0, maxAgeMs),
  });
};

export const clearRefreshTokenCookie = (res: Response): void => {
  res.clearCookie(REFRESH_TOKEN_COOKIE_NAME, baseCookieOptions);
};
