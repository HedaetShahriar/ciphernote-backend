import type { Request } from "express";

import {
  groupedInterestsQuerySchema,
  objectIdSchema,
  paginationSchema,
} from "../validators/index.js";

export const getIdParam = (req: Request): string =>
  objectIdSchema.parse(req.params.id).toLowerCase();

export const getPaginationQuery = (req: Request) =>
  paginationSchema.parse(req.query);

export const getGroupedInterestsQuery = (req: Request) =>
  groupedInterestsQuerySchema.parse(req.query);
