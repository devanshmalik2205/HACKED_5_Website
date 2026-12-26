import { initDatabase, sql } from './db.js';

initDatabase()
  .then(async () => {
    const [s, t, c] = await Promise.all([
      sql`SELECT COUNT(*)::int AS count FROM sponsors`,
      sql`SELECT COUNT(*)::int AS count FROM core_team`,
      sql`SELECT COUNT(*)::int AS count FROM contacts`,
    ]);
    console.log(
      `Neon schema ready -> sponsors: ${s[0].count}, core_team: ${t[0].count}, contacts: ${c[0].count}`
    );
  })
  .catch((err) => {
    console.error('Database init failed:', err);
    process.exit(1);
  });
