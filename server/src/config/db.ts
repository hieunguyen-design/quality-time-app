import mongoose from 'mongoose';

export async function connectDB(uri?: string): Promise<void> {
  const mongoUri = uri || process.env.MONGODB_URI || 'mongodb://localhost:27017/quality-time';
  try {
    await mongoose.connect(mongoUri);
    console.log(`[Database] Connected to MongoDB at ${mongoUri}`);
  } catch (error) {
    console.warn(`[Database] Warning: Could not connect to MongoDB at ${mongoUri}.`);
    console.warn('[Database] The server will still run, but database operations may fail until MongoDB is available.');
  }
}

export async function disconnectDB(): Promise<void> {
  await mongoose.disconnect();
}
