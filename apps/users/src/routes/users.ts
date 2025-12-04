import express from "express";
import { requireAuth, cacheMiddleware } from "@repo/common";
import { UserController } from "../controllers/user.controller";

const router: express.Router = express.Router();

router.get("/:id", requireAuth, cacheMiddleware(60), UserController.getUser);

export { router as usersRouter };
