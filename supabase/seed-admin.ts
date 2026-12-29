/**
 * Safe admin account seeder for Supabase PostgreSQL.
 * Reads ADMIN_USERNAME and ADMIN_PASSWORD from environment variables (never hardcoded).
 *
 * Usage:
 *   ADMIN_USERNAME=shahzaib ADMIN_PASSWORD=shahzaib \
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   npx tsx supabase/seed-admin.ts
 */
import crypto from 'node:crypto';

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

async function main() {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!username || !password) {
    throw new Error('Set ADMIN_USERNAME and ADMIN_PASSWORD environment variables before seeding.');
  }

  const passwordHash = hashPassword(password);

  if (!supabaseUrl || !serviceRoleKey) {
    console.log(
      JSON.stringify(
        {
          username,
          password_hash: passwordHash,
          note: 'Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to upsert directly via REST.',
        },
        null,
        2,
      ),
    );
    return;
  }

  const response = await fetch(`${supabaseUrl}/rest/v1/admin_users?on_conflict=username`, {
    method: 'POST',
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates',
    },
    body: JSON.stringify({
      username,
      password_hash: passwordHash,
      role: 'super_admin',
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Supabase upsert failed (${response.status}): ${text}`);
  }

  console.log(`Seeded admin user "${username}" with scrypt hash.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
