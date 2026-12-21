/**
 * ADMIN PATH: permanently delete one shop and all of its data.
 *
 *   pnpm --filter api admin:purge-shop <shopId> --yes
 *
 * Uses DATABASE_URL. Ledger rows are append-only; this is the only supported way to remove
 * them. It does not disable any trigger: the shop delete runs in a transaction that sets
 * voice_ledger.allow_shop_purge, which the trigger accepts only for cascaded deletes.
 */
import { existsSync } from 'node:fs';

if (existsSync('.env')) process.loadEnvFile('.env');

const [shopId, confirm] = process.argv.slice(2);
if (!shopId || confirm !== '--yes') {
  console.error('Usage: pnpm --filter api admin:purge-shop <shopId> --yes');
  process.exit(1);
}

const { shopService } = await import('../src/services/shop.service.js');
const { disconnectPrisma } = await import('../src/db/prisma.js');

try {
  const deleted = await shopService.purge(shopId);
  console.log(deleted ? `Shop ${shopId} and all its data were deleted.` : `No shop ${shopId}.`);
} finally {
  await disconnectPrisma();
}
