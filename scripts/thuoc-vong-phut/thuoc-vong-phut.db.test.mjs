// BT22 thước vòng phút — ca DB: E1 (đáp án tính tay), E2 (ngang hàng TT1, ma trận mốc model đọc, mốc API), E3 (kẹp, kiểm
// tổng), E4 (bốn nhóm, phân vị có tin chưa tới), E5 (mẫu = vị từ sync), E7 (không lộ, chỉ đọc, không đụng cloud). Chạy trên cụm
// dùng một lần, DB trống từ migration:
//   bash db/db-thu.sh oneinvest_suite_bt22 --chay-trong node --test --test-concurrency=1 scripts/thuoc-vong-phut/thuoc-vong-phut.db.test.mjs
//
// Nhật ký sync: đoạn cắt từ log thật đã ghim của TT1 (scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt), dời nguyên khối theo
// số ngày nguyên. Mỗi phép thử dùng một TUẦN riêng (tuần k: ngày 28/11 của đoạn cắt rơi vào «hôm nay − 3 − 7k»), để tin của phép
// thử này không lọt vào cửa sổ ngày của phép thử kia. Giờ trong đồ thử viết theo giờ của đoạn cắt rồi dời cùng khoảng.
// Nhãn đọc gộp ghi qua bộ ghi thật (SQL_GHI_DOC + dongNhan của agent/src/enrich, chạy bằng tsx), chỉ dời labeled_at về giờ của ca.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chotDbThu } from "../../pipeline/lib/db-thu-chot.mjs";
import { childFilterSql } from "../../pipeline/sync-cloud.mjs";
import { docHangSoVisible, docLuotSync, ngayVN, thamSoVisible } from "../thuoc-dang-den-invest.mjs";
import {
  NHOM,
  docCau,
  docPromptVersion,
  doVongPhut,
  mocTin,
  raNgoai,
  tongNgay,
  trongChiDoc,
} from "./thuoc-vong-phut.mjs";

if (!process.env.DB_THU_CONTAINER) {
  console.log("thuoc-vong-phut.db: bỏ qua — chỉ chạy trên cụm dùng một lần (db/db-thu.sh … --chay-trong)");
  process.exit(0);
}
const DB_URL = chotDbThu({ ten: "thuoc-vong-phut.db", khiThieu: "bo-qua" });

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, "../..");
const SCRIPT = path.join(DIR, "thuoc-vong-phut.mjs");
const SQL_460 = path.join(ROOT, "pipeline/sql/460_thuoc-do-tre.sql");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");

const NGAY_MS = 86_400_000;
const PHUT = 60_000;
const HOM_NAY = ngayVN();
const HANG_SO = docHangSoVisible();
const PV = docPromptVersion();
const TAM = mkdtempSync(path.join(tmpdir(), "bt22-db-"));
const congNgay = (ngay, k) => new Date(Date.parse(`${ngay}T00:00:00Z`) + k * NGAY_MS).toISOString().slice(0, 10);
const GOC_LOG = readFileSync(path.join(ROOT, "scripts/fixtures/thuoc-dang-den/cloud-sync-trich.txt"), "utf8");

