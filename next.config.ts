import type { NextConfig } from "next";
import { execSync } from "node:child_process";
import { version } from "./package.json";

/** Commit déployé : fourni par Vercel au build, sinon lu dans git, vide hors dépôt. */
function commitSha(): string {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (sha) return sha.slice(0, 7);
  try {
    return execSync("git rev-parse --short=7 HEAD", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

// Figée au build, affichée en bas du menu : « v0.1.0 · a989876 ».
const appVersion = [`v${version}`, commitSha()].filter(Boolean).join(" · ");

const isDev = process.env.NODE_ENV !== "production";

// shortcut: 'unsafe-inline' pour les scripts (Next injecte des scripts en ligne)
// et les styles (Emotion/MUI) ; passer à une CSP à nonce si l'app accueille
// du contenu tiers.
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  // Avatars des comptes Google.
  "img-src 'self' data: blob: https://lh3.googleusercontent.com",
  "font-src 'self' data:",
  `connect-src 'self'${isDev ? " ws:" : ""}`,
  "frame-ancestors 'none'",
  "form-action 'self' https://accounts.google.com",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_APP_VERSION: appVersion },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
