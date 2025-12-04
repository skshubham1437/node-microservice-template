import { prisma } from "@repo/database";
import { NotFoundError } from "@repo/common";

export class UserService {
    static async getUserById(id: string) {
        const user = await prisma.user.findUnique({ where: { id } });

        if (!user) {
            throw new NotFoundError();
        }

        // Exclude password
        const { password, ...userWithoutPassword } = user;

        return userWithoutPassword;
    }
}
