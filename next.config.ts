import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // This app is entirely session/DB-driven (PIN-gated profiles, live data) —
  // no page is a good candidate for static prerendering, so Cache Components
  // mode is left off rather than annotating every route as dynamic.
  // Signup sends the profile photo through a Server Action. The form
  // shrinks it first, but allow some headroom (Vercel caps requests at 4.5 MB).
  experimental: {
    serverActions: {
      bodySizeLimit: "4mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
