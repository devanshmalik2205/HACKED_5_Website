import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import cors from 'cors';
import { initDatabase, sql } from './db.js';
import { TEAM_ACCENT_THEMES, computeInitials, buildPhoneHref } from '../src/lib/teamStore.js';
import { CONTACT_ACCENTS, DEFAULT_CONTACTS_DATA } from '../src/lib/contactsStore.js';

const PORT = Number(process.env.PORT || 4000);
const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || 'HACKED@5.0@BMU_Uni';

const app = express();
app.use(cors({ origin: true }));
app.use(express.json({ limit: '1mb' }));

function verifyPasscode(candidate) {
  if (typeof candidate !== 'string' || !candidate) return false;
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(ADMIN_PASSCODE, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function requireAdmin(req, res, next) {
  const token = req.get('x-admin-passcode') || '';
  if (!verifyPasscode(token)) {
    return res.status(401).json({ error: 'Unauthorized: invalid admin passcode' });
  }
  return next();
}

function mapSponsorRow(row) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    logoUrl: row.logo_url || '',
    logoAlt: row.logo_alt || row.name,
    description: row.description || '',
    links: Array.isArray(row.links) ? row.links : [],
  };
}

function mapTeamRow(row) {
  const accentKey = TEAM_ACCENT_THEMES[row.accent_key] ? row.accent_key : 'cyan';
  const theme = TEAM_ACCENT_THEMES[accentKey];
  return {
    id: row.id,
    department: row.department,
    role: row.role || row.department,
    name: row.name,
    email: row.email || '',
    photo: row.photo || '',
    initials: row.initials || computeInitials(row.name),
    accentKey,
    ...theme,
  };
}

function mapContactRow(row) {
  const accentKey = CONTACT_ACCENTS[row.accent_key] ? row.accent_key : 'cyan';
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    phone: row.phone || '',
    phoneHref: buildPhoneHref(row.phone || ''),
    email: row.email || '',
    accentKey,
    accent: CONTACT_ACCENTS[accentKey].className,
  };
}

app.get('/api/health', async (_req, res) => {
  try {
    await sql`SELECT 1`;
    res.json({ ok: true, database: 'neon' });
  } catch (err) {
    res.status(500).json({ ok: false, error: err?.message || 'Database connection failed' });
  }
});

app.post('/api/admin/verify', (req, res) => {
  const passcode = req.body?.passcode || req.get('x-admin-passcode') || '';
  if (!verifyPasscode(passcode)) {
    return res.status(401).json({ ok: false, error: 'Invalid admin passcode' });
  }
  return res.json({ ok: true });
});

app.get('/api/content', async (_req, res) => {
  try {
    const [sponsorsRows, teamRows, contactsRows, headingRows] = await Promise.all([
      sql`SELECT * FROM sponsors ORDER BY sort_order ASC, id ASC`,
      sql`SELECT * FROM core_team ORDER BY sort_order ASC, id ASC`,
      sql`SELECT * FROM contacts ORDER BY sort_order ASC, id ASC`,
      sql`SELECT value FROM site_settings WHERE key = 'contacts_heading'`,
    ]);

    res.json({
      sponsors: sponsorsRows.map(mapSponsorRow),
      team: teamRows.map(mapTeamRow),
      contactsData: {
        heading: headingRows[0]?.value || DEFAULT_CONTACTS_DATA.heading,
        contacts: contactsRows.map(mapContactRow),
      },
    });
  } catch (err) {
    console.error('[GET /api/content]', err);
    res.status(500).json({ error: 'Failed to load website content' });
  }
});

