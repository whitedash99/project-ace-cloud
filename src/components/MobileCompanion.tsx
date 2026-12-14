"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlarmClock,
  ArrowLeft,
  Bell,
  BellRing,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  KeyRound,
  Laptop,
  LogOut,
  Plus,
  RefreshCw,
  Send,
  Share,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";

type TabId = "alarms" | "remote" | "devices";

interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  avatarUrl: string | null;
}

interface CloudReminderItem {
  id: string;
  title: string;
  scheduledAt: string;
  timezone: string;
  urgent: boolean;
  followupMinutes: number;
  followupPrompt: string | null;
  status: "pending" | "notified" | "checkin_sent" | "done" | "snoozed";
  qstashMessageId: string | null;
}

interface RemoteTaskItem {
  id: string;
  instruction: string;
  status: "queued" | "running" | "needs_approval" | "completed" | "failed";
  resultSummary: string | null;
  sourceDevice: string;
  createdAt: string;
  updatedAt: string;
}

interface PushDeviceItem {
  id: string;
  deviceLabel: string;
  endpointHost: string;
  createdAt: string;
}

interface ChatTurn {
  role: "user" | "model";
  text: string;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const STATUS_BADGE: Record<CloudReminderItem["status"], string> = {
  pending: "bg-cyan-400/15 text-cyan-400 border-cyan-400/30",
  notified: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  checkin_sent: "bg-purple-400/15 text-purple-300 border-purple-400/30",
  snoozed: "bg-indigo-400/15 text-indigo-300 border-indigo-400/30",
  done: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
};

const TASK_BADGE: Record<RemoteTaskItem["status"], string> = {
  queued: "bg-cyan-400/15 text-cyan-400 border-cyan-400/30",
  running: "bg-indigo-400/15 text-indigo-300 border-indigo-400/30",
  needs_approval: "bg-amber-400/15 text-amber-300 border-amber-400/30",
  completed: "bg-emerald-400/15 text-emerald-300 border-emerald-400/30",
  failed: "bg-rose-400/15 text-rose-300 border-rose-400/30",
};

export function MobileCompanion() {
  const searchParams = useSearchParams();
  const initialTabParam = searchParams.get("tab");
  const authError = searchParams.get("auth_error");

  const [selectedTab, setSelectedTab] = useState<TabId | null>(null);
  const activeTab: TabId =
    selectedTab ??
    (initialTabParam === "remote" || initialTabParam === "devices"
      ? initialTabParam
      : "alarms");
  const setActiveTab = setSelectedTab;

  // Auth state
  const [loadingSession, setLoadingSession] = useState(true);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [oauthConfigured, setOauthConfigured] = useState(true);

  // PWA & Push state
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [pushSupported, setPushSupported] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);
  const [devices, setDevices] = useState<PushDeviceItem[]>([]);
  const [vapidConfigured, setVapidConfigured] = useState(true);

