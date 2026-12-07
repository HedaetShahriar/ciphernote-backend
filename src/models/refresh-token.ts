import { Schema, Types, model } from "mongoose";

interface IRefreshToken {
  user: Types.ObjectId;
  tokenId: string;
  tokenHash: string;
  expiresAt: Date;
}

const refreshTokenSchema = new Schema<IRefreshToken>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    tokenId: {
      type: String,
      required: true,
    },
    tokenHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    versionKey: false,
    collection: "refresh_tokens",
  },
);

// Refresh-token rotation and revocation lookup.
refreshTokenSchema.index({ tokenId: 1 }, { unique: true });

// TTL cleanup; this index is not used by application queries.
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const RefreshToken = model<IRefreshToken>(
  "RefreshToken",
  refreshTokenSchema,
);

export default RefreshToken;
