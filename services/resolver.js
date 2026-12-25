const { Resolver } = require('dns').promises;
const redis = require('../lib/redis');

const resolver = new Resolver({
    timeout: 2000,
    tries: 1
});

const MX_CACHE_TTL_SECONDS = 3600 * 24; // Cache MX lookup for 24 hours

/**
 * Checks whether the domain has valid MX records.
 * Results are cached in Redis to prevent repeated slow DNS queries on popular domains.
 */
async function checkMX(domain) {
    const cacheKey = `mx:${domain.toLowerCase()}`;

    // 1. Check Redis cache first
    try {
        const cached = await redis.get(cacheKey);
        if (cached !== null) {
            return cached === 'true' ? true : cached;
        }
    } catch (err) {
        // If Redis fails, continue to DNS lookup
    }

    // 2. Perform DNS MX lookup
    try {
        const records = await resolver.resolveMx(domain);
        const status = records.length > 0 ? true : 'no';

        // Cache successful or negative result
        try {
            await redis.set(cacheKey, String(status), 'EX', MX_CACHE_TTL_SECONDS);
        } catch (_) {}

        return status;
    } catch (error) {
        if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') {
            try {
                await redis.set(cacheKey, 'no', 'EX', MX_CACHE_TTL_SECONDS);
            } catch (_) {}
            return 'no';
        }

        return 'unknown';
    }
}

module.exports = checkMX;
