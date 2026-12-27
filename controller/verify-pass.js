const bcrypt = require('bcryptjs');
const User = require('../models/schema');

async function passWordChecker(req, res) {
    const { email, pass } = req.body;

    try {
        if (!email || !pass || typeof email !== 'string' || typeof pass !== 'string') {
            return res.status(400).json({ message: 'Both email and password are required' });
        }

        // Specifically select '+hash' since schema has 'select: false'
        const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+hash');
        if (!user) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const isMatch = await bcrypt.compare(pass, user.hash);
        if (!isMatch) {
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        const userObj = user.toObject();
        delete userObj.hash;

        return res.status(200).json({
            message: 'Valid user',
            user: userObj
        });
    } catch (err) {
        console.error('Verify password error:', err);
        return res.status(500).json({ message: 'Internal server error' });
    }
}

module.exports = passWordChecker;
