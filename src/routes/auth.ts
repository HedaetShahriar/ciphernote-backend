import { Router } from "express";

import { authLimiter } from "../config/rateLimit.js";
import {
  login,
  logout,
  me,
  refresh,
  register,
} from "../controllers/auth.js";
import { requireAuth } from "../middleware/auth.js";

const authRouter = Router();

authRouter.post("/register", authLimiter, register);
authRouter.post("/login", authLimiter, login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, me);

export default authRouter;
