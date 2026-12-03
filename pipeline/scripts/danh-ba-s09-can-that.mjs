#!/usr/bin/env node
// danh-ba-s09-can-that.mjs — DA43 nap-s09-can-cao-tang-vao-danh-ba E2, E10 (Task 6): trên bản chép DB máy thu áp 144, đếm đầu vào bước
// căn bằng bộ đếm độc lập (đọc thẳng bản thu, không import pipeline/lib/s09*), dựng danh bạ (dung() với lệnh tay lần đầu), rồi đếm
// bảy phần mỗi phần một câu SQL riêng, các ngưỡng của AC-10 (bản Mạnh sửa 30/11 «Đếm riêng»), mẫu năm khuôn mã và chạy lại cùng số.
// DB máy thu chỉ bị đọc. Chỉ in số — không tên nguồn, không mã căn, không tên toà. Lệch một ô → thoát 1 nêu ô.
//   node pipeline/scripts/danh-ba-s09-can-that.mjs --tran-phut 40
//   Chiều đỏ (mỗi cờ phải làm lượt thoát 1 nêu đúng tên):
//     --xoa-mot-can   bớt một căn khỏi mọi bản ghi của một tầng trong stg bản chép → E2 nêu ô «căn»
//     --bo-phan <p>   bỏ một phần khỏi phép cộng (ma_hong|toa_chua_noi|toa_chua_tron|trung_khoa|bi_danh|duc_moi|cho_the) → nêu phần thiếu
//     --tach-loai-het xoá mọi dấu tách «.» «_» trong mã căn của stg bản chép trước khi dựng → ngưỡng «mã hỏng»
//     --lech-tang     sau khi dựng, dời bí danh S09 của cặp mẫu sang căn cùng trục tầng +1 → «sai khớp»
//     --lech-tang16   sau khi dựng, đổi tầng gốc S16 (bản chép) của 1/10 cặp mẫu sang tầng +1 → «sai khớp» (GS 03/12)
//     --lech-so-cham  sau khi dựng, dời bí danh S09 của 1/4 cặp mẫu ở toà có dấu chấm sang căn khác số cùng tầng → «sai khớp» (GS 03/12)
//     --mau-qua-tran  coi câu mau_cap như quá trần → ô «mẫu năm khuôn đo được» phải đỏ, KẾT không đạt (GS 02/12)
//     --xoa-mot-the   sau khi dựng, xoá một thẻ căn lệch trong bản chép → ô «thẻ căn lệch (một thẻ mỗi toà)»
//   --giu-db          E11: dựng DB GIỮ LẠI oneinvest_s09canui từ bản mẫu, chạy trọn lượt trên đó, không xoá — để mở app ở cổng riêng
//                     chụp /ops/registry. Xoá sau khi chụp: bash db/db-thu.sh oneinvest_s09canui --xoa
//   --do-cham         dò câu chậm (GS phán vòng sửa 2, 30/11): mỗi câu một giao dịch có statement_timeout 300 s, quá hạn ghi «>300 s» rồi
//                     chạy tiếp; bỏ lượt chạy lại của bước 7; cuối lượt in bảng giây từng câu và tổng phút.
//   --dem             lệnh đếm CHỈ ĐỌC (hợp đồng §Đường đo; lệnh kiểm sau của hồ sơ áp): chạy thẳng trên DATABASE_URL (DB oneinvest* máy
//                     này, kể cả máy thu), giao dịch read-only — không áp, không dựng; in E2, bảy phần, ngưỡng và mẫu.
// Bản chép: script tự chạy lại mình qua `db/db-thu.sh oneinvest_suite_s09can --chay` — DB của lượt sinh bằng `createdb -T` từ bản mẫu
// oneinvest_suite_mau (cùng khuôn danh-ba-s09-toa-that.mjs của DA42), xoá khi lệnh dừng.
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import pg from "pg";
import { GOC, MAY_CHU, apTep } from "./db-thu-dbv.mjs";
import { dung, KHU_MAC_DINH } from "../danh-ba-vat-the.mjs";
import { docDauVaoCan } from "../lib/s09-can-cao-tang.mjs";
// Mẫu năm khuôn: số căn phía S16 suy từ trường thô, không qua tachMa; các ô của mẫu là hàm thuần có test riêng (vòng 2 t12, t13).
import { bangCon, chonMau, khuon, oMau } from "../lib/s09-can-cao-tang-mau.mjs";

const arg = (t, m = null) => { const i = process.argv.indexOf(t); return i > 0 ? process.argv[i + 1] : m; };
const co = (t) => process.argv.includes(t);
const TRAN_PHUT = Number(arg("--tran-phut", "40"));
const TRONG = process.env.S09CAN_THAT_TRONG === "1";
const SNAP = process.env.S09_SNAP ?? "/Users/manhphan/dev/onehub-invest/collector/snapshots/vn";
const PHAN = ["ma_hong", "toa_chua_noi", "toa_chua_tron", "trung_khoa", "bi_danh", "duc_moi", "cho_the"];
// Dải và ngưỡng NGUYÊN VĂN hợp đồng AC-10 (Cổng Phạm vi 26/11, sửa đổi «Đếm riêng» 30/11) — không nới ở đây.
const DAI = { san: 250000, tran: 349493 };
const NGUONG = { ma_hong: 0.015, trung_khoa: 0.015, tang_ma_khac_item: 0.08, chua_tron_chua_noi: 0.05, vao: 0.90, khop: 0.90, sai_khop: 0.01 };
const MAU = { toi_da: 40, toi_thieu: 20, hat: ["da43-mau-1", "da43-mau-2"] };

const loi = [];
const o = (ten, thuc, ok, ghi = "") => { console.log(`${ok ? "  " : "✗ "}${ten}: ${thuc}${ghi ? ` (${ghi})` : ""}`); if (!ok) loi.push(ten); };
const tl = (a, b) => (b ? a / b : 0);
const pt = (x) => `${(x * 100).toFixed(2)}%`;

const DB_GIU = "oneinvest_s09canui";
const DEM = co("--dem");
const DO_CHAM = co("--do-cham");
const DOT_BIEN = ["--xoa-mot-can", "--tach-loai-het", "--lech-tang", "--lech-tang16", "--lech-so-cham", "--xoa-mot-the", "--mau-qua-tran"].filter(co);
if (DEM && (co("--giu-db") || DOT_BIEN.length || arg("--bo-phan"))) {
  console.error("từ chối: --dem chỉ đọc, không đi cùng --giu-db, --xoa-mot-can, --tach-loai-het, --lech-tang, --lech-tang16, --lech-so-cham, --bo-phan"); process.exit(2);
}
if (arg("--bo-phan") && !PHAN.includes(arg("--bo-phan"))) { console.error(`từ chối: --bo-phan nhận ${PHAN.join("|")}`); process.exit(2); }
if (!TRONG && !DEM) {
  let r;
  const env = { ...process.env, S09CAN_THAT_TRONG: "1" };
  if (co("--giu-db")) {
    const dx = (...a) => spawnSync("docker", ["exec", "-e", "PGPASSWORD=oneinvest", "one-invest-db", ...a], { encoding: "utf8" });
    dx("dropdb", "-U", "oneinvest", "-h", "localhost", "--if-exists", "--force", DB_GIU);
    const t = dx("createdb", "-U", "oneinvest", "-h", "localhost", "-T", "oneinvest_suite_mau", DB_GIU);
    if (t.status !== 0) { console.error(`danh-ba-s09-can-that: không dựng được ${DB_GIU} từ bản mẫu: ${t.stderr.trim()}`); process.exit(2); }
    r = spawnSync(process.execPath, process.argv.slice(1), { cwd: GOC, stdio: "inherit", timeout: TRAN_PHUT * 60_000, killSignal: "SIGTERM",
      env: { ...env, DATABASE_URL: `${MAY_CHU}/${DB_GIU}` } });
    console.log(`danh-ba-s09-can-that: GIỮ ${DB_GIU} cho E11; xoá sau khi chụp: bash db/db-thu.sh ${DB_GIU} --xoa`);
  } else {
    r = spawnSync("bash", [join(GOC, "db/db-thu.sh"), "oneinvest_suite_s09can", "--chay", process.execPath, ...process.argv.slice(1)],
      { cwd: GOC, stdio: "inherit", env, timeout: TRAN_PHUT * 60_000, killSignal: "SIGTERM" });
  }
  if (r.error?.code === "ETIMEDOUT" || r.signal === "SIGTERM") { console.error(`danh-ba-s09-can-that: vượt trần ${TRAN_PHUT} phút`); process.exit(4); }
  process.exit(r.status ?? 1);
}

