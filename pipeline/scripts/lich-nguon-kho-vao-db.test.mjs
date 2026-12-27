// lich-nguon-kho-vao-db.test.mjs — ZC37 lich-thu-ngoai-kho-vao-kho-va-so: chạy tệp bọc THẬT của S06 thu số, S09, S10 với bộ thu giả, bộ nạp
// THẬT, rồi nạp đúng dòng tệp bọc in ra vào sổ. Đo hai điều bộ thử dùng bộ nạp giả không thấy: bản mới có vào DB không, và trạng thái lượt
// trong sổ có khớp mã thoát không. Mỗi ca một schema riêng; không mạng, không trình duyệt.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";

import pg from "pg";

import { chotDbThu } from "../lib/db-thu-chot.mjs";
import { MUC } from "../so-luot-chay/job-theo-lich.mjs";
import { napJob } from "../so-luot-chay/nap.mjs";

const DB_URL = chotDbThu({ ten: "lich-nguon-kho-vao-db.test", khiThieu: "bo-qua" });
const GOC = path.resolve(import.meta.dirname, "../..");
const doc = (tep) => readFileSync(path.join(GOC, tep), "utf8");
const BA_TIENG = 3 * 3600e3;
let stt = 0;
const don = [];
after(async () => { for (const f of don) await f(); });