app.put('/api/admin/sponsors', requireAdmin, async (req, res) => {
  const list = req.body?.sponsors;
  if (!Array.isArray(list)) {
    return res.status(400).json({ error: 'Expected sponsors array' });
  }

  try {
    await sql.transaction((tx) => [
      tx`DELETE FROM sponsors`,
      ...list.map((s, i) =>
        tx`
          INSERT INTO sponsors (id, name, role, logo_url, logo_alt, description, links, sort_order, updated_at)
          VALUES (
            ${String(s.id || `sponsor-${Date.now().toString(36)}-${i}`)},
            ${String(s.name || '').trim()},
            ${String(s.role || '').trim()},
            ${String(s.logoUrl || '')},
            ${String(s.logoAlt || s.name || '')},
            ${String(s.description || '')},
            ${JSON.stringify(Array.isArray(s.links) ? s.links : [])}::jsonb,
            ${i},
            NOW()
          )
        `
      ),
    ]);

    const saved = await sql`SELECT * FROM sponsors ORDER BY sort_order ASC, id ASC`;
    res.json({ sponsors: saved.map(mapSponsorRow) });
  } catch (err) {
    console.error('[PUT /api/admin/sponsors]', err);
    res.status(500).json({ error: 'Failed to save sponsors' });
  }
});

app.put('/api/admin/team', requireAdmin, async (req, res) => {
  const list = req.body?.team;
  if (!Array.isArray(list)) {
    return res.status(400).json({ error: 'Expected team array' });
  }

  try {
    await sql.transaction((tx) => [
      tx`DELETE FROM core_team`,
      ...list.map((m, i) => {
        const name = String(m.name || '').trim();
        const dept = String(m.department || m.role || 'Core Team').trim();
        return tx`
          INSERT INTO core_team (id, department, role, name, email, photo, initials, accent_key, sort_order, updated_at)
          VALUES (
            ${String(m.id || `member-${Date.now().toString(36)}-${i}`)},
            ${dept},
            ${dept},
            ${name},
            ${String(m.email || '').trim()},
            ${String(m.photo || '').trim()},
            ${String(m.initials || computeInitials(name))},
            ${TEAM_ACCENT_THEMES[m.accentKey] ? m.accentKey : 'cyan'},
            ${i},
            NOW()
          )
        `;
      }),
    ]);

    const saved = await sql`SELECT * FROM core_team ORDER BY sort_order ASC, id ASC`;
    res.json({ team: saved.map(mapTeamRow) });
  } catch (err) {
    console.error('[PUT /api/admin/team]', err);
    res.status(500).json({ error: 'Failed to save core team' });
  }
});

app.put('/api/admin/contacts', requireAdmin, async (req, res) => {
  const heading = String(req.body?.heading || DEFAULT_CONTACTS_DATA.heading).trim();
  const list = req.body?.contacts;
  if (!Array.isArray(list)) {
    return res.status(400).json({ error: 'Expected contacts array' });
  }

  try {
    await sql.transaction((tx) => [
      tx`
        INSERT INTO site_settings (key, value, updated_at)
        VALUES ('contacts_heading', ${heading}, NOW())
        ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()
      `,
      tx`DELETE FROM contacts`,
      ...list.map((c, i) =>
        tx`
          INSERT INTO contacts (id, name, role, phone, email, accent_key, sort_order, updated_at)
          VALUES (
            ${String(c.id || `contact-${Date.now().toString(36)}-${i}`)},
            ${String(c.name || '').trim()},
            ${String(c.role || '').trim()},
            ${String(c.phone || '').trim()},
            ${String(c.email || '').trim()},
            ${CONTACT_ACCENTS[c.accentKey] ? c.accentKey : 'cyan'},
            ${i},
            NOW()
          )
        `
      ),
    ]);

    const saved = await sql`SELECT * FROM contacts ORDER BY sort_order ASC, id ASC`;
    res.json({
      contactsData: {
        heading,
        contacts: saved.map(mapContactRow),
      },
    });
  } catch (err) {
    console.error('[PUT /api/admin/contacts]', err);
    res.status(500).json({ error: 'Failed to save contacts' });
  }
});

initDatabase()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`[hacked5-api] Listening on port ${PORT} (Neon Postgres ready)`);
    });
  })
  .catch((err) => {
    console.error('[hacked5-api] Failed to initialize Neon database:', err);
    process.exit(1);
  });