const TEN = new URL(process.env.DATABASE_URL ?? "postgres://x/").pathname.slice(1);
if (DEM) {
  if (!/^oneinvest(_[a-z0-9_]+)?$/.test(TEN)) { console.error(`từ chối: --dem cần DATABASE_URL tới DB oneinvest* trên máy này (đang «${TEN}»)`); process.exit(2); }
} else if (!/^oneinvest_suite_s09can_[0-9]+$/.test(TEN) && TEN !== DB_GIU) { console.error(`từ chối: DB «${TEN}» không phải DB của lượt db-thu --chay`); process.exit(2); }
const URL_THU = `${MAY_CHU}/${TEN}`;
const c = new pg.Client({ connectionString: URL_THU });
await c.connect();
const q = async (sql, a = []) => (await c.query(sql, a)).rows;
const mot = async (sql, a = []) => Object.values((await q(sql, a))[0] ?? {})[0];
if (DEM) await c.query("SET default_transaction_read_only = on");

// ---- Bộ đếm độc lập (E2): đọc thẳng bản thu trên đĩa, luật chọn bản và luật tách viết lại, không import pipeline/lib/s09* ----
const b0 = (s) => String(s ?? "").trim().toUpperCase().replace(/^0+(?=[0-9A-Z])/, "");
const KHUON_TANG = /^[0-9]+[A-Z]?$/;
function tachDocLap(ma, tangItem) {
  const s = String(ma ?? "").trim();
  let i = -1;
  for (let k = s.length - 1; k >= 0; k--) if (s[k] === "." || s[k] === "_") { i = k; break; }
  if (i < 0) return null;
  const so = b0(s.slice(i + 1));
  if (!so) return null;
  const doan = b0(s.slice(0, i).toUpperCase().split(/[-._]/).at(-1));
  const tItem = b0(tangItem);
  const tuMa = KHUON_TANG.test(doan);
  const tang = tuMa ? doan : tItem;
  return { tang, so, lech: tuMa && KHUON_TANG.test(tItem) && tang !== tItem };
}
async function demDocLap(banThu, xoaCan) {
  const tang = new Map(); // tầng → { tot, rong, loi, best:{nonEmpty, fetched, snap, dong, meta, data} }
  for (const snap of banThu) {
    const dir = join(SNAP, snap);
    if (!existsSync(dir)) {
      // Lượt dò (GS phán 30/11): máy dò có thể thiếu bản thu thô (bản thu không rời máy thu); chỉ lấy giây, bỏ đếm độc lập E2.
      if (DO_CHAM) { console.log(`do-cham: bỏ qua đếm độc lập E2 — thiếu bản thu ${snap}`); return null; }
      throw new Error(`E2: thiếu thư mục bản thu ${snap}`);
    }
    let dong = 0;
    for (const f of readdirSync(dir).filter((x) => /^items-\d+\.json\.gz$/.test(x)).sort()) {
      const d = JSON.parse(gunzipSync(readFileSync(join(dir, f))).toString("utf8"));
      for (const it of Array.isArray(d) ? d : d.items) {
        dong++;
        if (!it || it.kind !== "can-cao-tang") continue;
        const hl = String(it.payload?.code ?? it.payload?.meta?.code ?? "") === "200" && Array.isArray(it.payload?.data);
        let t = tang.get(it.sourceId);
        if (!t) tang.set(it.sourceId, (t = { tot: false, rong: false, best: null }));
        if (!hl) continue;
        const data = xoaCan && it.sourceId === xoaCan.tang ? it.payload.data.filter((x) => x?.id !== xoaCan.can) : it.payload.data;
        if (it.payload.data.length > 0) t.tot = true; else t.rong = true;
        const ung = { ne: it.payload.data.length > 0, f: Date.parse(it.fetchedAt ?? "") || 0, snap, dong, meta: it.meta ?? {}, data };
        const b = t.best;
        const hon = !b || (ung.ne !== b.ne ? ung.ne : ung.f !== b.f ? ung.f > b.f : ung.snap !== b.snap ? ung.snap > b.snap : ung.dong > b.dong);
        if (hon) t.best = ung;
      }
    }
  }
  const goi1 = await q("SELECT DISTINCT toa_id, du_an_id, tang_id FROM v_s09_db_tang");
  const toaDuAn = new Map();
  const r = { du_an: 0, toa: 0, tang_tot: 0, tang_rong: 0, tang_loi: 0, tang_chua_goi: 0, can: 0, tach_duoc: 0, ma_hong: 0, khoa_duy_nhat: 0,
    trung_khoa: 0, tang_ma_khac_item: 0 };
  for (const g of goi1) {
    if (!toaDuAn.has(g.toa_id)) toaDuAn.set(g.toa_id, g.du_an_id);
    const t = tang.get(g.tang_id);
    if (t?.tot) r.tang_tot++; else if (t?.rong) r.tang_rong++; else if (t) r.tang_loi++; else r.tang_chua_goi++;
  }
  const can = new Map(); // id căn → { snap, toa, duAn, ma, tangTen }
  for (const [, t] of tang) {
    if (!t.best?.ne) continue;
    for (const x of t.best.data) {
      const id = String(x?.id ?? "").trim();
      if (!id) continue;
      const cu = can.get(id);
      if (!cu || t.best.snap > cu.snap) can.set(id, { snap: t.best.snap, toa: t.best.meta.toaId, duAn: t.best.meta.duAnId, ma: x.code, tangTen: t.best.meta.tangTen });
    }
  }
  const khoa = new Set();
  for (const [id, x] of [...can].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (!toaDuAn.has(x.toa)) toaDuAn.set(x.toa, x.duAn);
    r.can++;
    const t = tachDocLap(x.ma, x.tangTen);
    if (!t) { r.ma_hong++; continue; }
    r.tach_duoc++;
    if (t.lech) r.tang_ma_khac_item++;
    const k = `${x.toa}|${t.tang}|${t.so}`;
    if (khoa.has(k)) r.trung_khoa++; else { khoa.add(k); r.khoa_duy_nhat++; }
    void id;
  }
  r.toa = toaDuAn.size;
  r.du_an = new Set(toaDuAn.values()).size;
  return r;
}

// Thẻ đếm theo mã thẻ, MỌI trạng thái (miễn DBS-AC-6 có lý do trong scripts/ops-local-dong-bang.test.mjs): duyệt thẻ căn lệch không đổi
// dữ liệu (căn vẫn ngoài danh bạ), nên thẻ đã duyệt vẫn là phần «chờ thẻ» của phép cộng.
// ---- Bảy phần, mỗi phần một câu SQL riêng (luật tách viết lại bằng SQL, xếp theo thứ tự của AC-10) ----
const B0 = (x) => `regexp_replace(upper(btrim(${x})), '^0+(?=[0-9A-Z])', '')`;
const SQL_CAN = `
  WITH tt AS (SELECT source_id,
                     bool_or(COALESCE(payload ->> 'code', payload -> 'meta' ->> 'code', '') = '200' AND jsonb_typeof(payload -> 'data') = 'array') AS hl
                FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang' GROUP BY 1),
  toa_tron AS (SELECT g.toa_id, bool_and(COALESCE(tt.hl, false)) AS tron FROM (SELECT DISTINCT toa_id, tang_id FROM v_s09_db_tang) g
                 LEFT JOIN tt ON tt.source_id = g.tang_id GROUP BY 1),
  bd AS (SELECT substring(a.value FROM 13) AS toa_id, a.object_key AS bk FROM registry_aliases a JOIN buildings b ON b.building_key = a.object_key
          WHERE a.retired_at IS NULL AND a.source = 'S09' AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-toa/%' AND b.status = 'active'),
  v AS (SELECT v.*, btrim(v.ma) AS s FROM v_s09_db_can_cao_tang v),
  t1 AS (SELECT v.du_an_id, v.toa_id, v.can_id, v.ma, v.tang_ten,
                (v.s !~ '[._]' OR btrim(regexp_replace(v.s, '^.*[._]', '')) = '') AS ma_hong,
                ${B0("regexp_replace(v.s, '^.*[._]', '')")} AS so,
                ${B0("regexp_replace(regexp_replace(upper(v.s), '[._][^._]*$', ''), '^.*[-._]', '')")} AS doan,
                ${B0("COALESCE(v.tang_ten, '')")} AS t_item
           FROM v),
  t2 AS (SELECT t1.*, CASE WHEN doan ~ '^[0-9]+[A-Z]?$' THEN doan ELSE t_item END AS tang, bd.bk,
                (bd.bk IS NOT NULL) AS noi, (tr.toa_id IS NOT NULL AND tr.tron) AS tron
           FROM t1 LEFT JOIN bd USING (toa_id) LEFT JOIN toa_tron tr USING (toa_id))
  SELECT t2.*, CASE WHEN NOT ma_hong THEN row_number() OVER (PARTITION BY toa_id, tang, so, ma_hong ORDER BY can_id COLLATE "C") END AS rn
    FROM t2`;
