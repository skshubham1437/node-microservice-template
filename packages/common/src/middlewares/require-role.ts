import { Request, Response, NextFunction } from "express";
import { UnauthorizedError } from "../errors";

export enum Role {
    USER = "USER",
    ADMIN = "ADMIN",
    MODERATOR = "MODERATOR",
}

export const requireRole = (allowedRoles: Role[]) => {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.currentUser) {
            throw new UnauthorizedError();
        }

        // Assuming role is added to the JWT payload or fetched from DB
        // For this implementation, we'll assume it's in the JWT payload
        // You'll need to update the JWT generation to include the role
        const userRole = (req.currentUser as any).role;

        if (!userRole || !allowedRoles.includes(userRole)) {
            throw new UnauthorizedError("Insufficient permissions");
        }

        next();
    };
};
