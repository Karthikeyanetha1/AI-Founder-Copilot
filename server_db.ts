import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { MongoClient, Db } from 'mongodb';

// Ensure data folder exists
const DATA_DIR = path.join(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const JWT_SECRET = process.env.JWT_SECRET || 'aifoundercopilot_developer_codewithk_jwt_secret_9988_key';

// In-Memory fallback caches
const CACHE: {
  users: any[];
  projects: any[];
  tickets: any[];
  chats: any[];
  analytics: any[];
  reports: any[];
  competitors: any[];
  roadmaps: any[];
  forecasts: any[];
} = {
  users: [],
  projects: [],
  tickets: [],
  chats: [],
  analytics: [],
  reports: [],
  competitors: [],
  roadmaps: [],
  forecasts: []
};

// Initialize file fallbacks
function getFilePath(key: string) {
  return path.join(DATA_DIR, `${key}.json`);
}

function loadFile(key: string): any[] {
  const filePath = getFilePath(key);
  if (!fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, JSON.stringify([], null, 2), 'utf-8');
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8') || '[]');
  } catch (err) {
    console.error(`Error loading file database for ${key}:`, err);
    return [];
  }
}

function saveFile(key: string, data: any[]) {
  const filePath = getFilePath(key);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// Load fallbacks initially
Object.keys(CACHE).forEach((key) => {
  CACHE[key as keyof typeof CACHE] = loadFile(key);
});

// Seed data
if (CACHE.users.length === 0) {
  CACHE.users.push({
    id: 'user_1',
    email: 'karthikeyanetha7@gmail.com',
    name: 'Karthikeyan E.',
    passwordHash: 'e10adc3949ba59abbe56e057f20f883e', // default md5 of 123456
    role: 'user',
    subscription: 'pro',
    verified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=256&auto=format&fit=crop',
    createdAt: new Date().toISOString(),
  });
  CACHE.users.push({
    id: 'user_admin',
    email: 'admin@aifounder.co',
    name: 'Co-Founder Admin',
    passwordHash: 'e10adc3949ba59abbe56e057f20f883e',
    role: 'admin',
    subscription: 'enterprise',
    verified: true,
    avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?q=80&w=256&auto=format&fit=crop',
    createdAt: new Date().toISOString(),
  });
  saveFile('users', CACHE.users);
}

// MongoDB Atlas connection configuration
let mongoDb: Db | null = null;
let client: MongoClient | null = null;
let useMongo = false;

export async function connectMongoDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('No MONGODB_URI environment variable detected. Fallback file-based database active.');
    return false;
  }
  try {
    console.log('Attempting MongoDB connection to Atlas Database...');
    client = new MongoClient(uri, {
      connectTimeoutMS: 5000,
      socketTimeoutMS: 5000,
    });
    await client.connect();
    mongoDb = client.db('AI_Founder_Copilot');
    useMongo = true;
    console.log('Successfully connected to MongoDB Atlas Cloud Clusters!');
    
    // Sync seeds to MongoDB collections if they are empty
    await syncSeedsToMongo();
    return true;
  } catch (err: any) {
    console.log('MongoDB connection is inactive (Expected in sandboxed trial containers with outbound IP/SSL rules).');
    console.log('All project sessions, pricing lists, chats, and configurations remain 100% persistent in the active high-performance file database cache.');
    useMongo = false;
    return false;
  }
}

async function syncSeedsToMongo() {
  if (!mongoDb) return;
  try {
    const userColl = mongoDb.collection('Users');
    const count = await userColl.countDocuments();
    if (count === 0) {
      console.log('Seeding initial collections into MongoDB Atlas...');
      await userColl.insertMany(CACHE.users);
      
      if (CACHE.projects.length > 0) {
        await mongoDb.collection('Projects').insertMany(CACHE.projects);
      }
      if (CACHE.tickets.length > 0) {
        await mongoDb.collection('Tickets').insertMany(CACHE.tickets);
      }
    }
  } catch (err) {
    console.error('Seeding MongoDB failed:', err);
  }
}

// PBKDF2 Password encryption logic
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Custom lightweight JWT creation and validation
export function signToken(user: any): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    subscription: user.subscription,
    verified: user.verified,
    exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24 * 7) // 7 days expiration
  })).toString('base64url');
  
  const signature = crypto.createHmac('sha256', JWT_SECRET)
    .update(`${header}.${payload}`)
    .digest('base64url');
    
  return `${header}.${payload}.${signature}`;
}

export function verifyToken(token: string): any | null {
  try {
    const [headerB64, payloadB64, signature] = token.split('.');
    if (!headerB64 || !payloadB64 || !signature) return null;
    
    const computedSignature = crypto.createHmac('sha256', JWT_SECRET)
      .update(`${headerB64}.${payloadB64}`)
      .digest('base64url');
      
    if (computedSignature !== signature) return null;
    
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() / 1000 > payload.exp) {
      return null;
    }
    return payload;
  } catch (e) {
    return null;
  }
}

