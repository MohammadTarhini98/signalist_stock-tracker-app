import "server-only";
import { MongoClient, type Db } from "mongodb";

/**
 * One MongoClient per server process.
 *
 * In development, Next.js reloads modules on every change; caching the client
 * on globalThis stops each reload from opening a new connection pool.
 * The driver connects lazily on the first operation, so no explicit connect() is needed.
 */

const uri = process.env.MONGODB_URI;
if (!uri) {
    throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local and fill it in.");
}

const globalForMongo = globalThis as typeof globalThis & { _mongoClient?: MongoClient };

export const mongoClient: MongoClient =
    globalForMongo._mongoClient ?? new MongoClient(uri, { appName: "signalist" });

if (process.env.NODE_ENV !== "production") {
    globalForMongo._mongoClient = mongoClient;
}

/** Database named in MONGODB_URI (e.g. mongodb://host:27017/signalist) */
export const db: Db = mongoClient.db();
