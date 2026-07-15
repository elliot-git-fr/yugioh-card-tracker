import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "indexed-tracy-chairs-copying.trycloudflare.com",
    "192.168.0.192",
  ],

  turbopack: {
    resolveAlias: {
      // @techstark/opencv-js (lazy-loaded only on /scanner, see
      // lib/scanner/opencv/load-opencv.ts) references fs/path/crypto inside
      // Node-only branches that never run in the browser — but Turbopack
      // still needs to resolve the require() calls at bundle time. The
      // `browser` condition scopes this stub to client bundles only, so
      // server code (API routes, actions, scripts) keeps using real Node
      // built-ins untouched.
      fs: { browser: "./lib/scanner/opencv/empty-node-module.js" },
      path: { browser: "./lib/scanner/opencv/empty-node-module.js" },
      crypto: { browser: "./lib/scanner/opencv/empty-node-module.js" },
    },
  },

  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
      {
        protocol: "https",
        hostname: "images.ygoprodeck.com",
      },
    ],
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);