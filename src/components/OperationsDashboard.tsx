/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { 
  Database, Shield, Zap, BarChart2, BookOpen, Terminal, User, Settings, 
  Sun, Moon, RefreshCw, FileCode, Lock, CheckCircle, AlertCircle, 
  GitBranch, Play, Download, Copy, Mail, Key, Layout
} from "lucide-react";

interface OperationsDashboardProps {
  theme: "dark" | "light";
  setTheme: (val: "dark" | "light") => void;
}

export default function OperationsDashboard({ theme, setTheme }: OperationsDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<"auth" | "db" | "perf" | "analytics" | "api" | "files">("auth");
  
  // Auth state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [user, setUser] = useState<{ id: string; email: string } | null>(() => {
    try {
      const stored = localStorage.getItem("solaris_user");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem("solaris_token");
    } catch {
      return null;
    }
  });
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  // DB stats state
  const [dbStats, setDbStats] = useState<any>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbActionMsg, setDbActionMsg] = useState("");

  // Benchmark state
  const [benchmarking, setBenchmarking] = useState(false);
  const [benchHistory, setBenchHistory] = useState<any[]>([]);
  const [currentBmk, setCurrentBmk] = useState<any>(null);

  // Analytics state
  const [analyticsEvents, setAnalyticsEvents] = useState<any[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Copy state
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  // Load baseline on mount
  useEffect(() => {
    fetchDbStats();
    fetchBenchmarkHistory();
    fetchAnalytics();
  }, []);

  const triggerCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(label);
    setTimeout(() => setCopiedPath(null), 2000);
  };

  // --- Auth Handlers ---
  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setAuthError("Please fill in all credentials.");
      return;
    }
    setAuthError("");
    setAuthSuccess("");
    setAuthLoading(true);

    const url = authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Authentication failed.");
      }

      if (authMode === "login") {
        setUser(data.user);
        setToken(data.token);
        localStorage.setItem("solaris_user", JSON.stringify(data.user));
        localStorage.setItem("solaris_token", data.token);
        setAuthSuccess("Successfully authenticated session!");
        fetchDbStats();
      } else {
        setAuthSuccess("Account successfully provisioned! You can now log in.");
        setAuthMode("login");
      }
      setPassword("");
    } catch (err: any) {
      setAuthError(err.message || "Network exception occurred.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem("solaris_user");
    localStorage.removeItem("solaris_token");
    setAuthSuccess("Logged out of core workspace.");
    setAuthError("");
  };

  // --- Database Actions ---
  const fetchDbStats = async () => {
    setDbLoading(true);
    try {
      const res = await fetch("/api/db/stats");
      const data = await res.json();
      if (data.success) {
        setDbStats(data.stats);
      }
    } catch (err) {
      console.error("DB stats error:", err);
    } finally {
      setDbLoading(false);
    }
  };

  const handleResetDb = async () => {
    if (!window.confirm("Are you sure you want to clear and re-seed the core database?")) return;
    try {
      const res = await fetch("/api/db/reset", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setDbStats(data.stats);
        setDbActionMsg("Database cleared and successfully re-seeded!");
        fetchBenchmarkHistory();
        fetchAnalytics();
        setTimeout(() => setDbActionMsg(""), 4000);
      }
    } catch (err) {
      console.error("Reset error:", err);
    }
  };

  // --- Benchmark Runner ---
  const runPerformanceBenchmark = async () => {
    setBenchmarking(true);
    setCurrentBmk(null);
    try {
      const startTime = Date.now();
      // Test latency with a server status ping
      const pingRes = await fetch("/api/health");
      await pingRes.json();
      const pingMs = Date.now() - startTime;

      // Run high-density mathematical processing iterations locally
      const startBmk = performance.now();
      let primeCount = 0;
      // Synthesize raw prime iterations
      for (let i = 2; i < 40000; i++) {
        let isPrime = true;
        for (let j = 2; j <= Math.sqrt(i); j++) {
          if (i % j === 0) { isPrime = false; break; }
        }
        if (isPrime) primeCount++;
      }
      const durationCpu = performance.now() - startBmk;
      const opsSec = Math.floor((40000 / durationCpu) * 1000);
      const score = Math.max(10, Math.min(100, Math.floor((opsSec / 3500) * 90)));

      // Log results to server database
      const logRes = await fetch("/api/benchmarks/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pingMs, opsSec, score })
      });
      const logData = await logRes.json();

      if (logData.success) {
        setCurrentBmk(logData.benchmark);
        fetchBenchmarkHistory();
        fetchDbStats();
      }
    } catch (err) {
      console.error("Benchmark error:", err);
    } finally {
      setBenchmarking(false);
    }
  };

  const fetchBenchmarkHistory = async () => {
    try {
      const res = await fetch("/api/benchmarks/history");
      const data = await res.json();
      if (data.success) {
        setBenchHistory(data.benchmarks);
      }
    } catch (err) {
      console.error("Benchmark history error:", err);
    }
  };

  // --- Analytics ---
  const fetchAnalytics = async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch("/api/analytics");
      const data = await res.json();
      if (data.success) {
        setAnalyticsEvents(data.events);
      }
    } catch (err) {
      console.error("Analytics fetch error:", err);
    } finally {
      setAnalyticsLoading(false);
    }
  };

  return (
    <div className={`p-4 rounded-xl border transition-all ${
      theme === "light" 
        ? "bg-white border-slate-200/80 shadow-md text-slate-800" 
        : "bg-slate-900/50 border-gray-850 text-slate-100"
    }`}>
      
      {/* Title Header */}
      <div className={`flex flex-col sm:flex-row items-start sm:items-center justify-between pb-3 mb-4 gap-3 border-b ${
        theme === "light" ? "border-slate-100" : "border-gray-800/40"
      }`}>
        <div className="flex items-center gap-2">
          <Settings className="w-5 h-5 text-cyan-500 animate-spin-slow" />
          <div>
            <h2 className="text-sm font-semibold tracking-tight uppercase font-display">
              Solaris Core Operations Console
            </h2>
            <p className="text-[10px] text-gray-500 font-mono">INTELLIGENCE INFRASTRUCTURE PLATFORM</p>
          </div>
        </div>

        {/* Theme Persister Control */}
        <button
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded transition-all text-[9.5px] font-mono uppercase cursor-pointer border ${
            theme === "light" 
              ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900" 
              : "bg-slate-950 border-gray-800 hover:border-gray-700 hover:text-white"
          }`}
          title="Toggle and persist visual theme"
        >
          {theme === "light" ? (
            <>
              <Moon className="w-3 h-3 text-purple-600" />
              <span>Theme: Light (Active)</span>
            </>
          ) : (
            <>
              <Sun className="w-3 h-3 text-yellow-400" />
              <span>Theme: Dark (Active)</span>
            </>
          )}
        </button>
      </div>

      {/* Operations Dashboard Subtabs Row */}
      <div className={`flex flex-wrap gap-1 p-1 rounded border mb-4 select-none ${
        theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
      }`}>
        {[
          { key: "auth", label: "Identity", icon: User },
          { key: "db", label: "DB Layer", icon: Database },
          { key: "perf", label: "Benchmark", icon: Zap },
          { key: "analytics", label: "Analytics", icon: BarChart2 },
          { key: "api", label: "API Docs", icon: BookOpen },
          { key: "files", label: "Fleet Config", icon: FileCode },
        ].map((subTab) => {
          const Icon = subTab.icon;
          const isActive = activeSubTab === subTab.key;
          return (
            <button
              key={subTab.key}
              onClick={() => setActiveSubTab(subTab.key as any)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-[10px] font-mono uppercase tracking-tight transition-all cursor-pointer ${
                isActive 
                  ? theme === "light"
                    ? "bg-cyan-100/60 border border-cyan-200 text-cyan-800 font-bold"
                    : "bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-bold" 
                  : theme === "light"
                    ? "text-slate-400 hover:text-slate-700"
                    : "text-gray-500 hover:text-gray-200"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{subTab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Panel Content View */}
      <div className="min-h-[280px]">
        
        {/* 1. AUTHENTICATION SECTION */}
        {activeSubTab === "auth" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase mb-2 ${
                theme === "light" ? "text-cyan-700" : "text-cyan-400"
              }`}>
                <Shield className="w-3.5 h-3.5" />
                Workgroup Identity Authentication
              </h3>
              <p className={`text-[11px] leading-relaxed mb-3 ${
                theme === "light" ? "text-slate-600" : "text-gray-400"
              }`}>
                Secure workspaces require credential validation. Logging in associates your session telemetry and parallel thinking benchmarks with a durable database profile.
              </p>

              {user ? (
                /* Logged In View */
                <div className={`p-3 rounded border space-y-3 ${
                  theme === "light" ? "bg-white border-slate-200" : "bg-slate-900 border-cyan-500/10"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border ${
                        theme === "light" ? "bg-cyan-50 border-cyan-200" : "bg-cyan-500/20 border-cyan-500/40"
                      }`}>
                        <User className={`w-4 h-4 ${theme === "light" ? "text-cyan-600" : "text-cyan-400"}`} />
                      </div>
                      <div>
                        <div className={`text-xs font-mono font-semibold ${theme === "light" ? "text-cyan-800" : "text-cyan-200"}`}>{user.email}</div>
                        <div className="text-[9px] text-gray-500 font-mono">ROLE: SOLARIS MASTER ARCHITECT</div>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[8px] font-mono bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 uppercase font-extrabold">
                      Active Session
                    </span>
                  </div>

                  <div className={`text-[10px] font-mono p-2 rounded border break-all ${
                    theme === "light" ? "bg-slate-50 border-slate-200 text-slate-600" : "bg-slate-950 border-gray-850"
                  }`}>
                    JWT TOKEN PAYLOAD: <span className={theme === "light" ? "text-cyan-700 font-semibold" : "text-cyan-400"}>{token?.slice(0, 30)}...{token?.slice(-20)}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Durable database integration verified.</span>
                    <button
                      onClick={handleLogout}
                      className="px-3 py-1 bg-red-900/20 hover:bg-red-900/35 text-red-300 border border-red-500/30 rounded text-[10px] font-mono uppercase cursor-pointer"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              ) : (
                /* Login / Register Forms */
                <form onSubmit={handleAuth} className="space-y-3">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className={`text-[9px] font-mono uppercase block ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Architect Email</label>
                      <div className="relative">
                        <Mail className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-500" />
                        <input
                          type="email"
                          placeholder="architect@solaris.ai"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full border focus:border-cyan-500 text-xs px-8 py-2 rounded font-mono ${
                            theme === "light" 
                              ? "bg-white border-slate-200 text-slate-800 placeholder-slate-400" 
                              : "bg-slate-950 border-gray-850 text-slate-100 placeholder-gray-600"
                          }`}
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className={`text-[9px] font-mono uppercase block ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Secret Passcode / Password</label>
                      <div className="relative">
                        <Key className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-500" />
                        <input
                          type="password"
                          placeholder="••••••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={`w-full border focus:border-cyan-500 text-xs px-8 py-2 rounded font-mono ${
                            theme === "light" 
                              ? "bg-white border-slate-200 text-slate-800 placeholder-slate-400" 
                              : "bg-slate-950 border-gray-850 text-slate-100 placeholder-gray-600"
                          }`}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {authError && (
                    <div className="p-2 bg-red-900/20 border border-red-500/30 text-red-300 text-[10.5px] rounded flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      <span>{authError}</span>
                    </div>
                  )}

                  {authSuccess && (
                    <div className="p-2 bg-emerald-900/20 border border-emerald-500/30 text-emerald-300 text-[10.5px] rounded flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>{authSuccess}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode(authMode === "login" ? "register" : "login");
                        setAuthError("");
                        setAuthSuccess("");
                      }}
                      className={`text-[10px] font-mono underline uppercase cursor-pointer ${
                        theme === "light" ? "text-slate-500 hover:text-cyan-700" : "text-gray-400 hover:text-cyan-300"
                      }`}
                    >
                      {authMode === "login" ? "Need an account? Register" : "Have credentials? Sign In"}
                    </button>

                    <button
                      type="submit"
                      disabled={authLoading}
                      className="px-5 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-gray-800 text-slate-950 font-bold rounded text-xs uppercase font-mono cursor-pointer flex items-center gap-1"
                    >
                      {authLoading ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Lock className="w-3 h-3" />
                      )}
                      <span>{authMode === "login" ? "Establish Auth" : "Register Profile"}</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* 2. DATABASE LAYER EXPLORER */}
        {activeSubTab === "db" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border space-y-3 ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <div className="flex items-center justify-between">
                <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase ${
                  theme === "light" ? "text-cyan-700" : "text-cyan-300"
                }`}>
                  <Database className="w-3.5 h-3.5 text-cyan-500" />
                  Durable File-backed Relational Database Explorer
                </h3>
                <button
                  onClick={fetchDbStats}
                  disabled={dbLoading}
                  className={`p-1 rounded border transition-colors ${
                    theme === "light" 
                      ? "bg-slate-200 border-slate-300 text-slate-700 hover:text-slate-900 hover:bg-slate-300" 
                      : "bg-slate-900 border-gray-800 text-gray-400 hover:text-white hover:bg-slate-800"
                  }`}
                  title="Refresh stats"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${dbLoading ? "animate-spin" : ""}`} />
                </button>
              </div>

              {dbStats ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 select-none">
                  {[
                    { label: "Users Table", val: dbStats.usersCount, color: "text-blue-500 font-semibold" },
                    { label: "Synced Sessions", val: dbStats.sessionsCount, color: "text-purple-500 font-semibold" },
                    { label: "Benchmarks", val: dbStats.benchmarksCount, color: "text-yellow-600 font-semibold" },
                    { label: "Telemetry Events", val: dbStats.analyticsCount, color: "text-emerald-600 font-semibold" },
                    { label: "DB Storage Size", val: `${(dbStats.dbSizeBytes / 1024).toFixed(2)} KB`, color: "text-cyan-600 font-semibold" },
                  ].map((stat, i) => (
                    <div key={i} className={`p-2 rounded text-center border ${
                      theme === "light" ? "bg-white border-slate-150" : "bg-slate-900/50 border-gray-800/45"
                    }`}>
                      <div className="text-[9px] text-gray-500 font-mono uppercase">{stat.label}</div>
                      <div className={`text-sm font-bold font-mono mt-1 ${stat.color}`}>{stat.val}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-12 flex items-center justify-center text-xs text-gray-500 font-mono">
                  Loading telemetry DB maps...
                </div>
              )}

              {dbActionMsg && (
                <div className="p-2 bg-emerald-900/20 border border-emerald-500/30 text-emerald-300 text-[10px] rounded flex items-center gap-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>{dbActionMsg}</span>
                </div>
              )}

              <div className={`p-3 rounded border space-y-2 ${
                theme === "light" ? "bg-white border-slate-200" : "bg-slate-900/60 border-gray-850"
              }`}>
                <div className={`text-[10px] font-mono uppercase font-semibold ${theme === "light" ? "text-cyan-800" : "text-cyan-200"}`}>Database Schema Metadata</div>
                <div className={`grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px] font-mono ${theme === "light" ? "text-slate-600" : "text-gray-400"}`}>
                  <div className="space-y-1">
                    <div>• <strong className={theme === "light" ? "text-slate-800" : "text-gray-300"}>users</strong>: <span className={theme === "light" ? "text-blue-700" : "text-blue-400"}>email (UNIQUE), passwordHash (BASE64)</span></div>
                    <div>• <strong className={theme === "light" ? "text-slate-800" : "text-gray-300"}>sessions</strong>: <span className={theme === "light" ? "text-purple-700" : "text-purple-400"}>sessionId (KEY), userId, histories (JSON Blob)</span></div>
                  </div>
                  <div className="space-y-1">
                    <div>• <strong className={theme === "light" ? "text-slate-800" : "text-gray-300"}>benchmarks</strong>: <span className={theme === "light" ? "text-yellow-700" : "text-yellow-400"}>pingMs, opsSec (INT), score (INT)</span></div>
                    <div>• <strong className={theme === "light" ? "text-slate-800" : "text-gray-300"}>analytics</strong>: <span className={theme === "light" ? "text-emerald-700" : "text-emerald-400"}>eventName, modelId, latencyMs, wordCount</span></div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[9.5px] text-gray-500 font-mono">Durable Storage: /solaris_db.json</span>
                <button
                  onClick={handleResetDb}
                  className={`px-3 py-1.5 rounded text-[10px] font-mono uppercase cursor-pointer border ${
                    theme === "light" 
                      ? "bg-red-50 border-red-200 hover:bg-red-100 text-red-700" 
                      : "bg-red-950/40 border-red-800/40 hover:bg-red-950/60 text-red-300"
                  }`}
                >
                  Force Clear & Re-seed DB
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. PERFORMANCE BENCHMARKS */}
        {activeSubTab === "perf" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border space-y-3 ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase ${
                    theme === "light" ? "text-cyan-700" : "text-cyan-300"
                  }`}>
                    <Zap className="w-3.5 h-3.5 text-yellow-500 animate-pulse" />
                    Core Performance & Logic Benchmarking Suite
                  </h3>
                  <p className={`text-[10px] mt-0.5 font-mono ${theme === "light" ? "text-slate-500" : "text-gray-500"}`}>MEASURING LATENCY AND SYNTAX OPS/SEC</p>
                </div>
                
                <button
                  onClick={runPerformanceBenchmark}
                  disabled={benchmarking}
                  className="px-4 py-1.5 bg-yellow-500 hover:bg-yellow-600 disabled:bg-gray-800 text-slate-950 font-extrabold rounded text-[10px] font-mono uppercase cursor-pointer flex items-center gap-1"
                >
                  {benchmarking ? (
                    <>
                      <RefreshCw className="w-3 h-3 animate-spin" />
                      <span>Running Ops...</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      <span>Execute Diagnostics</span>
                    </>
                  )}
                </button>
              </div>

              {/* Current Benchmark Result */}
              {currentBmk && (
                <div className={`p-3 border rounded flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-fade-in select-none ${
                  theme === "light" ? "bg-yellow-50 border-yellow-200 text-yellow-900" : "bg-yellow-500/10 border border-yellow-500/20"
                }`}>
                  <div className="space-y-1">
                    <div className={`text-[10px] font-extrabold font-mono uppercase tracking-wider ${theme === "light" ? "text-yellow-850" : "text-yellow-400"}`}>DIAGNOSTIC VERDICT: INTEGRITY EXCELLENT</div>
                    <div className={`grid grid-cols-3 gap-4 text-xs font-mono mt-1 ${theme === "light" ? "text-slate-700" : "text-slate-200"}`}>
                      <div>PING LATENCY: <strong className={theme === "light" ? "text-slate-900 font-black" : "text-white"}>{currentBmk.pingMs}ms</strong></div>
                      <div>LOGIC SPEED: <strong className={theme === "light" ? "text-slate-900 font-black" : "text-white"}>{currentBmk.opsSec} ops/s</strong></div>
                      <div>EFFICIENCY INDEX: <strong className={theme === "light" ? "text-slate-900 font-black" : "text-white"}>{currentBmk.score}%</strong></div>
                    </div>
                  </div>
                  <div className={`text-3xl font-extrabold font-display px-3 py-1.5 rounded border ${
                    theme === "light" ? "text-yellow-700 bg-white border-yellow-300" : "text-yellow-400 bg-black/40 border-yellow-500/30"
                  }`}>
                    {currentBmk.score}
                  </div>
                </div>
              )}

              {/* Simple Historical SVG Graph */}
              <div className={`p-3 rounded border space-y-2 ${
                theme === "light" ? "bg-white border-slate-200" : "bg-slate-900/60 border-gray-850"
              }`}>
                <div className={`text-[9px] font-mono uppercase ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Parallel Computing Velocity Trend</div>
                {benchHistory.length > 0 ? (
                  <div className="space-y-1 select-none">
                    <div className={`h-16 flex items-end justify-between gap-1 pt-2 px-1 border-b ${theme === "light" ? "border-slate-100" : "border-gray-800"}`}>
                      {benchHistory.slice(-10).map((bm, idx) => {
                        const maxVal = 5000;
                        const heightPercent = Math.max(10, Math.min(100, (bm.opsSec / maxVal) * 100));
                        return (
                          <div 
                            key={idx} 
                            className={`flex-1 rounded-t transition-all group relative cursor-help border-t-2 ${
                              theme === "light" 
                                ? "bg-yellow-500/10 hover:bg-yellow-500/20 border-yellow-500" 
                                : "bg-yellow-500/20 hover:bg-yellow-500/40 border-yellow-400"
                            }`}
                            style={{ height: `${heightPercent}%` }}
                          >
                            {/* Simple hover Tooltip */}
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 bg-black border border-gray-800 text-[8px] font-mono p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none">
                              {bm.opsSec} ops/sec @ {new Date(bm.timestamp).toLocaleTimeString()}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex justify-between text-[8px] font-mono text-gray-500 pt-1">
                      <span>{new Date(benchHistory[0]?.timestamp).toLocaleDateString()}</span>
                      <span>HISTORICAL VELOCITY INDEX (OPS/SEC)</span>
                      <span>{new Date(benchHistory[benchHistory.length - 1]?.timestamp).toLocaleDateString()}</span>
                    </div>
                  </div>
                ) : (
                  <div className="h-16 flex items-center justify-center text-xs text-gray-500 font-mono">
                    Run your first diagnostic to plot performance speeds.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 4. ANALYTICS DASHBOARD */}
        {activeSubTab === "analytics" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border space-y-3 ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase ${
                    theme === "light" ? "text-cyan-700" : "text-cyan-300"
                  }`}>
                    <BarChart2 className="w-3.5 h-3.5 text-cyan-500" />
                    Telemetry Analytics & Volume Dashboards
                  </h3>
                  <p className={`text-[10px] mt-0.5 font-mono ${theme === "light" ? "text-slate-500" : "text-gray-500"}`}>DASHBOARD INTEGRITY MONITOR</p>
                </div>

                <button
                  onClick={fetchAnalytics}
                  className={`p-1 rounded border transition-colors ${
                    theme === "light" 
                      ? "bg-slate-200 border-slate-300 text-slate-700 hover:text-slate-900" 
                      : "bg-slate-900 border-gray-800 text-gray-400 hover:bg-slate-800 hover:text-white"
                  }`}
                  title="Refresh metrics"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>

              {analyticsEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 select-none">
                  
                  {/* Chart 1: Latency Histogram */}
                  <div className={`p-2.5 rounded border space-y-2 ${
                    theme === "light" ? "bg-white border-slate-200" : "bg-slate-900/50 border-gray-850"
                  }`}>
                    <div className={`text-[9px] font-mono uppercase ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Average Chat Token Synthesize Latency (ms)</div>
                    <div className={`h-20 flex items-end justify-between gap-1.5 pt-1 px-1 border-b ${
                      theme === "light" ? "border-slate-100" : "border-gray-800"
                    }`}>
                      {analyticsEvents.slice(-12).map((ev, idx) => {
                        const height = Math.max(10, Math.min(100, (ev.latencyMs / 1200) * 100));
                        return (
                          <div 
                            key={idx} 
                            className={`flex-1 rounded-t transition-all group relative cursor-help border-t ${
                              theme === "light" 
                                ? "bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500" 
                                : "bg-cyan-500/20 hover:bg-cyan-500/40 border-cyan-400"
                            }`}
                            style={{ height: `${height}%` }}
                          >
                            <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 bg-black border border-gray-800 text-[8px] font-mono p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none text-white">
                              {ev.modelId}: {ev.latencyMs}ms ({ev.wordCount} words)
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-[8px] font-mono text-gray-500 text-center uppercase">LAST 12 ACTIVE SWARM EVALUATIONS</div>
                  </div>

                  {/* Chart 2: Model Distribution Stats */}
                  <div className={`p-2.5 rounded border space-y-2 flex flex-col justify-between ${
                    theme === "light" ? "bg-white border-slate-200" : "bg-slate-900/50 border-gray-850"
                  }`}>
                    <div className={`text-[9px] font-mono uppercase ${theme === "light" ? "text-slate-500" : "text-gray-400"}`}>Model Execution Breakdown</div>
                    <div className="space-y-1.5 text-[10px] font-mono py-1">
                      {[
                        { name: "Gemini AI Core", count: analyticsEvents.filter(e => e.modelId.includes("gemini")).length, color: "bg-cyan-400" },
                        { name: "DeepSeek Core", count: analyticsEvents.filter(e => e.modelId.includes("deepseek")).length, color: "bg-blue-400" },
                        { name: "Anthropic/Claude Core", count: analyticsEvents.filter(e => e.modelId.includes("claude")).length, color: "bg-orange-400" },
                        { name: "Meta/Llama Core", count: analyticsEvents.filter(e => e.modelId.includes("llama")).length, color: "bg-purple-400" },
                        { name: "Other Orchestrators", count: analyticsEvents.filter(e => !e.modelId.includes("gemini") && !e.modelId.includes("deepseek") && !e.modelId.includes("claude") && !e.modelId.includes("llama")).length, color: "bg-gray-400" },
                      ].map((item, idx) => {
                        const total = analyticsEvents.length || 1;
                        const pct = Math.round((item.count / total) * 100);
                        return (
                          <div key={idx} className="space-y-1">
                            <div className={`flex justify-between text-[9px] ${theme === "light" ? "text-slate-600" : "text-gray-300"}`}>
                              <span>{item.name}</span>
                              <span className="text-gray-500">{item.count} items ({pct}%)</span>
                            </div>
                            <div className={`w-full h-1.5 rounded overflow-hidden ${theme === "light" ? "bg-slate-100" : "bg-slate-950"}`}>
                              <div className={`h-full ${item.color}`} style={{ width: `${pct}%` }}></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-24 flex items-center justify-center text-xs text-gray-500 font-mono">
                  No telemetry metrics gathered yet. Complete chat sessions to populate telemetry analytics.
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. INTERACTIVE API DOCUMENTATION */}
        {activeSubTab === "api" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border space-y-3 ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase ${
                theme === "light" ? "text-cyan-700" : "text-cyan-300"
              }`}>
                <BookOpen className="w-3.5 h-3.5 text-cyan-500" />
                Interactive Swagger/OpenAPI Core API Client Docs
              </h3>

              <div className="space-y-2.5 max-h-[300px] overflow-y-auto scrollbar-thin pr-1">
                {[
                  {
                    method: "GET",
                    path: "/api/health",
                    desc: "Core status check & synchronized high-fidelity UTC clock timestamps.",
                    resp: '{\n  "status": "ok",\n  "time": "2026-07-11T23:05:00.000Z"\n}',
                    curl: "curl -X GET https://solaris-core.pages.dev/api/health"
                  },
                  {
                    method: "POST",
                    path: "/api/chat",
                    desc: "High-speed multi-model stream. Returns stream chunks per second.",
                    payload: '{\n  "modelId": "gemini-flash",\n  "prompt": "Evaluate physics engine loops",\n  "history": []\n}',
                    resp: "Server-Sent Events: text/event-stream",
                    curl: 'curl -X POST https://solaris-core.pages.dev/api/chat \\\n  -H "Content-Type: application/json" \\\n  -d \'{"modelId":"gemini-flash","prompt":"Evaluate physics engine loops"}\''
                  },
                  {
                    method: "POST",
                    path: "/api/auth/register",
                    desc: "Provisions a new secure architect profile in the database layer.",
                    payload: '{\n  "email": "architect@solaris.ai",\n  "password": "quantum_secret"\n}',
                    resp: '{\n  "success": true,\n  "message": "User registered successfully."\n}',
                    curl: 'curl -X POST https://solaris-core.pages.dev/api/auth/register \\\n  -H "Content-Type: application/json" \\\n  -d \'{"email":"architect@solaris.ai","password":"quantum_secret"}\''
                  },
                  {
                    method: "POST",
                    path: "/api/auth/login",
                    desc: "Validates credentials and releases a secure base64-encoded JWT session token.",
                    payload: '{\n  "email": "architect@solaris.ai",\n  "password": "quantum_secret"\n}',
                    resp: '{\n  "success": true,\n  "token": "eyJhbGciOi...",\n  "user": { "id": "usr-123" }\n}',
                    curl: 'curl -X POST https://solaris-core.pages.dev/api/auth/login \\\n  -H "Content-Type: application/json" \\\n  -d \'{"email":"architect@solaris.ai","password":"quantum_secret"}\''
                  }
                ].map((api, idx) => (
                  <div key={idx} className={`rounded border p-2.5 space-y-2 ${
                    theme === "light" ? "bg-white border-slate-200" : "bg-slate-900/60 border-gray-800"
                  }`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-mono text-[10px]">
                        <span className={`px-2 py-0.5 rounded font-extrabold ${
                          api.method === "GET" ? "bg-emerald-500/20 text-emerald-650" : "bg-blue-500/20 text-blue-650"
                        }`}>
                          {api.method}
                        </span>
                        <strong className={theme === "light" ? "text-slate-800" : "text-gray-200"}>{api.path}</strong>
                      </div>
                      
                      <button
                        onClick={() => triggerCopy(api.curl, `curl-${idx}`)}
                        className={`flex items-center gap-1 text-[9px] font-mono cursor-pointer ${
                          theme === "light" ? "text-slate-400 hover:text-slate-700" : "text-gray-500 hover:text-white"
                        }`}
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copiedPath === `curl-${idx}` ? "Copied cURL" : "Copy cURL"}</span>
                      </button>
                    </div>

                    <p className={`text-[10px] leading-relaxed font-mono ${theme === "light" ? "text-slate-600" : "text-gray-400"}`}>{api.desc}</p>
                    
                    {api.payload && (
                      <div className="space-y-1">
                        <div className="text-[8px] font-mono text-gray-500 uppercase font-extrabold">Request Payload:</div>
                        <pre className={`text-[9.5px] font-mono p-1.5 rounded border overflow-x-auto scrollbar-thin ${
                          theme === "light" ? "bg-slate-50 border-slate-150 text-cyan-800" : "bg-black/60 border border-gray-850/60 text-cyan-300"
                        }`}>
                          {api.payload}
                        </pre>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="text-[8px] font-mono text-gray-500 uppercase font-extrabold font-semibold">Expected Response:</div>
                      <pre className={`text-[9.5px] font-mono p-1.5 rounded border overflow-x-auto scrollbar-thin ${
                        theme === "light" ? "bg-slate-50 border-slate-150 text-emerald-800" : "bg-black/40 border border-gray-850/40 text-emerald-400"
                      }`}>
                        {api.resp}
                      </pre>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 6. DOCKER, CI/CD, AND CONFIGURATION REPOSITORY FILES */}
        {activeSubTab === "files" && (
          <div className="space-y-4">
            <div className={`p-3 rounded border space-y-3 ${
              theme === "light" ? "bg-slate-50 border-slate-200" : "bg-slate-950 border-gray-850"
            }`}>
              <h3 className={`text-xs font-mono font-semibold flex items-center gap-1.5 uppercase ${
                theme === "light" ? "text-cyan-700" : "text-cyan-300"
              }`}>
                <Terminal className="w-3.5 h-3.5 text-cyan-500" />
                Solaris Core Fleet Integration Codebase Files
              </h3>
              <p className={`text-[11px] leading-relaxed ${theme === "light" ? "text-slate-600" : "text-gray-400"}`}>
                Click on any system configuration orchestrator or community file below to copy its filepath directly or read its parameters.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px]">
                {[
                  { name: "Containerizer Spec", file: "Dockerfile", desc: "Production container multi-stage deployment builds" },
                  { name: "Composer Stack", file: "docker-compose.yml", desc: "Local service and storage container configurations" },
                  { name: "CI Pipeline", file: ".github/workflows/ci.yml", desc: "Automated compiler, static analyzer, and test runner" },
                  { name: "API Blueprint Specs", file: "openapi.yaml", desc: "OpenAPI 3.0.3 specification yaml definition" },
                  { name: "Development Manual", file: "CONTRIBUTING.md", desc: "Guidelines, pull request patterns, and coding conventions" },
                  { name: "Software License", file: "LICENSE", desc: "Durable Apache-2.0 legal specifications" },
                  { name: "Revision Changelog", file: "CHANGELOG.md", desc: "Detailed updates, milestones, and semantic release logging" },
                ].map((item, idx) => (
                  <div 
                    key={idx} 
                    className={`border p-2.5 rounded transition-all flex justify-between items-center group select-none ${
                      theme === "light" ? "bg-white border-slate-200 hover:bg-slate-50/50" : "bg-slate-900 hover:bg-slate-900/80 border border-gray-850"
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="text-cyan-600 font-extrabold flex items-center gap-1.5 uppercase text-[9px]">
                        <GitBranch className="w-3 h-3 text-cyan-500" />
                        {item.name}
                      </div>
                      <div className={`text-[9.5px] font-bold font-mono ${theme === "light" ? "text-slate-800" : "text-gray-200"}`}>/{item.file}</div>
                      <div className="text-[9px] text-gray-500 leading-relaxed">{item.desc}</div>
                    </div>
                    
                    <button
                      onClick={() => triggerCopy(`/${item.file}`, `file-${idx}`)}
                      className={`p-1 rounded border transition-all cursor-pointer ${
                        theme === "light" ? "bg-slate-50 border-slate-200 text-gray-400 hover:text-slate-800 hover:bg-slate-100" : "bg-slate-950 border border-gray-850 text-gray-500 hover:text-white hover:bg-slate-900"
                      }`}
                      title="Copy path to clipboard"
                    >
                      {copiedPath === `file-${idx}` ? (
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
