import { Router } from "express";

import {
  createNote,
  deleteNote,
  getNote,
  listNotes,
  updateNote,
} from "../controllers/note.js";
import { requireAuth } from "../middleware/auth.js";

const noteRouter = Router();

noteRouter.use(requireAuth);

noteRouter.route("/").post(createNote).get(listNotes);
noteRouter
  .route("/:id")
  .get(getNote)
  .patch(updateNote)
  .delete(deleteNote);

export default noteRouter;
