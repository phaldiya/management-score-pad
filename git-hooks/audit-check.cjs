#!/usr/bin/env node

const input = require('node:fs').readFileSync('/dev/stdin', 'utf8').trim();
if (!input) {
  process.exit(0);
}

let data;
try {
  data = JSON.parse(input);
} catch {
  process.exit(0);
}

// Known upstream vulnerabilities that cannot be fixed (bundled transitive deps)
// Overrides can't reach bundled deps, and npm 11 and 12 both still require tar ^7 and promzard <=4.0.0.
const IGNORED_ADVISORIES = [
  // tar 7.x bundled in npm@11 (via @semantic-release/npm); every fix is tar 8, a new API npm does not use yet
  'GHSA-25mm-r35j-6hgm',
  'GHSA-343g-5v7x-x325',
  'GHSA-3wwj-8j6r-q339',
  'GHSA-4pf9-5fpx-xmr6',
  'GHSA-5qxq-cgm8-6j7r',
  'GHSA-6wwr-g865-f46r',
  'GHSA-72fp-85cc-g945',
  'GHSA-7c32-79xj-j3jp',
  'GHSA-9239-v992-p74f',
  'GHSA-98v3-7xjr-fg83',
  'GHSA-9hmx-4f52-v64x',
  'GHSA-ffhw-4r4q-5cwv',
  'GHSA-gvrf-jx37-rjv5',
  'GHSA-hqgx-p3r3-2cfg',
  'GHSA-jmj2-9c5q-vw73',
  'GHSA-mhqm-9wj8-w7r4',
  'GHSA-mpg7-vg3p-wc3m',
  'GHSA-qv2w-fc3h-pm27',
  'GHSA-rgjp-p5j7-w36x',
  'GHSA-wpwg-r92p-fjjh',
  'GHSA-xm6h-2993-3ch9',
  // promzard 3.0.1 bundled in npm@11; no patched release exists (<=4.0.0 affected)
  'GHSA-fc4x-77cm-c82f',
];

const rows = [];
for (const [pkg, advisories] of Object.entries(data)) {
  for (const a of advisories) {
    const ghsaId = a.url ? a.url.split('/').pop() : '';
    if (IGNORED_ADVISORIES.includes(ghsaId)) continue;
    rows.push({
      package: pkg,
      severity: a.severity,
      title: a.title.length > 50 ? `${a.title.slice(0, 47)}...` : a.title,
      versions: a.vulnerable_versions,
      url: a.url,
    });
  }
}

if (rows.length === 0) {
  process.exit(0);
}

// Sort: critical > high > moderate > low
const order = { critical: 0, high: 1, moderate: 2, low: 3 };
rows.sort((a, b) => (order[a.severity] ?? 4) - (order[b.severity] ?? 4));

// Count by severity
const counts = { critical: 0, high: 0, moderate: 0, low: 0 };
for (const r of rows) {
  counts[r.severity] = (counts[r.severity] || 0) + 1;
}

// Print table
const sep = '+----------+------------+----------------------------------------------------+---------------------+';
console.log('');
console.log(sep);
console.log('| Severity | Package    | Title                                              | Vulnerable Versions |');
console.log(sep);
for (const r of rows) {
  const sev = r.severity.toUpperCase().padEnd(8);
  const pkg = r.package.padEnd(10);
  const title = r.title.padEnd(50);
  const ver = r.versions.padEnd(19);
  console.log(`| ${sev} | ${pkg} | ${title} | ${ver} |`);
}
console.log(sep);

// Summary
const parts = [];
if (counts.critical) parts.push(`${counts.critical} critical`);
if (counts.high) parts.push(`${counts.high} high`);
if (counts.moderate) parts.push(`${counts.moderate} moderate`);
if (counts.low) parts.push(`${counts.low} low`);
console.log('');
console.log(`Summary: ${parts.join(', ')}`);
console.log('');

// Block on critical or high
if (counts.critical > 0 || counts.high > 0) {
  console.log('BLOCKED: Critical or high vulnerabilities detected. Fix before pushing.');
  process.exit(1);
} else {
  console.log('WARNING: Vulnerabilities found but none are critical/high. Proceeding with push.');
  process.exit(0);
}
