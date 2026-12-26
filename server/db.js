import 'dotenv/config';
import { neon } from '@neondatabase/serverless';
import { DEFAULT_SPONSORS } from '../src/lib/sponsorsStore.js';
import { DEFAULT_TEAM } from '../src/lib/teamStore.js';
import { DEFAULT_CONTACTS_DATA } from '../src/lib/contactsStore.js';

if (!process.env.DATABASE_URL) {
  console.warn('[db] DATABASE_URL is not set. Add it to .env or Render environment variables.');
}

export const sql = neon(process.env.DATABASE_URL || '');

export async function initDatabase() {
  await sql`
    CREATE TABLE IF NOT EXISTS sponsors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      logo_url TEXT NOT NULL DEFAULT '',
      logo_alt TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      links JSONB NOT NULL DEFAULT '[]'::jsonb,
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_sponsors_sort_order ON sponsors (sort_order)`;

  await sql`
    CREATE TABLE IF NOT EXISTS core_team (
      id TEXT PRIMARY KEY,
      department TEXT NOT NULL,
      role TEXT NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT '',
      photo TEXT NOT NULL DEFAULT '',
      initials TEXT NOT NULL DEFAULT 'TM',
      accent_key TEXT NOT NULL DEFAULT 'cyan',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_core_team_sort_order ON core_team (sort_order)`;

  await sql`
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      accent_key TEXT NOT NULL DEFAULT 'cyan',
      sort_order INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_contacts_sort_order ON contacts (sort_order)`;

  await sql`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  // Seed sponsors if empty
  const sponsorCount = await sql`SELECT COUNT(*)::int AS count FROM sponsors`;
  if (sponsorCount[0].count === 0) {
    for (let i = 0; i < DEFAULT_SPONSORS.length; i++) {
      const s = DEFAULT_SPONSORS[i];
      await sql`
        INSERT INTO sponsors (id, name, role, logo_url, logo_alt, description, links, sort_order)
        VALUES (${s.id}, ${s.name}, ${s.role}, ${s.logoUrl || ''}, ${s.logoAlt || ''}, ${s.description || ''}, ${JSON.stringify(s.links || [])}::jsonb, ${i})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  // Seed core_team if empty
  const teamCount = await sql`SELECT COUNT(*)::int AS count FROM core_team`;
  if (teamCount[0].count === 0) {
    for (let i = 0; i < DEFAULT_TEAM.length; i++) {
      const m = DEFAULT_TEAM[i];
      await sql`
        INSERT INTO core_team (id, department, role, name, email, photo, initials, accent_key, sort_order)
        VALUES (${m.id}, ${m.department || m.role}, ${m.role || m.department}, ${m.name}, ${m.email || ''}, ${m.photo || ''}, ${m.initials || 'TM'}, ${m.accentKey || 'cyan'}, ${i})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  // Seed contacts if empty
  const contactCount = await sql`SELECT COUNT(*)::int AS count FROM contacts`;
  if (contactCount[0].count === 0) {
    for (let i = 0; i < DEFAULT_CONTACTS_DATA.contacts.length; i++) {
      const c = DEFAULT_CONTACTS_DATA.contacts[i];
      await sql`
        INSERT INTO contacts (id, name, role, phone, email, accent_key, sort_order)
        VALUES (${c.id}, ${c.name}, ${c.role}, ${c.phone || ''}, ${c.email || ''}, ${c.accentKey || 'cyan'}, ${i})
        ON CONFLICT (id) DO NOTHING
      `;
    }
  }

  // Seed contacts_heading if missing
  await sql`
    INSERT INTO site_settings (key, value)
    VALUES ('contacts_heading', ${DEFAULT_CONTACTS_DATA.heading})
    ON CONFLICT (key) DO NOTHING
  `;
}
