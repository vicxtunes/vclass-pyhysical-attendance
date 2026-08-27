import type { NextConfig } from "next";

// The public origin the app is served from, taken from NEXT_PUBLIC_APP_URL at
// build time. Added to the Server Actions allow-list so form posts pass the
// CSRF origin/host check on whatever host we deploy to.
const appHost = (() => {
  try {
    return process.env.NEXT_PUBLIC_APP_URL
      ? new URL(process.env.NEXT_PUBLIC_APP_URL).host
      : undefined;
  } catch {
    return undefined;
  }
})();

const nextConfig: NextConfig = {
  experimental: {
    // Server Actions run a CSRF check comparing the request Origin against the
    // Host. Behind a proxy (GitHub Codespaces port-forwarding, and some
    // preview setups) those differ, so allow-list the hosts we actually use.
    serverActions: {
      allowedOrigins: [
        ...(appHost ? [appHost] : []),
        "*.app.github.dev",
        "*.githubpreview.dev",
        "*.vercel.app",
        "localhost:3000",
      ],
    },
  },
};

export default nextConfig;
