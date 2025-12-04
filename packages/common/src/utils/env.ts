import { z } from "zod";

export const validateEnv = (schema: z.ZodObject<any, any>) => {
    const parsed = schema.safeParse(process.env);

    if (!parsed.success) {
        console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
        process.exit(1);
    }

    return parsed.data;
};
