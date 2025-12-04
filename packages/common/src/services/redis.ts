import Redis from "ioredis";

const redisClient = new Redis({
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379"),
});

export const redis = redisClient;

export const cacheMiddleware = (duration: number) => {
    return async (req: any, res: any, next: any) => {
        if (req.method !== "GET") {
            return next();
        }

        const key = `cache:${req.originalUrl || req.url}`;
        const cachedResponse = await redis.get(key);

        if (cachedResponse) {
            return res.json(JSON.parse(cachedResponse));
        }

        res.originalSend = res.json;
        res.json = (body: any) => {
            res.originalSend(body);
            redis.set(key, JSON.stringify(body), "EX", duration);
        };
        next();
    };
};
