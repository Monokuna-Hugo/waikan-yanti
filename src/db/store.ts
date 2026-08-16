import fs from 'fs';
import path from 'path';
import { Paper, PaperModule } from '@/app/types';

export type DbUser = {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  isPro: boolean;
  quotaDate: string | null;
  quotaCount: number;
  createdAt: string;
  updatedAt: string;
};

export type DbPaper = {
  id: string;
  userId: string;
  title: string;
  source?: string;
  modules: PaperModule[];
  model?: string;
  paper: Paper;
  createdAt: string;
};

type StoreShape = {
  users: DbUser[];
  papers: DbPaper[];
};

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

function emptyStore(): StoreShape {
  return { users: [], papers: [] };
}

function ensureStoreFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(emptyStore(), null, 2), 'utf8');
  }
}

export function readStore(): StoreShape {
  ensureStoreFile();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoreShape;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      papers: Array.isArray(parsed.papers) ? parsed.papers : [],
    };
  } catch {
    return emptyStore();
  }
}

export function writeStore(store: StoreShape) {
  ensureStoreFile();
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmp, DB_FILE);
}

export function withStore<T>(fn: (store: StoreShape) => T): T {
  const store = readStore();
  const result = fn(store);
  writeStore(store);
  return result;
}
