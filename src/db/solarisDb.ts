import {randomBytes, scryptSync, timingSafeEqual} from "node:crypto";
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from "fs";
import path from "path";

// File-backed Relational-JSON Database Engine for Solaris AI
const DB_PATH = path.join(process.cwd(), "solaris_db.json");

export interface DBUser {
  id: string;
  email: string;
  passwordHash: string;
  createdAt: string;
}

export interface DBSession {
  sessionId: string;
  userId: string;
  name: string;
  histories: Record<string, any[]>;
  updatedAt: string;
}

export interface DBBenchmark {
  id: string;
  timestamp: string;
  pingMs: number;
  opsSec: number;
  score: number;
}

export interface DBAnalyticsEvent {
  id: string;
  timestamp: string;
  eventName: string;
  modelId: string;
  latencyMs: number;
  wordCount: number;
}

interface SolarisDBSchema {
  users: DBUser[];
  sessions: DBSession[];
  benchmarks: DBBenchmark[];
  analytics: DBAnalyticsEvent[];
}

class SolarisDatabase {
  private data: SolarisDBSchema = {
    users: [],
    sessions: [],
    benchmarks: [],
    analytics: [],
  };

  constructor() {
    this.load();
  }

  private load() {
    try {
      if (fs.existsSync(DB_PATH)) {
        const raw = fs.readFileSync(DB_PATH, "utf8");
        const parsed = JSON.parse(raw);
        this.data = {
          users: parsed.users || [],
          sessions: parsed.sessions || [],
          benchmarks: parsed.benchmarks || [],
          analytics: parsed.analytics || [],
        };
      } else {
        this.seedDefaultData();
        this.save();
      }
    } catch (err) {
      console.error("[Solaris DB] Failed to parse database, initializing fresh state:", err);
      this.seedDefaultData();
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), "utf8");
    } catch (err) {
      console.error("[Solaris DB] Write error on database persistence:", err);
    }
  }

  private seedDefaultData() {
    // Seed default analytics & benchmark history for gorgeous visual dashboards out-of-the-box
    const now = new Date();
    
    this.data.users = [];

    // Seed mock analytics events representing swarm evaluations
    const models = ["glm-5-2", "kimi-k2-7", "deepseek-v4-pro", "phi-4-mini", "qwen-2-5-72b", "qwen-3-6-27b"];
    const events = ["chat_completion", "prompt_enhanced", "visual_scan"];
    
    for (let i = 24; i >= 0; i--) {
      const timeOffset = i * 3 * 3600 * 1000; // records spaced 3 hours apart
      const time = new Date(now.getTime() - timeOffset);
      
      this.data.analytics.push({
        id: `evt-${25 - i}`,
        timestamp: time.toISOString(),
        eventName: events[i % events.length],
        modelId: models[i % models.length],
        latencyMs: Math.floor(100 + Math.random() * 800),
        wordCount: Math.floor(50 + Math.random() * 400),
      });
    }

    // Seed benchmark records
    for (let i = 5; i >= 1; i--) {
      const timeOffset = i * 12 * 3600 * 1000;
      const time = new Date(now.getTime() - timeOffset);
      this.data.benchmarks.push({
        id: `bmk-${6 - i}`,
        timestamp: time.toISOString(),
        pingMs: Math.floor(10 + Math.random() * 15),
        opsSec: Math.floor(3200 + Math.random() * 500),
        score: Math.floor(92 + Math.random() * 6),
      });
    }
  }

  // --- Auth / User API ---
  public registerUser(email: string, passwordPlain: string): DBUser | null {
    const normalizedEmail = email.trim().toLowerCase();
    const exists = this.data.users.find(u => u.email === normalizedEmail);
    if (exists) return null;

    const salt = randomBytes(16).toString("hex");
    const passwordHash = salt + ":" + scryptSync(passwordPlain, salt, 32).toString("hex");
    const newUser: DBUser = {
      id: `usr-${Math.random().toString(36).substr(2, 9)}`,
      email: normalizedEmail,
      passwordHash,
      createdAt: new Date().toISOString(),
    };

    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  public validateUser(email: string, passwordPlain: string): DBUser | null {
    const normalizedEmail = email.trim().toLowerCase();
    const user = this.data.users.find(u => u.email === normalizedEmail && u.id !== "usr-admin-001");
    if (!user) return null;
    const [salt, digest] = user.passwordHash.split(":");
    if (digest) {
      const expected = Buffer.from(digest, "hex");
      return expected.length === 32 && timingSafeEqual(expected, scryptSync(passwordPlain, salt, 32)) ? user : null;
    }
    if (user.passwordHash !== Buffer.from(passwordPlain).toString("base64")) return null;
    const freshSalt = randomBytes(16).toString("hex");
    user.passwordHash = freshSalt + ":" + scryptSync(passwordPlain, freshSalt, 32).toString("hex");
    this.save();
    return user;
  }

  public getUsers() {
    return this.data.users.map(u => ({ id: u.id, email: u.email, createdAt: u.createdAt }));
  }

  // --- Session Storage Sync API ---
  public backupSession(userId: string, sessionId: string, name: string, histories: any): DBSession {
    const existingIdx = this.data.sessions.findIndex(s => s.sessionId === sessionId && s.userId === userId);
    
    const dbSession: DBSession = {
      sessionId,
      userId,
      name,
      histories,
      updatedAt: new Date().toISOString(),
    };

    if (existingIdx >= 0) {
      this.data.sessions[existingIdx] = dbSession;
    } else {
      this.data.sessions.push(dbSession);
    }
    this.save();
    return dbSession;
  }

  public getUserSessions(userId: string): DBSession[] {
    return this.data.sessions.filter(s => s.userId === userId);
  }

  public deleteSession(userId: string, sessionId: string): boolean {
    const idx = this.data.sessions.findIndex(s => s.sessionId === sessionId && s.userId === userId);
    if (idx >= 0) {
      this.data.sessions.splice(idx, 1);
      this.save();
      return true;
    }
    return false;
  }

  // --- Benchmarking API ---
  public addBenchmark(pingMs: number, opsSec: number, score: number): DBBenchmark {
    const bmk: DBBenchmark = {
      id: `bmk-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      pingMs,
      opsSec,
      score,
    };
    this.data.benchmarks.push(bmk);
    // limit history size
    if (this.data.benchmarks.length > 50) {
      this.data.benchmarks.shift();
    }
    this.save();
    return bmk;
  }

  public getBenchmarks(): DBBenchmark[] {
    return this.data.benchmarks;
  }

  // --- Analytics API ---
  public logAnalytics(eventName: string, modelId: string, latencyMs: number, wordCount: number): DBAnalyticsEvent {
    const evt: DBAnalyticsEvent = {
      id: `evt-${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      eventName,
      modelId,
      latencyMs,
      wordCount,
    };
    this.data.analytics.push(evt);
    if (this.data.analytics.length > 150) {
      this.data.analytics.shift();
    }
    this.save();
    return evt;
  }

  public getAnalytics(): DBAnalyticsEvent[] {
    return this.data.analytics;
  }

  public clearAllData() {
    this.data = {
      users: [],
      sessions: [],
      benchmarks: [],
      analytics: [],
    };
    this.seedDefaultData();
    this.save();
  }

  public getStats() {
    return {
      usersCount: this.data.users.length,
      sessionsCount: this.data.sessions.length,
      benchmarksCount: this.data.benchmarks.length,
      analyticsCount: this.data.analytics.length,
      dbSizeBytes: fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0,
    };
  }
}

export const db = new SolarisDatabase();
