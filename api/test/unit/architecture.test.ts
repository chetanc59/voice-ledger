import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Enforces the data-access rules from the README by reading the source:
 *  1. No Prisma or raw SQL outside src/repositories (and the client factory in src/db).
 *  2. Every method of a tenant repository takes `shopId` as its first parameter.
 * ESLint (no-restricted-imports) enforces rule 1 at edit time as well.
 */
const src = path.resolve(import.meta.dirname, '../../src');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return name === 'generated' ? [] : files(full);
    return full.endsWith('.ts') ? [full] : [];
  });
}

const rel = (file: string) => path.relative(src, file).replaceAll('\\', '/');
const allowedDataAccess = (file: string) => /^(repositories|db)\//.test(rel(file));

describe('architecture', () => {
  it('no Prisma client or raw SQL outside src/repositories', () => {
    const offenders = files(src)
      .filter((file) => !allowedDataAccess(file))
      .filter((file) => {
        const code = readFileSync(file, 'utf8');
        return (
          /\$(queryRaw|executeRaw|queryRawUnsafe|executeRawUnsafe|transaction)\b/.test(code) ||
          /\bgetPrisma\b|\bPrismaClient\b/.test(code) ||
          /from ['"][^'"]*db\/prisma(\.js)?['"]/.test(code) ||
          /from ['"]@prisma\/client|from ['"]pg['"]/.test(code) ||
          /\b(SELECT|INSERT INTO|UPDATE|DELETE FROM)\b[\s\S]{0,40}\b(FROM|SET|VALUES|WHERE)\b/.test(
            code,
          )
        );
      })
      .map(rel);
    expect(offenders).toEqual([]);
  });

  const TENANT_REPOSITORIES = [
    'party.repository.ts',
    'entry.repository.ts',
    'summary.repository.ts',
  ];

  it.each(TENANT_REPOSITORIES)('%s: every method takes shopId first', (name) => {
    const code = readFileSync(path.join(src, 'repositories', name), 'utf8');
    const body = code.slice(code.indexOf('Repository = {'));
    const methods = [...body.matchAll(/^ {2}(?:async )?(\w+)\(([^)]*)/gm)].map(
      ([, method, params]) => ({
        method,
        firstParam: params?.split(',')[0]?.trim().split(':')[0]?.trim(),
      }),
    );
    expect(methods.length).toBeGreaterThan(0);
    for (const { method, firstParam } of methods) {
      expect({ method, firstParam }).toEqual({ method, firstParam: 'shopId' });
    }
  });

  it('every tenant query in those repositories filters by shop_id or shopId', () => {
    for (const name of TENANT_REPOSITORIES) {
      const code = readFileSync(path.join(src, 'repositories', name), 'utf8');
      const queries = [...code.matchAll(/\$queryRaw[^`]*`([\s\S]*?)`;/g)].map((m) => m[1] ?? '');
      const prismaCalls = [...code.matchAll(/db\.\w+\.(\w+)\(\{([\s\S]*?)\}\)/g)].map(
        (m) => m[2] ?? '',
      );
      for (const query of [...queries, ...prismaCalls]) {
        expect(query, `${name}: ${query.slice(0, 80)}`).toMatch(
          /shop_id|shopId|partiesWithBalances\(shopId/,
        );
      }
    }
  });
});
