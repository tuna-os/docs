#!/usr/bin/env node
// Unit tests for scripts/npm-audit-gate.mjs, which decides whether the
// `npm audit --json` report has any high/critical advisory that is not on
// the explicit allowlist.
//
// Usage:
//   node scripts/__tests__/npm-audit-gate.test.mjs

import assert from 'node:assert/strict';
import {evaluateAudit} from '../npm-audit-gate.mjs';

const adv = (name, severity) => ({source: 1, name, severity, title: 't', url: 'u'});
const report = (vulns) => ({vulnerabilities: vulns});

// Only allowed package advisories (plus transitive "via name" chains): pass.
let r = evaluateAudit(
  report({
    'websocket-driver': {severity: 'critical', via: [adv('websocket-driver', 'critical')]},
    sockjs: {severity: 'high', via: ['websocket-driver']},
    'css-what': {severity: 'moderate', via: [adv('css-what', 'moderate')]},
  }),
);
assert.deepEqual(r.blocking, []);
assert.deepEqual(r.allowed, ['websocket-driver']);

// A high advisory outside the allowlist fails.
r = evaluateAudit(
  report({
    'websocket-driver': {severity: 'critical', via: [adv('websocket-driver', 'critical')]},
    ws: {severity: 'high', via: [adv('ws', 'high')]},
  }),
);
assert.deepEqual(r.blocking, ['ws']);

// Moderate advisories do not fail at --audit-level=high.
r = evaluateAudit(report({x: {severity: 'moderate', via: [adv('x', 'moderate')]}}));
assert.deepEqual(r.blocking, []);

// domutils is fixed only in 4.x, which its dependents' ranges exclude.
r = evaluateAudit(report({domutils: {severity: 'high', via: [adv('domutils', 'high')]}}));
assert.deepEqual(r.blocking, []);
assert.deepEqual(r.allowed, ['domutils']);

console.log('npm-audit-gate: ok');
