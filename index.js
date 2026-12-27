require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const app = express();
const port = process.env.PORT || 5000;
const validator = require('./routes/validator');
const connectMongo = require('./lib/mongo');
const redis = require('./lib/redis');

// Trust first proxy (NGINX, Cloudflare, ALB) so req.ip reflects the real client IP
app.set('trust proxy', 1);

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

let server;

async function startServer() {
    try {
        await connectMongo();
        server = app.listen(port, () => {
            console.log(`App running on port ${port}`);
        });
    } catch (err) {
        console.error('Failed to start server:', err.message);
        process.exit(1);
    }
}

// Graceful shutdown handling for zero-downtime scaling
async function gracefulShutdown(signal) {
    console.log(`\nReceived ${signal}. Gracefully shutting down...`);

    const forceExitTimer = setTimeout(() => {
        console.error('Forced shutdown after timeout.');
        process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    const closeConnections = async () => {
        try {
            await redis.quit();
            console.log('Redis connection closed.');
            await mongoose.connection.close(false);
            console.log('MongoDB connection closed.');
            process.exit(0);
        } catch (err) {
            console.error('Error during shutdown:', err);
            process.exit(1);
        }
    };

    if (server) {
        server.close(() => {
            console.log('HTTP server closed.');
            closeConnections();
        });
        if (typeof server.closeAllConnections === 'function') {
            server.closeAllConnections();
        }
    } else {
        await closeConnections();
    }
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

startServer();
