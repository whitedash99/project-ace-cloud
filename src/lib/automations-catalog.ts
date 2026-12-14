export interface GoldenAutomation {
  id: string;
  category:
    | "Files & Desktop"
    | "Schedule & Check-Ins"
    | "Study & Research"
    | "System & DevOps";
  title: string;
  trigger: string;
  summary: string;
}

export const GOLDEN_AUTOMATIONS: GoldenAutomation[] = [
  {
    id: "morning-briefing",
    category: "Schedule & Check-Ins",
    title: "01. Morning Prism Briefing",
    trigger: "Daily 07:00",
    summary:
      "Compiles your pending Cloud Reminders, weather, and top priority tasks into a lock-screen push.",
  },
  {
    id: "deep-work-checkin",
    category: "Schedule & Check-Ins",
    title: "02. Follow-Up Work Check-In",
    trigger: "Alarm + N min",
    summary:
      "Automatically nudges your phone after an alarm: 'Did this task actually happen?' with 1-tap Done/Snooze.",
  },
  {
    id: "downloads-triage",
    category: "Files & Desktop",
    title: "03. Smart Downloads Organizer",
    trigger: "Hourly / On Demand",
    summary:
      "Sorts PDFs, installers, archives, and media on Windows Downloads into clean semantic folders.",
  },
  {
    id: "drive-summary-pdf",
    category: "Study & Research",
    title: "04. Folder-to-PDF Study Digest",
    trigger: "Mobile Remote Task",
    summary:
      "Reads local markdown/notes on your D: drive and generates an indexed executive summary PDF.",
  },
  {
    id: "git-standup-digest",
    category: "System & DevOps",
    title: "05. Daily Git Commit Standup",
    trigger: "Weekdays 18:00",
    summary:
      "Scans local repositories for commits and drafts a concise engineering progress report.",
  },
  {
    id: "screenshot-ocr-vault",
    category: "Files & Desktop",
    title: "06. Screenshot OCR & Indexing",
    trigger: "On File Added",
    summary:
      "Extracts searchable text from Windows Screenshots using local vision models for instant recall.",
  },
  {
    id: "meeting-prep-pack",
    category: "Schedule & Check-Ins",
    title: "07. Pre-Meeting Context Pack",
    trigger: "15m Before Alarm",
    summary:
      "Pulls relevant local docs and previous action items right before any scheduled call.",
  },
  {
    id: "disk-health-guard",
    category: "System & DevOps",
    title: "08. Storage & Temp Cleaner",
    trigger: "Weekly Sunday",
    summary:
      "Audits oversized caches, temp artifacts, and duplicate builds with safe approval prompts.",
  },
  {
    id: "voice-note-actionizer",
    category: "Study & Research",
    title: "09. Voice Memo -> Action Items",
    trigger: "On Audio Drop",
    summary:
      "Transcribes quick voice memos locally and converts commitments into QStash-backed alarms.",
  },
  {
    id: "invoice-pdf-renamer",
    category: "Files & Desktop",
    title: "10. Receipt & Invoice Renamer",
    trigger: "Folder Watch",
    summary:
      "Reads vendor, date, and amount from PDF bills and renames them cleanly for tax folders.",
  },
  {
    id: "focus-pomodoro-lock",
    category: "Schedule & Check-Ins",
    title: "11. Focus Sprint Guardian",
    trigger: "On Sprint Start",
    summary:
      "Silences desktop distractions during 50m sprints and fires a mobile stretch alert at break time.",
  },
  {
    id: "paper-abstract-tldr",
    category: "Study & Research",
    title: "12. ArXiv / PDF Paper TL;DR",
    trigger: "Mobile or Desktop",
    summary:
      "Extracts methodology, equations, and limitations from academic PDFs into clean study notes.",
  },
  {
    id: "port-process-watcher",
    category: "System & DevOps",
    title: "13. Dev Server & Port Watchdog",
    trigger: "Every 10 min",
    summary:
      "Monitors local services and sends an urgent lock-screen push if a critical background job stops.",
  },
  {
    id: "clipboard-snippet-keeper",
    category: "Files & Desktop",
    title: "14. Semantic Clipboard Vault",
    trigger: "Hotkey / Local",
    summary:
      "Stores important code snippets and links locally with zero cloud leakage until you share.",
  },
  {
    id: "exam-spaced-repetition",
    category: "Study & Research",
    title: "15. Spaced-Repetition Quiz Push",
    trigger: "Custom Cron",
    summary:
      "Sends 2-minute active-recall flashcards to your phone lock screen from your local study vault.",
  },
  {
    id: "backup-checksum-verify",
    category: "System & DevOps",
    title: "16. D-Drive Snapshot Verifier",
    trigger: "Nightly 23:00",
    summary:
      "Checks critical workspace folders and notifies mobile if any sync or backup checksum drifts.",
  },
  {
    id: "email-draft-triage",
    category: "Schedule & Check-Ins",
    title: "17. Approval-Gated Reply Drafter",
    trigger: "On Request",
    summary:
      "Drafts polished replies locally and waits for explicit 1-tap approval before sending anything.",
  },
  {
    id: "project-scaffolder",
    category: "System & DevOps",
    title: "18. Instant Repo Bootstrapper",
    trigger: "Remote Task",
    summary:
      "Scaffolds TypeScript, Python, or Rust starter templates on your PC while you are away.",
  },
  {
    id: "habit-streak-anchor",
    category: "Schedule & Check-Ins",
    title: "19. PC-Off-Safe Habit Anchor",
    trigger: "Daily 04:00 / Custom",
    summary:
      "Backed by Upstash QStash so early-morning alarms fire reliably even when your PC is powered off.",
  },
  {
    id: "weekly-life-retrospective",
    category: "Study & Research",
    title: "20. Sunday Prism Retrospective",
    trigger: "Sundays 19:00",
    summary:
      "Summarizes completed reminders, remote PC jobs, and automations into a crisp weekly review.",
  },
];
