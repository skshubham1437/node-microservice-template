import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { UnauthorizedError } from "../errors";

interface JWTPayload {
    userId: string;
    email: string;
}

declare global {
    namespace Express {
        interface Request {
            currentUser?: JWTPayload;
        }
    }
}

export const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization?.replace("Bearer ", "");

    if (!token) {
        throw new UnauthorizedError("Authentication required");
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_KEY!) as JWTPayload;
        req.currentUser = payload;
        next();
    } catch (error) {
        throw new UnauthorizedError("Invalid token");
    }
};
