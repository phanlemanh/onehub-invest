// mat-dung-anh.mjs — BT11 E5: chạy lượt dựng ảnh THẬT của cây BT11_CAY (cwd = <cây>/pipeline) với model giả, thùng giả, trong giao
// dịch rồi lùi. In KQ {tin: [mã tin được dựng], tu_choi: lời từ chối khi gọi tên nguồn BT11_NGUON_LA}.
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
const CAY = process.env.BT11_CAY;
const pg = createRequire(path.join(CAY, "pipeline/package.json"))("pg");
const { dungAnhCongKhai } = await import(pathToFileURL(path.join(CAY, "pipeline/anh-cong-khai.mjs")).href);
const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
await c.connect();
const thung = [];
const chung = { goc: process.env.BT11_KHO, model: "haiku", runId: "bt11", dich: { loai: "gia", day: async (k) => { thung.push(k); } },
  goiModel: async () => ({ giay_to: false, lo_nguon: false, quote: "phòng" }) };
await c.query("BEGIN");
const truoc = new Set((await c.query("SELECT media_key FROM media_public")).rows.map((r) => r.media_key));
await dungAnhCongKhai(c, chung);
const tin = (await c.query("SELECT media_key, resource_record_key AS id FROM media_public ORDER BY 2")).rows.filter((r) => !truoc.has(r.media_key)).map((r) => r.id);
await c.query("ROLLBACK");
await c.query("BEGIN");
let tuChoi = null;
try { await dungAnhCongKhai(c, { ...chung, nguon: [process.env.BT11_NGUON_LA] }); } catch (e) { tuChoi = e.message; }
await c.query("ROLLBACK");
await c.end();
process.stdout.write(`KQ ${JSON.stringify({ tin, thung: thung.length, tu_choi: tuChoi })}\n`);
