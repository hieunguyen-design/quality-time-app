import mongoose from 'mongoose';

const READY_STATE_MAP: Record<number, 'disconnected' | 'connected' | 'connecting' | 'disconnecting'> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting'
};

/** Mask credentials in connection string for safe logging */
function sanitizeMongoUri(uri: string): string {
  return uri.replace(/\/\/(.*):(.*)@/, '//$1:****@');
}

export function getDatabaseStatus(): {
  isConnected: boolean;
  readyState: number;
  status: 'disconnected' | 'connected' | 'connecting' | 'disconnecting';
} {
  const readyState = mongoose.connection.readyState;
  const isConnected = readyState === 1;
  const status = READY_STATE_MAP[readyState] || 'disconnected';

  return {
    isConnected,
    readyState,
    status
  };
}

export async function connectDB(uri?: string): Promise<typeof mongoose> {
  const mongoUri = uri || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('[Database] MONGODB_URI is not set in environment variables');
  }

  if (process.env.MONGODB_DEBUG === 'true') {
    mongoose.set('debug', true);
  }

  // Prevent multiple connections if already connected
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  try {
    const conn = await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 5000,
      autoIndex: process.env.NODE_ENV !== 'production'
    });

    console.log(`[Database] Connected successfully to MongoDB (${sanitizeMongoUri(mongoUri)})`);
    return conn;
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error(`[Database] Failed to connect to MongoDB (${sanitizeMongoUri(mongoUri)}):`, errorMsg);
    throw error;
  }
}

export async function disconnectDB(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    console.log('[Database] Disconnected from MongoDB');
  }
}

// Global connection event listeners
mongoose.connection.on('disconnected', () => {
  console.warn('[Database] Mongoose connection lost / disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error('[Database] Mongoose error:', err);
});
