const redis = require('./redis');

async function rateLimiter(req, res, next) {
    try {
        const key = `rateLimit:${req.ip}`;
        const now = Date.now();
        const windowSizeMs = 60 * 1000; // 60 seconds
        const limit = 15;

        // Create a fresh pipeline per request
        const pipeline = redis.pipeline();

        // 1. Remove old timestamps outside the sliding window
        pipeline.zremrangebyscore(key, 0, now - windowSizeMs);
        // 2. Add current request timestamp
        pipeline.zadd(key, now, `${now}-${Math.random()}`);
        // 3. Count total requests in the window
        pipeline.zcard(key);
        // 4. Set expiry to auto-clean inactive keys
        pipeline.expire(key, 60);

        const results = await pipeline.exec();

        // results[2] corresponds to the zcard output: [err, count]
        const count = results && results[2] ? results[2][1] : 0;

        if (count > limit) {
            return res.status(429).json({
                message: 'Too many requests, please try again later.'
            });
        }

        next();
    } catch (err) {
        console.error('Rate limiter error:', err.message);
        // Fail-open: allow request through if Redis temporarily fails
        next();
    }
}

module.exports = rateLimiter;
