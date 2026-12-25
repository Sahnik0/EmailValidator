const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },
        name: {
            type: String,
            trim: true
        },
        domain: {
            type: String,
            required: true,
            lowercase: true,
            trim: true
        },
        role: {
            type: Boolean,
            default: false
        },
        mx: {
            type: Boolean,
            default: false
        },
        hash: {
            type: String,
            required: true,
            select: false // Excludes password hash from queries by default
        }
    },
    {
        timestamps: true
    }
);

const User = mongoose.model('user', userSchema);

module.exports = User;
