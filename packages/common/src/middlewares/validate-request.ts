import { Request, Response, NextFunction } from "express";
import { AnyZodObject, ZodError } from "zod";
import { BadRequestError } from "../errors";

export const validateRequest =
    (schema: AnyZodObject) =>
        async (req: Request, res: Response, next: NextFunction) => {
            try {
                await schema.parseAsync({
                    body: req.body,
                    query: req.query,
                    params: req.params,
                });
                next();
            } catch (error) {
                if (error instanceof ZodError) {
                    const errors = error.errors.map((err) => ({
                        message: err.message,
                        field: err.path.join("."),
                    }));
                    // We can't easily throw a CustomError with a list of errors yet without modifying CustomError,
                    // so for now let's just send the first error or modify BadRequestError.
                    // Better approach: Update BadRequestError to accept an array or just send the first one.
                    // For simplicity in this template, let's throw the first one.
                    next(new BadRequestError(errors[0].message));
                } else {
                    next(error);
                }
            }
        };
