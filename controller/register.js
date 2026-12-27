const bcrypt = require('bcryptjs');
const User = require('../models/schema');

async function registerUser(req, res) {
    try {
        const { email, name, domain, role, mx } = req.emailData;
        const { pass } = req.body;

        if (!pass || typeof pass !== 'string' || pass.trim().length === 0) {
            return res.status(400).json({ message: 'Password is required and must be a valid string' });
        }

        if (pass.length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters long' });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).json({ message: 'User already exists with this email' });
        }

        const hash = await bcrypt.hash(pass, 10);
        const user = await User.create({
            email,
            name,
            domain,
            role,
            mx,
            hash
        });

        // Convert to plain object and remove hash
        const userObj = user.toObject();
        delete userObj.hash;

        return res.status(201).json({
            message: 'User registered successfully',
            user: userObj
        });
    } catch (err) {
        if (err.code === 11000) {
            return res.status(409).json({ message: 'User already exists with this email' });
        }
        console.error('Register error:', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = registerUser;
