import express from "express";

import app from "./dist/app.js";

// Vercel detects this JavaScript entrypoint as Express. The TypeScript source is
// compiled by `npm run build`; using the compiled app avoids Vercel's TypeScript
// transpiler overriding the project's CommonJS interop settings.
const server = express();
server.use(app);

export default server;
