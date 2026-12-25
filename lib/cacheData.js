const redis = require('./redis');

async function cache(req, res, next) {
    const email = req.query.email;
    if (!email) {
        return next();
    }

    const key = `key:${email}`;

    try {
        const cached = await redis.get(key);

        if (cached) {
            console.log('hit');
            return res.status(200).json(JSON.parse(cached));
        }

        console.log('miss');
        next();
    } catch (err) {
        console.error('Cache error:', err.message);
        next();
    }
}

module.exports = cache;
