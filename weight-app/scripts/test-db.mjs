import { PrismaClient } from "@prisma/client";

const password = "nonP2sor%21";
const ref = "ypklbreroxbwnjarjodg";
const host = "aws-1-ap-northeast-1.pooler.supabase.com";

const variants = [
  ["pooler6543-ref", `postgresql://postgres.${ref}:${password}@${host}:6543/postgres?pgbouncer=true&sslmode=require`],
  ["pooler6543-postgres", `postgresql://postgres:${password}@${host}:6543/postgres?pgbouncer=true&sslmode=require`],
  ["session5432-ref", `postgresql://postgres.${ref}:${password}@${host}:5432/postgres?sslmode=require`],
  ["session5432-postgres", `postgresql://postgres:${password}@${host}:5432/postgres?sslmode=require`],
  ["session5432-ref-rawpass", `postgresql://postgres.${ref}:nonP2sor!@${host}:5432/postgres?sslmode=require`],
];

for (const [label, url] of variants) {
  const prisma = new PrismaClient({ datasources: { db: { url } } });
  try {
    await prisma.$queryRaw`SELECT 1 as ok`;
    console.log(`${label}: OK`);
  } catch (err) {
    const msg = err.message?.replace(/\s+/g, " ").slice(0, 140);
    console.log(`${label}: FAIL — ${msg}`);
  } finally {
    await prisma.$disconnect();
  }
}
