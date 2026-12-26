// tran-chung-lenh-db.test.ts — HT87 E5 và E7(b), chạy LỆNH thật của đọc gộp trên DB của lượt, nhà cung cấp là máy chủ giả.
// E5: sáu nguyên nhân không xét được trần, mỗi nguyên nhân một lượt ba bài → 0 yêu cầu, thoát 7, một dòng lỗi, 0 dòng ai_calls; sửa lành thì gửi.
// E7(b): bước đêm thật (pipeline/doc-gop-hang-ngay.sh) với tổng đặt sẵn sát trần → thoát 3 kèm số bài còn lại; ngày kế đọc đúng số bài ấy.
import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import pg from "pg";
import { FIELDS } from "../src/enrich/doc-gop-s03/o.js";
import { voiDotBien } from "./helpers/dot-bien.js";
import { moAnthropic, type MayAnthropic } from "./helpers/gateway-gia.js";
import { chuanBiTran } from "./helpers/tran-chung-db.js";

await chuanBiTran();
const AGENT = join(import.meta.dirname, "..");
const DB_LUOT = process.env.DATABASE_URL!;
const MODEL = "anthropic:claude-haiku-5-5";
const SNAP = "hanoi__zalo-agent__2001-03-02T000000087";
const NGAY = "2001-03-02";
const HOP_LE = JSON.stringify(Object.fromEntries(FIELDS.map((f) => [f, { v: null, cc: null, trich: "" }])));
const BAI = Array.from({ length: 5 }, (_, i) => `ht87-${process.pid}-${i}`);
const tam = mkdtempSync(join(tmpdir(), "ht87-lenh-"));
/** Thư mục nhà giả: tệp vai của máy nằm ở ~/.config/onehub/hai-may.env. */
const nha = (ten: string, vai: string | null) => {
  const d = join(tam, ten);
  mkdirSync(join(d, ".config/onehub"), { recursive: true });
  if (vai) writeFileSync(join(d, ".config/onehub/hai-may.env"), `VAI=${vai}\n`);
  return d;
};
let db: pg.Client;
let may: MayAnthropic;

before(async () => {
  db = new pg.Client({ connectionString: DB_LUOT });
  await db.connect();
  may = await moAnthropic({ text: HOP_LE, vao: 100, ra: 20 });
  await db.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'hanoi', 'zalo-agent', '{}'::jsonb) ON CONFLICT DO NOTHING", [SNAP]);
  for (const [i, p] of BAI.entries()) {
    await db.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, posted_at, text, captured_at) VALUES ($1, $2, 'Nhóm thử HT87', $3, $4, $3)",
      [p, SNAP, `${NGAY}T0${i + 1}:00:00+07:00`, `Bán căn số ${i} dấu ${p}. 2PN giá ${i + 3} tỷ`]);
  }
});
beforeEach(async () => { await db.query("DELETE FROM ai_spend"); may.datLai(); });
after(async () => {
  await db.query("DELETE FROM silver_labels WHERE post_id = ANY ($1)", [BAI]);
  await db.query("DELETE FROM stg_zalo_posts WHERE post_id = ANY ($1)", [BAI]);
  await db.query("DELETE FROM airbnb_snapshots WHERE snapshot_id = $1", [SNAP]);
  await db.query("DELETE FROM ai_spend");
  await db.end();
  await may.dong();
  rmSync(tam, { recursive: true, force: true });
});

const chay = (lenh: string, doiSo: string[], cwd: string, env: Record<string, string>) => new Promise<{ ma: number | null; ra: string; loi: string }>((xong) => {
  const p = spawn(lenh, doiSo, {
    cwd, stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, AI_SPEND_DATABASE_URL: "", ANTHROPIC_BASE_URL: may.url, ANTHROPIC_API_KEY: "khoa-gia", AI_GATEWAY_API_KEY: "", ...env },
  });
  let ra = "", loi = "";
  p.stdout.on("data", (d) => (ra += d));
  p.stderr.on("data", (d) => (loi += d));
  p.on("close", (ma) => xong({ ma, ra, loi }));
});
/** Một lượt đọc gộp, `--thu` để không ghi nhãn (vẫn gọi model và ghi sổ gọi). */
const luot = (env: Record<string, string>, bai = BAI.slice(0, 3), agentDir = AGENT) =>
  chay(process.execPath, ["--import", "tsx", "scripts/doc-gop-s03.ts", "chay", "--post", bai.join(","), "--tran-usd", "1", "--run-id", "ht87-e5", "--thu"], agentDir, env);
const soGoi = async () => Number((await db.query("SELECT count(*) AS n FROM ai_calls WHERE trace = 'ht87-e5'")).rows[0].n);