// Lượt bản chép (ghi được): bảng tạm chép một lần mỗi lượt đếm để mỗi phần vẫn là một câu riêng mà không tính lại view; --dem (chỉ đọc,
// không tạo được bảng tạm) đọc thẳng câu gốc.
let CAN = `(${SQL_CAN})`;
const BI_S09 = `(SELECT substring(value FROM 13) AS can_id, object_key FROM registry_aliases
                  WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'danh-ba-can/%')`;
const KHAC = `EXISTS (SELECT 1 FROM registry_aliases o WHERE o.object_key = a.object_key AND o.retired_at IS NULL AND o.kind = 'ma_nguon' AND o.source <> 'S09')`;
const LINK_NOI = `EXISTS (SELECT 1 FROM project_links l WHERE l.source = 'S09' AND l.source_project_id = x.du_an_id AND l.status = 'noi')`;
const THE_DA42 = `EXISTS (SELECT 1 FROM review_queue WHERE item_type = 'entity_match' AND item_id LIKE 's09-toa%'
                    AND (item_id LIKE '%:' || x.toa_id OR COALESCE(evidence -> 'toa_ids', '[]'::jsonb) ? x.toa_id))`;
const VAO = `x.noi AND x.tron AND x.rn = 1`;
// Hai căn S09 khác khoá về MỘT căn có sẵn (căn trước giữ chỗ, Hỏi-5): căn chưa có bí danh mà căn có sẵn cùng trục-tầng (hay cùng mã khi
// không trục) đã mang bí danh S09 của căn khác. Mỗi hàm trả một dòng (can_id) cho mỗi dòng căn khớp; `loc` thêm điều kiện lên x.
// Câu cũ (tương quan, chạy từng dòng — treo quá 40′ trên ~225k căn, 30/11) chỉ giữ để so tương đương trên tập con.
// `bi` = nguồn bí danh S09: mặc định câu con BI_S09; phép so tương đương truyền bảng tạm cùng nội dung có index (xem soTuongDuong).
const sqlTrungVeMotCanCu = (loc, bi = BI_S09) => `
    SELECT x.can_id FROM ${CAN} x
     WHERE ${VAO} ${loc} AND NOT EXISTS (SELECT 1 FROM ${bi} b WHERE b.can_id = x.can_id)
       AND EXISTS (SELECT 1 FROM units u JOIN ${bi} b2 ON b2.object_key = u.unit_key AND b2.can_id <> x.can_id
                    WHERE u.building_key = x.bk AND u.status = 'active' AND (
                      (u.stack_key IS NOT NULL AND ${B0("u.floor")} = x.tang AND EXISTS (SELECT 1 FROM registry_aliases sa WHERE sa.object_key = u.stack_key
                         AND sa.kind = 'ma_nguon' AND sa.retired_at IS NULL AND ${B0("regexp_replace(sa.value, '^.*/', '')")} = x.so))
                      OR (u.stack_key IS NULL AND EXISTS (SELECT 1 FROM registry_aliases oa WHERE oa.object_key = u.unit_key AND oa.kind = 'ma_nguon'
                         AND oa.retired_at IS NULL AND oa.source <> 'S09' AND upper(btrim(substring(oa.value FROM position('/' IN oa.value) + 1))) = upper(btrim(x.ma))))
                      OR (u.stack_key IS NULL AND EXISTS (SELECT 1 FROM ${CAN} y WHERE y.can_id = b2.can_id AND upper(btrim(y.ma)) = upper(btrim(x.ma))))))`;
// Câu theo tập (cùng luật): tính trước bí danh S09, căn có bí danh S09, số trục chuẩn hoá và mã nguồn khác của căn không trục, rồi nối
// bằng phép bằng (hash join) thay vì EXISTS lồng từng dòng. `rid` giữ bội số dòng như câu cũ. Không DDL — chạy được cả ở --dem chỉ đọc.
const sqlTrungVeMotCan = (loc) => `
    WITH bi AS MATERIALIZED (SELECT substring(value FROM 13) AS can_id, object_key FROM registry_aliases
                               WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'danh-ba-can/%'),
    xx AS MATERIALIZED (SELECT row_number() OVER () AS rid, x.can_id, x.bk, x.tang, x.so, upper(btrim(x.ma)) AS ma_u FROM ${CAN} x
                         WHERE ${VAO} ${loc} AND NOT EXISTS (SELECT 1 FROM bi b WHERE b.can_id = x.can_id)),
    uu AS MATERIALIZED (SELECT u.unit_key, u.building_key, u.stack_key, ${B0("u.floor")} AS tang, b2.can_id AS can_b2
                          FROM units u JOIN bi b2 ON b2.object_key = u.unit_key WHERE u.status = 'active'),
    truc AS MATERIALIZED (SELECT DISTINCT sa.object_key AS stack_key, ${B0("regexp_replace(sa.value, '^.*/', '')")} AS so FROM registry_aliases sa
                           WHERE sa.kind = 'ma_nguon' AND sa.retired_at IS NULL AND sa.object_key IN (SELECT stack_key FROM uu WHERE stack_key IS NOT NULL)),
    khac AS MATERIALIZED (SELECT DISTINCT oa.object_key, upper(btrim(substring(oa.value FROM position('/' IN oa.value) + 1))) AS ma_u FROM registry_aliases oa
                           WHERE oa.kind = 'ma_nguon' AND oa.retired_at IS NULL AND oa.source <> 'S09'
                             AND oa.object_key IN (SELECT unit_key FROM uu WHERE stack_key IS NULL)
                           UNION
                           SELECT uu.unit_key, upper(btrim(y.ma)) FROM uu JOIN ${CAN} y ON y.can_id = uu.can_b2 WHERE uu.stack_key IS NULL),
    -- Khoá đích tính trước (toà, tầng, số) và (toà, mã) rồi mới nối với căn chưa có bí danh — nối theo toà trước làm mỗi toà nhân chéo mọi
    -- căn (lượt dò M5 01/12: câu toàn tập quá 300 s, tập con 0,2 s).
    dich_truc AS MATERIALIZED (SELECT DISTINCT uu.building_key, uu.tang, t.so, uu.can_b2 FROM uu JOIN truc t ON t.stack_key = uu.stack_key
                                WHERE uu.stack_key IS NOT NULL),
    dich_ma AS MATERIALIZED (SELECT DISTINCT uu.building_key, k.ma_u, uu.can_b2 FROM uu JOIN khac k ON k.object_key = uu.unit_key
                              WHERE uu.stack_key IS NULL),
    khop AS (SELECT xx.rid FROM xx JOIN dich_truc d ON d.building_key = xx.bk AND d.tang = xx.tang AND d.so = xx.so AND d.can_b2 <> xx.can_id
             UNION
             SELECT xx.rid FROM xx JOIN dich_ma d ON d.building_key = xx.bk AND d.ma_u = xx.ma_u AND d.can_b2 <> xx.can_id)
    SELECT xx.can_id FROM xx JOIN khop USING (rid)`;
// ---- Đo giây từng câu (GS phán vòng sửa 2, 30/11) ----
// Mọi câu của bảy phần, danh bạ, ngưỡng và mẫu đi qua `chay(tên, …)`: ghi giây vào GIAY. Với --do-cham mỗi câu chạy trong giao dịch riêng
// có `SET LOCAL statement_timeout = 300s`; câu quá hạn ghi «>300 s», trả null và lượt CHẠY TIẾP câu sau, để một lượt ra đủ mọi câu chậm.
const GIAY = [];
// `bam: true` (câu theo tập): CTE vật chất hoá không có thống kê, bộ lập kế hoạch ước 1 dòng và nối hai CTE bằng Nested Loop không index
// (bậc hai). Tắt nestloop trong giao dịch riêng của câu ấy để buộc hash join; câu tương quan cũ giữ kế hoạch mặc định.
async function chay(ten, sql, a = [], { bam = false } = {}) {
  const t = Date.now();
  if (!DO_CHAM && !bam) {
    const r = (await c.query(sql, a)).rows;
    GIAY.push([ten, (Date.now() - t) / 1000]);
    return r;
  }
  await c.query("BEGIN");
  if (DO_CHAM) await c.query("SET LOCAL statement_timeout = '300s'");
  if (bam) await c.query("SET LOCAL enable_nestloop = off");
  try {
    const r = (await c.query(sql, a)).rows;
    await c.query("COMMIT");
    GIAY.push([ten, (Date.now() - t) / 1000]);
    return r;
  } catch (e) {
    await c.query("ROLLBACK");
    if (e.code !== "57014") throw e;
    GIAY.push([ten, ">300 s"]);
    console.log(`  ⏱ ${ten}: >300 s`);
    return null;
  }
}
const dem = async (ten, sql, a = []) => { const r = await chay(ten, sql, a); return r ? Object.values(r[0] ?? {})[0] : null; };

