// Stops the local Postgres started by scripts/start-local-db.mjs. Data in ./data/local-postgres
// is left intact (persistent: true) so a later `node scripts/start-local-db.mjs` picks up where
// you left off.
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DB_DIR = path.join(ROOT, 'data', 'local-postgres')

async function main() {
  const { default: EmbeddedPostgres } = await import('embedded-postgres')
  const pg = new EmbeddedPostgres({
    databaseDir: DB_DIR,
    user: 'inventory',
    password: 'inventory',
    port: 55432,
    persistent: true,
    onLog: () => {},
    onError: () => {},
  })
  await pg.stop()
  console.log('Local Postgres stopped. Data preserved in ./data/local-postgres.')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