async function kiemDong(r: { ma: number | null; loi: string }, truoc: number, lyDo: string) {
  assert.equal(may.yeuCau.length, 0, `${may.yeuCau.length} yêu cầu, chờ 0`);
  assert.equal(r.ma, 7, r.loi);
  assert.deepEqual(r.loi.trim().split("\n").length, 1, r.loi);
  assert.ok(r.loi.startsWith("JOB FAIL [doc-gop-s03] tran-khong-doc-duoc: ") && r.loi.includes(`(${lyDo})`), r.loi);
  assert.equal(await soGoi(), truoc, "thêm dòng ai_calls cho lời chưa gửi");
}
/** Địa chỉ không phải nội bộ mà vẫn về máy đếm: 0.0.0.0 nối tới chính máy này. */
const ngoai = () => may.url.replace("127.0.0.1", "0.0.0.0");
const DB_CHET = "postgres://127.0.0.1:9";
const urlOneinvest = () => {
  const u = new URL("postgres://127.0.0.1");
  u.pathname = "/oneinvest";
  u.port = "1";
  return u.toString();
};
type Ca = { ten: string; lyDo: string; env: () => Record<string, string>; hong?: string; lanh?: string };
const CA: Ca[] = [
  { ten: "cổng DB chết", lyDo: "khong-noi-duoc-db", env: () => ({ AI_SPEND_DATABASE_URL: `${DB_CHET}/x` }) },
  { ten: "chưa có ai_spend", lyDo: "thieu-migration-183", env: () => ({}), hong: "ALTER TABLE ai_spend RENAME TO ai_spend_cat", lanh: "ALTER TABLE ai_spend_cat RENAME TO ai_spend" },
  { ten: "model không có giá", lyDo: "khong-co-gia", env: () => ({}), hong: `UPDATE ai_model_prices SET model = 'cat' WHERE model = '${MODEL}'`, lanh: `UPDATE ai_model_prices SET model = '${MODEL}' WHERE model = 'cat'` },
  { ten: "máy thu, DB tên khác", lyDo: "ngoai-may-thu", env: () => ({ ANTHROPIC_BASE_URL: ngoai(), HOME: nha("thu", "may-thu") }) },
  // Cổng chết: phép xét vai đứng trước, có hỏng thì cũng không chạm DB nào tên oneinvest.
  { ten: "DB oneinvest, máy phát triển", lyDo: "ngoai-may-thu", env: () => ({ ANTHROPIC_BASE_URL: ngoai(), HOME: nha("pt", "may-phat-trien"), AI_SPEND_DATABASE_URL: urlOneinvest() }) },
  { ten: "thiếu tệp vai", lyDo: "ngoai-may-thu", env: () => ({ ANTHROPIC_BASE_URL: ngoai(), HOME: nha("trong", null), AI_SPEND_DATABASE_URL: urlOneinvest() }) },
];
for (const ca of CA) {
  test(`E5 ${ca.ten}: 0 yêu cầu, thoát 7, một dòng lỗi`, async () => {
    const truoc = await soGoi();
    if (ca.hong) await db.query(ca.hong);
    try {
      await kiemDong(await luot(ca.env()), truoc, ca.lyDo);
    } finally {
      if (ca.lanh) await db.query(ca.lanh);
    }
    const r = await luot({}); // đối chứng: nguyên nhân đã sửa lành
    assert.equal(r.ma, 0, r.loi);
    assert.equal(may.yeuCau.length, 3);
    assert.equal(await soGoi(), truoc + 3);
  });
}
test("E5 chiều đỏ: nuốt lỗi DB rồi gọi tiếp thì phép đo đỏ", async () => {
  await voiDotBien([{
    tep: "agent/src/runtime/tran-chung.ts", cu: "const g = await giuCho(p);",
    moi: 'const g = await giuCho(p).catch(() => ({ id: "0", giuUsd: 0, gia: { vao: 0, ra: 0, nguong: null, vaoTren: null, raTren: null } }));',
  }], async (d) => {
    const truoc = await soGoi();
    const r = await luot({ AI_SPEND_DATABASE_URL: `${DB_CHET}/x` }, BAI.slice(0, 1), d);
    await assert.rejects(kiemDong(r, truoc, "khong-noi-duoc-db"), /1 yêu cầu, chờ 0/);
  });
});

test("E7(b) bước đêm chạm trần chung: thoát 3 kèm số bài còn lại, ngày kế đọc đúng số bài ấy, không bài nào hai lần", async () => {
  // Mỗi lời 200.000 token ra × 0,5 = 0,1 USD: đặt sẵn 19,85 thì hai bài đầu được đọc (19,95 rồi 20,05), bài thứ ba bị từ chối.
  may.macDinh = { text: HOP_LE, vao: 100, ra: 200_000 };
  await db.query("INSERT INTO ai_spend (luc, viec, nhom, model, trang_thai, giu_usd, chi_usd, cach_tinh, chot_luc) VALUES (now(), 'dat-san', 'doc_lan_mot', $1, 'chot', 19.85, 19.85, 'token', now())", [MODEL]);
  const dem = () => chay("bash", [join(AGENT, "../pipeline/doc-gop-hang-ngay.sh")], join(AGENT, ".."), {
    DOC_GOP_NODE: process.execPath, DOC_GOP_SONG_SONG: "1", DOC_GOP_BAY_GIO: "2001-03-03T03:00:00+07:00",
  });
  const mot = await dem();
  assert.equal(mot.ma, 3, mot.loi);
  assert.match(mot.loi, /CHAM TRAN DOC GOP HANG NGAY: hết trần chung ngày: đã chi 20\.0\d+ \/ 20 USD.*con lai 3 loi goi/);
  assert.equal(may.yeuCau.length, 2);
  const bai = (tu: number) => may.yeuCau.slice(tu).map((y) => BAI.findIndex((p) => y.thanChu.includes(p)));
  const truoc = bai(0);
  await db.query("UPDATE ai_spend SET luc = luc - interval '1 day'");
  const hai = await dem();
  assert.equal(hai.ma, 0, hai.loi);
  assert.equal(may.yeuCau.length, 5);
  assert.deepEqual([...truoc, ...bai(2)].sort(), [0, 1, 2, 3, 4]);
});
