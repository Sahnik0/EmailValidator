require('dotenv').config();
const express = require('express');
const app = express();
const port = process.env.PORT || 5000;
const validator = require('./routes/validator');
const connectMongo = require('./lib/mongo');
const redis = require('./lib/redis');

// Connect to MongoDB
connectMongo();

// Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Mount API routes
app.use(validator);

// Health check / info route
app.get('/', (req, res) => {
    res.json({
        creator: 'Sahnik Biswas',
        info: 'Email Validator & Auth Flow API',
        endpoints: {
            register: 'POST /api/register',
            verify: 'POST /api/verify',
            fetch: 'GET /api/fetch-data?email=...',
            delete: 'DELETE /api/delete?email=...'
        }
    });
});

const server = app.listen(port, () => {
    console.log(`App running on port ${port}`);
});

// Graceful shutdown handling for zero-downtime scaling
async function gracefulShutdown(signal) {
    console.log(`\nReceived ${signal}. Gracefully shutting down...`);
    server.close(async () => {
        console.log('HTTP server closed.');
        try {
            await redis.quit();
            console.log('Redis connection closed.');
            const mongoose = require('mongoose');
            await mongoose.connection.close(false);
            console.log('MongoDB connection closed.');
            process.exit(0);
        } catch (err) {
            console.error('Error during shutdown:', err);
            process.exit(1);
        }
    });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
