import { NextResponse } from "next/server";

const FALLBACK_DOWNLOAD_URL =
  "https://github.com/whitedash99/project-ace/releases/latest/download/Project-ACE_0.1.0_x64-setup.exe";

interface GitHubAsset {
  name?: string;
  browser_download_url?: string;
  size?: number;
}

interface GitHubReleaseResponse {
  tag_name?: string;
  name?: string;
  body?: string;
  published_at?: string;
  html_url?: string;
  assets?: GitHubAsset[];
}

export async function GET() {
  try {
    const res = await fetch(
      "https://api.github.com/repos/whitedash99/project-ace/releases/latest",
      {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "Project-ACE-Cloud-Portal",
        },
        next: { revalidate: 300 },
      }
    );

    if (!res.ok) {
      throw new Error(`GitHub HTTP ${res.status}`);
    }

    const data = (await res.json()) as GitHubReleaseResponse;
    const exeAsset = data.assets?.find(
      (a) =>
        typeof a.name === "string" &&
        a.name.toLowerCase().endsWith(".exe") &&
        typeof a.browser_download_url === "string"
    );

    return NextResponse.json({
      source: "github",
      version: data.tag_name || "v0.1.0",
      title: data.name || "Project ACE Desktop",
      notes:
        data.body?.trim() ||
        "Aura Prism Desktop Agent with 20 Golden Automations, local-first AI tools, and Cloud Companion sync.",
      publishedAt: data.published_at || null,
      releaseUrl:
        data.html_url || "https://github.com/whitedash99/project-ace/releases",
      downloadUrl: exeAsset?.browser_download_url || FALLBACK_DOWNLOAD_URL,
      sizeBytes: exeAsset?.size || null,
    });
  } catch {
    return NextResponse.json({
      source: "fallback",
      version: "v0.1.0",
      title: "Project ACE for Windows (64-bit)",
      notes:
        "Aura Prism Windows Desktop Agent • 20 Golden Automations • Offline + Cloud Hybrid Brain • Cross-Device Mobile Companion sync.",
      publishedAt: null,
      releaseUrl: "https://github.com/whitedash99/project-ace/releases",
      downloadUrl: FALLBACK_DOWNLOAD_URL,
      sizeBytes: null,
    });
  }
}
