// Publishes the just-generated Playwright report (./playwright-report, gitignored) into
// evidence/playwright/ (NOT gitignored) so a reviewer can see it on GitHub without running
// anything locally. Runs automatically after `npm run test:e2e` — see package.json.
//
// Writes two things:
//   evidence/playwright/latest/        always overwritten — what reviewers should link to
//   evidence/playwright/history/<ts>/  one snapshot per publish, kept for an audit trail
//
// Skips large attachments (trace .zip, video .webm) to keep repo size sane; those stay viewable
// from the live report via `npm run report` / `npm run test:e2e:ui`.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPORT_DIR = path.join(ROOT, 'playwright-report')
const INDEX = path.join(REPORT_DIR, 'index.html')
const EVIDENCE_DIR = path.join(ROOT, 'evidence', 'playwright')

if (!fs.existsSync(INDEX)) {
  console.error('No Playwright report found. Run `npm run test:e2e` (or `npm run report:regenerate`) first.')
  process.exit(1)
}

const SKIP_EXT = new Set(['.zip', '.webm'])

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true })
  let skipped = 0
  let skippedBytes = 0
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dst, entry.name)
    if (entry.isDirectory()) {
      const sub = copyDir(s, d)
      skipped += sub.skipped
      skippedBytes += sub.skippedBytes
    } else if (SKIP_EXT.has(path.extname(entry.name))) {
      skipped++
      skippedBytes += fs.statSync(s).size
    } else {
      fs.copyFileSync(s, d)
    }
  }
  return { skipped, skippedBytes }
}

const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const latestDir = path.join(EVIDENCE_DIR, 'latest')
const historyDir = path.join(EVIDENCE_DIR, 'history', stamp)

fs.rmSync(latestDir, { recursive: true, force: true })
const { skipped, skippedBytes } = copyDir(REPORT_DIR, latestDir)
copyDir(REPORT_DIR, historyDir) // cheap re-copy from disk; keeps the two independent on purpose

console.log(`Published to ${path.relative(ROOT, latestDir)} and ${path.relative(ROOT, historyDir)}`)
if (skipped) {
  console.log(
    `Skipped ${skipped} large attachment(s) (traces/videos), ${(skippedBytes / 1024 / 1024).toFixed(1)} MB — ` +
      'view those from the live report via `npm run report` instead.'
  )
}
console.log('Commit with: git add evidence/playwright && git commit')
