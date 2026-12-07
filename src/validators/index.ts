import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const groupedInterestsQuerySchema = paginationSchema.extend({
  usersPage: z.coerce.number().int().min(1).default(1),
  usersLimit: z.coerce.number().int().min(1).max(100).default(10),
  interest: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .transform((value) => value.toLowerCase())
    .optional(),
});

const emailSchema = z.preprocess(
  (value) => (typeof value === "string" ? value.trim().toLowerCase() : value),
  z.email("Invalid email address"),
);

const fitsBcrypt = (value: string): boolean =>
  Buffer.byteLength(value, "utf8") <= 72;

const passwordSchema = z
  .string()
  .min(8)
  .refine(fitsBcrypt, { message: "Password must be at most 72 bytes" });

const loginPasswordSchema = z
  .string()
  .min(1)
  .refine(fitsBcrypt, { message: "Password must be at most 72 bytes" });

const interestsSchema = z
  .array(z.string().trim().min(1).max(50))
  .max(20)
  .transform((values) => [
    ...new Set(values.map((value) => value.toLowerCase())),
  ]);

const userRoleSchema = z.enum(["User", "Admin"]);

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
  interests: interestsSchema.default([]),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: loginPasswordSchema,
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: emailSchema,
  password: passwordSchema,
  role: userRoleSchema.default("User"),
  interests: interestsSchema.default([]),
});

export const updateUserSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    currentPassword: loginPasswordSchema.optional(),
    role: userRoleSchema.optional(),
    interests: interestsSchema.optional(),
  })
  .refine(
    (input) =>
      input.name !== undefined ||
      input.email !== undefined ||
      input.password !== undefined ||
      input.role !== undefined ||
      input.interests !== undefined,
    { message: "At least one field is required" },
  );

export const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(50000),
});

export const updateNoteSchema = createNoteSchema
  .partial()
  .refine((input) => Object.keys(input).length > 0, {
    message: "At least one field is required",
  });

export const createPostSchema = z.object({
  title: z.string().trim().min(1).max(200),
  content: z.string().trim().min(1).max(50000),
});
