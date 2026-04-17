import { Collection, Db, MongoClient } from "mongodb"

// Single shared MongoClient instance per process. The connection is
// established lazily on the first call to connectMongo() and reused
// for the lifetime of the server — this matches the official driver's
// recommended pattern and avoids per-request connect overhead.
let client: MongoClient | null = null
let db: Db | null = null

// Shape persisted to the `broadcast_logs` collection. Kept intentionally
// lightweight — the feature spec says persistence is optional and
// primarily for debugging / audit.
export interface BroadcastLog {
	roomId: string
	senderSocketId: string
	senderUsername: string
	message: string
	timestamp: Date
}

/**
 * Connect to MongoDB using MONGO_URL / MONGO_DB_NAME env vars.
 * Swallows the error (logs it) rather than crashing the socket server,
 * because broadcast logging is best-effort — chat must still work if
 * the DB is unreachable.
 */
export async function connectMongo(): Promise<Db | null> {
	if (db) return db

	const url = process.env.MONGO_URL
	const dbName = process.env.MONGO_DB_NAME || "test_task_db"

	if (!url) {
		console.warn("[mongo] MONGO_URL not set — broadcast logging disabled")
		return null
	}

	try {
		client = new MongoClient(url, {
			serverSelectionTimeoutMS: 5000,
		})
		await client.connect()
		db = client.db(dbName)
		console.log(`[mongo] connected to database "${dbName}"`)
		return db
	} catch (err) {
		console.error("[mongo] connection failed:", err)
		client = null
		db = null
		return null
	}
}

/** Best-effort insert of a broadcast record. Never throws. */
export async function logBroadcast(log: BroadcastLog): Promise<void> {
	try {
		const database = await connectMongo()
		if (!database) return
		const col: Collection<BroadcastLog> =
			database.collection<BroadcastLog>("broadcast_logs")
		await col.insertOne(log)
	} catch (err) {
		console.error("[mongo] failed to persist broadcast log:", err)
	}
}
