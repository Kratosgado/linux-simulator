import { openDB, type IDBPDatabase } from 'idb';
import type { FsSnapshot } from './types.js';

const DB_NAME = 'linux-sim-vfs';
const DB_VERSION = 1;
const STORE_NAME = 'filesystem';
const FS_KEY = 'root';

let db: IDBPDatabase | null = null;

async function getDb(): Promise<IDBPDatabase> {
	if (!db) {
		db = await openDB(DB_NAME, DB_VERSION, {
			upgrade(database, oldVersion) {
				if (oldVersion < 1) {
					database.createObjectStore(STORE_NAME);
				}
			}
		});
	}
	return db;
}

export async function loadSnapshot(): Promise<FsSnapshot | null> {
	try {
		const database = await getDb();
		return (await database.get(STORE_NAME, FS_KEY)) ?? null;
	} catch {
		return null;
	}
}

export async function saveSnapshot(snapshot: FsSnapshot): Promise<void> {
	try {
		const database = await getDb();
		await database.put(STORE_NAME, snapshot, FS_KEY);
	} catch (e) {
		console.error('[VFS] Failed to persist filesystem:', e);
	}
}

export async function clearSnapshot(): Promise<void> {
	try {
		const database = await getDb();
		await database.delete(STORE_NAME, FS_KEY);
	} catch (e) {
		console.error('[VFS] Failed to clear filesystem:', e);
	}
}