/** Tuần k: dời đoạn cắt để 28/11 rơi vào hôm nay − 3 − 7k. Trả hàm giờ, ngày VN, tệp log đã dời và lượt sync. */
function tuan(k) {
  const delta = Date.parse(`${congNgay(HOM_NAY, -3 - 7 * k)}T00:00:00Z`) - Date.parse("2026-11-28T00:00:00Z");
  const T = (iso) => new Date(Date.parse(iso) + delta);
  const doiMa = (ma) => {
    const t = Date.UTC(+ma.slice(0, 4), +ma.slice(4, 6) - 1, +ma.slice(6, 8), +ma.slice(8, 10), +ma.slice(10, 12), +ma.slice(12, 14)) + delta;
    return new Date(t).toISOString().replace(/[-:T]/g, "").slice(0, 14);
  };
  const text = GOC_LOG.replace(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z/g, (s) => new Date(Date.parse(s) + delta).toISOString())
    .replace(/\(run (\d{14})-/g, (_, ma) => `(run ${doiMa(ma)}-`);
  const log = path.join(TAM, `cloud-sync-tuan${k}.log`);
  writeFileSync(log, text);
  return { T, D: (iso) => ngayVN(T(iso)), log, luot: docLuotSync(text) };
}
const W = { e2: tuan(0), e1: tuan(1), e3: tuan(2), e4: tuan(3), e5: tuan(4), e7: tuan(5) };

// ---------- đồ thử ----------

const AREA = "vn-bt22-phuong-thu";
const SNAP = "bt22-snap";
const BI_MAT = {
  offerId: "offer_bt22_e7_bimat",
  postId: "bt22-p-e7-bimat",
  ten: "Trần Thị Bí Mật",
  sdt: "+84907654321",
  chu: "Bán căn hộ góc Ba Đình, sổ hồng chính chủ",
  nhom: "Nhóm Mua Bán Bí Mật Thử",
};
let soPB = 0;

async function caiBai(c, { id, dang, thu, chu = "tin thử bt22", nhom = null }) {
  await c.query(`INSERT INTO stg_zalo_posts (post_id, snapshot_id, text, group_name, posted_at, captured_at) VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, SNAP, chu, nhom, dang, thu]);
}

/** Một phát biểu trên chủ thể `S03:<bài>`; mặc định của parser. Giá trị khác nhau để không đụng khoá sống. */
async function caiPB(c, baiId, luc, { method = "parser", tier = "observed", rule = null } = {}) {
  await c.query(
    `INSERT INTO field_assertions (resource_name, subject_key, field, value, evidence_tier, method, rule_id, observed_at, created_at)
     VALUES ('Property', $1, 'street_raw', $2, $3, $4, $5, $6, $6)`,
    [`S03:${baiId}`, `đường thử ${++soPB}`, tier, method, rule, luc],
  );
}

async function caiTin(c, { id, bai, dang, kind = "sale", source = "S03", nguoiBan = null }) {
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, property_type, price_vnd, area_m2, area_id, source, post_ids, first_seen,
       last_seen, seller_name, seller_phone)
     VALUES ($1, $2, 'apartment', $3, 70, $4, $5, $6, $7, now(), $8, $9)`,
    [id, kind, kind === "sale" ? 3_000_000_000 : 15_000_000, AREA, source, bai, new Date(dang.getTime() + PHUT), nguoiBan?.ten ?? null, nguoiBan?.sdt ?? null],
  );
}

// Nhãn: gom mọi ca rồi chạy bộ ghi thật một lần (tsx). Mỗi ca: {post, luc, prompt?, json_ok?, nguon?}.
const NHAN = [];
const nhan = (post, luc, sua = {}) => NHAN.push({ post, luc: luc.toISOString(), ...sua });

const BO_GHI = `
const AG = process.env.AG;
const { dongNhan } = await import(AG + "/src/enrich/doc-gop-s03/chay.ts");
const { SQL_GHI_DOC } = await import(AG + "/src/enrich/doc-toan-bo.ts");
const ca = JSON.parse(process.env.NHAN_CA);
const ra = ca.map((x) => {
  const t = { post_id: x.post, text_hash: "h-" + x.post, text: "tin thử bt22", anh: [], anh_thieu: 0 };
  const n = { o: [], gateway: "anthropic/claude-haiku-5.5", duong: ["chu"] };
  const k = { json: {}, json_ok: x.json_ok ?? true, error_kind: x.json_ok === false ? "json" : null, ms: 10, usd: 0, vao: 1, ra: 1, duong: "chu" };
  return dongNhan(t, n, k, { sha: "bt22" }, "bt22-run");
});
process.stdout.write(JSON.stringify({ sql: SQL_GHI_DOC, ra }));
`;

async function ghiNhan(c) {
  const tep = path.join(TAM, "bo-ghi.mts");
  writeFileSync(tep, BO_GHI);
  const r = spawnSync(path.join(ROOT, "agent/node_modules/.bin/tsx"), [tep], {
    encoding: "utf8",
    env: { ...process.env, AG: path.join(ROOT, "agent"), NHAN_CA: JSON.stringify(NHAN) },
  });
  assert.equal(r.status, 0, `bộ ghi nhãn: ${r.stderr}`);
  const { sql, ra } = JSON.parse(r.stdout);
  for (let i = 0; i < NHAN.length; i++) {
    const x = NHAN[i];
    const p = ra[i];
    if (x.prompt) p[4] = x.prompt; // ca «prompt khác»
    if (x.nguon) p[8] = { ...p[8], nguon: x.nguon }; // ca «nguồn khác»
    await c.query(sql, p);
    await c.query(`UPDATE silver_labels SET labeled_at = $2 WHERE post_id = $1 AND prompt_version = $3`, [x.post, x.luc, p[4]]);
  }
}

// ---------- dựng đồ thử ----------

let c;
before(async () => {
  c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  await c.query("BEGIN");
  await c.query(`INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ($1, 'bt22', 'S03', '{}'::jsonb) ON CONFLICT DO NOTHING`, [SNAP]);
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ($1, 'ward', 'Phường thử BT22', 'VN') ON CONFLICT (id) DO NOTHING`, [AREA]);

  // E1 (tuần 1). Ngày 1: tin A hai bài, tin B, tin E (lượt sau SYNC FAIL 05:56). Ngày 2: tin C (không phát biểu model sau nhãn).
  {
    const { T } = W.e1;
    await caiBai(c, { id: "bt22-e1-a1", dang: T("2026-11-28T01:00:00Z"), thu: T("2026-11-28T01:01:00Z") });
    await caiBai(c, { id: "bt22-e1-a2", dang: T("2026-11-28T00:50:00Z"), thu: T("2026-11-28T00:52:00Z") });
    await caiPB(c, "bt22-e1-a1", T("2026-11-28T01:10:00Z"));
    await caiPB(c, "bt22-e1-a2", T("2026-11-28T01:20:00Z"));
    nhan("bt22-e1-a2", T("2026-11-28T01:30:00Z"));
    await caiPB(c, "bt22-e1-a1", T("2026-11-28T01:40:00Z"), { method: "e2_llm" });
    await caiTin(c, { id: "offer_bt22_e1_a", bai: ["bt22-e1-a1", "bt22-e1-a2"], dang: T("2026-11-28T00:50:00Z") });

    await caiBai(c, { id: "bt22-e1-b1", dang: T("2026-11-28T02:00:00Z"), thu: T("2026-11-28T02:03:00Z") });
    await caiPB(c, "bt22-e1-b1", T("2026-11-28T02:10:00Z"));
    nhan("bt22-e1-b1", T("2026-11-28T02:20:00Z"));
    await caiPB(c, "bt22-e1-b1", T("2026-11-28T02:25:00Z"), { method: "e2_llm" });
    await caiTin(c, { id: "offer_bt22_e1_b", bai: ["bt22-e1-b1"], dang: T("2026-11-28T02:00:00Z") });

    await caiBai(c, { id: "bt22-e1-e1", dang: T("2026-11-28T05:00:00Z"), thu: T("2026-11-28T05:01:00Z") });
    await caiPB(c, "bt22-e1-e1", T("2026-11-28T05:10:00Z"));
    nhan("bt22-e1-e1", T("2026-11-28T05:20:00Z"));
    await caiPB(c, "bt22-e1-e1", T("2026-11-28T05:40:00Z"), { method: "e2_llm" });
    await caiTin(c, { id: "offer_bt22_e1_e", bai: ["bt22-e1-e1"], dang: T("2026-11-28T05:00:00Z") });

    await caiBai(c, { id: "bt22-e1-c1", dang: T("2026-11-29T01:00:00Z"), thu: T("2026-11-29T01:02:00Z") });
    await caiPB(c, "bt22-e1-c1", T("2026-11-29T01:05:00Z"));
    nhan("bt22-e1-c1", T("2026-11-29T01:06:00Z"));
    await caiPB(c, "bt22-e1-dau-luot", T("2026-11-29T01:08:00Z")); // dấu lượt transform kế sau nhãn
    await caiTin(c, { id: "offer_bt22_e1_c", bai: ["bt22-e1-c1"], dang: T("2026-11-29T01:00:00Z") });
  }

  // E2 (tuần 0, gần nhất: không tuần nào có phát biểu sau nó). Ngày 1: tin G hai bài (mốc thành tin khác nhau từng bài).
  // Ngày 2: ma trận mốc model đọc; mọi tin vào máy 11:00, thu 11:01, thành tin 11:05; dấu lượt transform 11:25.
  {
    const { T } = W.e2;
    await caiBai(c, { id: "bt22-e2-g1", dang: T("2026-11-28T01:00:00Z"), thu: T("2026-11-28T01:01:00Z") });
    await caiBai(c, { id: "bt22-e2-g2", dang: T("2026-11-28T01:05:00Z"), thu: T("2026-11-28T01:06:00Z") });
    await caiPB(c, "bt22-e2-g1", T("2026-11-28T01:30:00Z"));
    await caiPB(c, "bt22-e2-g2", T("2026-11-28T01:10:00Z"));
    await caiTin(c, { id: "offer_bt22_e2_g", bai: ["bt22-e2-g1", "bt22-e2-g2"], dang: T("2026-11-28T01:00:00Z") });

    const MA_TRAN = {
      m1_nhan_pb_sau: { nhan: "11:10", pb: [["11:12", { method: "e2_llm" }]] },
      m2_nhan_khong_pb_co_luot: { nhan: "11:20" },
      m3_nhan_pb_chi_truoc_co_luot: { nhan: "11:21", pb: [["11:15", { method: "e2_llm" }]] },
      m4_nhan_khong_pb_chua_luot: { nhanNgay: "2026-11-30T11:00:00Z" },
      m5_khong_nhan: { pb: [["11:12", { method: "e2_llm" }]] },
      m6_nhan_prompt_khac: { nhan: "11:10", sua: { prompt: "prompt-khac" }, pb: [["11:12", { method: "e2_llm" }]] },
      m7_nhan_json_hong: { nhan: "11:10", sua: { json_ok: false }, pb: [["11:12", { method: "e2_llm" }]] },
      m8_nhan_nguon_khac: { nhan: "11:10", sua: { nguon: "khac" }, pb: [["11:12", { method: "e2_llm" }]] },
      m9_rule_model: { nhan: "11:10", pb: [["11:13", { method: "e1_rule", rule: "ghep-toa-chu-model" }]] },
      m10_bang_giay: { nhan: "12:00", pb: [["12:06:41", { method: "e2_llm" }]] },
    };
    for (const [ten, ca] of Object.entries(MA_TRAN)) {
      const bai = `bt22-e2-${ten}`;
      await caiBai(c, { id: bai, dang: T("2026-11-29T11:00:00Z"), thu: T("2026-11-29T11:01:00Z") });
      await caiPB(c, bai, T("2026-11-29T11:05:00Z"));
      if (ca.nhan) nhan(bai, T(`2026-11-29T${ca.nhan}:00Z`), ca.sua);
      if (ca.nhanNgay) nhan(bai, T(ca.nhanNgay));
      for (const [gio, o] of ca.pb ?? []) await caiPB(c, bai, T(`2026-11-29T${gio.length === 5 ? `${gio}:00` : gio}Z`), o);
      await caiTin(c, { id: `offer_bt22_e2_${ten}`, bai: [bai], dang: T("2026-11-29T11:00:00Z") });
    }
    await caiPB(c, "bt22-e2-dau-luot", T("2026-11-29T11:25:00Z"));
  }

  // E3 (tuần 2): tin đúng thứ tự, tin đảo ở chặng 2 (thành tin trước giờ thu), tin đảo ở chặng 2 và 3: giờ thu 03:20 muộn hơn
  // cả thành tin 03:10 lẫn phát biểu model 03:15, nên mốc thành tin kẹp lên 03:20 và model đọc kẹp theo. (Phát biểu model cũng là
  // phát biểu của tin, nên tự nó không bao giờ đứng trước mốc thành tin thô — chặng 3 chỉ đảo khi mốc trước đã bị kẹp lên.)
  {
    const { T } = W.e3;
    const ca = [
      ["dung", "01:00", "01:02", "01:10", "01:20", "01:30"],
      ["dao2", "02:00", "02:20", "02:10", "02:30", "02:40"],
      ["dao3", "03:00", "03:20", "03:10", "03:12", "03:15"],
    ];
    for (const [ten, dang, thu, tt, nh, md] of ca) {
      const bai = `bt22-e3-${ten}`;
      await caiBai(c, { id: bai, dang: T(`2026-11-28T${dang}:00Z`), thu: T(`2026-11-28T${thu}:00Z`) });
      await caiPB(c, bai, T(`2026-11-28T${tt}:00Z`));
      nhan(bai, T(`2026-11-28T${nh}:00Z`));
      await caiPB(c, bai, T(`2026-11-28T${md}:00Z`), { method: "e2_llm" });
      await caiTin(c, { id: `offer_bt22_e3_${ten}`, bai: [bai], dang: T(`2026-11-28T${dang}:00Z`) });
    }
  }

  // E4 (tuần 3), ngày 30/11 của đoạn cắt: hai tin xong, một chưa thành tin, một chưa đọc, một chờ lên cloud (đọc sau lượt cuối).
  {
    const { T } = W.e4;
    const ca = [
      ["xong1", "00:30", "00:31", "00:40", "00:50", "01:00"],
      ["xong2", "01:30", "01:31", "01:40", "01:50", "02:00"],
      ["chua_thanh_tin", "02:00", "02:01", null, null, null],
      ["chua_doc", "02:10", "02:11", "02:20", null, null],
      ["cho_cloud", "03:30", "03:31", "03:40", "03:50", "04:00"],
    ];
    for (const [ten, dang, thu, tt, nh, md] of ca) {
      const bai = `bt22-e4-${ten}`;
      await caiBai(c, { id: bai, dang: T(`2026-11-30T${dang}:00Z`), thu: T(`2026-11-30T${thu}:00Z`) });
      if (tt) await caiPB(c, bai, T(`2026-11-30T${tt}:00Z`));
      if (nh) nhan(bai, T(`2026-11-30T${nh}:00Z`));
      if (md) await caiPB(c, bai, T(`2026-11-30T${md}:00Z`), { method: "e2_llm" });
      await caiTin(c, { id: `offer_bt22_e4_${ten}`, bai: [bai], dang: T(`2026-11-30T${dang}:00Z`) });
    }
  }

  // E5 (tuần 4): tin S03 bán, thuê dài, tin S03 chỉ đọc từ ảnh, tin S06. (Loại rent_st bị CHECK của bảng chặn từ gốc.)
  {
    const { T } = W.e5;
    const dang = T("2026-11-28T01:00:00Z");
    for (const [ten, kind, source] of [["ban", "sale", "S03"], ["thue", "rent_lt", "S03"], ["anh", "sale", "S03"], ["s06", "sale", "S06"]]) {
      const bai = `bt22-e5-${ten}`;
      await caiBai(c, { id: bai, dang, thu: T("2026-11-28T01:01:00Z") });
      await caiPB(c, bai, T("2026-11-28T01:05:00Z"));
      await caiTin(c, { id: `offer_bt22_e5_${ten}`, bai: [bai], dang, kind, source });
    }
    await c.query(
      `INSERT INTO s03_image_post_reads (post_id, label_id, label_post_id, model, prompt_version, file_sha256, rule_version, outcome)
       VALUES ('bt22-e5-anh', 0, 'bt22-e5-anh', 'm', 'v', '{}', 'r', 'accepted')`,
    );
  }

  // E7 (tuần 5): tin mang mã, tên, SĐT người bán, chữ bài có dấu, tên nhóm.
  {
    const { T } = W.e7;
    await caiBai(c, { id: BI_MAT.postId, dang: T("2026-11-28T01:00:00Z"), thu: T("2026-11-28T01:01:00Z"), chu: BI_MAT.chu, nhom: BI_MAT.nhom });
    await caiPB(c, BI_MAT.postId, T("2026-11-28T01:05:00Z"));
    nhan(BI_MAT.postId, T("2026-11-28T01:10:00Z"));
    await caiPB(c, BI_MAT.postId, T("2026-11-28T01:12:00Z"), { method: "e2_llm" });
    await caiTin(c, { id: BI_MAT.offerId, bai: [BI_MAT.postId], dang: T("2026-11-28T01:00:00Z"), nguoiBan: BI_MAT });
  }

  await ghiNhan(c);
  await c.query("COMMIT");
});
after(async () => {
  await c?.end();
  rmSync(TAM, { recursive: true, force: true });
});

/** Đo một tuần trên hai ngày 28/11, 29/11 (hoặc `ngays`) của đoạn cắt; giờ chạy cố định ở 30/11 12:00 của tuần ấy. */
function doTuan(w, { ngays = [w.D("2026-11-28T01:00:00Z"), w.D("2026-11-29T01:00:00Z")], cau } = {}) {
  return doVongPhut(c, { ngays, luot: w.luot, luc: w.T("2026-11-30T12:00:00Z"), homNay: HOM_NAY, promptVersion: PV, hangSo: HANG_SO, cau });
}
const phut = (a, b) => (b - a) / PHUT;
const r1 = (x) => Math.round(x * 10) / 10;

// ---------- E1 ----------

/** Đáp án tính tay (phút). percentile_cont nội suy tuyến tính trên dãy đã xếp; làm tròn 1 chữ số như đầu ra. */
function dapAnE1() {
  const { T, D } = W.e1;
  const t = (s) => T(`2026-11-${s}Z`).getTime();
  // Ngày 1 — chặng của A, B, E:
  //   thu        A 00:50→00:52 = 2   B 02:00→02:03 = 3   E 05:00→05:01 = 1          → p50 2, p90 2 + 0,8×1 = 2,8
  //   nạp…tin    A 00:52→01:10 = 18  B 02:03→02:10 = 7   E 05:01→05:10 = 9          → p50 9, p90 9 + 0,8×9 = 16,2
  //   model đọc  A 01:10→01:40 = 30  B 02:10→02:25 = 15  E 05:10→05:40 = 30         → p50 30, p90 30
  //   lên cloud  A 01:40→lượt 02:10:21 xong 02:29:52.643; B 02:25→lượt 02:49:51 xong 03:08:23.625;
  //              E 05:40→(SYNC FAIL 05:56 bỏ) lượt 06:15:08 xong 06:33:53.117
  const cloud = [phut(t("28T01:40:00"), t("28T02:29:52.643")), phut(t("28T02:25:00"), t("28T03:08:23.625")), phut(t("28T05:40:00"), t("28T06:33:53.117"))].sort((a, b) => a - b);
  const dc = [phut(t("28T00:50:00"), t("28T02:29:52.643")), phut(t("28T02:00:00"), t("28T03:08:23.625")), phut(t("28T05:00:00"), t("28T06:33:53.117"))].sort((a, b) => a - b);
  const p = (v, q) => { const h = q * (v.length - 1); const lo = Math.floor(h); return v[lo] + (h - lo) * ((v[Math.ceil(h)] ?? v[lo]) - v[lo]); };
  // Ngày 2 — C: thu 2, nạp 3, đọc 01:05→01:08 (lượt transform kế sau nhãn 01:06) = 3, cloud 01:08→lượt 01:10:32 xong 01:29:18.200
  const cCloud = phut(t("29T01:08:00"), t("29T01:29:18.200"));
  return {
    [D("2026-11-28T01:00:00Z")]: {
      n: 3,
      chang: [[2, 2.8], [9, 16.2], [30, 30], [r1(p(cloud, 0.5)), r1(p(cloud, 0.9))]],
      dauCuoi: [r1(p(dc, 0.5)), r1(p(dc, 0.9))],
    },
    [D("2026-11-29T01:00:00Z")]: { n: 1, chang: [[2, 2], [3, 3], [3, 3], [r1(cCloud), r1(cCloud)]], dauCuoi: [r1(2 + 3 + 3 + cCloud), r1(2 + 3 + 3 + cCloud)] },
  };
}

/** Trả tên ô lệch, dạng «chặng 1 p50 <ngày>» / «đầu cuối p90 <ngày>» / «n <ngày>». */
function kiemE1(dongs) {
  const loi = [];
  for (const [ngay, mong] of Object.entries(dapAnE1())) {
    const d = dongs.find((x) => x.ngay === ngay);
    if (!d) { loi.push(`vắng ${ngay}`); continue; }
    if (d.n !== mong.n) loi.push(`n ${ngay}`);
    mong.chang.forEach(([p50, p90], i) => {
      if (d.chang[i].p50 !== p50) loi.push(`chặng ${i + 1} p50 ${ngay}`);
      if (d.chang[i].p90 !== p90) loi.push(`chặng ${i + 1} p90 ${ngay}`);
    });
    if (d.dau_cuoi.p50 !== mong.dauCuoi[0]) loi.push(`đầu cuối p50 ${ngay}`);
    if (d.dau_cuoi.p90 !== mong.dauCuoi[1]) loi.push(`đầu cuối p90 ${ngay}`);
  }
  return loi;
}

test("E1 n, p50, p90 của bốn chặng và đầu cuối mỗi ngày bằng đáp án tính tay; tin hai bài lấy bài sớm nhất", async () => {
  const { dongs } = await doTuan(W.e1);
  console.log(JSON.stringify(raNgoai(dongs)));
  assert.deepEqual(kiemE1(dongs), []);
  assert.deepEqual(dongs.map((d) => d.nhom.xong), [3, 1]);
});

test("E1 chiều đỏ: dời giờ vào máy của bài sớm nhất trong tin hai bài 10 phút → «chặng 1 p50 <ngày>»", async () => {
  const ngay = W.e1.D("2026-11-28T01:00:00Z");
  await c.query(`UPDATE stg_zalo_posts SET posted_at = posted_at + interval '10 minutes' WHERE post_id = 'bt22-e1-a2'`);
  try {
    const { dongs } = await doTuan(W.e1);
    assert.ok(kiemE1(dongs).includes(`chặng 1 p50 ${ngay}`), `phép kiểm phải đỏ ở chặng 1 p50 ${ngay}: ${kiemE1(dongs)}`);
  } finally {
    await c.query(`UPDATE stg_zalo_posts SET posted_at = posted_at - interval '10 minutes' WHERE post_id = 'bt22-e1-a2'`);
  }
});

// ---------- E2 ----------

/** 460 của TT1 chạy nguyên tệp, chỉ vá phần chiếu để trả từng tin (offer_id, dang, san_sang). Mỗi chỗ vá phải khớp đúng một lần. */
function sql460TungTin() {
  let s = readFileSync(SQL_460, "utf8");
  const va = [
    ["SELECT u.nguon, u.hien_duoc, c.dang, fa.san_sang", "SELECT u.offer_id, u.nguon, u.hien_duoc, c.dang, fa.san_sang"],
    ["SELECT u.nguon, u.hien_duoc, p.dang, fa.fa AS san_sang", "SELECT u.offer_id, u.nguon, u.hien_duoc, p.dang, fa.fa AS san_sang"],
    ["SELECT m.nguon, m.hien_duoc, m.dang, m.san_sang,", "SELECT m.offer_id, m.nguon, m.hien_duoc, m.dang, m.san_sang,"],
  ];
  for (const [cu, moi] of va) {
    assert.equal(s.split(cu).length - 1, 1, `vá 460: «${cu}» phải xuất hiện đúng một lần`);
    s = s.replace(cu, moi);
  }
  const i = s.lastIndexOf("\nSELECT nguon, to_char(ngay");
  assert.ok(i > 0, "vá 460: không thấy câu cuối");
  return `${s.slice(0, i)}\nSELECT offer_id, dang, san_sang FROM t WHERE nguon = 'S03' AND hien_duoc`;
}

/** So từng tin đạt cả hai mẫu: vào máy = dang, thành tin = san_sang. Trả tên lệch «lệch TT1 dang|san_sang <offer>». */
async function kiemNgangHang460(w, cau) {
  const ngays = [w.D("2026-11-28T01:00:00Z"), w.D("2026-11-29T01:00:00Z")];
  const { rows } = await doTuan(w, { ngays, cau });
  const luot = w.luot.map((l) => [l.bat_dau.toISOString(), l.xong.toISOString()]);
  const r460 = await trongChiDoc(c, (k) => k.query(sql460TungTin(), [JSON.stringify(luot), ngays[0], ngays[1], ...thamSoVisible(HANG_SO)]));
  const theo460 = new Map(r460.rows.map((r) => [r.offer_id, r]));
  const loi = [];
  let chung = 0;
  for (const r of rows) {
    const t = theo460.get(r.offer_id);
    if (!t || !r.len_api) continue;
    chung++;
    if (+t.dang !== +r.m0) loi.push(`lệch TT1 dang ${r.offer_id}`);
    if ((t.san_sang == null) !== (r.m2 == null) || (t.san_sang && +t.san_sang !== +r.m2)) loi.push(`lệch TT1 san_sang ${r.offer_id}`);
  }
  return { loi, chung };
}

test("E2 mốc vào máy và thành tin bằng dang, san_sang của 460 (TT1) từng tin", async () => {
  const { loi, chung } = await kiemNgangHang460(W.e2);
  assert.ok(chung >= 11, `số tin chung hai mẫu: ${chung}`);
  assert.deepEqual(loi, []);
});

test("E2 chiều đỏ: thành tin lấy max thay min → «lệch TT1 san_sang»", async () => {
  const cau = docCau();
  const sai = cau["moc-tin"].replace("SELECT min(f.created_at) AS m2", "SELECT max(f.created_at) AS m2");
  assert.notEqual(sai, cau["moc-tin"]);
  const { loi } = await kiemNgangHang460(W.e2, { ...cau, "moc-tin": sai });
  assert.ok(loi.includes("lệch TT1 san_sang offer_bt22_e2_g"), loi.join(", "));
});

/** Ma trận viết trước: mốc model đọc (giờ của đoạn cắt) hoặc nhóm chưa đọc; mốc API (giờ xong của lượt). */
const DAP_AN_M3 = {
  m1_nhan_pb_sau: { m3: "11:12:00", m4: "11:47:32.652" },
  m2_nhan_khong_pb_co_luot: { m3: "11:25:00", m4: "11:47:32.652" },
  m3_nhan_pb_chi_truoc_co_luot: { m3: "11:25:00", m4: "11:47:32.652" },
  m4_nhan_khong_pb_chua_luot: { nhom: NHOM.chuaDoc },
  m5_khong_nhan: { nhom: NHOM.chuaDoc },
  m6_nhan_prompt_khac: { nhom: NHOM.chuaDoc },
  m7_nhan_json_hong: { nhom: NHOM.chuaDoc },
  m8_nhan_nguon_khac: { nhom: NHOM.chuaDoc },
  m9_rule_model: { m3: "11:13:00", m4: "11:47:32.652" },
  m10_bang_giay: { m3: "12:06:41", m4: "12:24:30.419" }, // lượt bắt đầu đúng giây mốc model đọc
};

async function kiemMaTranM3(cau) {
  const w = W.e2;
  const { rows, gioTransform } = await doTuan(w, { cau });
  const loi = [];
  for (const [ten, mong] of Object.entries(DAP_AN_M3)) {
    const r = rows.find((x) => x.offer_id === `offer_bt22_e2_${ten}`);
    if (!r) { loi.push(`vắng ${ten}`); continue; }
    const t = mocTin(r, { luot: w.luot, gioTransform });
    if (mong.nhom) {
      if (t.nhom !== mong.nhom) loi.push(`${ten}: nhóm ${t.nhom}${/prompt|json|nguon/.test(ten) ? " — nhãn khác đọc gộp" : ""}`);
      continue;
    }
    if (t.moc[3] !== w.T(`2026-11-29T${mong.m3}Z`).getTime()) loi.push(`${ten}: mốc model đọc`);
    if (t.moc[4] !== w.T(`2026-11-29T${mong.m4}Z`).getTime()) loi.push(`${ten}: mốc API`);
  }
  return loi;
}

test("E2 ma trận mốc model đọc {nhãn} × {phát biểu model sau nhãn} × {lượt transform sau nhãn} × {nhãn khác đọc gộp}; mốc API", async () => {
  assert.deepEqual(await kiemMaTranM3(), []);
});

test("E2 mốc API của tin có lượt SYNC FAIL ngay sau mốc model đọc là lượt xong kế tiếp", async () => {
  const w = W.e1;
  const { rows, gioTransform } = await doTuan(w);
  const t = mocTin(rows.find((x) => x.offer_id === "offer_bt22_e1_e"), { luot: w.luot, gioTransform });
  assert.equal(t.moc[4], w.T("2026-11-28T06:33:53.117Z").getTime());
});

test("E2 chiều đỏ: câu tính cả nhãn prompt khác → «nhãn khác đọc gộp»", async () => {
  const cau = docCau();
  const sai = cau["moc-tin"].replace("AND s.prompt_version = $5", "AND ($5::text IS NOT NULL OR true)");
  assert.notEqual(sai, cau["moc-tin"]);
  const loi = await kiemMaTranM3({ ...cau, "moc-tin": sai });
  assert.ok(loi.some((x) => x.startsWith("m6_nhan_prompt_khac") && x.includes("nhãn khác đọc gộp")), loi.join(", "));
});

// ---------- E3 ----------

function kiemTong(d, mongKep) {
  const loi = [];
  if (d.kiem_tong.lech !== 0) loi.push(`lệch tổng ${d.kiem_tong.lech}`);
  if (Math.abs(d.kiem_tong.tb_dau_cuoi - d.kiem_tong.tb_tong_chang) > 0.1) loi.push("trung bình lệch");
  if (JSON.stringify(d.chang.map((x) => x.kep)) !== JSON.stringify(mongKep)) loi.push(`kẹp ${d.chang.map((x) => x.kep)}`);
  return loi;
}

test("E3 tổng bốn chặng = đầu cuối trên tin xong, trung bình khớp, đếm kẹp đúng chặng 2 (hai tin) và 3 (một tin)", async () => {
  const { dongs } = await doTuan(W.e3, { ngays: [W.e3.D("2026-11-28T01:00:00Z")] });
  const d = dongs[0];
  assert.equal(d.n, 3);
  assert.equal(d.nhom.xong, 3);
  assert.deepEqual(kiemTong(d, [0, 2, 1, 0]), []);
});

test("E3 chiều đỏ: kẹp chặng âm về 0 thay vì kẹp mốc (chặng 4 tính từ mốc thô) → «lệch tổng» bằng số tin đảo ở chặng 3", async () => {
  const w = W.e3;
  const { rows, gioTransform } = await doTuan(w, { ngays: [w.D("2026-11-28T01:00:00Z")] });
  const tins = rows.map((r) => mocTin(r, { luot: w.luot, gioTransform }));
  // bản lỗi: mốc model đọc giữ giá trị thô, chặng âm cắt về 0 — tổng chặng dư đúng phần đảo
  const changLoi = (t) => {
    const m3 = t.tho[3] ?? t.moc[3];
    return [t.moc[1] - t.moc[0], t.moc[2] - t.moc[1], Math.max(0, m3 - t.moc[2]), t.moc[4] - m3];
  };
  const d = tongNgay("x", tins, w.T("2026-11-30T12:00:00Z").getTime(), 0, changLoi);
  assert.ok(kiemTong(d, [0, 2, 1, 0]).includes("lệch tổng 1"), kiemTong(d, [0, 2, 1, 0]).join(", "));
});

// ---------- E4 ----------

/** Kiểm «không rơi khỏi mẫu»: n gồm cả tin chưa xong, bốn nhóm cộng bằng n, p50 đầu cuối là «chưa tới» với tuổi đã tính tay. */
function kiemE4(d) {
  const nh = d.nhom;
  const ok = d.n === 5 && nh.chua_thanh_tin + nh.chua_doc + nh.cho_len_cloud + nh.xong === d.n
    && nh.chua_thanh_tin === 1 && nh.chua_doc === 1 && nh.cho_len_cloud === 1 && nh.xong === 2
    && d.dau_cuoi.p50 === "> 510′ (chưa tới)";
  if (!ok) throw new assert.AssertionError({ message: `rơi khỏi mẫu: n ${d.n}, nhóm ${JSON.stringify(nh)}, p50 ${d.dau_cuoi.p50}` });
}

test("E4 bốn nhóm đếm đúng, tổng bằng n, tin chưa xong ở lại mẫu (giờ chạy cố định)", async () => {
  const w = W.e4;
  const { dongs } = await doTuan(w, { ngays: [w.D("2026-11-30T01:00:00Z")] });
  // ba tin chưa xong: tuổi nhỏ nhất = 12:00 − 03:30 (vào máy của tin chờ lên cloud) = 510′
  kiemE4(dongs[0]);
});

test("E4 chiều đỏ: lọc bỏ tin chưa đọc khỏi mẫu → «rơi khỏi mẫu»", async () => {
  const w = W.e4;
  const { rows, gioTransform } = await doTuan(w, { ngays: [w.D("2026-11-30T01:00:00Z")] });
  const tins = rows.map((r) => mocTin(r, { luot: w.luot, gioTransform })).filter((t) => t.nhom !== NHOM.chuaDoc);
  const d = tongNgay("x", tins, w.T("2026-11-30T12:00:00Z").getTime());
  assert.throws(() => kiemE4(d), /rơi khỏi mẫu/);
});

// Ma trận viết trước {chặng 1, 2, 3, 4, đầu cuối} × {chưa tới 0 %, 40 %, 60 %, 100 %} × {p50, p90} trên 5 tin: tin đã tới có độ
// trễ 1, 2, 3, 4, 5 phút theo thứ tự; tin chưa tới là các tin cuối, tuổi của tin thứ i là 100 + i phút.
//   0 %:   p50 3 · p90 4 + 0,6 × 1 = 4,6
//   40 %:  đã tới 1, 2, 3 → p50 (h = 2) 3 · p90 (h = 3,6) rơi vào tin chưa tới → «> 103′»
//   60 %:  đã tới 1, 2 → p50 (h = 2) «> 102′» · p90 «> 102′»
//   100 %: «> 100′» cả hai
const MA_TRAN_E4 = {
  0: [3, 4.6],
  0.4: [3, "> 103′ (chưa tới)"],
  0.6: ["> 102′ (chưa tới)", "> 102′ (chưa tới)"],
  1: ["> 100′ (chưa tới)", "> 100′ (chưa tới)"],
};

/** Dựng 5 tin cho chặng j (1..4) hoặc đầu cuối (0) với u tin cuối chưa tới. Giờ chạy = 0 + 10.000 phút. */
function nămTin(j, u) {
  const LUC = 10_000 * PHUT;
  const tins = [];
  for (let i = 0; i < 5; i++) {
    const chua = i >= 5 - u;
    const moc = [0, 0, 0, 0, 0];
    const tho = [0, 0, 0, 0, 0];
    if (j === 0) {
      moc[0] = LUC - (chua ? 100 + i : 10_000) * PHUT;
      for (let k = 1; k <= 4; k++) moc[k] = chua ? (k === 1 ? moc[0] : null) : moc[0] + k * ((i + 1) / 4) * PHUT;
      tho[0] = moc[0];
      tho[4] = chua ? null : moc[0] + (i + 1) * PHUT;
    } else {
      // mốc liền trước chặng j đặt sao cho tuổi = 100 + i; tin đã tới có chặng j = i + 1 phút
      for (let k = 0; k < j; k++) moc[k] = LUC - (chua ? 100 + i : 1_000) * PHUT;
      moc[j] = chua ? null : moc[j - 1] + (i + 1) * PHUT;
      for (let k = j + 1; k <= 4; k++) moc[k] = chua ? null : moc[j];
    }
    const nhom = moc[2] == null ? NHOM.chuaThanhTin : moc[3] == null ? NHOM.chuaDoc : moc[4] == null ? NHOM.choCloud : NHOM.xong;
    tins.push({ moc, tho: j === 0 ? tho : moc.slice(), kep: [false, false, false, false], nhom });
  }
  return { tins, luc: LUC };
}

test("E4 ma trận phân vị {chặng 1–4, đầu cuối} × {0 %, 40 %, 60 %, 100 % chưa tới} × {p50, p90}", () => {
  let dem = 0;
  for (const j of [1, 2, 3, 4, 0]) {
    for (const [ti, [m50, m90]] of Object.entries(MA_TRAN_E4)) {
      const u = Math.round(Number(ti) * 5);
      const { tins, luc } = nămTin(j, u);
      const d = tongNgay("x", tins, luc);
      const o = j === 0 ? d.dau_cuoi : d.chang[j - 1];
      const ten = j === 0 ? "đầu cuối" : `chặng ${j}`;
      assert.equal(o.p50, m50, `${ten} chưa tới ${ti * 100}% p50`);
      assert.equal(o.p90, m90, `${ten} chưa tới ${ti * 100}% p90`);
      dem += 2;
    }
  }
  assert.equal(dem, 40);
});

// ---------- E5 ----------

/** So tập mẫu của lệnh với tập vị từ sync (của `childFilterSql` truyền vào) chạy trên cùng DB. Lệch → «vị từ sync-cloud». */
async function kiemMauSync(w, locSync) {
  const ngays = [w.D("2026-11-28T01:00:00Z")];
  const { rows, dongs } = await doTuan(w, { ngays });
  const mau = new Set(rows.filter((r) => r.len_api).map((r) => r.offer_id));
  const loc = locSync("sale_offers", { coAnh: true });
  const { rows: r2 } = await trongChiDoc(c, (k) =>
    k.query(`SELECT offer_id FROM (SELECT * FROM sale_offers${loc}) s WHERE s.source = 'S03' AND s.kind IN ($1, $2) AND s.offer_id LIKE 'offer_bt22_e5_%'`,
      [HANG_SO.KIND_SALE, HANG_SO.KIND_RENT_LT]));
  const dich = new Set(r2.map((r) => r.offer_id));
  const loi = [];
  if ([...mau].sort().join() !== [...dich].sort().join()) loi.push(`vị từ sync-cloud: mẫu ${[...mau].sort()} ≠ sync ${[...dich].sort()}`);
  return { loi, mau, d: dongs[0] };
}

test("E5 mẫu = tin S03 bán, thuê dài qua vị từ sale_offers của sync-cloud; tin chỉ-ảnh đếm «không lên API»", async () => {
  const { loi, mau, d } = await kiemMauSync(W.e5, childFilterSql);
  assert.deepEqual(loi, []);
  assert.deepEqual([...mau].sort(), ["offer_bt22_e5_ban", "offer_bt22_e5_thue"]);
  assert.equal(d.n, 2);
  assert.equal(d.khong_len_api, 1);
});

test("E5 chiều đỏ: bản sao sync-cloud.mjs đổi vị từ IMAGE_ONLY_ROWS.sale_offers → «vị từ sync-cloud»", async () => {
  const sao = path.join(ROOT, "pipeline", `.sync-cloud-bt22-sao-${process.pid}.mjs`);
  const goc = readFileSync(path.join(ROOT, "pipeline/sync-cloud.mjs"), "utf8");
  const cu = 'sale_offers: `${q("offer_id")} NOT IN (${TIN_ANH})`,';
  assert.equal(goc.split(cu).length - 1, 1);
  writeFileSync(sao, goc.replace(cu, 'sale_offers: `${q("offer_id")} IN (${TIN_ANH})`,'));
  try {
    const m = await import(pathToFileURL(sao).href);
    const { loi } = await kiemMauSync(W.e5, m.childFilterSql);
    assert.ok(loi.some((x) => x.startsWith("vị từ sync-cloud")), loi.join(", "));
  } finally {
    rmSync(sao, { force: true });
  }
});

// ---------- E7 ----------

const CHUOI_CAM = [BI_MAT.offerId, BI_MAT.postId, BI_MAT.ten, BI_MAT.sdt, BI_MAT.chu, BI_MAT.nhom, "offer_bt22_", "bt22-"];

function kiemKhongLo(text) {
  for (const s of CHUOI_CAM) if (text.includes(s)) throw new assert.AssertionError({ message: `lộ mã tin hoặc dữ liệu người bán: «${s}»` });
  const ma = new Set(text.match(/S\d{2}/g) ?? []);
  if ([...ma].some((x) => x !== "S03")) throw new assert.AssertionError({ message: `lộ mã nguồn khác: ${[...ma]}` });
}

const bam = (f) => createHash("sha256").update(readFileSync(f)).digest("hex");

function chayCli(args, env) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8", env, timeout: 120_000 });
}

test("E7 bảng, JSON và ca lỗi không lộ mã tin, người bán, chữ bài, tên nhóm; chỉ mã S03; cloud chết, log chép giữ nguyên", () => {
  const w = W.e7;
  const homTam = mkdtempSync(path.join(tmpdir(), "bt22-home-"));
  const log = path.join(TAM, "e7-chep.log");
  copyFileSync(w.log, log);
  const truoc = { size: statSync(log).size, bam: bam(log), mtime: statSync(log).mtimeMs };
  const env = {
    PATH: process.env.PATH,
    HOME: homTam, // không có ~/.oneinvest/cloud.env: không khoá cloud nào trong tầm
    DATABASE_URL: DB_URL,
    CLOUD_SYNC_LOG: log,
    THUOC_VONG_PHUT_LUC: w.T("2026-11-30T12:00:00Z").toISOString(),
    SUPABASE_MGMT_TOKEN: "",
    SUPABASE_URL: "http://127.0.0.1:1",
    CLOUD_DB_URL: "postgres://x:x@127.0.0.1:1/x",
  };
  const ngay = w.D("2026-11-28T01:00:00Z");
  const bang = chayCli(["--ngay", ngay], env);
  const json = chayCli(["--ngay", ngay, "--json"], env);
  const loiCo = chayCli(["--ngay", "khong-phai-ngay"], env);
  assert.equal(bang.status, 1, bang.stderr); // ngày trọn đỏ (đầu cuối > 10′)
  assert.equal(json.status, 1, json.stderr);
  assert.equal(loiCo.status, 2);
  assert.match(bang.stdout, /n=1/);
  assert.equal(JSON.parse(json.stdout)[0].n, 1);
  for (const r of [bang, json, loiCo]) kiemKhongLo(r.stdout + r.stderr);
  const sau = { size: statSync(log).size, bam: bam(log), mtime: statSync(log).mtimeMs };
  assert.deepEqual(sau, truoc);
  rmSync(homTam, { recursive: true, force: true });
});

test("E7 chiều đỏ: đầu ra in thêm offer_id → «lộ mã tin»", () => {
  assert.throws(() => kiemKhongLo(`S03 2026-11-28 n=1 ${BI_MAT.offerId}`), /lộ mã tin/);
});

test("E7 giao dịch đo là READ ONLY: SHOW = on, INSERT qua cùng hàm thất bại", async () => {
  const ro = await trongChiDoc(c, (k) => k.query("SHOW transaction_read_only"));
  assert.equal(ro.rows[0].transaction_read_only, "on");
  await assert.rejects(
    trongChiDoc(c, (k) => k.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-bt22-ghi', 'ward', 'x', 'VN')`)),
    /read-only/,
  );
});

