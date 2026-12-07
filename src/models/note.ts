import { Schema, Types, model } from "mongoose";

interface INote {
  user: Types.ObjectId;
  title: string;
  content: string;
}

const noteSchema = new Schema<INote>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Note owner is required"],
    },
    title: {
      type: String,
      required: [true, "Note title is required"],
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    content: {
      type: String,
      required: [true, "Note content is required"],
      trim: true,
      maxlength: 50000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// A user's notes, newest first; _id keeps pagination stable.
noteSchema.index({ user: 1, createdAt: -1, _id: -1 });

// Admin all-notes view, newest first.
noteSchema.index({ createdAt: -1, _id: -1 });

const Note = model<INote>("Note", noteSchema);

export default Note;
