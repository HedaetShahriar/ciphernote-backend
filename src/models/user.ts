import {
  Schema,
  model,
  type Model,
  type HydratedDocument,
} from "mongoose";

import bcrypt from "bcrypt";
import { env } from "../config/env.js";
import type { UserRole } from "../types/auth.js";

interface IUser {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  interests: string[];
  tokenVersion: number;
}

interface IUserMethods {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

type UserModel = Model<IUser, {}, IUserMethods>;

export type UserDocument = HydratedDocument<IUser, IUserMethods>;

const userSchema = new Schema<IUser, UserModel, IUserMethods>(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },
    role: {
      type: String,
      enum: ["User", "Admin"],
      default: "User",
      required: true,
    },
    interests: {
      type: [String],
      default: [],
    },
    tokenVersion: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    const { _id, password, tokenVersion, ...rest } = ret;
    return { id: String(_id), ...rest };
  },
});

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, env.BCRYPT_SALT_ROUNDS);
});

userSchema.methods.comparePassword = async function (
  candidatePassword: string,
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Login lookup and duplicate-email enforcement.
userSchema.index({ email: 1 }, { unique: true });

// Admin user list, newest first; _id keeps pagination stable.
userSchema.index({ createdAt: -1, _id: -1 });

// Multikey index for the users-grouped-by-interests aggregation.
userSchema.index({ interests: 1 });

const User = model<IUser, UserModel>("User", userSchema);

export default User;
