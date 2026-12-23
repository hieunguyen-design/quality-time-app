import fs from 'fs';
import { MongoMemoryServer } from 'mongodb-memory-server';

const COMMON_MONGOD_PATHS = [
  '/opt/homebrew/bin/mongod',
  '/usr/local/bin/mongod',
  '/usr/bin/mongod'
];

/**
 * Starts an in-memory MongoDB server, automatically reusing a local `mongod`
 * binary when available so tests run offline without downloading from fastdl.mongodb.org.
 */
export async function createTestMongoServer(): Promise<MongoMemoryServer> {
  const configuredBinary = process.env.MONGOMS_SYSTEM_BINARY;
  const detectedBinary =
    configuredBinary || COMMON_MONGOD_PATHS.find((candidate) => fs.existsSync(candidate));

  if (detectedBinary) {
    return MongoMemoryServer.create({
      binary: {
        systemBinary: detectedBinary
      }
    });
  }

  return MongoMemoryServer.create();
}
