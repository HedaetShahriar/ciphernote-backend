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

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/notes", noteRoutes);
app.use("/api/v1/posts", postRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

await connectDB();

app.listen(env.PORT, (error) => {
  if (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }

  console.log(`Ciphernote API listening on port ${env.PORT}`);
});