/** Nạp một mô-đun trong tiến trình con không khoá cloud, DB chết: phải thoát 0, im lặng. Ngược lại → «nạp vị từ chạy sync». */
function kiemNapKhongChay(tep) {
  const homTam = mkdtempSync(path.join(tmpdir(), "bt22-nap-"));
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(pathToFileURL(tep).href)});`], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, HOME: homTam, DATABASE_URL: "postgres://x:x@127.0.0.1:1/x" },
    timeout: 30_000,
  });
  rmSync(homTam, { recursive: true, force: true });
  if (r.status !== 0 || r.stdout !== "" || r.stderr !== "") {
    throw new assert.AssertionError({ message: `nạp vị từ chạy sync: thoát ${r.status}, «${(r.stdout + r.stderr).trim().slice(0, 200)}»` });
  }
}

test("E7 nạp lệnh và sync-cloud.mjs không chạy thân lượt sync (hai chiều)", () => {
  kiemNapKhongChay(SCRIPT);
  kiemNapKhongChay(path.join(ROOT, "pipeline/sync-cloud.mjs"));
  const sao = path.join(ROOT, "pipeline", `.sync-cloud-bt22-than-${process.pid}.mjs`);
  const goc = readFileSync(path.join(ROOT, "pipeline/sync-cloud.mjs"), "utf8");
  const rao = "if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {";
  assert.equal(goc.split(rao).length - 1, 1);
  writeFileSync(sao, goc.replace(rao, "if (true) {"));
  try {
    assert.throws(() => kiemNapKhongChay(sao), /nạp vị từ chạy sync/);
  } finally {
    rmSync(sao, { force: true });
  }
});
