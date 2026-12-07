import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";

import connectDB from "./config/database.js";
import { env } from "./config/env.js";
import { globalLimiter } from "./config/rateLimit.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import authRoutes from "./routes/auth.js";
import noteRoutes from "./routes/note.js";
import postRoutes from "./routes/post.js";
import userRoutes from "./routes/user.js";
import { successResponse } from "./utils/apiResponse.js";

const app = express();

if (env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));
app.use(globalLimiter);
app.use(express.json({ limit: "500kb" }));
app.use(cookieParser());

app.get("/api/v1/health", (_req, res) => {
  successResponse(res, 200, "Ciphernote API is running", null);
});

// Vercel starts this app without running src/index.ts, so connect lazily for
// serverless invocations. Local startup still connects before listening.
app.use(async (_req, _res, next) => {
  await connectDB();
  next();
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/notes", noteRoutes);
app.use("/api/v1/posts", postRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
