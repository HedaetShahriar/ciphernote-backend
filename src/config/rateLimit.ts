import rateLimit from "express-rate-limit";

const limiterMessage = (text: string) => ({
  success: false,
  message: text,
  data: null,
  pagination: null,
  errors: null,
});

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limiterMessage("Too many requests. Please try again later."),
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: limiterMessage(
    "Too many authentication attempts. Please try again later.",
  ),
});

export const credentialChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: (req) => {
    const body = req.body as Record<string, unknown> | undefined;

    return !body || !("currentPassword" in body);
  },
  message: limiterMessage(
    "Too many password confirmation attempts. Please try again later.",
  ),
});
