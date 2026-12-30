// Aplica db/*.sql em ordem, uma unica vez cada. SEED_DEMO=1 cria pessoas ficticias, so em testes locais.
import { readdir, readFile } from "node:fs/promises";
import pg from "pg";

// Previas de PR nunca alteram o banco real.
if (process.env.VERCEL_ENV === "preview") { console.log("previa: migracoes ignoradas"); process.exit(0); }
const url = process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL");
// A trava de migracao exige conexao direta: o endereco "-pooler" do Neon troca de sessao entre comandos.
const db = new pg.Client({ connectionString: url.replace("-pooler.", ".") });
await db.connect();
try {
  await db.query("select pg_advisory_lock(814072)");
  await db.query("create schema if not exists elibau_meta");
  await db.query("create table if not exists elibau_meta.migrations (name text primary key, at timestamptz not null default now())");
  const done = new Set((await db.query("select name from elibau_meta.migrations")).rows.map((r) => r.name));
  const dir = new URL("../db/", import.meta.url);
  for (const name of (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort()) {
    if (done.has(name)) continue;
    const exists = (await db.query("select to_regclass('escola.modules') is not null as ok")).rows[0].ok;
    await db.query("begin");
    try {
      if (!(name.startsWith("001_") && exists)) await db.query(await readFile(new URL(name, dir), "utf8"));
      await db.query("insert into elibau_meta.migrations(name) values ($1)", [name]);
      await db.query("commit");
      console.log("migracao aplicada:", name);
    } catch (e) {
      await db.query("rollback");
      throw e;
    }
  }
  if (process.env.SEED_DEMO === "1" && !process.env.VERCEL) {
    const { seedDemo } = await import("./seed-demo.mjs");
    await seedDemo(db);
  }
} finally {
  await db.end();
}