// ---- Câu theo tập cho các phần từng chạy tương quan từng dòng (GS phán vòng sửa 2): mỗi cặp cu/moi trả cột `k` cho từng dòng được đếm;
// câu cũ chỉ chạy trên tập con để so tương đương. `loc` là điều kiện thêm lên x (hay lên u ở căn hai khoá).
const W_BI = `bi AS MATERIALIZED (SELECT substring(value FROM 13) AS can_id, object_key FROM registry_aliases
                WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value LIKE 'danh-ba-can/%')`;
const W_KH = `kh AS MATERIALIZED (SELECT DISTINCT object_key FROM registry_aliases WHERE retired_at IS NULL AND kind = 'ma_nguon' AND source <> 'S09')`;
const W_TK = `tk AS MATERIALIZED (SELECT DISTINCT u.building_key FROM units u JOIN registry_aliases a ON a.object_key = u.unit_key
                WHERE u.status = 'active' AND a.retired_at IS NULL AND a.kind = 'ma_nguon' AND a.source <> 'S09')`;
const TOA_KHAC = `EXISTS (SELECT 1 FROM units u JOIN registry_aliases a ON a.object_key = u.unit_key WHERE u.building_key = x.bk AND u.status = 'active'
                     AND a.retired_at IS NULL AND a.kind = 'ma_nguon' AND a.source <> 'S09')`;
const KH_CO = `EXISTS (SELECT 1 FROM kh WHERE kh.object_key = a.object_key)`;
const TK_CO = `x.bk IN (SELECT building_key FROM tk)`;
const HAI_KHOA_K = `u.building_key::text || '|' || u.stack_key::text || '|' || COALESCE(u.floor::text, '')`;
const CAP = {
  // Câu cũ đọc bí danh S09 từ bảng tạm pg_temp.bi_s09_so (đúng nội dung BI_S09, có index): câu con BI_S09 lọc `value LIKE …` không đi
  // index nên mỗi dòng căn × mỗi căn trong toà quét lại registry_aliases — quá 300 s cả trên một dự án ≤ 1.000 căn (lượt dò M5 01/12 @1f690076f).
  // Luật của câu cũ (NOT EXISTS / EXISTS tương quan từng dòng) giữ nguyên; chỉ nguồn bí danh đổi.
  trung_ve_mot_can: { cu: (loc) => sqlTrungVeMotCanCu(loc, "pg_temp.bi_s09_so"), moi: sqlTrungVeMotCan, k: "can_id" },
  bi_danh: {
    cu: (loc) => `SELECT x.can_id AS k FROM ${CAN} x JOIN ${BI_S09} a USING (can_id) WHERE ${VAO} ${loc} AND ${KHAC}`,
    moi: (loc) => `WITH ${W_BI}, ${W_KH} SELECT x.can_id AS k FROM ${CAN} x JOIN bi a USING (can_id) WHERE ${VAO} ${loc} AND ${KH_CO}` },
  duc_moi: {
    cu: (loc) => `SELECT x.can_id AS k FROM ${CAN} x JOIN ${BI_S09} a USING (can_id) WHERE ${VAO} ${loc} AND NOT ${KHAC}`,
    moi: (loc) => `WITH ${W_BI}, ${W_KH} SELECT x.can_id AS k FROM ${CAN} x JOIN bi a USING (can_id) WHERE ${VAO} ${loc} AND NOT ${KH_CO}` },
  khop_mau_so: {
    cu: (loc) => `SELECT x.can_id AS k FROM ${CAN} x WHERE ${VAO} ${loc} AND ${TOA_KHAC}`,
    moi: (loc) => `WITH ${W_TK} SELECT x.can_id AS k FROM ${CAN} x WHERE ${VAO} ${loc} AND ${TK_CO}` },
  khop_tu_so: {
    cu: (loc) => `SELECT x.can_id AS k FROM ${CAN} x JOIN ${BI_S09} a USING (can_id) WHERE ${VAO} ${loc} AND ${KHAC} AND ${TOA_KHAC}`,
    moi: (loc) => `WITH ${W_BI}, ${W_KH}, ${W_TK} SELECT x.can_id AS k FROM ${CAN} x JOIN bi a USING (can_id) WHERE ${VAO} ${loc} AND ${KH_CO} AND ${TK_CO}` },
  toa_co_nguon_khac: {
    cu: (loc) => `SELECT DISTINCT x.toa_id AS k FROM ${CAN} x WHERE x.noi ${loc} AND ${TOA_KHAC}`,
    moi: (loc) => `WITH ${W_TK} SELECT DISTINCT x.toa_id AS k FROM ${CAN} x WHERE x.noi ${loc} AND ${TK_CO}` },
  // Căn hai khoá: hai căn đang hoạt động cùng toà, cùng trục, cùng tầng mà một căn mang bí danh S09 cao tầng.
  can_hai_khoa: {
    cu: (loc) => `SELECT ${HAI_KHOA_K} AS k FROM units u WHERE u.status = 'active' AND u.stack_key IS NOT NULL ${loc}
                   GROUP BY u.building_key, u.stack_key, u.floor HAVING count(*) > 1 AND bool_or(EXISTS (SELECT 1 FROM ${BI_S09} b WHERE b.object_key = u.unit_key))`,
    moi: (loc) => `WITH ${W_BI}, bo AS MATERIALIZED (SELECT DISTINCT object_key FROM bi)
                   SELECT ${HAI_KHOA_K} AS k FROM units u LEFT JOIN bo ON bo.object_key = u.unit_key WHERE u.status = 'active' AND u.stack_key IS NOT NULL ${loc}
                   GROUP BY u.building_key, u.stack_key, u.floor HAVING count(*) > 1 AND bool_or(bo.object_key IS NOT NULL)` },
};
const demTap = async (ten) => {
  const r = await chay(ten, `SELECT count(*)::int FROM (${CAP[ten].moi("")}) z`, [], { bam: true });
  return r ? Object.values(r[0] ?? {})[0] : null;
};
// Ô tương đương: câu cũ và câu mới trên cùng tập con (hai dự án ≤ 5.000 căn vào; căn hai khoá: các toà của hai dự án đó), so từng dòng.
// trung_ve_mot_can: câu cũ tương quan từng dòng quá 300 s cả trên tập con hai dự án (lượt dò M5 01/12) → tập con riêng MỘT dự án
// ≤ 1.000 căn vào (dự án lớn nhất dưới trần), cùng câu so.
// Tập so phải có ca thật (GS phán sau lượt dò M5 @21c22577b: trung_ve_mot_can và bi_danh in «0 · 0 dòng» — xanh vì hai tập rỗng):
// mỗi cặp nhận thêm dự án NHỎ NHẤT (theo số căn vào) có ít nhất một dòng câu mới trên toàn tập; tập so rỗng thì ô ✗ nêu rõ.
// Miễn: can_hai_khoa — trạng thái lành của nó LÀ rỗng (không sinh căn hai khoá), nên rỗng không phải lỗi bàn đo.
const TAP_NHO = new Set(["trung_ve_mot_can"]);
const RONG_DUOC = new Set(["can_hai_khoa"]);
async function duAnCoCa(ten) {
  const cap = CAP[ten];
  const [cot, kcot] = ten === "toa_co_nguon_khac" ? ["toa_id", "k"] : ["can_id", cap.k ?? "k"];
  const r = await chay(`${ten} dự án có ca (toàn tập)`, `
    WITH hit AS (${cap.moi("")})
    SELECT x.du_an_id FROM ${CAN} x
     WHERE ${VAO} AND x.du_an_id IN (SELECT y.du_an_id FROM ${CAN} y WHERE y.${cot} IN (SELECT ${kcot} FROM hit))
     GROUP BY 1 ORDER BY count(*), 1 LIMIT 1`, [], { bam: true });
  return (r ?? []).map((x) => x.du_an_id);
}
async function soTuongDuong() {
  const da = ((await chay("tap_con_du_an", `SELECT x.du_an_id FROM ${CAN} x WHERE ${VAO} GROUP BY 1 HAVING count(*) <= 5000 ORDER BY count(*) DESC, 1 LIMIT 2`)) ?? [])
    .map((r) => r.du_an_id);
  const daNho = ((await chay("tap_con_du_an_nho", `SELECT x.du_an_id FROM ${CAN} x WHERE ${VAO} GROUP BY 1 HAVING count(*) <= 1000 ORDER BY count(*) DESC, 1 LIMIT 1`)) ?? [])
    .map((r) => r.du_an_id);
  await c.query("DROP TABLE IF EXISTS pg_temp.bi_s09_so");
  await c.query(`CREATE TEMP TABLE bi_s09_so AS ${BI_S09.slice(1, -1)}`);
  await c.query("CREATE INDEX ON pg_temp.bi_s09_so (can_id)");
  await c.query("CREATE INDEX ON pg_temp.bi_s09_so (object_key)");
  await c.query("ANALYZE pg_temp.bi_s09_so");
  const bk = ((await chay("tap_con_toa", `SELECT DISTINCT x.bk FROM ${CAN} x WHERE x.du_an_id = ANY($1) AND x.bk IS NOT NULL`, [da])) ?? []).map((r) => r.bk);
  for (const [ten, cap] of Object.entries(CAP)) {
    let coCa = RONG_DUOC.has(ten) ? [] : await duAnCoCa(ten);
    // Dữ liệu thật không có ca trung_ve_mot_can (lượt dò M5 @cc75957db: toàn tập 0·0) → CẤY một ca đã biết (GS phán 01/12): chép một
    // dòng căn đã mang bí danh S09 trong bảng tạm can_x thành căn thứ hai, khoá khác, cùng toà-tầng-số → căn chép trùng về đúng căn
    // có sẵn của dòng gốc. Chỉ bảng tạm của phiên (không đụng stg, không đụng bước căn); xoá ngay sau phép so.
    const cay = ten === "trung_ve_mot_can" && !coCa.length ? await cayTrung() : null;
    if (cay) coCa = [cay.du_an_id];
    const tap = [...new Set([...(TAP_NHO.has(ten) ? daNho : da), ...coCa])];
    const [loc, a] = ten === "can_hai_khoa" ? ["AND u.building_key = ANY($1)", [bk]] : ["AND x.du_an_id = ANY($1)", [tap]];
    const lay = async (vai) => { const r = await chay(`${ten} ${vai} (tập con)`, cap[vai](loc), a, { bam: vai === "moi" }); return r && r.map((x) => String(x[cap.k ?? "k"])).sort(); };
    let cu, moi;
    try { cu = await lay("cu"); moi = await lay("moi"); }
    finally { if (cay) await c.query("DELETE FROM pg_temp.can_x WHERE can_id = $1", [cay.id]); }
    const bang = !!cu && !!moi && cu.length === moi.length && cu.every((v, i) => v === moi[i]);
    const rong = !RONG_DUOC.has(ten) && !!moi && moi.length === 0;
    const thieuCay = !!cay && !(cu?.includes(cay.id) && moi?.includes(cay.id));
    const nhan = ten === "can_hai_khoa" ? `${da.length} dự án, ${bk.length} toà; miễn đòi có ca — trạng thái lành là rỗng`
      : cay ? `${tap.length} dự án${TAP_NHO.has(ten) ? " ≤ 1.000 căn" : ""}; ca cấy — dữ liệu thật 0 ca`
      : `${tap.length} dự án${TAP_NHO.has(ten) ? " ≤ 1.000 căn" : ""}${coCa.length ? `, gồm dự án nhỏ nhất có ca` : ", toàn tập không có ca"}`;
    o(`${ten} câu cũ = câu mới (tập con ${nhan})`, `${cu?.length ?? ">300 s"} · ${moi?.length ?? ">300 s"} dòng`, bang && !rong && !thieuCay,
      rong ? (ten === "trung_ve_mot_can" && !cay ? "tập so rỗng, không tìm được dòng gốc để cấy" : "tập so rỗng — phép so không chứng gì")
        : thieuCay ? `ca cấy ${cay.id} không có ở cả hai câu` : "");
  }
}
// Chọn dòng gốc: căn vào danh bạ đã mang bí danh S09, căn có sẵn của nó đang hoạt động, có trục, tầng và số trục khớp (đúng nhánh có trục
// của luật trùng). Dự án nhỏ nhất trước để câu cũ chạy nhanh. Trả { id, du_an_id } của dòng cấy, hay null khi không có dòng gốc.
async function cayTrung() {
  const r = await chay("trung_ve_mot_can chọn dòng gốc cấy", `
    WITH sz AS MATERIALIZED (SELECT du_an_id, count(*) AS n FROM pg_temp.can_x GROUP BY 1)
    SELECT x.can_id, x.du_an_id FROM pg_temp.can_x x
      JOIN pg_temp.bi_s09_so b ON b.can_id = x.can_id
      JOIN units u ON u.unit_key = b.object_key AND u.status = 'active' AND u.building_key = x.bk AND u.stack_key IS NOT NULL
                   AND ${B0("u.floor")} = x.tang
     WHERE ${VAO} AND EXISTS (SELECT 1 FROM registry_aliases sa WHERE sa.object_key = u.stack_key AND sa.kind = 'ma_nguon'
                                AND sa.retired_at IS NULL AND ${B0("regexp_replace(sa.value, '^.*/', '')")} = x.so)
     ORDER BY (SELECT n FROM sz WHERE sz.du_an_id = x.du_an_id), x.can_id COLLATE "C" LIMIT 1`);
  const g = r?.[0];
  if (!g) return null;
  const id = `cay-trung-${g.can_id}`;
  await c.query(`INSERT INTO pg_temp.can_x SELECT (jsonb_populate_record(NULL::pg_temp.can_x, to_jsonb(x) || jsonb_build_object('can_id', $2::text))).*
                   FROM pg_temp.can_x x WHERE x.can_id = $1 AND x.rn = 1 LIMIT 1`, [g.can_id, id]);
  return { id, du_an_id: g.du_an_id };
}