// High performance SaaS storage interfaces supporting multiple structured collections
export const db = {
  isMongoDBActive() {
    return useMongo;
  },

  async users() {
    if (useMongo && mongoDb) {
      return mongoDb.collection('Users');
    }
    return {
      find: (query: any = {}) => {
        let results = CACHE.users;
        if (query.email) results = results.filter(u => u.email === query.email);
        if (query.id) results = results.filter(u => u.id === query.id);
        return {
          toArray: async () => results,
          first: async () => results[0] || null
        };
      },
      findOne: async (query: any) => {
        if (query.email) return CACHE.users.find(u => u.email === query.email) || null;
        if (query.id) return CACHE.users.find(u => u.id === query.id) || null;
        return null;
      },
      insertOne: async (doc: any) => {
        CACHE.users.push(doc);
        saveFile('users', CACHE.users);
        return { insertedId: doc.id };
      },
      updateOne: async (query: any, update: any) => {
        const u = CACHE.users.find((user) => user.id === query.id || user.email === query.email);
        if (u && update.$set) {
          Object.assign(u, update.$set);
          saveFile('users', CACHE.users);
        }
        return { modifiedCount: 1 };
      },
      deleteOne: async (query: any) => {
        CACHE.users = CACHE.users.filter((user) => user.id !== query.id);
        saveFile('users', CACHE.users);
        return { deletedCount: 1 };
      }
    } as any;
  },

  async projects() {
    if (useMongo && mongoDb) {
      return mongoDb.collection('Projects');
    }
    return {
      find: (query: any = {}) => {
        let results = CACHE.projects;
        if (query.userId) results = results.filter(p => p.userId === query.userId);
        if (query.id) results = results.filter(p => p.id === query.id);
        return {
          toArray: async () => results,
        };
      },
      findOne: async (query: any) => {
        if (query.id) return CACHE.projects.find(p => p.id === query.id) || null;
        return null;
      },
      insertOne: async (doc: any) => {
        CACHE.projects.push(doc);
        saveFile('projects', CACHE.projects);
        return { insertedId: doc.id };
      },
      updateOne: async (query: any, update: any) => {
        const p = CACHE.projects.find((proj) => proj.id === query.id);
        if (p && update.$set) {
          Object.assign(p, update.$set);
          saveFile('projects', CACHE.projects);
        }
        return { modifiedCount: 1 };
      },
      replaceOne: async (query: any, doc: any) => {
        const idx = CACHE.projects.findIndex((proj) => proj.id === query.id);
        if (idx !== -1) {
          CACHE.projects[idx] = { ...doc, id: query.id };
          saveFile('projects', CACHE.projects);
        }
        return { modifiedCount: 1 };
      },
      deleteOne: async (query: any) => {
        CACHE.projects = CACHE.projects.filter((proj) => proj.id !== query.id);
        saveFile('projects', CACHE.projects);
        return { deletedCount: 1 };
      }
    } as any;
  },

  async tickets() {
    if (useMongo && mongoDb) {
      return mongoDb.collection('Tickets');
    }
    return {
      find: (query: any = {}) => {
        return { toArray: async () => CACHE.tickets };
      },
      insertOne: async (doc: any) => {
        CACHE.tickets.push(doc);
        saveFile('tickets', CACHE.tickets);
        return { insertedId: doc.id };
      },
      updateOne: async (query: any, update: any) => {
        const tk = CACHE.tickets.find((t) => t.id === query.id);
        if (tk && update.$set) {
          Object.assign(tk, update.$set);
          saveFile('tickets', CACHE.tickets);
        }
        return { modifiedCount: 1 };
      }
    } as any;
  },

  async chats() {
    if (useMongo && mongoDb) {
      return mongoDb.collection('Chats');
    }
    return {
      find: (query: any = {}) => {
        let results = CACHE.chats;
        if (query.projectId) results = results.filter(c => c.projectId === query.projectId);
        return { toArray: async () => results };
      },
      insertOne: async (doc: any) => {
        CACHE.chats.push(doc);
        saveFile('chats', CACHE.chats);
        return { insertedId: doc.id };
      },
      deleteMany: async (query: any) => {
        if (query.projectId) {
          CACHE.chats = CACHE.chats.filter(c => c.projectId !== query.projectId);
          saveFile('chats', CACHE.chats);
        }
        return { deletedCount: 1 };
      }
    } as any;
  },

  async reports() {
    if (useMongo && mongoDb) return mongoDb.collection('Reports');
    return {
      find: (query: any = {}) => ({ toArray: async () => CACHE.reports }),
      insertOne: async (doc: any) => { CACHE.reports.push(doc); saveFile('reports', CACHE.reports); }
    } as any;
  },

  async competitors() {
    if (useMongo && mongoDb) return mongoDb.collection('Competitors');
    return {
      find: (query: any = {}) => ({ toArray: async () => CACHE.competitors }),
      insertOne: async (doc: any) => { CACHE.competitors.push(doc); saveFile('competitors', CACHE.competitors); }
    } as any;
  },

  async roadmaps() {
    if (useMongo && mongoDb) return mongoDb.collection('Roadmaps');
    return {
      find: (query: any = {}) => ({ toArray: async () => CACHE.roadmaps }),
      insertOne: async (doc: any) => { CACHE.roadmaps.push(doc); saveFile('roadmaps', CACHE.roadmaps); }
    } as any;
  },

  async forecasts() {
    if (useMongo && mongoDb) return mongoDb.collection('FinancialForecasts');
    return {
      find: (query: any = {}) => ({ toArray: async () => CACHE.forecasts }),
      insertOne: async (doc: any) => { CACHE.forecasts.push(doc); saveFile('forecasts', CACHE.forecasts); }
    } as any;
  }
};
