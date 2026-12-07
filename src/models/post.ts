import { Schema, Types, model } from "mongoose";

interface IPost {
  author: Types.ObjectId;
  title: string;
  content: string;
}

const postSchema = new Schema<IPost>(
  {
    author: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Post author is required"],
    },
    title: {
      type: String,
      required: [true, "Post title is required"],
      trim: true,
      minlength: 1,
      maxlength: 200,
    },
    content: {
      type: String,
      required: [true, "Post content is required"],
      trim: true,
      maxlength: 50000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

// A user's posts, newest first. Supports the initial $match and $sort;
// the $lookup itself uses the users _id index.
postSchema.index({ author: 1, createdAt: -1, _id: -1 });

const Post = model<IPost>("Post", postSchema);

export default Post;