/** Bảng thật của migration trong schema riêng; search_path chỉ có schema ấy nên tệp bọc không chạm bảng chung. */
async function dungDb() {
  const schema = `lnk_${process.pid}_${++stt}`;
  const url = `${DB_URL}${DB_URL.includes("?") ? "&" : "?"}options=-c%20search_path%3D${schema}`;
  const db = new pg.Client({ connectionString: url });
  await db.connect();
  don.push(async () => { await db.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`); await db.end(); });
  await db.query(`CREATE SCHEMA ${schema}`);
  for (const b of ["airbnb_snapshots", "stg_s09_danh_ba", "stg_s10_stock"]) await db.query(`CREATE TABLE ${b} (LIKE public.${b} INCLUDING ALL)`);
  for (const m of ["178_so_luot_chay", "182_so_luot_chay_theo_lich"]) await db.query(doc(`db/migrations/${m}.sql`));
  return { db, url };
}

const o = (s) => `<td class="text-left"> ${s} </td>`;
// Một dòng khuôn 177 (29 ô), chữ bịa; cùng khuôn với s10-bang-hang.test.mjs.
const HTML_S10 = `<tr class="p_row"> <td class="text-center"><a data-url="/index.php?act=load_stock_popover&stock_id=71&stock_type=177">A-01</a></td> ${o("Khu Gia")} ${o("Dãy A")} ${o("Liền kề")}
  ${o("100 m")} ${o("333.3 m")} ${o("Thô")} ${o("ĐB")} <td> </td> <!-- <td> 15561000000 tỷ </td> --> <td> </td> <td> </td> <td> </td> ${o("6/10/2026")} ${"<td> </td> ".repeat(15)}</tr>`;
// Khuôn đúng như lượt theo lịch ra: S09 v16 kind quy-can (bộ nạp bỏ khoá tầng A, ném khi gặp khoá chưa xếp), S10 v4.
const CAN_S09 = { id: "gia-can-1", property_code: "A-01", min_selling_price: 1500000000, block_name: "Khu Gia", floor_number: "12", project_name: "Dự án Gia", galleries: ["gia"] };
const quyCan = (can, vo = { code: 200, meta: { total: 1 } }) => [{ source: "s09-danh-ba", sourceId: "gia-1", kind: "quy-can", fetchedAt: "2026-12-26T00:00:00Z",
  payload: { ...vo, data: [can] }, meta: { duAnId: "gia-1", trang: 0, size: 200, soCanNhan: 1, tongNguon: vo.meta.total ?? 0, loi: null } }];
const NGUON = {
  s09: {
    lich: "s09-danh-ba", bang: "stg_s09_danh_ba", schemaVersion: 16,
    env: "S09_CHANNEL_BASE=x\nS09_EP_INVENTORIES=y\nS09_EP_BODY_MAU=z\nS09_QUY_CAN_DU_AN=<TAM>/du-an.tsv\n",
    items: quyCan(CAN_S09), laKhoa: quyCan({ ...CAN_S09, khoa_moi_cua_nguon: 1 }),
    // Mọi lời gọi trả 404: bộ thu S09 vẫn ghi item, payload trống, failed 0 (khuôn do bộ thu thật ghi: scripts/lich-nguon-kho-run.test.mjs).
    rong: { items: [{ ...quyCan(CAN_S09)[0], payload: null, meta: { duAnId: "gia-1", trang: 0, soCanNhan: 0, tongNguon: 0 } }], failed: 0 },
    // Nguồn đổi vỏ trả lời mà căn vẫn đủ: bộ nạp nhận, view quỹ căn (130) bỏ cả bản.
    khac: { "mat-tong": quyCan(CAN_S09, { code: 200, meta: { tong_moi: 1 } }), "mat-ma-200": quyCan(CAN_S09, { meta: { total: 1 } }),
      "gia-la-chu": quyCan({ ...CAN_S09, min_selling_price: "1,5 tỷ" }) },
  },
  s10: {
    lich: "s10-bang-hang", bang: "stg_s10_stock", schemaVersion: 4, env: "S10_BASE=gia\n",
    rong: { items: [{ source: "s10-bang-hang", sourceId: "p9-bt177", kind: "stock_table", fetchedAt: "2026-12-26T00:00:00Z", payload: { code: 500 }, meta: { rows: 0 } }], failed: 0 },
    items: [{ source: "s10-bang-hang", sourceId: "p9-bt177", kind: "stock_table", fetchedAt: "2026-12-26T00:00:00Z",
      payload: { html: HTML_S10, cond: "x", order_by: "", total_record: 1, html_options_TCBG: "" },
      meta: { request: { project_id: "9", block_type: "177", block_id: "0", block_is_project: "", price_min: 0, price_max: "999.000.000.000", area_min: 0, area_max: 100000 }, rows: 1 } }],
  },
};
// Bảng đổi khuôn bên trong hàng: bộ thu vẫn đếm có hàng, bộ nạp ghi 0 dòng hay toàn dòng trống rồi thoát 0.
const doiBang = (tu, den) => NGUON.s10.items.map((it) => ({ ...it, payload: { ...it.payload, html: it.payload.html.replace(tu, den) } }));
NGUON.s10.khac = { "mat-ma-can": doiBang("stock_id=", "ma="), "them-cot": doiBang("</tr>", "<td> </td></tr>") };
/** Bộ thu giả: THU = ma:<n> thoát n · co-ban:<n> ra bản lành rồi thoát n · khong-ban-moi · hong-bam (băm trong tệp kê sai) · rong · khoa-la ·
 *  thieu-tep (có tệp kê, không có tệp dữ liệu) · một khoá của NGUON[…].khac · lanh. */
const THU_GIA = `import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
const [kieu, ma] = process.env.THU.split(":");
if (kieu === "ma") process.exit(Number(ma));
if (kieu !== "khong-ban-moi") {
  const { nguon, items, failed, schemaVersion, kho, ban } = JSON.parse(process.env.GIA);
  const id = \`vn__\${nguon}__\${ban}\`, gz = gzipSync(JSON.stringify(items));
  mkdirSync(\`\${kho}/\${id}\`, { recursive: true });
  if (kieu !== "thieu-tep") writeFileSync(\`\${kho}/\${id}/items-0001.json.gz\`, gz);
  const sha256 = kieu === "hong-bam" ? "0".repeat(64) : createHash("sha256").update(gz).digest("hex");
  writeFileSync(\`\${kho}/\${id}/manifest.json\`, JSON.stringify({ schemaVersion, snapshotId: id, city: "vn", source: nguon, startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(), counts: { items: items.length, failed }, files: [{ name: "items-0001.json.gz", sha256, bytes: gz.length }] }, null, 2));
}
if (kieu === "co-ban") process.exit(Number(ma));
`;

function dungLich(ma, url, tepBoc) {
  const n = NGUON[ma], P = ma.toUpperCase();
  const tam = mkdtempSync(path.join(os.tmpdir(), `lnk-${ma}-`));
  don.push(async () => rmSync(tam, { recursive: true, force: true }));
  for (const d of ["kho", "dau"]) mkdirSync(path.join(tam, d));
  writeFileSync(path.join(tam, "du-an.tsv"), "du_an\n");
  writeFileSync(path.join(tam, "thu.mjs"), THU_GIA);
  const env = n.env.replace("<TAM>", tam);
  writeFileSync(path.join(tam, "nguon.env"), env);
  let ban = 0;
  return (thu) => {
    ban += 1;
    const { items, failed } = thu === "rong" ? n.rong : { items: thu === "khoa-la" ? n.laKhoa : n.khac[thu] ?? n.items, failed: 0 };
    const r = spawnSync("/bin/bash", [tepBoc ?? path.join(GOC, `scripts/${n.lich}-run.sh`)], {
      encoding: "utf8", timeout: 60_000,
      env: {
        PATH: process.env.PATH, HOME: tam, DATABASE_URL: url, THU: thu,
        GIA: JSON.stringify({ nguon: n.lich, items, failed, schemaVersion: n.schemaVersion, kho: path.join(tam, "kho"), ban: `2026-12-26T0100000${10 + ban}` }),
        [`${P}_NODE`]: process.execPath, [`${P}_CLI`]: path.join(tam, "thu.mjs"), [`${P}_KHO_SNAP`]: path.join(tam, "kho"),
        [`${P}_ENV_TEP`]: path.join(tam, "nguon.env"), [`${P}_MARK_DIR`]: path.join(tam, "dau"), [`${P}_LOG`]: path.join(tam, "boc.log"),
        ...(ma === "s10" && { S10_HASH_DB: createHash("sha256").update(env).digest("hex").slice(0, 16) }),
      },
    });
    return { ma: r.status, loi: r.stderr };
  };
}

function dungThuSo() {
  const tam = mkdtempSync(path.join(os.tmpdir(), "lnk-s06-"));
  don.push(async () => rmSync(tam, { recursive: true, force: true }));
  mkdirSync(path.join(tam, "bin"));
  // thu-so-s06-run.sh gọi «node» theo PATH; bộ thu giả chỉ thoát đúng mã.
  writeFileSync(path.join(tam, "bin/node"), '#!/bin/bash\necho "viec can thu: gia"\nexit "${THU#ma:}"\n');
  writeFileSync(path.join(tam, "nguon.env"), "S06_WEB_BASE=https://goc-vi-du.invalid\n");
  chmodSync(path.join(tam, "bin/node"), 0o755);
  chmodSync(path.join(tam, "nguon.env"), 0o600);
  return (thu, ngay) => {
    const r = spawnSync("/bin/bash", [path.join(GOC, "scripts/thu-so-s06-run.sh"), "--tran-tin", "25", "--nguong-captcha", "1"], {
      encoding: "utf8", timeout: 60_000,
      env: { PATH: `${tam}/bin:${process.env.PATH}`, HOME: tam, THU: thu, ONEHUB_TRINH_DUYET: "cft", ONEHUB_BROWSER_CFT: "/bin/sh", S06_TIN_TRONG_NGAY: "4",
        THU_SO_S06_GOC: path.join(tam, "goc"), THU_SO_S06_MARK_DIR: tam, THU_SO_S06_ENV_TEP: path.join(tam, "nguon.env"), THU_SO_S06_LOG: path.join(tam, "boc.log"),
        THU_SO_S06_NGAY: `2026-12-${ngay}` },
    });
    return { ma: r.status, loi: r.stderr };
  };
}

/** Nạp đúng dòng JOB của một lượt vào sổ, giờ lùi ba tiếng (sổ chỉ kết luận «dở» sau hai giờ); trả lượt mà sổ thấy. */
async function vaoSo(db, lich, loi) {
  const khai = MUC.find((m) => m.schedule === lich);
  const log = path.join(mkdtempSync(path.join(os.tmpdir(), "lnk-so-")), "x.log");
  don.push(async () => rmSync(path.dirname(log), { recursive: true, force: true }));
  const lui = (_, g) => ` luc ${new Date(Date.parse(g) - BA_TIENG).toISOString().replace(/\.\d+Z/, "Z")}`;
  writeFileSync(log, loi.split("\n").filter((l) => l.startsWith("JOB ")).map((l) => `${l.replace(/ luc (\S+)$/, lui)}\n`).join(""));
  await db.query("TRUNCATE job_step_runs, job_step_rejects");
  const kq = await napJob(db, khai, { log });
  assert.deepEqual([kq.loiMoi.length, kq.buocLa, kq.tenLa], [0, [], false], `${lich}: sổ báo dòng lạ`);
  return (await db.query("SELECT status, failed_step AS buoc, failed_exit_code AS ma FROM job_runs WHERE schedule = $1", [lich])).rows;
}
const demDb = async (db, bang) => {
  const { rows } = await db.query(`SELECT (SELECT count(*) FROM airbnb_snapshots)::int AS ban, (SELECT count(*) FROM ${bang})::int AS dong,
    (SELECT count(*) FROM airbnb_snapshots WHERE (collected_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date = (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::int AS nay`);
  return rows[0];
};

for (const ma of ["s09", "s10"]) {
  const { lich, bang } = NGUON[ma];
  test(`LNK-1 ${lich}: thu xong thì DB có bản mới trong ngày, sổ ghi «xong»; không bản mới thì DB đứng yên, sổ ghi «dở»`, async () => {
    const { db, url } = await dungDb();
    const chay = dungLich(ma, url);
    const lanh = chay("lanh");
    assert.equal(lanh.ma, 0, lanh.loi);
    assert.deepEqual(await demDb(db, bang), { ban: 1, dong: 1, nay: 1 });
    assert.deepEqual(await vaoSo(db, lich, lanh.loi), [{ status: "ok", buoc: null, ma: null }]);
    const cu = chay("khong-ban-moi");
    assert.equal(cu.ma, 0, cu.loi);
    assert.deepEqual(await demDb(db, bang), { ban: 1, dong: 1, nay: 1 });
    assert.deepEqual(await vaoSo(db, lich, cu.loi), [{ status: "incomplete", buoc: null, ma: null }]);
    const hai = chay("lanh");
    assert.equal(hai.ma, 0, hai.loi);
    assert.equal((await demDb(db, bang)).ban, 2, "bản của lượt sau vào DB, không nạp lại bản cũ");
  });

  test(`LNK-2 ${lich}: thu hỏng, bản rỗng hay nạp hỏng thì thoát khác 0, DB không có bản dở, sổ gọi đúng bước và mã`, async () => {
    const { db, url } = await dungDb();
    const chay = dungLich(ma, url);
    for (const [thu, thoat, buoc] of [["ma:7", 7, "thu"], ["co-ban:7", 7, "thu"], ["hong-bam", 1, "nap"], ["rong", 65, "nap"], ["thieu-tep", 65, "nap"],
      ...Object.keys(NGUON[ma].khac).map((k) => [k, 65, "nap"]), ...(ma === "s09" ? [["khoa-la", 1, "nap"]] : []), ["ma:45", 45, "thu"]]) {
      const r = chay(thu);
      assert.equal(r.ma, thoat, `${thu}: ${r.loi}`);
      assert.deepEqual(await vaoSo(db, lich, r.loi), [{ status: "failed", buoc, ma: thoat }], thu);
      assert.equal((await demDb(db, bang)).ban, 0, `${thu}: không bản nào vào DB`);
    }
    // Thoát 45 để lại dấu dừng ngày: lượt sau trong ngày bỏ qua, không in dòng nào, sổ không thấy lượt.
    const bo = chay("lanh");
    assert.equal(bo.ma, 0);
    assert.deepEqual(await vaoSo(db, lich, bo.loi), []);
  });

  test(`LNK-3 ${lich}: chiều đỏ, tệp bọc nuốt mã của bước nạp thì sổ và mã thoát lệch nhau`, async () => {
    const { db, url } = await dungDb();
    const tam = mkdtempSync(path.join(os.tmpdir(), "lnk-pha-"));
    don.push(async () => rmSync(tam, { recursive: true, force: true }));
    mkdirSync(path.join(tam, "scripts/lib"), { recursive: true });
    writeFileSync(path.join(tam, "scripts/lib/job-step.sh"), doc("scripts/lib/job-step.sh"));
    const chu = doc(`scripts/${lich}-run.sh`), tu = '      exit "$NAP_CODE"';
    assert.equal(chu.split(tu).length, 2, "bản phá: không thấy đúng một chỗ thoát theo mã nạp");
    const boc = path.join(tam, "scripts/boc.sh");
    writeFileSync(boc, chu.replace(tu, "      exit 0").replaceAll("$ROOT/pipeline/", `${GOC}/pipeline/`));
    const r = dungLich(ma, url, boc)("hong-bam");
    const [so] = await vaoSo(db, lich, r.loi);
    assert.deepEqual([r.ma, so.status], [0, "failed"], "bản phá phải lộ: thoát 0 mà sổ ghi hỏng");
  });
}

test("LNK-4 thu-so-s06: sổ khớp mã thoát; bị chặn thì «hỏng» với mã 2, lượt bỏ vì dấu dừng ngày không vào sổ", async () => {
  const { db } = await dungDb();
  const chay = dungThuSo();
  const hong = (ma) => [{ status: "failed", buoc: "thu", ma }];
  // Mã 2 để lại dấu dừng của ngày 12: lượt kế cùng ngày bỏ qua, ngày 13 chạy lại.
  for (const [thu, ngay, thoat, doi] of [["ma:0", 11, 0, [{ status: "ok", buoc: null, ma: null }]], ["ma:2", 12, 2, hong(2)], ["ma:0", 12, 0, []], ["ma:1", 13, 1, hong(1)]]) {
    const r = chay(thu, ngay);
    assert.equal(r.ma, thoat, r.loi);
    assert.deepEqual(await vaoSo(db, "thu-so-s06", r.loi), doi, `${thu} ngày ${ngay}`);
  }
});
