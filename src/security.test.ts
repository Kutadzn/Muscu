/**
 * Garde-fous de securite : un changement anodin ne doit pas rouvrir une porte.
 */

import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf-8');

const vercel = JSON.parse(read('vercel.json')) as {
  headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>;
};
const global = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
const header = (key: string) => global.find((h) => h.key === key)?.value ?? '';
const directive = (name: string) =>
  header('Content-Security-Policy')
    .split(';')
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${name} `)) ?? '';

describe('en-tetes de securite (vercel.json)', () => {
  it('pose une CSP stricte sur les scripts et les styles', () => {
    expect(directive('script-src')).toBe("script-src 'self'");
    expect(directive('style-src')).toBe("style-src 'self'");
    expect(directive('object-src')).toBe("object-src 'none'");
    expect(directive('frame-ancestors')).toBe("frame-ancestors 'none'");
    expect(directive('base-uri')).toBe("base-uri 'none'");
  });

  it('ne parle qu’a lui-meme et a Supabase', () => {
    const connect = directive('connect-src').split(/\s+/).slice(1);
    for (const source of connect) {
      expect(["'self'", 'https://*.supabase.co', 'wss://*.supabase.co']).toContain(source);
    }
  });

  it('impose HTTPS et refuse l’integration dans une autre page', () => {
    expect(header('Strict-Transport-Security')).toMatch(/max-age=\d{8,}/);
    expect(header('X-Frame-Options')).toBe('DENY');
    expect(header('X-Content-Type-Options')).toBe('nosniff');
  });
});

describe('index.html', () => {
  it('ne contient aucun script en ligne (la CSP le bloquerait)', () => {
    const html = read('index.html');
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];
    for (const tag of scripts) expect(tag).toMatch(/\bsrc=/);
  });
});
