import fs from 'fs';
import path from 'path';
import { logger } from '../../shared/utilities/logger.js';

const DATA_DIR = path.resolve(process.cwd(), 'storage', 'data');

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export class PersistentFileStore {
  static loadCollection<T>(collectionName: string): Map<string, T> {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, `${collectionName}.json`);
    const map = new Map<string, T>();

    if (fs.existsSync(filePath)) {
      try {
        const raw = fs.readFileSync(filePath, 'utf-8');
        const items = JSON.parse(raw);
        if (Array.isArray(items)) {
          for (const item of items) {
            if (item && item.id) {
              map.set(item.id, item);
            }
          }
        }
        logger.info(`Loaded ${map.size} items from persistent disk store: ${collectionName}`, {
          operation: 'FileStoreLoad',
          data: { collection: collectionName, count: map.size },
        });
      } catch (err: any) {
        logger.warn(`Failed to parse persistent store ${collectionName}: ${err.message}`, {
          operation: 'FileStoreLoad',
        });
      }
    }
    return map;
  }

  static saveCollection<T>(collectionName: string, map: Map<string, T>): void {
    ensureDataDir();
    const filePath = path.join(DATA_DIR, `${collectionName}.json`);
    const tempPath = `${filePath}.tmp_${Date.now()}`;

    try {
      const items = Array.from(map.values()).map((item: any) => {
        if (typeof item?.toJSON === 'function') {
          return item.toJSON();
        }
        return item;
      });

      fs.writeFileSync(tempPath, JSON.stringify(items, null, 2), 'utf-8');
      fs.renameSync(tempPath, filePath);
    } catch (err: any) {
      logger.warn(`Failed to persist collection ${collectionName} to disk: ${err.message}`, {
        operation: 'FileStoreSave',
      });
      if (fs.existsSync(tempPath)) {
        try {
          fs.unlinkSync(tempPath);
        } catch {}
      }
    }
  }
}
