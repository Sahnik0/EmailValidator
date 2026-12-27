const redis = require('./redis');

const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local window = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]

redis.call('ZREMRANGEBYSCORE', key, 0, now - window)
local count = redis.call('ZCARD', key)

if count >= limit then
    return {0, count}
end

redis.call('ZADD', key, now, member)
redis.call('EXPIRE', key, math.ceil(window / 1000))
return {1, count + 1}
`;

async function rateLimiter(req, res, next) {
    try {
        const key = `rateLimit:${req.ip}`;
        const now = Date.now();
        const windowSizeMs = 60 * 1000; // 60 seconds
        const limit = 15;
        const member = `${now}-${Math.random()}`;

        const [allowed, count] = await redis.eval(
            SLIDING_WINDOW_LUA,
            1,
            key,
            now,
            windowSizeMs,
            limit,
            member
        );

        res.setHeader('X-RateLimit-Limit', limit);
        res.setHeader('X-RateLimit-Remaining', Math.max(0, limit - count));

        if (allowed === 0) {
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
