import "server-only";
import pg from "pg";

pg.types.setTypeParser(1700, Number);
pg.types.setTypeParser(20, Number);
pg.types.setTypeParser(1082, (v) => v);

const g = globalThis as unknown as { __pool?: pg.Pool };
export const pool = (g.__pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 5, idleTimeoutMillis: 10_000 }));

export type Db = Pick<pg.PoolClient, "query">;

export async function q<T = Record<string, unknown>>(sql: string, params: unknown[] = [], db: Db = pool): Promise<T[]> {
  return (await db.query(sql, params)).rows as T[];
}
export async function one<T = Record<string, unknown>>(sql: string, params: unknown[] = [], db: Db = pool): Promise<T | null> {
  return (await q<T>(sql, params, db))[0] ?? null;
}
/** Transacao com o autor registrado: os gatilhos de auditoria leem app.user_id. */
export async function tx<T>(actor: string | null, fn: (db: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query("begin");
    await c.query("select set_config('app.user_id', $1, true)", [actor ?? ""]);
    const r = await fn(c);
    await c.query("commit");
    return r;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
export async function notify(db: Db, users: string[], title: string, body: string | null, href: string | null) {
  if (users.length) await db.query("insert into escola.notifications(user_id,title,body,href) select unnest($1::uuid[]),$2,$3,$4", [users, title, body, href]);
}
