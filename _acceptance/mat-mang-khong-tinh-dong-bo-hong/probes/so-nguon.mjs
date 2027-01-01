// so-nguon.mjs — HT115: đọc sổ tên nguồn của DB trên máy, chỉ đọc, cho pham-vi.mjs và tai-lieu.mjs. Không bao giờ in tên nào. Không đọc được, hay sổ rỗng: ném lỗi.
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const { findSourceNames } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/mask-source-names.mjs")).href);

export async function docSoNguon() {
  const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
  const { docSourceNameEntries } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/source-name-entries.mjs")).href);
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest", options: "-c default_transaction_read_only=on", connectionTimeoutMillis: 5000 });
  try {
    await c.connect();
    const so = await docSourceNameEntries(c);
    if (!so.length) throw new Error("sổ nguồn rỗng");
    return so;
  } catch (e) {
    throw new Error(`không đọc được sổ nguồn (${e.code ?? e.message})`);
  } finally {
    await c.end().catch(() => {});
  }
}
