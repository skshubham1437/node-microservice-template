import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@repo/database";
import { BadRequestError } from "@repo/common";

export class AuthService {
    static async signup(data: any) {
        const { email, password, name } = data;

        const existingUser = await prisma.user.findUnique({ where: { email } });

        if (existingUser) {
            throw new BadRequestError("Email in use");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword,
                name,
            },
        });

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_KEY || "secret",
            { expiresIn: "1h" }
        );

        return { user, token };
    }

    static async signin(data: any) {
        const { email, password } = data;

        const user = await prisma.user.findUnique({ where: { email } });

        if (!user) {
            throw new BadRequestError("Invalid credentials");
        }

        const validPassword = await bcrypt.compare(password, user.password);

        if (!validPassword) {
            throw new BadRequestError("Invalid credentials");
        }

        const token = jwt.sign(
            { id: user.id, email: user.email },
            process.env.JWT_KEY || "secret",
            { expiresIn: "1h" }
        );

        return { user, token };
    }
}
