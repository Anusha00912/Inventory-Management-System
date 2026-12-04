// Opens the latest Playwright HTML report (./playwright-report), with a helpful message
// instead of a cryptic CLI error if none has been generated yet.
//   npm run report
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const REPORT_DIR = path.join(ROOT, 'playwright-report')
const INDEX = path.join(REPORT_DIR, 'index.html')

if (!fs.existsSync(INDEX)) {
  console.error(
    '\nNo Playwright report found yet (playwright-report/ is gitignored, so a fresh clone ' +
      "won't have one until tests run locally).\n\n" +
      'Generate one first:\n' +
      '  npm run test:e2e              # runs the e2e suite, writes playwright-report/\n' +
      '  npm run report                # then view it\n\n' +
      'Or in one step:\n' +
      '  npm run test:e2e && npm run report\n'
  )
  process.exit(1)
}

const result = spawnSync('npx', ['playwright', 'show-report', REPORT_DIR], {
  cwd: ROOT,
  stdio: 'inherit',
  shell: true,
})
process.exit(result.status ?? 0)
