import { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service";
import { logger } from "@repo/logger";
import { EventBus } from "@repo/events";
import { UserCreatedPublisher } from "../events/publishers/user-created-publisher";

export class AuthController {
    static async signup(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await AuthService.signup(req.body);

            // Publish UserCreated event
            await new UserCreatedPublisher(EventBus.getInstance().getChannel()).publish({
                id: result.user.id,
                email: result.user.email,
                name: result.user.name || undefined,
            });

            logger.info(`User created: ${result.user.id}`);
            res.status(201).send(result);
        } catch (err) {
            next(err);
        }
    }

    static async signin(req: Request, res: Response, next: NextFunction) {
        try {
            const result = await AuthService.signin(req.body);
            res.status(200).send(result);
        } catch (err) {
            next(err);
        }
    }
}
