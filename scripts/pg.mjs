// Démarre un cluster PostgreSQL rootless embarqué (aucun Docker / droit root requis).
// Les données sont persistées dans prisma/.pgdata. Laisser ce process tourner
// pendant le développement (npm run db) — le serveur s'arrête quand il se termine.
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import path from 'node:path';

const DB_DIR = path.resolve('prisma/.pgdata');
const PORT = Number(process.env.PGPORT ?? 5433);
const DB_NAME = process.env.PGDATABASE ?? 'epargne';

const pg = new EmbeddedPostgres({
  databaseDir: DB_DIR,
  user: 'postgres',
  password: 'postgres',
  port: PORT,
  persistent: true,
  // locale « C » : évite les erreurs de locale sur des systèmes mal configurés.
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  onError: (e) => console.error('[pg]', e),
});

const firstRun = !existsSync(path.join(DB_DIR, 'PG_VERSION'));
if (firstRun) {
  console.log('[pg] Initialisation du cluster PostgreSQL…');
  await pg.initialise();
}

await pg.start();
console.log(`[pg] PostgreSQL démarré sur le port ${PORT}`);

try {
  await pg.createDatabase(DB_NAME);
  console.log(`[pg] Base « ${DB_NAME} » créée.`);
} catch {
  console.log(`[pg] Base « ${DB_NAME} » déjà présente.`);
}

console.log('[pg] READY');

const shutdown = async () => {
  console.log('\n[pg] Arrêt du cluster…');
  try { await pg.stop(); } catch {}
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

// Garder le process (donc le serveur) en vie.
setInterval(() => {}, 1 << 30);
