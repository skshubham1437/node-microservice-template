import express from "express";
import { AuthController } from "../controllers/auth.controller";

import { validateRequest } from "@repo/common";
import { signupSchema, signinSchema } from "../schemas/auth.schema";

const router: express.Router = express.Router();

router.post(
    "/signup",
    validateRequest(signupSchema),
    AuthController.signup
);

router.post(
    "/signin",
    validateRequest(signinSchema),
    AuthController.signin
);

router.post(
    "/refresh-token",
    async (req, res, next) => {
        // Placeholder for refresh token logic
        // 1. Validate refresh token from cookie/body
        // 2. Check if token exists in DB and is not revoked
        // 3. Generate new access token
        // 4. Return new access token
        res.status(501).json({ message: "Not implemented yet" });
    }
);

router.post(
    "/logout",
    async (req, res, next) => {
        // Placeholder for logout logic
        // 1. Revoke refresh token in DB
        // 2. Clear cookies
        res.status(200).json({ message: "Logged out successfully" });
    }
);

// OAuth2 Placeholders
router.get("/google", (req, res) => {
    res.status(501).json({ message: "Google OAuth not implemented" });
});

router.get("/google/callback", (req, res) => {
    res.status(501).json({ message: "Google OAuth callback not implemented" });
});

export { router as authRouter };
