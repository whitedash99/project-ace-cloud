"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BellRing,
  Bot,
  CheckCircle2,
  Cpu,
  Download,
  ExternalLink,
  Laptop,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
  Zap,
} from "lucide-react";
import { AuraPrismEmblem } from "@/components/AuraPrismEmblem";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  GOLDEN_AUTOMATIONS,
  type GoldenAutomation,
} from "@/lib/automations-catalog";

const DIRECT_WINDOWS_EXE_URL =
  "https://github.com/whitedash99/project-ace-cloud/releases/latest/download/Project-ACE_0.1.0_x64-setup.exe";

interface ReleaseInfo {
  source: "github" | "fallback";
  version: string;
  title: string;
  notes: string;
  publishedAt: string | null;
  releaseUrl: string;
  downloadUrl: string;
  sizeBytes: number | null;
}

const CATEGORIES: Array<"All" | GoldenAutomation["category"]> = [
  "All",
  "Schedule & Check-Ins",
  "Files & Desktop",
  "Study & Research",
  "System & DevOps",
];

function formatBytes(bytes: number | null): string {
  if (!bytes || bytes <= 0) return "64-bit NSIS Installer";
  const mb = (bytes / (1024 * 1024)).toFixed(1);
  return `${mb} MB • 64-bit Installer`;
}

