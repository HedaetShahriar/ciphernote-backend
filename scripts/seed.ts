import { randomBytes } from "node:crypto";

import mongoose from "mongoose";

import connectDB from "../src/config/database.js";
import Note from "../src/models/note.js";
import Post from "../src/models/post.js";
import User, { type UserDocument } from "../src/models/user.js";

const DEMO_USER_PASSWORD =
  process.env.DEMO_USER_PASSWORD?.trim() || "UserDemo123!";

interface DemoUserSeed {
  name: string;
  email: string;
  interests: string[];
  password?: string;
}

const demoUsers: DemoUserSeed[] = [
  {
    name: "Alice Chen",
    email: "alice@ciphernote.local",
    password: DEMO_USER_PASSWORD,
    interests: ["chess", "reading", "typescript"],
  },
  {
    name: "Bob Martinez",
    email: "bob@ciphernote.local",
    interests: ["chess", "gaming", "music"],
  },
  {
    name: "Carol Okafor",
    email: "carol@ciphernote.local",
    interests: ["reading", "music", "security"],
  },
];

// Extra members make the people directory, interest groups, and member
// pagination feel populated without adding deterministic login accounts.
const communityUsers: DemoUserSeed[] = [
  {
    name: "Maya Patel",
    email: "maya@ciphernote.local",
    interests: ["chess", "design", "coffee"],
  },
  {
    name: "Noah Williams",
    email: "noah@ciphernote.local",
    interests: ["chess", "travel", "photography"],
  },
  {
    name: "Sofia Rossi",
    email: "sofia@ciphernote.local",
    interests: ["chess", "cooking", "reading"],
  },
  {
    name: "Ethan Brooks",
    email: "ethan@ciphernote.local",
    interests: ["chess", "hiking", "ai"],
  },
  {
    name: "Priya Nair",
    email: "priya@ciphernote.local",
    interests: ["chess", "design", "reading"],
  },
  {
    name: "Lucas Meyer",
    email: "lucas@ciphernote.local",
    interests: ["chess", "film", "music"],
  },
  {
    name: "Amara Okafor",
    email: "amara@ciphernote.local",
    interests: ["chess", "writing", "reading"],
  },
  {
    name: "Jonas Berg",
    email: "jonas@ciphernote.local",
    interests: ["chess", "security", "backend"],
  },
  {
    name: "Hana Kim",
    email: "hana@ciphernote.local",
    interests: ["chess", "art", "design"],
  },
  {
    name: "Diego Alvarez",
    email: "diego@ciphernote.local",
    interests: ["chess", "travel", "cooking"],
  },
  {
    name: "Iris Novak",
    email: "iris@ciphernote.local",
    interests: ["reading", "photography", "art"],
  },
  {
    name: "Samir Haddad",
    email: "samir@ciphernote.local",
    interests: ["reading", "gaming", "ai"],
  },
];

const demoContentTargets: Record<string, { notes: number; posts: number }> = {
  "alice@ciphernote.local": { notes: 12, posts: 8 },
  "bob@ciphernote.local": { notes: 4, posts: 3 },
  "carol@ciphernote.local": { notes: 4, posts: 3 },
};

