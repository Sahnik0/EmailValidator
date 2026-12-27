require('dotenv').config();
const mongoose = require('mongoose');

async function cleanIndexes() {
    if (!process.env.MONGO_URL) {
        console.error('MONGO_URL environment variable is missing.');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URL);
        const collection = mongoose.connection.collection('users');
        const indexes = await collection.indexes();

        if (indexes.some((idx) => idx.name === 'roll_1')) {
            await collection.dropIndex('roll_1');
            console.log('Dropped legacy index: roll_1');
        } else {
            console.log('No legacy index roll_1 found.');
        }
    } catch (err) {
        console.error('Error cleaning indexes:', err.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
}

cleanIndexes();
