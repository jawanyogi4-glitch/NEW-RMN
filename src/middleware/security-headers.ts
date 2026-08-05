/* eslint-disable max-len */
import { NextRequest, NextResponse } from 'next/server';

export function addSecurityHeaders(request: NextRequest, response: NextResponse) {
  // Content Security Policy to prevent XSS
  const csp = [
    "default-src 'self'",
    "script-src 'self' https: 'unsafe-inline' 'unsafe-eval' https://p11.techlab-cdn.com",
    "worker-src 'self' blob:",
    "style-src 'self' https: 'unsafe-inline' 'unsafe-eval'",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: https: blob:",
    "media-src 'self' https: blob: data:",
    "connect-src 'self' https: https://api.stripe.com https://www.google-analytics.com https://api.shyftos.shyftops.io https://app.shyftos.shyftops.io https://api.shyftos.shyftops.io/api/graphql https://app.explo.co https://*.s3.amazonaws.com https://eu-test.oppwa.com https://eu.oppwa.com https://test.oppwa.com https://oppwa.com https://zqdhxqoj01.execute-api.us-east-1.amazonaws.com https://*.amazonaws.com",
    "frame-src 'self' https: http://localhost:8060 http://127.0.0.1:8060",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://p11.techlab-cdn.com https://api.stripe.com https://*.oppwa.com https://eu-test.oppwa.com https://eu-prod.oppwa.com https://eu.oppwa.com https://test.oppwa.com https://oppwa.com",
    "frame-ancestors 'none'",
    'upgrade-insecure-requests',
  ].join('; ');

  // XSS Protection
  response.headers.set('X-XSS-Protection', '1; mode=block');

  // Prevent MIME type sniffing
  response.headers.set('X-Content-Type-Options', 'nosniff');

  // Content Security Policy
  response.headers.set('Content-Security-Policy', csp);

  // Referrer Policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');

  // Permissions Policy
  // Note: payment=* allows payment from all origins, necessary for OPPWA's dynamically created iframes
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=*');

  return response;
}