async function doPhan() {
  const p = {};
  if (!DEM) {
    const t = Date.now();
    await c.query("DROP TABLE IF EXISTS pg_temp.can_x");
    await c.query(`CREATE TEMP TABLE can_x AS ${SQL_CAN}`);
    await c.query("CREATE INDEX ON pg_temp.can_x (can_id)");
    await c.query("ANALYZE pg_temp.can_x");
    CAN = "pg_temp.can_x";
    GIAY.push(["bang_tam_can_x", (Date.now() - t) / 1000]);
  }
  p.tong = await dem("tong", `SELECT count(*)::int FROM v_s09_db_can_cao_tang`);
  p.ma_hong = await dem("ma_hong", `SELECT count(*)::int FROM ${CAN} x WHERE x.ma_hong`);
  p.chua_noi_da42_chua_dung = await dem("chua_noi_da42_chua_dung", `SELECT count(*)::int FROM ${CAN} x WHERE NOT x.ma_hong AND NOT x.noi AND ${LINK_NOI} AND NOT ${THE_DA42}`);
  p.chua_noi_cho_the_toa = await dem("chua_noi_cho_the_toa", `SELECT count(*)::int FROM ${CAN} x WHERE NOT x.ma_hong AND NOT x.noi AND ${LINK_NOI} AND ${THE_DA42}`);
  p.chua_noi_du_an_chua_noi = await dem("chua_noi_du_an_chua_noi", `SELECT count(*)::int FROM ${CAN} x WHERE NOT x.ma_hong AND NOT x.noi AND NOT ${LINK_NOI}`);
  p.toa_chua_noi = p.chua_noi_da42_chua_dung + p.chua_noi_cho_the_toa + p.chua_noi_du_an_chua_noi;
  p.toa_chua_noi_toa_du_an_chua_noi = await dem("toa_chua_noi_toa_du_an_chua_noi", `SELECT count(DISTINCT x.toa_id)::int FROM ${CAN} x WHERE NOT x.ma_hong AND NOT x.noi AND NOT ${LINK_NOI}`);
  p.toa_chua_tron = await dem("toa_chua_tron", `SELECT count(*)::int FROM ${CAN} x WHERE NOT x.ma_hong AND x.noi AND NOT x.tron`);
  p.trung_trong_toa = await dem("trung_trong_toa", `SELECT count(*)::int FROM ${CAN} x WHERE NOT x.ma_hong AND x.noi AND x.tron AND x.rn > 1`);
  // Hai căn S09 khác khoá về MỘT căn có sẵn (căn trước giữ chỗ, Hỏi-5).
  p.trung_ve_mot_can = await demTap("trung_ve_mot_can");
  if (!DEM) await soTuongDuong();
  p.trung_khoa = p.trung_trong_toa + p.trung_ve_mot_can;
  p.bi_danh = await demTap("bi_danh");
  p.duc_moi = await demTap("duc_moi");
  // Căn chờ thẻ đếm từ stg và danh bạ, KHÔNG đọc thẻ (vòng 2 t8: số trên thẻ đã quyết đứng yên, cộng nó vào thì tổng bảy phần lệch): căn
  // vào (nối, trọn, đi tiếp trong toà) chưa mang bí danh S09, không trùng về một căn có sẵn, ở toà có căn nguồn khác.
  const choThe = (cot) => `WITH ${W_BI}, ${W_TK}, tr AS MATERIALIZED (${sqlTrungVeMotCan("")})
    SELECT ${cot} FROM ${CAN} x
     WHERE ${VAO} AND NOT EXISTS (SELECT 1 FROM bi b WHERE b.can_id = x.can_id) AND ${TK_CO} AND x.can_id NOT IN (SELECT can_id FROM tr)`;
  p.cho_the = ((await chay("cho_the", choThe("count(*)::int AS n"), [], { bam: true })) ?? [{ n: null }])[0].n;
  // Căn chỉ có S09 ở toà có nguồn khác (S16, S08 đến sau): cũng lên thẻ của toà, nhưng thuộc phần «đúc mới».
  const conLai = `WITH ${W_BI}, ${W_KH}, ${W_TK} SELECT x.toa_id, count(*)::int AS n FROM ${CAN} x JOIN bi a USING (can_id)
    WHERE x.noi AND x.tron AND NOT x.ma_hong AND NOT ${KH_CO} AND ${TK_CO} GROUP BY 1`;
  const toaCho = await chay("toa_cho_the", `${choThe("x.toa_id, count(*)::int AS n")} GROUP BY 1`, [], { bam: true });
  const toaCon = await chay("toa_con_lai", conLai, [], { bam: true });
  const the = await q(`SELECT substring(item_id FROM 14) AS toa_id, status, evidence FROM review_queue WHERE item_type = 'data_quality' AND item_id LIKE 's09-can-lech:%'`);
  const so = (e, ...ks) => ks.reduce((a, k) => a + Number(e?.[k] ?? 0), 0);
  p.the_toa = the.length;
  p.the_trung = the.length - new Set(the.map((t) => t.toa_id)).size;
  p.toa_cho_the = toaCho && toaCon ? new Set([...toaCho, ...toaCon].map((r) => r.toa_id)).size : null;
  // Toà có căn lệch mà không thẻ nào; thẻ ĐANG CHỜ có số khác số đếm độc lập (thẻ đã quyết giữ số lúc quyết).
  const cho = new Map((toaCho ?? []).map((r) => [r.toa_id, r.n])), con = new Map((toaCon ?? []).map((r) => [r.toa_id, r.n]));
  const coThe = new Set(the.map((t) => t.toa_id));
  p.toa_thieu_the = [...new Set([...cho.keys(), ...con.keys()])].filter((t) => !coThe.has(t)).length;
  p.the_so_cu = the.filter((t) => t.status === "pending" && (so(t.evidence, "so_lech_tang", "so_khong_co", "so_khop_nhieu", "so_tang_ngoai_khuon") !== (cho.get(t.toa_id) ?? 0)
    || so(t.evidence, "so_chi_s09_con_lai") !== (con.get(t.toa_id) ?? 0))).length;
  p.can_s09_danh_ba = await dem("can_s09_danh_ba", `SELECT count(DISTINCT a.object_key)::int FROM ${BI_S09} a JOIN units u ON u.unit_key = a.object_key WHERE u.status = 'active'`);
  p.can_hai_ma_s09 = await dem("can_hai_ma_s09", `SELECT count(*)::int FROM (SELECT object_key FROM ${BI_S09} a GROUP BY 1 HAVING count(*) > 1) z`);
  p.ma_s09_hai_can = await dem("ma_s09_hai_can", `SELECT count(*)::int FROM (SELECT can_id FROM ${BI_S09} a GROUP BY 1 HAVING count(DISTINCT object_key) > 1) z`);
  p.can_hai_khoa = await demTap("can_hai_khoa");
  p.units = await dem("units", `SELECT count(*)::int FROM units WHERE status = 'active'`);
  p.can_toa_vao = await dem("can_toa_vao", `SELECT count(*)::int FROM ${CAN} x WHERE x.noi AND x.tron`);
  // Toà có căn nguồn khác (S16, S08): mẫu số khớp = căn tách được, không trùng khoá trong toà, ở toà nối và trọn.
  p.khop_mau_so = await demTap("khop_mau_so");
  p.khop_tu_so = await demTap("khop_tu_so");
  p.toa_co_nguon_khac = await demTap("toa_co_nguon_khac");
  return p;
}

