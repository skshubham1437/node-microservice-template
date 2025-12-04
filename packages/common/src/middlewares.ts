export * from "./middlewares/validate-request";
export * from "./middlewares/require-auth";
export * from "./middlewares/request-id";
export * from "./middlewares/metrics";
export * from "./tracing";
export * from "./services/redis";
export * from "./middlewares/require-role";
import { Request, Response, NextFunction } from "express";
import { CustomError } from "./errors";

export const errorHandler = (
    err: Error,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    if (err instanceof CustomError) {
        return res.status(err.statusCode).send({ errors: err.serializeErrors() });
    }

    console.error(err);
    res.status(500).send({
        errors: [{ message: "Something went wrong" }],
    });
};
