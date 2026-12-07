import type { Request, Response } from "express";
import createError from "http-errors";

import { getAuthUser } from "../middleware/auth.js";
import Note from "../models/note.js";
import Post from "../models/post.js";
import RefreshToken from "../models/refresh-token.js";
import User from "../models/user.js";
import { revokeUserRefreshTokens } from "../services/refresh-token.js";
import { successResponse } from "../utils/apiResponse.js";
import { getPagination, getSkip } from "../utils/pagination.js";
import {
  getGroupedInterestsQuery,
  getIdParam,
  getPaginationQuery,
} from "../utils/request.js";
import {
  createUserSchema,
  updateUserSchema,
} from "../validators/index.js";

export const listUsers = async (req: Request, res: Response) => {
  const { page, limit } = getPaginationQuery(req);

  const [users, total] = await Promise.all([
    User.find()
      .sort({ createdAt: -1, _id: -1 })
      .skip(getSkip(page, limit))
      .limit(limit),
    User.countDocuments(),
  ]);

  return successResponse(
    res,
    200,
    "Users retrieved",
    users,
    getPagination(total, page, limit),
  );
};

export const createUser = async (req: Request, res: Response) => {
  const input = createUserSchema.parse(req.body);
  const user = await User.create(input);

  return successResponse(res, 201, "User created", user);
};

export const getUser = async (req: Request, res: Response) => {
  const actor = getAuthUser(req);
  const id = getIdParam(req);

  if (actor.role !== "Admin" && actor.userId !== id) {
    throw createError(403, "Forbidden");
  }

  const user = await User.findById(id);

  if (!user) {
    throw createError(404, "User not found");
  }

  return successResponse(res, 200, "User retrieved", user);
};

export const updateUser = async (req: Request, res: Response) => {
  const actor = getAuthUser(req);
  const id = getIdParam(req);
  const input = updateUserSchema.parse(req.body);

  const isAdmin = actor.role === "Admin";
  const isSelf = actor.userId === id;

  if (!isAdmin && !isSelf) {
    throw createError(403, "Forbidden");
  }

  if (!isAdmin && input.role !== undefined) {
    throw createError(403, "Only admins can change roles");
  }

  const user = await User.findById(id).select("+password");

  if (!user) {
    throw createError(404, "User not found");
  }

  const credentialsChanged =
    input.email !== undefined || input.password !== undefined;

  if (isSelf && credentialsChanged) {
    if (!input.currentPassword) {
      throw createError(
        400,
        "Current password is required to change email or password",
      );
    }

    const currentPasswordMatches = await user.comparePassword(
      input.currentPassword,
    );

    if (!currentPasswordMatches) {
      throw createError(403, "Current password is incorrect");
    }
  }

  if (
    input.role !== undefined &&
    input.role !== "Admin" &&
    user.role === "Admin"
  ) {
    const adminCount = await User.countDocuments({ role: "Admin" });

    if (adminCount <= 1) {
      throw createError(400, "Cannot demote the last admin");
    }
  }

  const previousRole = user.role;

  if (input.name !== undefined) user.name = input.name;
  if (input.email !== undefined) user.email = input.email;
  if (input.interests !== undefined) user.interests = input.interests;
  if (input.role !== undefined) user.role = input.role;

  const passwordChanged = input.password !== undefined;
  const roleChanged = user.role !== previousRole;

  if (input.password !== undefined) {
    user.password = input.password;
  }

  // Any credential or role change invalidates existing access tokens.
  if (passwordChanged || roleChanged) {
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  }

  await user.save();

  if (passwordChanged) {
    await revokeUserRefreshTokens(user._id);
  }

  return successResponse(res, 200, "User updated", user);
};

export const deleteUser = async (req: Request, res: Response) => {
  const actor = getAuthUser(req);
  const id = getIdParam(req);

  if (actor.userId === id) {
    throw createError(400, "You cannot delete your own account");
  }

  const user = await User.findById(id);

  if (!user) {
    throw createError(404, "User not found");
  }

  if (user.role === "Admin") {
    const adminCount = await User.countDocuments({ role: "Admin" });

    if (adminCount <= 1) {
      throw createError(400, "Cannot delete the last admin");
    }
  }

  await Promise.all([
    Note.deleteMany({ user: user._id }),
    Post.deleteMany({ author: user._id }),
    RefreshToken.deleteMany({ user: user._id }),
  ]);

  await User.deleteOne({ _id: user._id });

  return successResponse(res, 200, "User deleted", { id });
};

export const groupUsersByInterests = async (req: Request, res: Response) => {
  const { page, limit, usersPage, usersLimit, interest } =
    getGroupedInterestsQuery(req);
  const usersSkip = getSkip(usersPage, usersLimit);
  const interestStages = interest
    ? [{ $match: { interests: interest } }]
    : [];

  const [result] = await User.aggregate([
    { $match: { interests: interest ?? { $gt: "" } } },
    { $unwind: "$interests" },
    ...interestStages,
    {
      $group: {
        _id: "$interests",
        userCount: { $sum: 1 },
        users: {
          $topN: {
            n: usersSkip + usersLimit,
            sortBy: { name: 1, _id: 1 },
            output: {
              _id: "$_id",
              name: "$name",
              email: "$email",
              role: "$role",
            },
          },
        },
      },
    },
    { $sort: { _id: 1 } },
    {
      $addFields: {
        users: { $slice: ["$users", usersSkip, usersLimit] },
      },
    },
    {
      $facet: {
        data: [{ $skip: getSkip(page, limit) }, { $limit: limit }],
        meta: [{ $count: "total" }],
      },
    },
  ]);

  const groups = (result?.data ?? []) as Array<{
    _id: string;
    userCount: number;
    users: unknown[];
  }>;

  const data = groups.map((group) => ({
    ...group,
    usersPagination: getPagination(group.userCount, usersPage, usersLimit),
  }));

  return successResponse(
    res,
    200,
    "Users grouped by interests",
    data,
    getPagination(result?.meta?.[0]?.total ?? 0, page, limit),
  );
};
