import connectDB from "./config/database.js";
import { env } from "./config/env.js";
import app from "./app.js";

await connectDB();

app.listen(env.PORT, (error) => {
  if (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }

  console.log(`Ciphernote API listening on port ${env.PORT}`);
});
