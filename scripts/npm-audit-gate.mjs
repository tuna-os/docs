#!/usr/bin/env node
// Fails when `npm audit --omit=dev` reports a high/critical advisory that is
// not explicitly allowed below.
//
// Usage: node scripts/npm-audit-gate.mjs   (runs `npm audit` itself)

import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

// Packages whose advisories are tolerated, and why. Remove an entry as soon
// as it can be fixed.
export const ALLOWED = {
  // sockjs (via webpack-dev-server) pins websocket-driver to a vulnerable
  // release and has no fixed version yet. Dev-server only; not shipped.
  'websocket-driver': 'sockjs pins a vulnerable release; no fix available',
  // Fixed only in domutils 4.1.0 (ESM-only); css-select, htmlparser2 and
  // cheerio as installed require 2.x or 3.x. The advisories are denial of
  // service on hostile markup; here it parses only our own build output.
  domutils: 'fixed only in 4.x, which its dependents do not accept; build-time only',
};

const RANK = {info: 0, low: 1, moderate: 2, high: 3, critical: 4};

export function evaluateAudit(report, {level = 'high', allowed = ALLOWED} = {}) {
  const blocking = new Set();
  const tolerated = new Set();
  for (const [name, v] of Object.entries(report.vulnerabilities ?? {})) {
    // Only advisories raised on the package itself; entries that merely
    // depend on a vulnerable package (string `via`) are covered by their root.
    for (const a of v.via ?? []) {
      if (typeof a !== 'object' || (RANK[a.severity] ?? 0) < RANK[level]) continue;
      (Object.hasOwn(allowed, a.name) ? tolerated : blocking).add(a.name ?? name);
    }
  }
  return {blocking: [...blocking].sort(), allowed: [...tolerated].sort()};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const p = spawnSync('npm', ['audit', '--omit=dev', '--json'], {encoding: 'utf8', maxBuffer: 1 << 28});
  let report;
  try {
    report = JSON.parse(p.stdout);
  } catch {
    console.error('npm audit produced no JSON:', p.stderr || p.stdout);
    process.exit(2);
  }
  if (report.error) {
    console.error('npm audit failed:', report.error.summary ?? report.error);
    process.exit(2);
  }
  const {blocking, allowed} = evaluateAudit(report);
  for (const n of allowed) console.log(`allowed: ${n} (${ALLOWED[n]})`);
  if (blocking.length) {
    console.error(`high/critical advisories not allowed: ${blocking.join(', ')}`);
    process.exit(1);
  }
  console.log('npm audit: no unallowed high/critical advisories');
}