const requireEnv = (name: string): string => {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing ${name} in .env`);
  }

  return value;
};

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME?.trim() || "Admin";
  const email = requireEnv("ADMIN_EMAIL").toLowerCase();
  const password = requireEnv("ADMIN_PASSWORD");

  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must be at most 72 bytes");
  }

  const existing = await User.findOne({ email });

  if (existing) {
    existing.name = name;
    existing.role = "Admin";
    existing.password = password;
    existing.tokenVersion = (existing.tokenVersion ?? 0) + 1;

    if (existing.interests.length === 0) {
      existing.interests = ["security", "backend"];
    }

    await existing.save();
    return existing;
  }

  return User.create({
    name,
    email,
    password,
    role: "Admin",
    interests: ["security", "backend"],
  });
};

const seedDemoUser = async (demo: DemoUserSeed): Promise<UserDocument> => {
  if (demo.password && Buffer.byteLength(demo.password, "utf8") > 72) {
    throw new Error("DEMO_USER_PASSWORD must be at most 72 bytes");
  }

  const existing = await User.findOne({ email: demo.email });

  if (existing) {
    // Demo/community members are always baseline Users; the admin account is
    // seeded separately. Reset any test promotion and invalidate its sessions.
    const roleChanged = existing.role === "Admin";
    const passwordChanged = Boolean(demo.password);
    existing.role = "User";

    if (roleChanged || passwordChanged) {
      if (demo.password) existing.password = demo.password;
      existing.tokenVersion = (existing.tokenVersion ?? 0) + 1;
      await existing.save();
    }

    return existing;
  }

  return User.create({
    name: demo.name,
    email: demo.email,
    password: demo.password ?? randomBytes(24).toString("base64"),
    role: "User",
    interests: demo.interests,
  });
};

const noteTemplates = [
  {
    title: "Weekly review",
    content:
      "What moved forward this week:\n\n- Shipped the first review pass.\n- Closed the open design questions.\n- Protected two deep-work mornings.\n\nNext week I want to keep the scope smaller and finish the follow-up notes sooner.",
  },
  {
    title: "Project outline",
    content:
      "The goal is a small, useful release rather than a broad rewrite.\n\n1. Tighten the onboarding flow.\n2. Add one clear example.\n3. Measure whether people can finish without help.\n\nAnything that does not support those three points waits.",
  },
  {
    title: "Reading list",
    content:
      "A short list for the next quiet weekend:\n\n- The Art of Noticing\n- A Philosophy of Software Design\n- Several back issues of The Creative Independent\n\nTake notes in the margin, then bring one idea back into the work.",
  },
  {
    title: "Ideas parking lot",
    content:
      "Things worth exploring later:\n\n- A weekly digest with three links.\n- A keyboard-first command palette.\n- A simpler way to revisit old notes.\n\nNone of these are urgent. Keep them here so they do not crowd the current work.",
  },
  {
    title: "Meeting notes",
    content:
      "Questions that came up:\n\n- What does success look like in one sentence?\n- Which part is still confusing?\n- What can we remove without losing the point?\n\nThe answers were more useful than the action items.",
  },
  {
    title: "Trip planning",
    content:
      "A loose plan for the long weekend:\n\n- Friday: train out, groceries, a long walk.\n- Saturday: the market and the photography museum.\n- Sunday: nothing scheduled except reading.\n\nLeave room for a slow morning and a good cup of coffee.",
  },
];

const postTemplates = [
  {
    title: "A small update",
    content:
      "I have been working on making the quiet parts of the product feel intentional: empty states, loading moments, and the transition back to writing. The work is small, but it changes the pace of the whole thing.",
  },
  {
    title: "What I'm working on",
    content:
      "This week is about less surface area. One clear path through the notes, one honest empty state, and fewer choices that do not matter. The goal is not more features; it is a calmer place to think.",
  },
  {
    title: "Notes from the week",
    content:
      "A few things I want to remember:\n\n- The best interface is often the one that gets out of the way.\n- A short list is more useful than a complete one.\n- Finishing is a skill worth practising.\n\nBack to the draft.",
  },
  {
    title: "On focus",
    content:
      "Focus is less about forcing attention and more about removing the next interruption. Put the phone in another room, close the extra tabs, and leave one sentence on the screen to come back to.",
  },
  {
    title: "Link roundup",
    content:
      "Three things worth reading this week: a piece on small tools, a thoughtful essay about maintenance, and a short interview about keeping a daily journal. None of them are new. All of them are useful again.",
  },
  {
    title: "Ship log",
    content:
      "Shipped: the member directory, the interests view, and a clearer session flow. Still open: better search across old notes and a way to export a single entry. The list is shorter than it was last month.",
  },
];

const seedNotes = async (
  user: UserDocument,
  target: number,
): Promise<void> => {
  if (target <= 0) return;

  const count = await Note.countDocuments({ user: user._id });

  if (count >= target) return;

  const docs = Array.from({ length: target - count }, (_, offset) => {
    const index = count + offset;
    const template = noteTemplates[index % noteTemplates.length]!;

    return {
      user: user._id,
      title: `${template.title} #${index + 1}`,
      content: template.content,
    };
  });

  await Note.insertMany(docs);
};

const seedPosts = async (
  user: UserDocument,
  target: number,
): Promise<void> => {
  if (target <= 0) return;

  const count = await Post.countDocuments({ author: user._id });

  if (count >= target) return;

  const docs = Array.from({ length: target - count }, (_, offset) => {
    const index = count + offset;
    const template = postTemplates[index % postTemplates.length]!;

    return {
      author: user._id,
      title: `${template.title} #${index + 1}`,
      content: template.content,
    };
  });

  await Post.insertMany(docs);
};

const seed = async (): Promise<void> => {
  await connectDB();

  try {
    const admin = await seedAdmin();

    await seedNotes(admin, 10);
    await seedPosts(admin, 7);

    const seededDemoUsers: UserDocument[] = [];

    for (const demo of demoUsers) {
      seededDemoUsers.push(await seedDemoUser(demo));
    }

    for (const user of seededDemoUsers) {
      const target = demoContentTargets[user.email] ?? {
        notes: 2,
        posts: 2,
      };

      await seedNotes(user, target.notes);
      await seedPosts(user, target.posts);
    }

    const community: UserDocument[] = [];

    for (const member of communityUsers) {
      community.push(await seedDemoUser(member));
    }

    for (const user of community) {
      await seedNotes(user, 2);
      await seedPosts(user, 2);
    }

    const [noteCount, postCount] = await Promise.all([
      Note.countDocuments(),
      Post.countDocuments(),
    ]);

    console.log("Seed complete");
    console.log(`Admin: ${admin.email}`);
    console.log(
      `Demo users: ${seededDemoUsers.map((user) => user.email).join(", ")}`,
    );
    console.log(`Community users: ${community.length}`);
    console.log(`Notes: ${noteCount}; posts: ${postCount}`);
  } finally {
    await mongoose.disconnect();
  }
};

seed().catch(async (error) => {
  console.error("Seed failed:", error);
  await mongoose.disconnect().catch(() => undefined);
  process.exit(1);
});
