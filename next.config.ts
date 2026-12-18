import type { NextConfig } from 'next';

// Each local dev server can build into its own folder (NEXT_DIST_DIR), so several can run side by side.
const config: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  poweredByHeader: false,
  reactStrictMode: true,
  images: { unoptimized: true },   // the pictures are already WebP at the sizes the pages use
  // the styles go inside the page itself, so the first paint does not wait for a separate file on a slow connection
  experimental: { inlineCss: true },
  async redirects() {
    return [
      // old addresses keep working
      { source: '/index.html', destination: '/order', permanent: false },
      { source: '/:page(inside|our-story|build|menu|catering|offers|franchise|locations|gift-cards|contact-us|join-team|loyalty).html', destination: '/:page', permanent: true },
    ];
  },
  // link previews (chat apps, social sites) get the page's card tags first: app/api/share/route.ts
  async rewrites() {
    const bots = '.*(facebookexternalhit|Facebot|meta-externalagent|Twitterbot|LinkedInBot|Slackbot|WhatsApp|TelegramBot|Discordbot|SkypeUriPreview|Pinterestbot|redditbot|Iframely|Embedly).*';
    return { beforeFiles: [{ source: '/:path((?!_next/|assets/|api/|robots\\.txt).*)', has: [{ type: 'header', key: 'user-agent', value: bots }], destination: '/api/share' }] };
  },
  async headers() {
    return [
      { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },   // still a preview: kept out of search engines
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/admin', headers: [{ key: 'X-Frame-Options', value: 'DENY' }, { key: 'Referrer-Policy', value: 'same-origin' }] },
    ];
  },
};

export default config;
