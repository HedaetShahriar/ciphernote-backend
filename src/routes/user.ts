import { Router } from "express";

import { credentialChangeLimiter } from "../config/rateLimit.js";
import { getUserPosts } from "../controllers/post.js";
import {
  createUser,
  deleteUser,
  getUser,
  groupUsersByInterests,
  listUsers,
  updateUser,
} from "../controllers/user.js";
import {
  requireAuth,
  requireRole,
} from "../middleware/auth.js";

const userRouter = Router();

userRouter.get("/:id/posts", getUserPosts);

userRouter.use(requireAuth);

userRouter.get(
  "/grouped-by-interests",
  requireRole("Admin"),
  groupUsersByInterests,
);

userRouter
  .route("/")
  .get(requireRole("Admin"), listUsers)
  .post(requireRole("Admin"), createUser);

userRouter
  .route("/:id")
  .get(getUser)
  .patch(credentialChangeLimiter, updateUser)
  .delete(requireRole("Admin"), deleteUser);

export default userRouter;
