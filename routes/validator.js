const express = require('express');
const router = express.Router();
const cache = require('../lib/cacheData');
const rateLimiter = require('../lib/rateLimiter');
const registerUser = require('../controller/register');
const passWordChecker = require('../controller/verify-pass');
const validateEmail = require('../middleware/validateEmail');
const User = require('../models/schema');
const redis = require('../lib/redis');

// Register endpoint with rate limiting & email validation
router.post('/api/register', rateLimiter, validateEmail, registerUser);

// Password verification endpoint with rate limiting
router.post('/api/verify', rateLimiter, passWordChecker);

// Fetch data endpoint with cache & pagination for scale
router.get('/api/fetch-data', cache, async (req, res) => {
    const email = req.query.email;

    try {
        if (email) {
            const user = await User.findOne({ email: email.toLowerCase().trim() });
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }
            // Cache single user query for 60 seconds
            await redis.set(`key:${email.toLowerCase().trim()}`, JSON.stringify(user), 'EX', 60);
            return res.status(200).json(user);
        }

        // Pagination for scalable queries (prevent OOM on large collections)
        const page = Math.max(1, parseInt(req.query.page, 10) || 1);
        const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
        const skip = (page - 1) * limit;

        const [users, total] = await Promise.all([
            User.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
            User.countDocuments()
        ]);

        return res.status(200).json({
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            },
            data: users
        });
    } catch (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
    }
});

// Delete user endpoint (also invalidates cache)
router.delete('/api/delete', async (req, res) => {
    const email = req.query.email;
    try {
        if (!email) {
            return res.status(400).json({ message: 'Email query parameter is required' });
        }

        const normalizedEmail = email.toLowerCase().trim();
        const deleted = await User.findOneAndDelete({ email: normalizedEmail });
        if (!deleted) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Invalidate cache immediately
        await redis.del(`key:${normalizedEmail}`);
        return res.status(200).json({ message: 'Deleted successfully' });
    } catch (err) {
        return res.status(500).json({ error: err.message });
    }
});

module.exports = router;
