import { Request, Response, NextFunction } from "express";
import { UserService } from "../services/user.service";

export class UserController {
    static async getUser(req: Request, res: Response, next: NextFunction) {
        try {
            const { id } = req.params;
            const user = await UserService.getUserById(id);
            res.send(user);
        } catch (err) {
            next(err);
        }
    }
}