export function LandingPortal() {
  const [release, setRelease] = useState<ReleaseInfo>({
    source: "fallback",
    version: "v0.1.0",
    title: "Project ACE for Windows (64-bit)",
    notes:
      "Aura Prism Windows Desktop Agent • 20 Golden Automations • Offline + Cloud Hybrid Brain • Cross-Device Mobile Companion sync.",
    publishedAt: null,
    releaseUrl: "https://github.com/whitedash99/project-ace-cloud/releases",
    downloadUrl: DIRECT_WINDOWS_EXE_URL,
    sizeBytes: null,
  });

  const [activeCategory, setActiveCategory] =
    useState<(typeof CATEGORIES)[number]>("All");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/release")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ReleaseInfo | null) => {
        if (!cancelled && data && data.version) {
          setRelease(data);
        }
      })
      .catch(() => {
        // Keep graceful fallback
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredAutomations =
    activeCategory === "All"
      ? GOLDEN_AUTOMATIONS
      : GOLDEN_AUTOMATIONS.filter((item) => item.category === activeCategory);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 backdrop-blur-xl bg-[var(--ace-bg)]/75">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 via-indigo-500/25 to-purple-500/25 border border-cyan-400/40 shadow-[0_0_20px_rgba(0,240,255,0.2)]">
              <Sparkles className="h-4 w-4 text-cyan-400" />
            </div>
            <div>
              <span className="font-semibold tracking-tight text-sm sm:text-base">
                Project ACE
              </span>
              <span className="ml-2 hidden rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider text-cyan-400 sm:inline-block">
                Aura Prism Cloud
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2.5 sm:gap-3">
            <a
              href="#automations"
              className="hidden text-xs font-medium text-[var(--ace-text-muted)] hover:text-[var(--ace-text)] transition md:inline-block"
            >
              20 Golden Automations
            </a>
            <a
              href="#architecture"
              className="hidden text-xs font-medium text-[var(--ace-text-muted)] hover:text-[var(--ace-text)] transition md:inline-block"
            >
              Hybrid Brain
            </a>
            <ThemeToggle />
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.3)] transition hover:brightness-110"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span>Mobile App</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <div className="mx-auto max-w-6xl grid gap-12 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-6"
            >
              <div className="inline-flex items-center gap-2 rounded-full aura-glass px-3.5 py-1.5 text-xs font-medium">
                <span className="h-2 w-2 rounded-full bg-cyan-400 animate-pulse" />
                <span>
                  Latest Desktop Release:{" "}
                  <strong className="font-mono text-cyan-400">
                    {release.version}
                  </strong>
                </span>
                <span className="text-[var(--ace-text-muted)]">•</span>
                <span className="text-[var(--ace-text-muted)]">
                  {formatBytes(release.sizeBytes)}
                </span>
              </div>

              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl leading-[1.08]">
                Your Windows AI Agent,{" "}
                <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-purple-400 bg-clip-text text-transparent">
                  Always Awake on Your Phone.
                </span>
              </h1>

              <p className="max-w-2xl text-base sm:text-lg text-[var(--ace-text-muted)] leading-relaxed">
                Project ACE fuses a local-first Windows desktop operator with an
                installable Mobile PWA, durable Upstash QStash alarms, and
                lock-screen VAPID push check-ins. Even if your PC is shut down at
                4:00 AM, ACE Cloud wakes you on time—and queues tasks for your PC
                the moment it boots.
              </p>

              {/* Primary CTAs */}
              <div className="flex flex-col sm:flex-row gap-3.5 pt-2">
                <a
                  href={DIRECT_WINDOWS_EXE_URL}
                  className="group inline-flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-500 px-6 py-4 text-sm sm:text-base font-semibold text-slate-950 shadow-[0_0_32px_rgba(0,240,255,0.35)] transition hover:scale-[1.01] hover:brightness-110"
                >
                  <Download className="h-5 w-5 transition-transform group-hover:-translate-y-0.5" />
                  <span>Download Project ACE for Windows (64-bit)</span>
                </a>

                <Link
                  href="/app"
                  className="inline-flex items-center justify-center gap-2.5 rounded-2xl aura-glass-strong px-6 py-4 text-sm sm:text-base font-semibold transition hover:border-cyan-400/60"
                >
                  <Smartphone className="h-5 w-5 text-cyan-400" />
                  <span>Launch Mobile Web App</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--ace-text-muted)]" />
                </Link>
              </div>

              {/* Release Notes Card */}
              <div className="rounded-2xl aura-glass p-4 sm:p-5 space-y-2 max-w-2xl">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono uppercase tracking-wider text-cyan-400">
                    Release Notes • {release.version}
                  </span>
                  <a
                    href={release.releaseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--ace-text-muted)] hover:text-cyan-400 transition"
                  >
                    <span>GitHub Releases</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <p className="text-xs sm:text-sm text-[var(--ace-text-muted)] line-clamp-3 leading-relaxed">
                  {release.notes}
                </p>
              </div>
            </motion.div>

            {/* Right Visual Showcase */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="relative flex flex-col items-center justify-center"
            >
              <div className="w-full max-w-md rounded-3xl aura-glass-strong p-6 sm:p-8 shadow-2xl space-y-6 border border-cyan-400/20">
                <div className="flex flex-col items-center text-center gap-4">
                  <AuraPrismEmblem size={136} />
                  <div>
                    <div className="text-xs font-mono uppercase tracking-[0.2em] text-cyan-400">
                      Aura Prism Sync Engine
                    </div>
                    <h2 className="mt-1 text-lg font-semibold">
                      PC ↔ Cloud ↔ Mobile Lock Screen
                    </h2>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between rounded-xl aura-glass px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <BellRing className="h-4 w-4 text-cyan-400" />
                      <div>
                        <div className="font-medium">04:00 AM QStash Alarm</div>
                        <div className="text-[var(--ace-text-muted)]">
                          Fires even with Windows powered off
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                      Durable
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl aura-glass px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <Laptop className="h-4 w-4 text-purple-400" />
                      <div>
                        <div className="font-medium">
                          Remote D: Drive Task Queue
                        </div>
                        <div className="text-[var(--ace-text-muted)]">
                          Send PDF & file jobs from your phone
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-cyan-400/15 px-2 py-0.5 text-[10px] font-medium text-cyan-400">
                      Synced
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-xl aura-glass px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <ShieldCheck className="h-4 w-4 text-indigo-400" />
                      <div>
                        <div className="font-medium">
                          First-Party VAPID Web Push
                        </div>
                        <div className="text-[var(--ace-text-muted)]">
                          1-tap Done & Snooze 15m actions
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-400">
                      Native
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Hybrid Brain + Companion Pillars */}
        <section id="architecture" className="px-4 py-12 sm:px-6">
          <div className="mx-auto max-w-6xl grid gap-5 md:grid-cols-3">
            <div className="rounded-3xl aura-glass p-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cyan-400/15 border border-cyan-400/30">
                <WifiOff className="h-5 w-5 text-cyan-400" />
              </div>
              <h3 className="text-lg font-semibold">
                Offline + Cloud Hybrid Brain
              </h3>
              <p className="text-sm text-[var(--ace-text-muted)] leading-relaxed">
                Run sensitive file automation, OCR, and local LLM workflows
                offline on Windows—while delegating time-critical alarms and
                mobile reachability to Neon PostgreSQL &amp; Gemini Cloud.
              </p>
            </div>

            <div className="rounded-3xl aura-glass p-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-500/15 border border-purple-400/30">
                <Smartphone className="h-5 w-5 text-purple-400" />
              </div>
              <h3 className="text-lg font-semibold">
                Cross-Device Mobile Companion
              </h3>
              <p className="text-sm text-[var(--ace-text-muted)] leading-relaxed">
                Install `/app` to your iOS or Android home screen as a native
                standalone PWA. Receive lock-screen notifications, tap Done or
                Snooze 15m, and dispatch tasks to your PC from anywhere.
              </p>
            </div>

            <div className="rounded-3xl aura-glass p-6 space-y-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-400/30">
                <Cpu className="h-5 w-5 text-indigo-400" />
              </div>
              <h3 className="text-lg font-semibold">
                PC-Off-Safe QStash Scheduler
              </h3>
              <p className="text-sm text-[var(--ace-text-muted)] leading-relaxed">
                Every alarm is stored in Neon and scheduled with Upstash QStash
                exact-timestamp webhooks—automatically triggering follow-up
                &ldquo;did it happen?&rdquo; check-ins even when your laptop lid is closed.
              </p>
            </div>
          </div>
        </section>

        {/* 20 Golden Automations Showcase */}
        <section id="automations" className="px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl space-y-8">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-cyan-400">
                  <Zap className="h-3.5 w-3.5" />
                  <span>Built-In Playbooks</span>
                </div>
                <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                  The 20 Golden Automations
                </h2>
                <p className="max-w-2xl text-sm sm:text-base text-[var(--ace-text-muted)]">
                  Ready-to-enable workflows shared across your Project ACE
                  Windows Desktop app and Mobile Companion.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setActiveCategory(category)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      activeCategory === category
                        ? "bg-cyan-400 text-slate-950 font-semibold shadow-[0_0_16px_rgba(0,240,255,0.3)]"
                        : "aura-glass text-[var(--ace-text-muted)] hover:text-[var(--ace-text)]"
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filteredAutomations.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl aura-glass p-4 flex flex-col justify-between gap-3 transition hover:border-cyan-400/40"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                        {item.category}
                      </span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400/80 shrink-0" />
                    </div>
                    <h3 className="text-sm font-semibold leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[var(--ace-text-muted)] leading-relaxed">
                      {item.summary}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] font-mono text-[var(--ace-text-muted)]">
                    <span>Trigger</span>
                    <span className="text-purple-400">{item.trigger}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--ace-text-muted)]">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-cyan-400" />
            <span>Project ACE Cloud • Aura Prism Companion Platform</span>
          </div>
          <div className="flex items-center gap-4">
            <a
              href={DIRECT_WINDOWS_EXE_URL}
              className="hover:text-cyan-400 transition"
            >
              Windows x64 Installer
            </a>
            <Link href="/app" className="hover:text-cyan-400 transition">
              Mobile PWA (/app)
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
