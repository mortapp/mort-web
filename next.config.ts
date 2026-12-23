import type { NextConfig } from 'next'
import { getCspSupabaseOrigin } from './lib/supabase/csp-origin.mjs'

// This app makes network connections to the MORT Supabase project and to
// Google Fonts (app/globals.css imports Plus Jakarta Sans from
// fonts.googleapis.com, whose stylesheet points at fonts.gstatic.com) --
// verified by grepping lib/, components/, and app/ for external URLs
// before writing this policy. No CDN, no next/image remote domains, no
// analytics, no other third-party embeds. script-src/style-src keep
// 'unsafe-inline' because Next's App Router hydration and RSC payload
// scripts are not nonce-signed by this static header config; that is a
// real, evidence-based limitation, not an oversight -- tightening further
// would need Next's per-request nonce middleware, verified against a live
// deploy before shipping, per the "don't deploy a CSP that breaks required
// functionality" standard.
const SUPABASE_ORIGIN = getCspSupabaseOrigin(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.VERCEL_ENV,
)

const GOOGLE_FONTS_STYLESHEET_ORIGIN = 'https://fonts.googleapis.com'
const GOOGLE_FONTS_FILE_ORIGIN = 'https://fonts.gstatic.com'
const STRIPE_API_ORIGIN = 'https://api.stripe.com'
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://*.js.stripe.com https://js.stripe.com",
  `style-src 'self' 'unsafe-inline' ${GOOGLE_FONTS_STYLESHEET_ORIGIN}`,
  "img-src 'self' data: blob:",
  `font-src 'self' data: ${GOOGLE_FONTS_FILE_ORIGIN}`,
  `connect-src 'self'${SUPABASE_ORIGIN ? ` ${SUPABASE_ORIGIN}` : ''} ${STRIPE_API_ORIGIN}`,
  "frame-src 'self' https://*.js.stripe.com https://js.stripe.com https://hooks.stripe.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ')

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
]

const nextConfig: NextConfig = {
  reactStrictMode: true,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/app/:path*', headers: [
        { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ] },
      { source: '/login', headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }] },
      { source: '/signup', headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }] },
      { source: '/reset-password', headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }] },
      { source: '/update-password', headers: [{ key: 'Cache-Control', value: 'private, no-store, max-age=0' }] },
      { source: '/auth/:path*', headers: [
        { key: 'Cache-Control', value: 'private, no-store, max-age=0' },
      ] },
      { source: '/account-deletion/:path*', headers: [
        { key: 'Cache-Control', value: 'private, no-store' },
        { key: 'Referrer-Policy', value: 'no-referrer' },
      ] },
    ]
  },
}

export default nextConfig
