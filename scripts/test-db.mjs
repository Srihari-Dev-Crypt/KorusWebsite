import { readdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const target = new URL(process.env.TEST_LOCAL_DATABASE_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres')
if (!['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)) {
  throw new Error('Database assertions require a disposable local Supabase database.')
}
const directory = new URL('../supabase/tests/', import.meta.url)
for (const name of readdirSync(directory).filter(name => name.endsWith('.sql')).sort()) {
  const run = spawnSync('psql', ['-X', '-v', 'ON_ERROR_STOP=1', '-f', fileURLToPath(new URL(name, directory))], {
    stdio: 'inherit',
    env: {...process.env,PGHOST:target.hostname,PGPORT:target.port,PGDATABASE:target.pathname.slice(1),PGUSER:decodeURIComponent(target.username),PGPASSWORD:decodeURIComponent(target.password)}
  })
  if (run.error) throw run.error
  if (run.status !== 0) process.exit(run.status ?? 1)
}
