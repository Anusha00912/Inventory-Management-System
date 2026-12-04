// Runs the e2e suite, regenerating the Playwright HTML report, then publishes it to
// evidence/playwright/ (git-tracked — see scripts/publish-report.mjs) so every test run leaves
// a reviewer-visible report without a separate manual step. Pass --open to also open it locally.
//   npm run test:e2e              (used by CI; publishes, does not open a browser)
//   npm run report:regenerate     (same, plus opens the report — for local use)
//
// If the run crashes before Playwright can write a new report (e.g. the test webServer fails to
// boot, or .env.e2e is missing), the previous report is restored instead of being left
// half-overwritten or wiped — "existing report remains accessible when possible" — and nothing
// is (re-)published, so evidence/playwright/ keeps showing the last good run.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPORT_DIR = path.join(ROOT, 'playwright-report')

const rawArgs = process.argv.slice(2)
const shouldOpen = rawArgs.includes('--open')
const playwrightArgs = rawArgs.filter((a) => a !== '--open')

const backupDir = fs.mkdtempSync(path.join(os.tmpdir(), 'playwright-report-backup-'))
const hadPreviousReport = fs.existsSync(path.join(REPORT_DIR, 'index.html'))
if (hadPreviousReport) fs.cpSync(REPORT_DIR, backupDir, { recursive: true })

// Forward any extra args (e.g. `npm run report:regenerate -- --grep products`) to Playwright.
const testResult = spawnSync('npx', ['playwright', 'test', ...playwrightArgs], {
  cwd: ROOT,
  stdio: 'inherit',
  shell: true,
})

const newReportExists = fs.existsSync(path.join(REPORT_DIR, 'index.html'))
let freshReport = newReportExists

if (!newReportExists && hadPreviousReport) {
  console.warn(
    '\nNo new report was written (the run likely crashed before Playwright could produce one). ' +
      'Restoring the previous report so it stays viewable.\n'
  )
  fs.rmSync(REPORT_DIR, { recursive: true, force: true })
  fs.mkdirSync(REPORT_DIR, { recursive: true })
  fs.cpSync(backupDir, REPORT_DIR, { recursive: true })
  freshReport = false // the restored copy was already published last time; nothing new to publish
}
fs.rmSync(backupDir, { recursive: true, force: true })

const reportAvailable = fs.existsSync(path.join(REPORT_DIR, 'index.html'))

if (freshReport) {
  // Publish regardless of pass/fail: a failing run's report is exactly what a reviewer needs.
  spawnSync('node', [path.join(ROOT, 'scripts', 'publish-report.mjs')], { cwd: ROOT, stdio: 'inherit', shell: true })
}

if (shouldOpen && reportAvailable) {
  spawnSync('node', [path.join(ROOT, 'scripts', 'open-report.mjs')], { cwd: ROOT, stdio: 'inherit', shell: true })
} else if (!reportAvailable) {
  console.error('\nNo report is available (none existed before, and none was generated).\n')
}

process.exit(testResult.status ?? 1)
