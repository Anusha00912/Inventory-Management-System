// Starts (or reuses) a persistent local Postgres for development, using the embedded-postgres
// package already in devDependencies — no external account or manual Postgres install needed.
// Data lives in ./data/local-postgres (already covered by .gitignore's `data/` rule) and survives
// restarts. Writes/updates .env with DATABASE_URL pointing at it.
//   node scripts/start-local-db.mjs
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DB_DIR = path.join(ROOT, 'data', 'local-postgres')
const ENV_FILE = path.join(ROOT, '.env')
const PORT = 55432
const DB_NAME = 'inventory'
const USER = 'inventory'
const PASSWORD = 'inventory'

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres')
  fs.mkdirSync(DB_DIR, { recursive: true })

  const pg = new EmbeddedPostgres({
    databaseDir: DB_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: true, // keep data across restarts, unlike the throwaway test/perf instances
    autoRehydrateSymlinks: true,
    onLog: () => {},
    onError: () => {},
  })

  const alreadyInitialised = fs.existsSync(path.join(DB_DIR, 'PG_VERSION'))
  if (!alreadyInitialised) {
    console.log(`Initialising local Postgres in ${DB_DIR} ...`)
    await pg.initialise()
  }
  await pg.start()

  const databaseUrl = `postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DB_NAME}`
  try {
    await pg.createDatabase(DB_NAME)
  } catch {
    // already exists on subsequent runs — fine
  }

  const line = `DATABASE_URL=${databaseUrl}\n`
  if (fs.existsSync(ENV_FILE)) {
    const current = fs.readFileSync(ENV_FILE, 'utf8')
    if (/^DATABASE_URL=/m.test(current)) {
      fs.writeFileSync(ENV_FILE, current.replace(/^DATABASE_URL=.*$/m, line.trim()))
    } else {
      fs.writeFileSync(ENV_FILE, current.replace(/\n?$/, '\n') + line)
    }
  } else {
    fs.writeFileSync(ENV_FILE, line)
  }

  console.log(`Local Postgres running on port ${PORT}, database "${DB_NAME}".`)
  console.log(`.env updated with DATABASE_URL.`)
  console.log('This Postgres keeps running in the background (started via pg_ctl) after this script exits.')
  console.log('To stop it later: node scripts/stop-local-db.mjs')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
