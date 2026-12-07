import type { Response } from "express";

import type { Pagination } from "./pagination.js";

export const successResponse = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  pagination: Pagination | null = null,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination,
    errors: null,
  });
};

export const errorResponse = (
  res: Response,
  statusCode: number,
  message: string,
  errors: unknown[] | null = null,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    data: null,
    pagination: null,
    errors,
  });
};
