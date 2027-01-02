// so-nguon.mjs — HT115: đọc sổ tên nguồn của DB trên máy, chỉ đọc, cho pham-vi.mjs và tai-lieu.mjs. Không bao giờ in tên nào. Không đọc được, hay sổ rỗng: ném lỗi.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const { findSourceNames, fold } = await import(pathToFileURL(path.join(GOC, "pipeline/lib/mask-source-names.mjs")).href);
/** Chữ khớp tên trong AGENTS.md của kho công khai: đã có sẵn ở đó thì không phải tên mới lộ. */
const agents = readFileSync(path.join(GOC, "AGENTS.md"), "utf8");
const chuKhop = (chu, so) => findSourceNames(chu, so).map((h) => fold(chu.slice(h.start, h.end)));
/** Số chỗ trong `chu` khớp một tên của `so` mà đúng chữ ấy chưa có trong AGENTS.md. */
export const soTenLa = (chu, so) => { const quen = new Set(chuKhop(agents, so)); return chuKhop(chu, so).filter((t) => !quen.has(t)).length; };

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
