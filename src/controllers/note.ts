import type { Request, Response } from "express";
import createError from "http-errors";

import { getAuthUser } from "../middleware/auth.js";
import Note from "../models/note.js";
import { successResponse } from "../utils/apiResponse.js";
import { getPagination, getSkip } from "../utils/pagination.js";
import { getIdParam, getPaginationQuery } from "../utils/request.js";
import {
  createNoteSchema,
  updateNoteSchema,
} from "../validators/index.js";

export const createNote = async (req: Request, res: Response) => {
  const { userId } = getAuthUser(req);
  const input = createNoteSchema.parse(req.body);

  const note = await Note.create({ user: userId, ...input });

  return successResponse(res, 201, "Note created", note);
};

export const listNotes = async (req: Request, res: Response) => {
  const actor = getAuthUser(req);
  const { page, limit } = getPaginationQuery(req);
  const filter = actor.role === "Admin" ? {} : { user: actor.userId };

  const [notes, total] = await Promise.all([
    Note.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit),
    Note.countDocuments(filter),
  ]);

  return successResponse(
    res,
    200,
    "Notes retrieved",
    notes,
    getPagination(total, page, limit),
  );
};

export const getNote = async (req: Request, res: Response) => {
  const actor = getAuthUser(req);
  const id = getIdParam(req);
  const filter =
    actor.role === "Admin" ? { _id: id } : { _id: id, user: actor.userId };

  const note = await Note.findOne(filter);

  if (!note) {
    throw createError(404, "Note not found");
  }

  return successResponse(res, 200, "Note retrieved", note);
};

export const updateNote = async (req: Request, res: Response) => {
  const { userId } = getAuthUser(req);
  const id = getIdParam(req);
  const input = updateNoteSchema.parse(req.body);

  const note = await Note.findOneAndUpdate(
    { _id: id, user: userId },
    { $set: input },
    { returnDocument: "after", runValidators: true },
  );

  if (!note) {
    throw createError(404, "Note not found");
  }

  return successResponse(res, 200, "Note updated", note);
};

export const deleteNote = async (req: Request, res: Response) => {
  const { userId } = getAuthUser(req);
  const id = getIdParam(req);

  const note = await Note.findOneAndDelete({ _id: id, user: userId });

  if (!note) {
    throw createError(404, "Note not found");
  }

  return successResponse(res, 200, "Note deleted", { id });
};
