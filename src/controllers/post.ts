import type { Request, Response } from "express";
import createError from "http-errors";
import { Types } from "mongoose";

import { getAuthUser } from "../middleware/auth.js";
import Post from "../models/post.js";
import User from "../models/user.js";
import { successResponse } from "../utils/apiResponse.js";
import { getPagination, getSkip } from "../utils/pagination.js";
import { getIdParam, getPaginationQuery } from "../utils/request.js";
import { createPostSchema } from "../validators/index.js";

export const createPost = async (req: Request, res: Response) => {
  const { userId } = getAuthUser(req);
  const input = createPostSchema.parse(req.body);

  const post = await Post.create({ author: userId, ...input });

  return successResponse(res, 201, "Post created", post);
};

export const getPost = async (req: Request, res: Response) => {
  const id = getIdParam(req);

  const post = await Post.findById(id).populate("author", "name").lean();

  if (!post) {
    throw createError(404, "Post not found");
  }

  return successResponse(res, 200, "Post retrieved", post);
};

export const getUserPosts = async (req: Request, res: Response) => {
  const userId = getIdParam(req);
  const { page, limit } = getPaginationQuery(req);

  const userExists = await User.exists({ _id: userId });

  if (!userExists) {
    throw createError(404, "User not found");
  }

  const [result] = await Post.aggregate([
    { $match: { author: new Types.ObjectId(userId) } },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $facet: {
        data: [
          { $skip: getSkip(page, limit) },
          { $limit: limit },
          {
            $lookup: {
              from: "users",
              localField: "author",
              foreignField: "_id",
              as: "author",
            },
          },
          { $unwind: "$author" },
          {
            $project: {
              _id: 1,
              title: 1,
              content: 1,
              createdAt: 1,
              updatedAt: 1,
              "author._id": 1,
              "author.name": 1,
            },
          },
        ],
        meta: [{ $count: "total" }],
      },
    },
  ]);

  return successResponse(
    res,
    200,
    "User posts retrieved",
    result?.data ?? [],
    getPagination(result?.meta?.[0]?.total ?? 0, page, limit),
  );
};
