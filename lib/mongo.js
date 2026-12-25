const mongoose = require('mongoose');

async function connectMongo() {
    const mongoUri = process.env.MONGO_URL;
    if (!mongoUri) {
        console.error('MONGO_URL environment variable is missing.');
        return;
    }

    try {
        await mongoose.connect(mongoUri, {
            maxPoolSize: 50, // Connection pool for high concurrent load
            serverSelectionTimeoutMS: 5000,
        });
        console.log('MongoDB connected successfully');
    } catch (err) {
        console.error('MongoDB connection error:', err.message);
    }

    mongoose.connection.on('error', (err) => {
        console.error('MongoDB runtime error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
    });
}

module.exports = connectMongo;