// ---- Mẫu năm khuôn mã: cặp S09 → căn có S16, đối chiếu mã S16 gốc và tầng gốc S16 (nguồn độc lập với khoá khớp) ----
// Câu theo tập (GS 02/12, dò M5 @bc0d3c9d1: câu cũ quá 300 s sau khi bước đúc mới ghi bí danh S09 cho mọi căn mới — 213.879 căn): bí
// danh S16 gom một lần (min = «ORDER BY value LIMIT 1» của câu tương quan cũ), xếp md5 và cắt TRẦN_CAP cặp TRƯỚC khi nối view v_s16_can,
// để view chỉ nối trên phần cặp đã chọn. Cắt trần chỉ đổi phần đuôi của thứ tự md5; mỗi khuôn lấy ≤ MAU.toi_da cặp đầu như cũ.
const TRAN_CAP = 20000;
const SQL_CAP = `
  WITH s16 AS MATERIALIZED (
    SELECT object_key, min(value) AS value FROM registry_aliases
     WHERE source = 'S16' AND kind = 'ma_nguon' AND retired_at IS NULL GROUP BY object_key
  ), cap AS MATERIALIZED (
    SELECT x.can_id, x.ma, x.tang_ten, x.toa_ten, a.object_key AS unit_key, s16.value AS ma16, md5(x.can_id || $1) AS thu_tu
      FROM v_s09_db_can_cao_tang x
      JOIN ${BI_S09} a USING (can_id)
      JOIN s16 ON s16.object_key = a.object_key
     ORDER BY md5(x.can_id || $1) LIMIT ${TRAN_CAP}
  ), ct AS MATERIALIZED (
    -- Tầng gốc S16: trường floor_number của bảng chi tiết, bản thu mới nhất CÓ giá trị (GS 03/12); cột tang của danh mục trống ở hầu hết dòng.
    SELECT DISTINCT ON (d.du_an, upper(btrim(d.ma_can))) d.du_an, upper(btrim(d.ma_can)) AS ma_can, btrim(d.floor_number) AS tang
      FROM stg_s16_can_chi_tiet d JOIN airbnb_snapshots s ON s.snapshot_id = d.snapshot_id
     WHERE btrim(d.floor_number) <> ''
     ORDER BY d.du_an, upper(btrim(d.ma_can)), s.collected_at DESC, d.snapshot_id DESC, d.toa, d.dong
  )
  SELECT cap.can_id, cap.ma, cap.tang_ten, cap.toa_ten, cap.unit_key, cap.ma16, COALESCE(ct.tang, NULLIF(btrim(v16.tang), '')) AS tang16, v16.toa_ten AS toa16
    FROM cap
    LEFT JOIN v_s16_can v16 ON v16.du_an = split_part(cap.ma16, '/', 1) AND v16.ma_can = substring(cap.ma16 FROM position('/' IN cap.ma16) + 1)
                           AND NOT COALESCE(v16.mo_ho, false)
    LEFT JOIN ct ON ct.du_an = split_part(cap.ma16, '/', 1) AND ct.ma_can = upper(btrim(substring(cap.ma16 FROM position('/' IN cap.ma16) + 1)))
   ORDER BY cap.thu_tu`;
const khuonChe = (s) => String(s ?? "").trim().toUpperCase().replace(/[0-9]/g, "9").replace(/[A-ZÀ-Ỹ]/g, "A");
async function doMau(hat) {
  const rows = co("--mau-qua-tran") ? null : await chay("mau_cap", SQL_CAP, [hat], { bam: true });
  // Câu quá trần là «không đo được», KHÔNG phải «không có ca» (GS 02/12): trả cờ để bàn đo ghi ô đỏ, chặn ĐẠT.
  if (rows === null) return { tong_cap: null, kq: {}, con: [], qua_tran: true };
  const kq = chonMau(rows, (r) => khuon(r.ma, r.toa_ten), MAU.toi_da);
  // Bảng cặp sai: in khuôn (chữ → A, số → 9) để chẩn ô sai khớp mà không in mã căn.
  {
    for (const [k, v] of Object.entries(kq)) {
      for (const { r, x } of v.mau.filter((c) => c.x.sai)) {
        console.log(`  cặp sai ${k}: ${khuonChe(r.ma)} ↔ ${khuonChe(r.ma16?.slice(String(r.ma16).indexOf("/") + 1))} · số ${x.soDung ? "=" : "≠"} · tầng ${x.tangDung ? "=" : `${khuonChe(r.tang_ten)}≠${khuonChe(r.tang16)}`}`);
      }
    }
  }
  return { tong_cap: rows.length, kq, con: bangCon(rows) };
}