  // Reminders state
  const [reminders, setReminders] = useState<CloudReminderItem[]>([]);
  const [title, setTitle] = useState("");
  const [scheduledAtInput, setScheduledAtInput] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [urgent, setUrgent] = useState(false);
  const [followupMinutes, setFollowupMinutes] = useState(15);
  const [creatingReminder, setCreatingReminder] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  // Remote PC & Chat state
  const [tasks, setTasks] = useState<RemoteTaskItem[]>([]);
  const [taskInput, setTaskInput] = useState("");
  const [submittingTask, setSubmittingTask] = useState(false);
  const [chatHistory, setChatHistory] = useState<ChatTurn[]>([
    {
      role: "model",
      text: "Hey! I am Project ACE Cloud. Schedule a PC-off-safe alarm, send a task to your Windows machine, or ask me anything.",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatBusy, setChatBusy] = useState(false);

  // Desktop pairing token state
  const [desktopToken, setDesktopToken] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [tokenBusy, setTokenBusy] = useState(false);
  const [copiedToken, setCopiedToken] = useState(false);

  // Initialize timezone, default datetime-local, iOS standalone check, and Service Worker
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      setTimezone(tz);

      const tomorrowMorning = new Date(Date.now() + 60 * 60 * 1000);
      setScheduledAtInput(toLocalDateTimeInput(tomorrowMorning));

      const ua = navigator.userAgent;
      const iosDevice =
        /iPad|iPhone|iPod/.test(ua) &&
        !(window as unknown as { MSStream?: unknown }).MSStream;
      setIsIOS(iosDevice);

      const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        Boolean(
          (navigator as unknown as { standalone?: boolean }).standalone === true
        );
      setIsStandalone(standalone);

      if ("serviceWorker" in navigator) {
        const canPush = "PushManager" in window && "Notification" in window;
        setPushSupported(canPush);

        navigator.serviceWorker
          .register("/sw.js", { scope: "/", updateViaCache: "none" })
          .then(async (reg) => {
            if (canPush) {
              const sub = await reg.pushManager.getSubscription();
              if (active) setPushSubscribed(Boolean(sub));
            }
          })
          .catch(() => {
            // Service worker registration failed (e.g. insecure non-localhost HTTP)
          });
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const [remRes, taskRes, devRes] = await Promise.all([
        fetch("/api/sync/reminders"),
        fetch("/api/sync/remote-tasks"),
        fetch("/api/push/subscribe"),
      ]);

      if (remRes.ok) {
        const remJson = (await remRes.json()) as {
          reminders: CloudReminderItem[];
        };
        setReminders(remJson.reminders || []);
      }

      if (taskRes.ok) {
        const taskJson = (await taskRes.json()) as { tasks: RemoteTaskItem[] };
        setTasks(taskJson.tasks || []);
      }

      if (devRes.ok) {
        const devJson = (await devRes.json()) as {
          devices: PushDeviceItem[];
          vapidConfigured: boolean;
        };
        setDevices(devJson.devices || []);
        setVapidConfigured(devJson.vapidConfigured);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  // Load session on mount
  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/session")
      .then((res) => res.json())
      .then((data: { user: SessionUser | null; oauthConfigured: boolean }) => {
        if (cancelled) return;
        setUser(data.user);
        setOauthConfigured(data.oauthConfigured);
        setLoadingSession(false);
        if (data.user) {
          void loadWorkspaceData();
        }
      })
      .catch(() => {
        if (!cancelled) setLoadingSession(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadWorkspaceData]);

  // Listen to Service Worker push-action updates
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === "ACE_REMINDER_UPDATED") {
        void loadWorkspaceData();
      }
    };
    navigator.serviceWorker.addEventListener("message", onMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
    };
  }, [loadWorkspaceData]);

  async function enablePushNotifications() {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
      if (!vapidPublicKey) {
        setPushFeedback(
          "NEXT_PUBLIC_VAPID_PUBLIC_KEY is not configured in environment variables yet."
        );
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setPushFeedback(
          "Notification permission was denied. Enable notifications in browser/site settings."
        );
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let sub = await registration.pushManager.getSubscription();
      if (!sub) {
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });
      }

      const serialized = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: serialized.endpoint,
          keys: serialized.keys,
        }),
      });

      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        setPushFeedback(err.error || "Failed to register push subscription.");
        return;
      }

      setPushSubscribed(true);
      setPushFeedback(
        "Lock-screen push notifications enabled for this device!"
      );
      await loadWorkspaceData();
    } catch (err) {
      setPushFeedback(
        err instanceof Error ? err.message : "Unable to subscribe to Web Push."
      );
    } finally {
      setPushBusy(false);
    }
  }

  async function sendTestNotification() {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      const res = await fetch("/api/push/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        result?: { sent: number; pruned: number; failed: number };
      };
      if (!res.ok) {
        setPushFeedback(data.error || "Failed to dispatch test notification.");
      } else if (data.result && data.result.sent === 0) {
        setPushFeedback(
          "No active device subscriptions found yet. Tap Enable Lock-Screen Notifications first."
        );
      } else {
        setPushFeedback(
          `Test notification sent to ${data.result?.sent ?? 1} device(s)!`
        );
      }
      await loadWorkspaceData();
    } catch {
      setPushFeedback("Failed to contact push server.");
    } finally {
      setPushBusy(false);
    }
  }

  async function removeDevice(id: string) {
    await fetch("/api/push/subscribe", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    await loadWorkspaceData();
  }

  async function handleCreateReminder(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setCreatingReminder(true);
    setReminderNotice(null);
    try {
      const scheduledIso = scheduledAtInput
        ? new Date(scheduledAtInput).toISOString()
        : new Date(Date.now() + 3600_000).toISOString();

      const res = await fetch("/api/sync/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          scheduledAt: scheduledIso,
          timezone,
          urgent,
          followupMinutes,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        qstashScheduled?: boolean;
        qstashReason?: string;
      };

      if (!res.ok) {
        setReminderNotice(data.error || "Failed to save reminder.");
        return;
      }

      setTitle("");
      setReminderNotice(
        data.qstashScheduled
          ? "Saved & scheduled via Upstash QStash (PC-off-safe)."
          : `Saved to Neon PostgreSQL${
              data.qstashReason ? ` (${data.qstashReason})` : ""
            }.`
      );
      await loadWorkspaceData();
    } finally {
      setCreatingReminder(false);
    }
  }

  async function handleReminderAction(
    reminderId: string,
    action: "done" | "snooze" | "delete"
  ) {
    await fetch("/api/reminders/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reminderId,
        action,
        snoozeMinutes: action === "snooze" ? 15 : undefined,
      }),
    });
    await loadWorkspaceData();
  }

  async function handleCreateRemoteTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskInput.trim()) return;
    setSubmittingTask(true);
    try {
      const res = await fetch("/api/sync/remote-tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instruction: taskInput.trim(),
          sourceDevice: isStandalone ? "mobile-pwa" : "web-companion",
        }),
      });
      if (res.ok) {
        setTaskInput("");
        await loadWorkspaceData();
      }
    } finally {
      setSubmittingTask(false);
    }
  }

  async function approveTask(id: string) {
    await fetch("/api/sync/remote-tasks", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "queued" }),
    });
    await loadWorkspaceData();
  }

  async function handleChatSend(e: React.FormEvent) {
    e.preventDefault();
    const msg = chatInput.trim();
    if (!msg || chatBusy) return;

    const nextHistory: ChatTurn[] = [
      ...chatHistory,
      { role: "user", text: msg },
    ];
    setChatHistory(nextHistory);
    setChatInput("");
    setChatBusy(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: msg,
          history: chatHistory.slice(-6),
        }),
      });
      const data = (await res.json()) as { reply?: string };
      setChatHistory([
        ...nextHistory,
        {
          role: "model",
          text:
            data.reply || "Unable to reach ACE Cloud chat right now.",
        },
      ]);
    } catch {
      setChatHistory([
        ...nextHistory,
        { role: "model", text: "Network error reaching ACE Cloud." },
      ]);
    } finally {
      setChatBusy(false);
    }
  }

  async function generateDesktopToken() {
    setTokenBusy(true);
    setCopiedToken(false);
    try {
      const res = await fetch("/api/auth/token", { method: "POST" });
      if (res.ok) {
        const data = (await res.json()) as {
          token: string;
          deepLink: string;
        };
        setDesktopToken(data.token);
        setDeepLink(data.deepLink);
      }
    } finally {
      setTokenBusy(false);
    }
  }

  async function copyDesktopToken() {
    if (!desktopToken) return;
    await navigator.clipboard.writeText(desktopToken);
    setCopiedToken(true);
    setTimeout(() => setCopiedToken(false), 2500);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setReminders([]);
    setTasks([]);
    setDevices([]);
    setDesktopToken(null);
  }

  const activeReminders = reminders.filter((r) => r.status !== "done");
  const completedReminders = reminders.filter((r) => r.status === "done");

  return (
    <div className="min-h-screen flex flex-col max-w-2xl mx-auto w-full px-3 sm:px-5 pb-24">
      {/* Compact Mobile Header */}
      <header className="sticky top-0 z-30 -mx-3 sm:-mx-5 px-3 sm:px-5 py-3 backdrop-blur-xl bg-[var(--ace-bg)]/80 border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            href="/"
            aria-label="Back to Project ACE portal"
            className="flex h-8 w-8 items-center justify-center rounded-xl aura-glass hover:border-cyan-400/50 transition"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span className="font-semibold text-sm tracking-tight">
              ACE Companion
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user && (
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              className="inline-flex items-center gap-1 rounded-full aura-glass px-2.5 py-1.5 text-xs text-[var(--ace-text-muted)] hover:text-rose-400 transition cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* iOS Safari Non-Standalone Banner */}
      {isIOS && !isStandalone && (
        <div className="mt-3 rounded-2xl border border-cyan-400/40 bg-cyan-400/10 p-3.5 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-semibold text-cyan-300">
            <Share className="h-4 w-4 shrink-0" />
            <span>Install ACE on iOS for Lock-Screen Alerts</span>
          </div>
          <p className="text-[var(--ace-text-muted)] leading-relaxed">
            Tap <strong>Share</strong> in Safari, then choose{" "}
            <strong>Add to Home Screen</strong> to enable iOS lock-screen push
            notifications.
          </p>
        </div>
      )}

      {/* Auth Error Banner */}
      {authError && (
        <div className="mt-3 rounded-2xl border border-amber-400/40 bg-amber-400/10 p-3.5 text-xs text-amber-200 flex items-start gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
          <div>
            <div className="font-semibold">Google Sign-In Notice</div>
            <div className="text-[var(--ace-text-muted)] mt-0.5">
              {authError === "missing_google_oauth"
                ? "Configure GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in your environment variables to enable Google OAuth."
                : `Authentication returned: ${authError}`}
            </div>
          </div>
        </div>
      )}

      {/* Main Auth / Companion Content */}
      {loadingSession ? (
        <div className="flex-1 flex items-center justify-center py-20 text-sm text-[var(--ace-text-muted)]">
          Loading Project ACE Cloud...
        </div>
      ) : !user ? (
        <div className="flex-1 flex flex-col justify-center py-10">
          <div className="rounded-3xl aura-glass-strong p-6 sm:p-8 text-center space-y-6 border border-cyan-400/20 shadow-2xl">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-purple-500/20 border border-cyan-400/40">
              <Smartphone className="h-8 w-8 text-cyan-400" />
            </div>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight">
                Sign in to Project ACE Cloud
              </h1>
              <p className="text-sm text-[var(--ace-text-muted)] max-w-sm mx-auto leading-relaxed">
                Sync alarms, lock-screen check-ins, and remote Windows desktop
                tasks across your phone and PC.
              </p>
            </div>

            <a
              href="/api/auth/google?redirect=/app"
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(0,240,255,0.3)] transition hover:brightness-110"
            >
              <span>Continue with Google</span>
            </a>

            {!oauthConfigured && (
              <p className="text-xs text-amber-300/90">
                Note: Set <code>GOOGLE_CLIENT_ID</code> and{" "}
                <code>GOOGLE_CLIENT_SECRET</code> in <code>.env</code> for
                Google OAuth.
              </p>
            )}
          </div>
        </div>
      ) : (
        <main className="flex-1 pt-4 space-y-4">
          {/* Signed-in User Bar & Quick Push Prompt */}
          <div className="rounded-2xl aura-glass px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.name || user.email}
                  className="h-8 w-8 rounded-full border border-cyan-400/40 object-cover"
                />
              ) : (
                <div className="h-8 w-8 rounded-full bg-cyan-400/20 flex items-center justify-center text-xs font-bold text-cyan-300">
                  {(user.name || user.email).slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="truncate">
                <div className="text-xs font-semibold truncate">
                  {user.name || "Project ACE User"}
                </div>
                <div className="text-[11px] text-[var(--ace-text-muted)] truncate">
                  {user.email}
                </div>
              </div>
            </div>

            {!isIOS && pushSupported && !pushSubscribed && (
              <button
                type="button"
                disabled={pushBusy}
                onClick={enablePushNotifications}
                className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/15 border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/25 transition cursor-pointer"
              >
                <BellRing className="h-3.5 w-3.5" />
                <span>Enable Lock-Screen Notifications</span>
              </button>
            )}
          </div>

          {/* TAB 1: ALARMS & CHECK-INS */}
          {activeTab === "alarms" && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateReminder}
                className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <AlarmClock className="h-4 w-4 text-cyan-400" />
                    <span>Schedule PC-Off-Safe Alarm</span>
                  </h2>
                  <span className="text-[11px] font-mono text-[var(--ace-text-muted)]">
                    {timezone}
                  </span>
                </div>

                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Meeting tomorrow at 4 AM"
                  className="w-full rounded-xl bg-black/25 border border-white/15 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-400/70"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[var(--ace-text-muted)]">
                      Trigger Date &amp; Time
                    </span>
                    <input
                      type="datetime-local"
                      required
                      value={scheduledAtInput}
                      onChange={(e) => setScheduledAtInput(e.target.value)}
                      className="w-full rounded-xl bg-black/25 border border-white/15 px-3 py-2 text-xs font-mono outline-none focus:border-cyan-400/70"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <span className="text-[11px] text-[var(--ace-text-muted)]">
                      Follow-Up Check-In
                    </span>
                    <select
                      value={followupMinutes}
                      onChange={(e) =>
                        setFollowupMinutes(Number(e.target.value))
                      }
                      className="w-full rounded-xl bg-black/25 border border-white/15 px-3 py-2 text-xs outline-none focus:border-cyan-400/70"
                    >
                      <option value={0}>No follow-up check-in</option>
                      <option value={10}>10 minutes after alarm</option>
                      <option value={15}>15 minutes after alarm</option>
                      <option value={30}>30 minutes after alarm</option>
                      <option value={60}>60 minutes after alarm</option>
                    </select>
                  </label>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="inline-flex items-center gap-2 text-xs cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={urgent}
                      onChange={(e) => setUrgent(e.target.checked)}
                      className="h-4 w-4 accent-cyan-400 rounded"
                    />
                    <span>Urgent lock-screen vibration</span>
                  </label>

                  <button
                    type="submit"
                    disabled={creatingReminder}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2 text-xs font-semibold text-slate-950 shadow-[0_0_20px_rgba(0,240,255,0.25)] transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>
                      {creatingReminder ? "Scheduling..." : "Schedule Alarm"}
                    </span>
                  </button>
                </div>

                {reminderNotice && (
                  <p className="text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 rounded-xl px-3 py-2">
                    {reminderNotice}
                  </p>
                )}
              </form>

              {/* Upcoming & Active Check-Ins */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-[var(--ace-text-muted)]">
                    Active Alarms &amp; Check-Ins ({activeReminders.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => void loadWorkspaceData()}
                    className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:underline cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Refresh</span>
                  </button>
                </div>

                {activeReminders.length === 0 ? (
                  <div className="rounded-2xl aura-glass p-6 text-center text-xs text-[var(--ace-text-muted)]">
                    No active alarms. Schedule one above—QStash guarantees it
                    fires even when your Windows PC is off.
                  </div>
                ) : (
                  activeReminders.map((rem) => (
                    <div
                      key={rem.id}
                      className="rounded-2xl aura-glass p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold">
                              {rem.title}
                            </span>
                            {rem.urgent && (
                              <span className="rounded-full bg-rose-500/20 border border-rose-400/40 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                                URGENT
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-[var(--ace-text-muted)]">
                            <Clock className="h-3.5 w-3.5 text-cyan-400" />
                            <span>
                              {new Date(rem.scheduledAt).toLocaleString()}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-mono uppercase ${
                            STATUS_BADGE[rem.status]
                          }`}
                        >
                          {rem.status.replace("_", " ")}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleReminderAction(rem.id, "done")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/30 transition cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Done</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void handleReminderAction(rem.id, "snooze")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl aura-glass px-3 py-1.5 text-xs font-medium hover:border-cyan-400/50 transition cursor-pointer"
                          >
                            <Clock className="h-3.5 w-3.5 text-indigo-400" />
                            <span>Snooze 15m</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleReminderAction(rem.id, "delete")
                          }
                          aria-label="Delete reminder"
                          className="rounded-lg p-1.5 text-[var(--ace-text-muted)] hover:text-rose-400 transition cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}

                {completedReminders.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ace-text-muted)] px-1">
                      Completed ({completedReminders.length})
                    </div>
                    {completedReminders.slice(0, 5).map((rem) => (
                      <div
                        key={rem.id}
                        className="rounded-xl aura-glass px-3.5 py-2.5 flex items-center justify-between gap-2 opacity-75 text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate line-through">
                            {rem.title}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void handleReminderAction(rem.id, "delete")
                          }
                          className="text-[var(--ace-text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: REMOTE PC & CHAT */}
          {activeTab === "remote" && (
            <div className="space-y-4">
              {/* Queue Task for Windows PC */}
              <form
                onSubmit={handleCreateRemoteTask}
                className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3"
              >
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-purple-400" />
                  <span>Send Task to Windows PC</span>
                </h2>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    "Create a summary PDF of my Physics notes on D drive",
                    "Organize my Windows Downloads folder",
                    "Summarize today's Git commits across D:\\",
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTaskInput(preset)}
                      className="rounded-full aura-glass px-2.5 py-1 text-[11px] text-[var(--ace-text-muted)] hover:text-cyan-300 transition cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={taskInput}
                    onChange={(e) => setTaskInput(e.target.value)}
                    placeholder="Describe a task for your Windows ACE agent..."
                    className="flex-1 rounded-xl bg-black/25 border border-white/15 px-3.5 py-2.5 text-sm outline-none focus:border-purple-400/70"
                  />
                  <button
                    type="submit"
                    disabled={submittingTask}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5" />
                    <span>{submittingTask ? "Queueing..." : "Queue"}</span>
                  </button>
                </div>

                {tasks.length > 0 && (
                  <div className="pt-2 space-y-2 max-h-60 overflow-y-auto">
                    {tasks.map((task) => (
                      <div
                        key={task.id}
                        className="rounded-xl aura-glass p-3 space-y-1.5 text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium leading-snug">
                            {task.instruction}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase shrink-0 ${
                              TASK_BADGE[task.status]
                            }`}
                          >
                            {task.status.replace("_", " ")}
                          </span>
                        </div>
                        {task.resultSummary && (
                          <p className="text-[var(--ace-text-muted)]">
                            {task.resultSummary}
                          </p>
                        )}
                        {task.status === "needs_approval" && (
                          <button
                            type="button"
                            onClick={() => void approveTask(task.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-400/40 px-2.5 py-1 text-[11px] font-semibold text-amber-200 cursor-pointer"
                          >
                            <Check className="h-3 w-3" />
                            <span>Approve &amp; Run on PC</span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </form>

              {/* Direct ACE Mobile Chat */}
              <div className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Bot className="h-4 w-4 text-cyan-400" />
                  <span>Chat with ACE Cloud</span>
                </h2>

                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {chatHistory.map((turn, idx) => (
                    <div
                      key={idx}
                      className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                        turn.role === "user"
                          ? "ml-8 bg-cyan-400/15 border border-cyan-400/30"
                          : "mr-6 aura-glass"
                      }`}
                    >
                      {turn.text}
                    </div>
                  ))}
                  {chatBusy && (
                    <div className="mr-6 rounded-2xl aura-glass px-3.5 py-2 text-xs text-[var(--ace-text-muted)]">
                      ACE is thinking...
                    </div>
                  )}
                </div>

                <form onSubmit={handleChatSend} className="flex gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Ask ACE anything on mobile..."
                    className="flex-1 rounded-xl bg-black/25 border border-white/15 px-3.5 py-2.5 text-sm outline-none focus:border-cyan-400/70"
                  />
                  <button
                    type="submit"
                    disabled={chatBusy}
                    aria-label="Send message"
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-400 px-3.5 py-2.5 text-slate-950 font-semibold transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* TAB 3: DEVICES & ALERTS */}
          {activeTab === "devices" && (
            <div className="space-y-4">
              {/* Push Notifications Setup & Test */}
              <div className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Bell className="h-4 w-4 text-cyan-400" />
                    <span>Lock-Screen Web Push</span>
                  </h2>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-mono ${
                      pushSubscribed
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    {pushSubscribed ? "SUBSCRIBED" : "NOT SUBSCRIBED"}
                  </span>
                </div>

                {!vapidConfigured && (
                  <p className="text-xs text-amber-300">
                    VAPID keys are not configured on the server yet. Add{" "}
                    <code>NEXT_PUBLIC_VAPID_PUBLIC_KEY</code> and{" "}
                    <code>VAPID_PRIVATE_KEY</code> in Vercel.
                  </p>
                )}

                {isIOS && !isStandalone ? (
                  <div className="rounded-2xl border border-cyan-400/35 bg-cyan-400/10 p-3.5 text-xs space-y-1">
                    <div className="font-semibold text-cyan-300">
                      iOS Home Screen Required
                    </div>
                    <p className="text-[var(--ace-text-muted)]">
                      Tap <strong>Share → Add to Home Screen</strong>, launch
                      Project ACE from your Home Screen, then tap Enable
                      Lock-Screen Notifications.
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={pushBusy || !pushSupported}
                      onClick={enablePushNotifications}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
                    >
                      <BellRing className="h-4 w-4" />
                      <span>
                        {pushSubscribed
                          ? "Re-Sync Lock-Screen Notifications"
                          : "Enable Lock-Screen Notifications"}
                      </span>
                    </button>

                    <button
                      type="button"
                      disabled={pushBusy}
                      onClick={sendTestNotification}
                      className="inline-flex items-center gap-2 rounded-xl aura-glass px-4 py-2.5 text-xs font-semibold hover:border-cyan-400/50 transition disabled:opacity-60 cursor-pointer"
                    >
                      <Zap className="h-4 w-4 text-cyan-400" />
                      <span>Send Test Notification</span>
                    </button>
                  </div>
                )}

                {pushFeedback && (
                  <p className="text-xs text-cyan-300 bg-cyan-400/10 border border-cyan-400/25 rounded-xl px-3 py-2">
                    {pushFeedback}
                  </p>
                )}

                {/* Registered Push Devices */}
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--ace-text-muted)]">
                    Registered Push Devices ({devices.length})
                  </div>
                  {devices.length === 0 ? (
                    <p className="text-xs text-[var(--ace-text-muted)]">
                      No devices subscribed yet.
                    </p>
                  ) : (
                    devices.map((d) => (
                      <div
                        key={d.id}
                        className="rounded-xl aura-glass px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="font-medium">{d.deviceLabel}</div>
                          <div className="text-[11px] text-[var(--ace-text-muted)] font-mono">
                            {d.endpointHost}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void removeDevice(d.id)}
                          aria-label="Remove device"
                          className="text-[var(--ace-text-muted)] hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Connected Windows PC Status */}
              <div className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-purple-400" />
                    <span>Connected Windows PC</span>
                  </h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-400/15 px-2.5 py-0.5 text-[10px] font-mono text-indigo-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                    {tasks.some((t) => t.status === "completed")
                      ? "CLOUD SYNC READY"
                      : "AWAITING PAIR"}
                  </span>
                </div>

                <p className="text-xs text-[var(--ace-text-muted)] leading-relaxed">
                  {tasks.length > 0
                    ? `${tasks.length} remote task(s) synced (${
                        tasks.filter((t) => t.status === "queued").length
                      } queued for Windows pickup, ${
                        tasks.filter((t) => t.status === "completed").length
                      } completed).`
                    : "Pair your Project ACE Windows Desktop app below so it can poll remote tasks and sync local reminders."}
                </p>
              </div>

              {/* Desktop Cloud Sync Token & 1-Click Pair */}
              <div className="rounded-3xl aura-glass-strong p-4 sm:p-5 space-y-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-cyan-400" />
                  <span>Desktop Cloud Sync Token</span>
                </h2>
                <p className="text-xs text-[var(--ace-text-muted)] leading-relaxed">
                  Issue a 180-day Bearer API token for your Project ACE Windows
                  Desktop app (<code>Authorization: Bearer ...</code>).
                </p>

                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={tokenBusy}
                    onClick={generateDesktopToken}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400/15 border border-cyan-400/40 px-4 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-400/25 transition cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>
                      {tokenBusy
                        ? "Generating..."
                        : desktopToken
                          ? "Rotate Sync Token"
                          : "Generate Sync Token"}
                    </span>
                  </button>

                  {deepLink && (
                    <a
                      href={deepLink}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:brightness-110"
                    >
                      <Laptop className="h-3.5 w-3.5" />
                      <span>1-Click Pair Windows App</span>
                    </a>
                  )}
                </div>

                {desktopToken && (
                  <div className="rounded-xl bg-black/35 border border-white/15 p-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[var(--ace-text-muted)]">
                      <span>Bearer Token (keep private)</span>
                      <button
                        type="button"
                        onClick={copyDesktopToken}
                        className="inline-flex items-center gap-1 text-cyan-400 hover:underline cursor-pointer"
                      >
                        {copiedToken ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copy Token</span>
                          </>
                        )}
                      </button>
                    </div>
                    <code className="block break-all text-[11px] font-mono text-cyan-200 select-all">
                      {desktopToken}
                    </code>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      )}

      {/* Bottom Mobile-First Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 border-t border-white/10 backdrop-blur-2xl bg-[var(--ace-bg)]/90">
        <div className="mx-auto max-w-2xl grid grid-cols-3 gap-1 px-2 py-2">
          <button
            type="button"
            onClick={() => setActiveTab("alarms")}
            className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition cursor-pointer ${
              activeTab === "alarms"
                ? "bg-cyan-400/15 text-cyan-400"
                : "text-[var(--ace-text-muted)] hover:text-[var(--ace-text)]"
            }`}
          >
            <AlarmClock className="h-4 w-4" />
            <span>Alarms &amp; Check-Ins</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("remote")}
            className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition cursor-pointer ${
              activeTab === "remote"
                ? "bg-purple-400/15 text-purple-300"
                : "text-[var(--ace-text-muted)] hover:text-[var(--ace-text)]"
            }`}
          >
            <Laptop className="h-4 w-4" />
            <span>Remote PC &amp; Chat</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("devices")}
            className={`flex flex-col items-center gap-1 rounded-2xl py-2 text-[11px] font-medium transition cursor-pointer ${
              activeTab === "devices"
                ? "bg-indigo-400/15 text-indigo-300"
                : "text-[var(--ace-text-muted)] hover:text-[var(--ace-text)]"
            }`}
          >
            <BellRing className="h-4 w-4" />
            <span>Devices &amp; Alerts</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
