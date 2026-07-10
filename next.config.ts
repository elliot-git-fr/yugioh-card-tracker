import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      // Supabase Storage — where mirrored card images are served from.
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
      // Temporary fallback only, used for cards whose image hasn't been
      // mirrored yet by the sync job — see the image mirroring strategy in
      // the project plan.
      { protocol: "https", hostname: "images.ygoprodeck.com" },
    ],
  },
};

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

export default withNextIntl(nextConfig);