try {
  let banThu = (await q(`SELECT DISTINCT snapshot_id FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang' ORDER BY 1`)).map((r) => r.snapshot_id);
  if (!DEM) { apTep(TEN, join(GOC, "db/migrations/144_danh_ba_moc.sql")); apTep(TEN, join(GOC, "db/migrations/144_danh_ba_moc.sql")); }
  let xoaCan = null;
  if (co("--xoa-mot-can")) {
    const r = (await q(`SELECT source_id, payload -> 'data' -> 0 ->> 'id' AS can FROM stg_s09_danh_ba WHERE kind = 'can-cao-tang'
                          AND jsonb_typeof(payload -> 'data') = 'array' AND jsonb_array_length(payload -> 'data') > 1 ORDER BY source_id LIMIT 1`))[0];
    await c.query(`UPDATE stg_s09_danh_ba SET payload = jsonb_set(payload, '{data}', (SELECT COALESCE(jsonb_agg(e), '[]'::jsonb)
                     FROM jsonb_array_elements(payload -> 'data') e WHERE e ->> 'id' <> $2))
                    WHERE kind = 'can-cao-tang' AND source_id = $1 AND jsonb_typeof(payload -> 'data') = 'array'`, [r.source_id, r.can]);
    xoaCan = null; // bản thu trên đĩa giữ nguyên: cột đọc thẳng còn căn đó, cột bước căn mất một
  }
  if (co("--tach-loai-het")) {
    await c.query(`UPDATE stg_s09_danh_ba SET payload = jsonb_set(payload, '{data}', (SELECT COALESCE(jsonb_agg(jsonb_set(e, '{code}',
                     to_jsonb(translate(COALESCE(e ->> 'code', ''), '._', '')))), '[]'::jsonb) FROM jsonb_array_elements(payload -> 'data') e))
                    WHERE kind = 'can-cao-tang' AND jsonb_typeof(payload -> 'data') = 'array' AND jsonb_array_length(payload -> 'data') > 0`);
  }

  // ---- 1. E2: bảng hai cột, bước căn · đọc thẳng bản thu ----
  const t0 = Date.now();
  const buoc = (await docDauVaoCan(c)).dem;
  const doc = await demDocLap(banThu, xoaCan);
  if (doc) console.log(`E2 · bảng hai cột (bước căn · đọc thẳng ${banThu.length} bản thu):`);
  if (doc) for (const k of ["du_an", "toa", "tang_tot", "tang_rong", "tang_loi", "tang_chua_goi", "can", "tach_duoc", "ma_hong", "khoa_duy_nhat", "trung_khoa", "tang_ma_khac_item"]) {
    o(`E2 ${k}`, `${buoc[k]} · ${doc[k]}`, buoc[k] === doc[k]);
  }
  console.log(`  (đọc đầu vào ${Math.round((Date.now() - t0) / 1000)} s)`);
  GIAY.push(["e2_doc_dau_vao", (Date.now() - t0) / 1000]);

  // ---- 2. Dựng danh bạ: lệnh tay lần đầu của căn S09 (cùng đường với lệnh áp sau gộp) ----
  const unitsTruoc = DEM ? null : await mot("SELECT count(*)::int FROM units WHERE status = 'active'");
  const s09Truoc = DEM ? null : await mot(`SELECT count(*)::int FROM ${BI_S09} a`);
  let kq1 = null;
  if (!DEM) {
    const t1 = Date.now();
    kq1 = (await dung(c, { khuSlugs: [...KHU_MAC_DINH], log: () => {}, s09CanLanDau: true })).s09_can;
    GIAY.push(["dung_lan_1", (Date.now() - t1) / 1000]);
    console.log(`  (dựng lần 1 ${Math.round((Date.now() - t1) / 1000)} s; bước căn: ${PHAN.map((k) => `${k} ${kq1?.[k]}`).join(" · ")} · khoá mới ${kq1?.khoa_moi})`);
  }

  // ---- 3a. Đột biến --xoa-mot-the: xoá một thẻ căn lệch → số thẻ thiếu một so với số toà có căn chờ thẻ ----
  if (co("--xoa-mot-the")) {
    const r = await c.query(`DELETE FROM review_queue WHERE ctid = (SELECT ctid FROM review_queue WHERE item_type = 'data_quality'
                               AND item_id LIKE 's09-can-lech:%' ORDER BY item_id LIMIT 1)`);
    console.log(`  (đột biến xoá một thẻ: ${r.rowCount} thẻ)`);
  }

  // ---- 3. Đột biến --lech-tang: dời bí danh S09 của cặp mẫu sang căn cùng trục tầng +1 ----
  if (co("--lech-tang")) {
    const { kq } = await doMau(MAU.hat[0]);
    let doi = 0;
    for (const k of Object.keys(kq)) {
      for (const r of kq[k].cap_mau) {
        const dich = (await q(`SELECT u2.unit_key FROM units u JOIN units u2 ON u2.building_key = u.building_key AND u2.stack_key = u.stack_key
                                 AND u2.status = 'active' AND u2.floor ~ '^[0-9]+$' AND u.floor ~ '^[0-9]+$' AND u2.floor::int = u.floor::int + 1
                                WHERE u.unit_key = $1 LIMIT 1`, [r.unit_key]))[0];
        if (!dich) continue;
        await c.query(`UPDATE registry_aliases SET retired_at = now() WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value = $1`,
          [`danh-ba-can/${r.can_id}`]);
        await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S09')`, [dich.unit_key, `danh-ba-can/${r.can_id}`]);
        doi++;
      }
    }
    console.log(`  (đột biến lệch tầng: dời ${doi} cặp mẫu)`);
  }

  if (co("--lech-tang16")) {
    const { kq } = await doMau(MAU.hat[0]);
    let doi = 0;
    for (const k of Object.keys(kq)) {
      for (const [i, r] of kq[k].cap_mau.entries()) {
        if (i % 10) continue;
        const m = /^([0-9]+)(.*)$/.exec(String(r.tang16).trim());
        if (!m) continue;
        doi += (await c.query(`UPDATE stg_s16_can_chi_tiet SET floor_number = $3 WHERE du_an = $1 AND upper(btrim(ma_can)) = upper(btrim($2))`,
          [r.ma16.slice(0, r.ma16.indexOf("/")), r.ma16.slice(r.ma16.indexOf("/") + 1), `${Number(m[1]) + 1}${m[2]}`])).rowCount > 0 ? 1 : 0;
      }
    }
    console.log(`  (đột biến lệch tầng gốc S16: đổi ${doi} cặp mẫu)`);
  }

  // ---- 3c. Đột biến --lech-so-cham: cặp mẫu ở toà có dấu chấm trong tên trỏ sang căn khác số, cùng toà cùng tầng ----
  if (co("--lech-so-cham")) {
    const { kq } = await doMau(MAU.hat[0]);
    let doi = 0;
    for (const k of Object.keys(kq)) {
      for (const [i, r] of kq[k].cap_mau.filter((x) => String(x.toa_ten).includes(".")).entries()) {
        if (i % 4) continue;
        const dich = (await q(`SELECT u2.unit_key FROM units u JOIN units u2 ON u2.building_key = u.building_key AND u2.floor = u.floor AND u2.stack_key <> u.stack_key
                                 AND u2.status = 'active' AND EXISTS (SELECT 1 FROM registry_aliases z WHERE z.object_key = u2.unit_key AND z.source = 'S16'
                                   AND z.kind = 'ma_nguon' AND z.retired_at IS NULL)
                                WHERE u.unit_key = $1 ORDER BY u2.unit_key LIMIT 1`, [r.unit_key]))[0];
        if (!dich) continue;
        await c.query(`UPDATE registry_aliases SET retired_at = now() WHERE source = 'S09' AND kind = 'ma_nguon' AND retired_at IS NULL AND value = $1`,
          [`danh-ba-can/${r.can_id}`]);
        await c.query(`INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'ma_nguon', $2, 'S09')`, [dich.unit_key, `danh-ba-can/${r.can_id}`]);
        doi++;
      }
    }
    console.log(`  (đột biến lệch số ở toà có dấu chấm: dời ${doi} cặp mẫu)`);
  }

  // ---- 4. Bảy phần: mỗi phần một câu, tổng = số căn bản thu ----
  const p = await doPhan();
  const bo = arg("--bo-phan");
  console.log("E10 · bảy phần (SQL riêng · bước căn):");
  for (const k of PHAN) o(`  ${k}`, `${p[k]}${kq1 ? ` · ${kq1[k]}` : ""}`, !kq1 || p[k] === kq1[k]);
  console.log(`    toà chưa nối · DA42 chưa dựng lại: ${p.chua_noi_da42_chua_dung} · dự án đã nối, toà chờ thẻ: ${p.chua_noi_cho_the_toa}` +
    ` · dự án chưa nối: ${p.chua_noi_du_an_chua_noi} (${p.toa_chua_noi_toa_du_an_chua_noi} toà)`);
  console.log(`    trùng khoá · trong toà: ${p.trung_trong_toa} · về một căn có sẵn: ${p.trung_ve_mot_can}`);
  const cong = PHAN.filter((k) => k !== bo).reduce((a, k) => a + p[k], 0);
  o("E10 tổng căn bản thu = tổng bảy phần", `${p.tong} = ${cong}`, p.tong === cong, bo ? `phần thiếu: ${bo}` : "");

  // ---- 5. Danh bạ và ngưỡng ----
  console.log("E10 · danh bạ:");
  const vao = p.bi_danh + p.duc_moi;
  o("số căn S09 trong danh bạ = nhận bí danh + đúc mới", `${p.can_s09_danh_ba} = ${vao}`, p.can_s09_danh_ba === vao);
  o("số căn S09 trong dải", p.can_s09_danh_ba, p.can_s09_danh_ba >= DAI.san && p.can_s09_danh_ba <= DAI.tran, `dải ${DAI.san}–${DAI.tran}`);
  if (!DEM) {
    o("căn S09 trước lượt dựng", s09Truoc, s09Truoc === 0, "phải 0");
    o("ô «Căn» tăng = đúc mới", `${p.units - unitsTruoc} = ${p.duc_moi}`, p.units - unitsTruoc === p.duc_moi, `trước ${unitsTruoc}, sau ${p.units}`);
  }
  o("căn hai khoá", p.can_hai_khoa, p.can_hai_khoa === 0, "phải 0");
  o("căn mang hai mã S09", p.can_hai_ma_s09, p.can_hai_ma_s09 === 0, "phải 0");
  o("mã S09 trỏ hai căn", p.ma_s09_hai_can, p.ma_s09_hai_can === 0, "phải 0");
  o("thẻ căn lệch (một thẻ mỗi toà)", `${p.the_toa} thẻ · ${p.toa_cho_the ?? ">300 s"} toà có căn lệch · ${p.toa_thieu_the} toà thiếu thẻ · ${p.the_trung} toà hai thẻ`,
    p.toa_cho_the !== null && p.toa_thieu_the === 0 && p.the_trung === 0, "mọi toà có căn lệch có đúng một thẻ");
  o("số trên thẻ đang chờ = số đếm độc lập", `${p.the_so_cu} thẻ giữ số cũ`, p.toa_cho_the !== null && p.the_so_cu === 0, "phải 0");
  console.log("E10 · ngưỡng (mẫu số: toàn bộ căn của bản thu, trừ chỗ ghi khác):");
  o("ma_hong", pt(tl(p.ma_hong, p.tong)), tl(p.ma_hong, p.tong) <= NGUONG.ma_hong, `≤ ${pt(NGUONG.ma_hong)}`);
  o("trung_khoa", pt(tl(p.trung_khoa, p.tong)), tl(p.trung_khoa, p.tong) <= NGUONG.trung_khoa, `≤ ${pt(NGUONG.trung_khoa)}`);
  o("tang_ma_khac_item", pt(tl(buoc.tang_ma_khac_item, buoc.tach_duoc)), tl(buoc.tang_ma_khac_item, buoc.tach_duoc) <= NGUONG.tang_ma_khac_item,
    `≤ ${pt(NGUONG.tang_ma_khac_item)} căn tách được`);
  const chuaTron = p.toa_chua_tron + p.chua_noi_da42_chua_dung + p.chua_noi_cho_the_toa;
  o("chua_tron_chua_noi_du_an_da_noi", pt(tl(chuaTron, p.tong)), tl(chuaTron, p.tong) <= NGUONG.chua_tron_chua_noi,
    `≤ ${pt(NGUONG.chua_tron_chua_noi)}; nhóm dự án chưa nối đếm riêng, ngoài ngưỡng (Mạnh «Đếm riêng» 30/11)`);
  o("vao_o_toa_noi_tron", pt(tl(vao, p.can_toa_vao)), tl(vao, p.can_toa_vao) >= NGUONG.vao, `≥ ${pt(NGUONG.vao)}; mẫu số ${p.can_toa_vao} căn ở toà nối và trọn`);
  o("khop_o_toa_co_S16_S08", pt(tl(p.khop_tu_so, p.khop_mau_so)), tl(p.khop_tu_so, p.khop_mau_so) >= NGUONG.khop,
    `≥ ${pt(NGUONG.khop)}; ${p.khop_tu_so}/${p.khop_mau_so} căn tách được không trùng ở ${p.toa_co_nguon_khac} toà`);

  // ---- 6. Mẫu năm khuôn ----
  for (const hat of MAU.hat) {
    const mau = await doMau(hat);
    console.log(`E10 · mẫu năm khuôn (≤${MAU.toi_da} cặp mỗi khuôn, hạt «${hat}», trên ${mau.tong_cap ?? ">300 s"} cặp S09 → căn có S16):`);
    for (const x of oMau({ tong: mau.tong_cap, kq: mau.kq, quaTran: mau.qua_tran }, { toiThieu: MAU.toi_thieu, saiKhop: NGUONG.sai_khop })) {
      o(`${x.ten} [${hat}]`, x.thuc, x.ok, x.ghi);
    }
    // Bảng con: số trên TOÀN cặp của mỗi dạng mã (chỉ in, không phải ô) — mẫu 40 của ba_doan không được che dạng ít cặp (GS 03/12).
    console.log(`  bảng con theo dạng mã [${hat}] (khuôn · dạng | cặp | so được | sai | lệch tầng | lệch số):`);
    for (const d of mau.con) console.log(`    ${d.dang} | ${d.cap} | ${d.so_duoc} | ${d.sai} | ${d.lech_tang} | ${d.lech_so}`);
  }

  // ---- 7. Chạy lại cùng số, 0 khoá mới ----
  if (!DEM && !DO_CHAM && !co("--lech-tang") && !co("--lech-tang16") && !co("--lech-so-cham")) {
    const kq2 = (await dung(c, { khuSlugs: [...KHU_MAC_DINH], log: () => {}, s09CanLanDau: true })).s09_can;
    const p2 = await doPhan();
    const khac = Object.keys(p).filter((k) => p[k] !== p2[k]);
    o("E10 chạy lại cùng số", khac.length ? `khác: ${khac.join(", ")}` : "giống", khac.length === 0);
    o("E10 chạy lại khoá mới", kq2?.khoa_moi, kq2?.khoa_moi === 0, "phải 0");
  }
  if (DO_CHAM) {
    // GS phán 01/12: toà danh bạ mang ≥ 2 mã toà S09 (trước đây mã sau đè mã trước) và căn hai khoá phát sinh (danh bạ trước lượt không có căn S09).
    const nhieuMa = await dem("toa_nhieu_ma_s09", `SELECT count(*)::int FROM (SELECT a.object_key FROM registry_aliases a JOIN buildings b ON b.building_key = a.object_key
      WHERE a.retired_at IS NULL AND a.source = 'S09' AND a.kind = 'ma_nguon' AND a.value LIKE 'danh-ba-toa/%' AND b.status = 'active'
      GROUP BY 1 HAVING count(*) > 1) z`);
    console.log(`do-cham: toà mang ≥ 2 mã toà S09: ${nhieuMa} · nhóm căn hai khoá (phát sinh trong lượt): ${p.can_hai_khoa ?? "chưa đo"}`);
    const cham = GIAY.filter(([, g]) => typeof g !== "number" || g >= 60);
    console.log(`do-cham · giây từng câu (trần 300 s mỗi câu; lượt chạy lại của bước 7 bỏ qua — ước bằng dựng + bảy phần):`);
    for (const [ten, g] of [...GIAY].sort((x, y) => (typeof y[1] === "number" ? y[1] : 1e9) - (typeof x[1] === "number" ? x[1] : 1e9))) {
      console.log(`  ${typeof g === "number" ? g.toFixed(1).padStart(8) : g.padStart(8)}  ${ten}`);
    }
    const tong = GIAY.reduce((s, [, g]) => s + (typeof g === "number" ? g : 300), 0);
    console.log(`do-cham: ${GIAY.length} câu · tổng ${(tong / 60).toFixed(1)} phút (câu quá hạn tính 300 s) · ${cham.filter(([, g]) => typeof g !== "number").length} câu quá 300 s · ${cham.length} câu ≥ 60 s`);
  }
} finally {
  await c.end();
}
console.log(loi.length ? `danh-ba-s09-can-that${DEM ? " --dem" : ""}: LỆCH ${loi.length} ô — ${loi.join(", ")}` : `danh-ba-s09-can-that${DEM ? " --dem" : ""}: ĐẠT`);
process.exit(loi.length ? 1 : 0);
