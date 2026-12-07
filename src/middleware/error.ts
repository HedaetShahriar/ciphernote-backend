import type { ErrorRequestHandler, RequestHandler } from "express";
import createError from "http-errors";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { ZodError } from "zod";

import { env } from "../config/env.js";
import { errorResponse } from "../utils/apiResponse.js";

export const notFoundHandler: RequestHandler = (req, res) => {
  return errorResponse(
    res,
    404,
    `API endpoint not found: ${req.method} ${req.originalUrl}`,
  );
};

export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  _req,
  res,
  next,
) => {
  if (res.headersSent) {
    return next(error);
  }

  if (createError.isHttpError(error)) {
    return errorResponse(res, error.status, error.message);
  }

  if (error instanceof ZodError) {
    return errorResponse(res, 400, "Validation failed", error.issues);
  }

  if (error instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(error.errors).map((item) => item.message);

    return errorResponse(res, 400, "Validation failed", messages);
  }

  if (error instanceof mongoose.Error.CastError) {
    return errorResponse(res, 400, `Invalid value for ${error.path}`);
  }

  if (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    String((error as { code?: unknown }).code) === "11000"
  ) {
    return errorResponse(res, 409, "A record with that value already exists");
  }

  if (error instanceof jwt.TokenExpiredError) {
    return errorResponse(res, 401, "Your session has expired");
  }

  if (error instanceof jwt.JsonWebTokenError) {
    return errorResponse(res, 401, "Invalid authentication token");
  }

  if (error instanceof SyntaxError && "body" in error) {
    return errorResponse(res, 400, "Invalid JSON payload");
  }

  console.error(error);

  return errorResponse(
    res,
    500,
    env.NODE_ENV === "production"
      ? "Internal server error"
      : error instanceof Error
        ? error.message
        : "Unknown error",
  );
};
