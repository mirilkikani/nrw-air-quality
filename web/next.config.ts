import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Lets app/global-not-found.tsx answer every unmatched URL with its own html lang.
  experimental: { globalNotFound: true },
  async redirects() {
    return [{ source: '/', destination: '/en', permanent: false }];
  },
};

export default nextConfig;
