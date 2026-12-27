const redis = require('./redis');

async function cache(req, res, next) {
    const email = req.query.email;
    if (email === undefined) {
        return next();
    }

    if (typeof email !== 'string' || email.trim().length === 0) {
        return res.status(400).json({ message: 'Invalid email query parameter' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const key = `key:${normalizedEmail}`;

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
