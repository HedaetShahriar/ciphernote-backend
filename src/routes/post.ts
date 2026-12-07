import { Router } from "express";

import {
  createPost,
  getPost,
} from "../controllers/post.js";
import { requireAuth } from "../middleware/auth.js";

const postRouter = Router();

postRouter.post("/", requireAuth, createPost);
postRouter.get("/:id", getPost);

export default postRouter;
