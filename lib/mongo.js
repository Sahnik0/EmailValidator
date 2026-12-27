const mongoose = require('mongoose');

async function connectMongo() {
    const mongoUri = process.env.MONGO_URL;
    if (!mongoUri) {
        throw new Error('MONGO_URL environment variable is missing.');
    }

    mongoose.connection.on('error', (err) => {
        console.error('MongoDB runtime error:', err.message);
    });

    mongoose.connection.on('disconnected', () => {
        console.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    await mongoose.connect(mongoUri, {
        maxPoolSize: 50, // Connection pool for high concurrent load
        serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB connected successfully');
}

module.exports = connectMongo;
