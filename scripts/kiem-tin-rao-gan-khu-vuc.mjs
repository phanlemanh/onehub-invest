#!/usr/bin/env node
// Đường đo gán khu vực tin rao (S03, S05, S06) trên DB local: ba transform không gán tin vào khu vực không hợp lệ (khu
// vực lạc, khu vực không phải phường OSM), sửa được tin đang gán sai, và không gỡ nhãn tin đang có phường hợp lệ.
//   --thu   MỘT transaction rồi ROLLBACK, trạng thái hỏng TỰ DỰNG bằng mồi (hàng do-khu-vuc-tu-dung-moi):
//           chụp gốc → lượt nền ba transform → chụp nền → sáu tin mồi (hai mỗi nguồn) gắn vào sáu khu vực mồi mang đúng
//           tên phường nền của tin → chụp trước → lượt đo → chụp sau; băm các bảng transform ghi trước/sau ngoài
//           transaction. Thiết kế: docs/superpowers/specs/2026-10-26-do-khu-vuc-tu-dung-moi-design.md §2.
//   --thu --ba-chieu   HT83 (rut-ngan-hai-bo-test-dai): một lượt nền đủ cả kho, một lần thả mồi, rồi ba chiều cách nhau bằng SAVEPOINT:
//           thường (nạp lại cả kho S03, S05 và tập S06) · không sửa (bỏ lượt đo) · mở lọc (sáu khu vực mồi mang meta phường hợp lệ, nạp lại
//           tập bài cùng nhóm với tin mồi và tập S06). Tập S06 = mọi tin ở khu vực trùng tên với một phường mồi + 5.000 tin rải đều: bộ nạp
//           S06 khớp khu vực theo tên, nên tin rơi được vào khu vực mồi đều nằm trong tập. Thoát 0 khi thường đạt và hai chiều kia đỏ.
//   --pha bo-099   chiều đỏ HT5: nạp phát biểu mà KHÔNG áp lại phần chèn 099 → lượt nền chạy với bộ phân xử cũ hơn DB, đo
//                  lượt nền rồi dừng (không chạy mồi).
//   --phan-xu [--pha bo-099 | bo-tra-du-an]   HT5: trong một giao dịch ROLLBACK, md5 của resolve_offer_fields và
//                  resolve_offer_area_du_an trước và sau napPhatBieu phải bằng nhau — lượt --thu dùng đúng bộ phân xử DB đang
//                  chạy; rồi dựng trạng thái «DB chưa có phần chèn 068, 099» (napPhatBieu bỏ hai bước ấy) và đòi napPhatBieu
//                  KHÔNG cấy thêm chúng (md5 giữ nguyên, thân hàm không có lời gọi resolve_offer_area_du_an).
//   (mặc định) chỉ đọc: in số tin đang trỏ khu vực không hợp lệ theo nguồn.
// Từ chối DB không phải localhost. Chạy: node scripts/kiem-tin-rao-gan-khu-vuc.mjs [--thu [--ba-chieu | --pha bo-099]]
import { realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { coDanhBa, khuVucKhopTen, phuongHopLe } from "../pipeline/lib/osm.mjs";
import { runTransformChotot } from "../pipeline/transform-chotot.mjs";
import { runTransformFb } from "../pipeline/transform-fb.mjs";
import { runTransformZalo } from "../pipeline/transform-zalo.mjs";
import { napPhatBieu } from "../pipeline/lib/nap-045.mjs";
import { CHON_CUNG_NHOM, dungTapBai } from "../pipeline/lib/tap-bai-nho.mjs";

// Root repo không có node_modules — mượn pg từ app/ (AGENTS.md bẫy 6).
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pg = createRequire(path.join(ROOT, "app/package.json"))("pg");

const DB_URL = process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
const NGUON = ["S03", "S05", "S06"];
const PHA = ["bo-099", "bo-tra-du-an"];
/** Chỉ chạy trong --ba-chieu: gọi lẻ thì mỗi chiều phải trả một lượt nền riêng. */
const PHA_BA_CHIEU = ["khong-sua", "mo-loc"];
/** Ba chiều theo thứ tự chạy: tên in ra → mã thoát phải có. */
const CHIEU = { "thường": 0, "không sửa": 1, "mở lọc": 1 };
/** Số tin S06 rải đều thêm vào tập của lượt đo. */
const S06_RAI = 5000;
/** Tuỳ chọn napPhatBieu của từng chiều đỏ HT5. */
const NAP_PHA = { "bo-099": { boQuaChen: ["099"] }, "bo-tra-du-an": { boQuaChen: ["tra-du-an"] } };
/** Dừng sau lượt nền (chiều đỏ bo-099): không phải lỗi phép đo. */
const DUNG_SAU_NEN = Symbol("dung-sau-nen");
/** Hai hàm của bộ phân xử mà lượt --thu phải dùng đúng bản DB đang chạy (HT5). */
const HAM_PHAN_XU = ["resolve_offer_fields(text[])", "resolve_offer_area_du_an(text[])"];
const md5PhanXu = async (c) => (await c.query(
  `SELECT f, md5(pg_get_functiondef(to_regprocedure(f))) AS h FROM unnest($1::text[]) f ORDER BY f`, [HAM_PHAN_XU])).rows;

// Bảng ba transform và reconcile_stale_offers (migration 044) ghi — rút từ câu INSERT/UPDATE/DELETE của
// pipeline/transform-*.mjs, pipeline/lib/write-offers.mjs và hàm SQL; areas vì phép đo chèn khu vực mồi.
export const BANG_GHI = ["sale_offer_records", "property_offers", "property_candidates", "review_queue", "enrichment_proposals", "areas"];
const AUDIT = "ops_audit";

/**
 * Điều kiện «khu vực hợp lệ» của thước — ĐÚNG điều kiện bên ghi khớp tên (PX1, `khuVucKhopTen`): phường OSM hợp lệ hoặc xã
 * danh bạ mang `admin_code` (084); DB chưa áp 084 thì về `phuongHopLe`. Thước không đặt luật riêng chặt hơn bên ghi — lệch
 * bên ghi là đúng lớp lỗi làm KDM-AC-3 đỏ oan (hồ sơ do-san-sl1-kdm).
 * @param {boolean} coMa DB đã áp 084 (`coDanhBa`)
 */
export const sqlHopLe = (coMa) => khuVucKhopTen("a.", coMa);

/** offer_id → { source, area_id, hop_le, post_ids } cho ba nguồn tin rao; hop_le = area_id là khu vực hợp lệ (null khi không có khu vực). */
export async function chup(c, coMa, dieuKien = sqlHopLe(coMa)) {
  const { rows } = await c.query(
    `SELECT o.offer_id, o.source, o.area_id, o.post_ids,
            CASE WHEN o.area_id IS NULL THEN NULL
                 ELSE EXISTS (SELECT 1 FROM areas a WHERE a.id = o.area_id AND a.region_type = 'submarket' AND ${dieuKien})
            END AS hop_le
     FROM sale_offers o WHERE o.source = ANY($1)`,
    [NGUON],
  );
  return new Map(rows.map((r) => [r.offer_id, r]));
}

/** Tin trỏ khu vực không phải phường hợp lệ — tin gắn thẳng vào thị trường (area_id là market) không tính. */
export const khongHopLe = async (c, snap) => {
  const { rows } = await c.query(`SELECT id FROM areas WHERE region_type = 'submarket'`);
  const sub = new Set(rows.map((r) => r.id));
  return [...snap.values()].filter((o) => o.area_id && sub.has(o.area_id) && !o.hop_le);
};

/** Tin có phường hợp lệ trước lượt mà sau lượt còn tồn tại nhưng đổi area_id (NULL hoặc khu vực khác); `bo` = offer_id bỏ qua. */
export const lech = (truoc, sau, bo = new Set()) =>
  [...truoc.values()]
    .filter((o) => o.hop_le && !bo.has(o.offer_id) && sau.has(o.offer_id) && sau.get(o.offer_id).area_id !== o.area_id)
    .map((o) => o.offer_id);

/** Băm có thứ tự từng bảng ghi + số dòng ops_audit của transform — đọc NGOÀI transaction. */
async function bam(c) {
  const out = {};
  for (const t of BANG_GHI) {
    const { rows: [r] } = await c.query(
      `SELECT count(*)::int n, md5(coalesce(string_agg(t::text, E'\\n' ORDER BY t::text), '')) h FROM ${t} t`,
    );
    out[t] = r;
  }
  const { rows: [a] } = await c.query(`SELECT count(*)::int n FROM ${AUDIT} WHERE actor LIKE 'transform:%' OR action LIKE 'transform:%'`);
  out[AUDIT] = { n: a.n, h: String(a.n) };
  return out;
}

/** Tên bảng có băm hay số dòng sau khác gốc. */
export const soBam = (goc, sau) => Object.keys(goc).filter((t) => goc[t].h !== sau[t]?.h || goc[t].n !== sau[t]?.n);

/** Số lời gọi bộ nạp theo lượt, in ở cuối chế độ ba chiều. */
const loiGoi = { "nền": 0, ...Object.fromEntries(Object.keys(CHIEU).map((k) => [k, 0])) };
/** Một lượt nạp S03, S05, S06. `listIds`: chỉ nạp lại các tin S06 này. */
const baTransform = async (c, luot, listIds = null) => {
  await runTransformZalo(c); loiGoi[luot]++;
  await runTransformFb(c); loiGoi[luot]++;
  await runTransformChotot(c, listIds ? { listIds } : {}); loiGoi[luot]++;
};

/** Băm khu vực và tin, đọc TRONG giao dịch: ba chiều phải bắt đầu từ cùng một trạng thái. */
async function bamTrangThai(c) {
  const h = [];
  for (const t of ["areas", "sale_offer_records"]) {
    h.push((await c.query(`SELECT md5(coalesce(string_agg(x, '' ORDER BY x), '')) AS h FROM (SELECT md5(t::text) AS x FROM ${t} t) y`)).rows[0].h);
  }
  return h.join("-");
}

async function main() {
  const THU = process.argv.includes("--thu");
  const PHAN_XU = process.argv.includes("--phan-xu");
  const BA_CHIEU = process.argv.includes("--ba-chieu");
  const iPha = process.argv.indexOf("--pha");
  const pha = iPha > 0 ? process.argv[iPha + 1] : null;
  if (PHA_BA_CHIEU.includes(pha)) {
    console.error(`kiem-tin-rao-gan: --pha ${pha} không gọi lẻ nữa, chạy --thu --ba-chieu (ba chiều trên một lượt nền)`);
    process.exit(2);
  }
  if (BA_CHIEU && (!THU || iPha > 0)) {
    console.error("kiem-tin-rao-gan: --ba-chieu đi với --thu và không đi với --pha");
    process.exit(2);
  }
  if (pha && !PHA.includes(pha)) {
    console.error(`kiem-tin-rao-gan: --pha nhận ${PHA.join(" | ")}, không nhận «${pha}»`);
    process.exit(2);
  }
  const u = new URL(DB_URL);
  if (!["localhost", "127.0.0.1", "::1"].includes(u.hostname)) {
    console.error(`kiem-tin-rao-gan: từ chối DB không phải localhost (${u.hostname})`);
    process.exit(2);
  }

  const fails = [];
  let so = fails; // chế độ ba chiều: mỗi chiều một sổ lỗi riêng
  const check = (ok, msg) => {
    console.log(`${ok ? "ok  " : "FAIL"} ${msg}`);
    if (!ok) so.push(msg);
  };
  const ketLuan = (ds) => (ds.length === 0 ? "\nkiem-tin-rao-gan: PASS" : `\nkiem-tin-rao-gan: FAIL (${ds.length})`);

  const c = new pg.Client({ connectionString: DB_URL });
  await c.connect();
  const coMa = await coDanhBa(c);
  try {
    if (PHAN_XU) {
      if (pha) console.log(`chiều đỏ: --pha ${pha}`);
      await c.query("BEGIN");
      try {
        await c.query("SELECT pg_advisory_xact_lock(33033)");
        const truocNap = await md5PhanXu(c);
        await napPhatBieu(c, NAP_PHA[pha] ?? {});
        const sauNap = await md5PhanXu(c);
        const doi = truocNap.filter((r, i) => r.h !== sauNap[i].h).map((r) => r.f);
        check(doi.length === 0 && truocNap.every((r) => r.h),
          `bộ phân xử sau napPhatBieu ${doi.length ? `khác bản DB đang chạy: ${doi.join(", ")}` : "bằng bản DB đang chạy"} (${truocNap.map((r) => `${r.f} ${r.h ?? "vắng"}`).join(" · ")})`);
        // DB chưa có phần chèn: dựng bằng chính napPhatBieu bỏ hai bước, rồi nạp lại thường — không được cấy thêm 068, 099.
        await napPhatBieu(c, { boQuaChen: ["068", "099"] });
        const chuaChen = await md5PhanXu(c);
        await napPhatBieu(c);
        const sauChuaChen = await md5PhanXu(c);
        const { rows: [th] } = await c.query(`SELECT pg_get_functiondef(to_regprocedure('resolve_offer_fields(text[])')) AS d`);
        const cay = chuaChen.filter((r, i) => r.h !== sauChuaChen[i].h).map((r) => r.f);
        check(cay.length === 0 && !th.d.includes("resolve_offer_area_du_an"),
          `DB chưa có phần chèn 068, 099: napPhatBieu ${cay.length || th.d.includes("resolve_offer_area_du_an") ? `cấy thêm phần chèn: ${cay.join(", ") || "lời gọi resolve_offer_area_du_an"}` : "không cấy thêm phần chèn"}`);
      } finally {
        await c.query("ROLLBACK");
      }
    } else if (!THU) {
      const bad = await khongHopLe(c, await chup(c, coMa));
      for (const s of NGUON) console.log(`${s}: ${bad.filter((o) => o.source === s).length} tin trỏ khu vực không hợp lệ`);
      check(bad.length === 0, `${bad.length} tin trỏ khu vực không hợp lệ (chỉ đọc)`);
    } else {
      if (pha) console.log(`chiều đỏ: --pha ${pha}`);
      const goc = await bam(c);
      const moiKhuVuc = [];
      await c.query("BEGIN");
      try {
        await c.query("SELECT pg_advisory_xact_lock(33033)");
        // PL15: transform đi qua phát biểu + phân xử — nạp 045 và mở cổng cắt chuyển trong giao dịch.
        await napPhatBieu(c, NAP_PHA[pha] ?? {});
        const chupGoc = await chup(c, coMa);

        // ---- Lượt nền: lời hứa đã ký của E8 (tin-rao-gan-khu-vuc-dung) trên DB thật ----
        await baTransform(c, "nền");
        const nen = await chup(c, coMa);
        console.log("\nlượt nền:");
        const lNen = lech(chupGoc, nen);
        check(lNen.length === 0, `lượt nền: ${lNen.length} tin có phường hợp lệ ở DB thật bị gỡ hay đổi khu vực (nối theo offer_id)${lNen.length ? `: ${lNen.slice(0, 10).join(", ")}` : ""}`);
        for (const s of NGUON) {
          const nghi = [...chupGoc.values()].filter((o) => o.source === s && !nen.has(o.offer_id)).length;
          console.log(`${s}: ${nghi} tin bị cho nghỉ`);
        }
        if (pha === "bo-099") throw DUNG_SAU_NEN;

        // ---- Mồi: hai tin có phường hợp lệ ở Hà Nội mỗi nguồn, mỗi tin một khu vực mồi đúng tên phường nền ----
        const { rows: ung } = await c.query(
          `SELECT o.offer_id, o.source, o.area_id, a.name, o.post_ids FROM sale_offers o JOIN areas a ON a.id = o.area_id
           WHERE o.source = ANY($1) AND a.parent_id = 'vn-hanoi' AND ${phuongHopLe("a.")}
           ORDER BY o.source, o.offer_id`,
          [NGUON],
        );
        const moi = [];
        for (const s of NGUON) {
          const hai = ung.filter((r) => r.source === s).slice(0, 2);
          if (hai.length < 2) throw new Error(`nguồn ${s}: chỉ ${hai.length} tin có phường hợp lệ ở Hà Nội sau lượt nền — không đủ hai tin mồi`);
          hai.forEach((r, i) => moi.push({ ...r, lac: i === 0 }));
        }
        for (const m of moi) {
          // Lạc mồi xếp id TRƯỚC mọi phường thật, không-OSM mồi xếp SAU — bộ đọc quên lọc lấy bản đầu hay bản cuối khi trùng
          // tên thì mỗi nguồn vẫn có một tin rơi được vào mồi (chiều đỏ --pha mo-loc).
          const id = m.lac ? `vn-hanoi-0-moi-lac-${m.offer_id}` : `vn-hanoi-zz-moi-khong-osm-${m.offer_id}`;
          const meta = m.lac ? { source: "osm-phuong", lac: true } : { source: "moi-khong-osm" };
          await c.query(
            `INSERT INTO areas (id, parent_id, region_type, name, country_code, geom, meta)
             SELECT $1, 'vn-hanoi', 'submarket', a.name, 'vn', a.geom, $2::jsonb FROM areas a WHERE a.id = $3`,
            [id, JSON.stringify(meta), m.area_id],
          );
          await c.query(`UPDATE sale_offer_records SET area_id = $1 WHERE offer_id = $2`, [id, m.offer_id]);
          m.moiArea = id;
          m.meta = meta;
          moiKhuVuc.push(id);
          m.dong = `mồi ${m.source} ${m.offer_id} → ${id} «${m.name}» (${m.lac ? "lạc" : "không-OSM"})`;
          console.log(m.dong);
        }
        const boMoi = new Set(moi.map((m) => m.offer_id));
        const vungMoi = new Set(moiKhuVuc);

        /** Từ trạng thái đã thả mồi: chụp trước → `luotDo` → chụp sau → các phép kiểm. */
        const doMotChieu = async (luotDo) => {
          const truoc = await chup(c, coMa);
          const sai = await khongHopLe(c, truoc);
          const saiId = new Set(sai.map((o) => o.offer_id));
          const thieu = moi.filter((m) => !saiId.has(m.offer_id)).map((m) => m.offer_id);
          console.log("");
          check(thieu.length === 0, `trạng thái trước có ${moi.length - thieu.length} tin mồi trỏ khu vực không hợp lệ (+ ${sai.filter((o) => !boMoi.has(o.offer_id)).length} tin thật)${thieu.length ? ` — thiếu: ${thieu.join(", ")}` : ""}`);

          await luotDo();

          const sau = await chup(c, coMa);
          console.log("\nsau:");
          const saiSau = await khongHopLe(c, sau);
          const vaoMoi = [...sau.values()].filter((o) => vungMoi.has(o.area_id));
          // Tin mồi đứng đầu danh sách in — danh sách cắt ở 10 mã mà vẫn gọi được tên mồi đã rơi
          const hong = [...new Set([...saiSau, ...vaoMoi].map((o) => o.offer_id))].sort((a, b) => boMoi.has(b) - boMoi.has(a));
          check(hong.length === 0,
            `${hong.length ? `${saiSau.length} + ${vaoMoi.length}` : 0} tin trỏ khu vực không hợp lệ hay khu vực mồi${hong.length ? `: ${hong.slice(0, 10).join(", ")}${hong.length > 10 ? ` (+${hong.length - 10})` : ""}` : ""}`);
          for (const s of NGUON) {
            const ms = moi.filter((m) => m.source === s);
            const ve = ms.filter((m) => sau.get(m.offer_id)?.area_id === m.area_id).length;
            check(ve === ms.length, `${s}: ${ms.length} tin mồi → ${ve} về phường cũ`);
          }
          const l = lech(truoc, sau, boMoi);
          check(l.length === 0, `${l.length} tin có phường hợp lệ trước lượt bị gỡ hay đổi khu vực (nối theo offer_id, bỏ ${moi.length} tin mồi)${l.length ? `: ${l.slice(0, 10).join(", ")}` : ""}`);
          // Đối chứng dương của thước lệch: một tin có phường hợp lệ bị gỡ nhãn → thước phải gọi đúng offer_id
          const mau = [...truoc.values()].find((o) => o.hop_le && !boMoi.has(o.offer_id) && sau.has(o.offer_id));
          const sauGo = new Map(sau);
          sauGo.set(mau.offer_id, { ...sau.get(mau.offer_id), area_id: null });
          check(lech(truoc, sauGo, boMoi).includes(mau.offer_id), `tin mồi bị gỡ nhãn → thước báo đỏ (${mau.offer_id})`);
          return sai.filter((o) => !boMoi.has(o.offer_id)).length;
        };

        if (!BA_CHIEU) {
          await doMotChieu(() => baTransform(c, "thường"));
        } else {
          const { rows: tapS06 } = await c.query(
            `SELECT r.originating_system_key AS ma FROM sale_offers o JOIN sale_offer_records r USING (offer_id) LEFT JOIN areas a ON a.id = o.area_id
             WHERE o.source = 'S06' AND (a.name = ANY($1) OR o.offer_id = ANY($2)
               OR o.offer_id IN (SELECT offer_id FROM sale_offers WHERE source = 'S06' ORDER BY md5(offer_id) LIMIT ${S06_RAI}))`,
            [[...new Set(moi.map((m) => m.name))], [...boMoi]]);
          const listIds = tapS06.map((r) => r.ma);
          const LUOT_DO = {
            "thường": () => baTransform(c, "thường", listIds),
            "không sửa": async () => {},
            "mở lọc": async () => {
              await c.query(`UPDATE areas SET meta = '{"source":"osm-phuong"}'::jsonb WHERE id = ANY($1)`, [moiKhuVuc]);
              const baiMoi = moi.filter((m) => m.source !== "S06").flatMap((m) => m.post_ids);
              const tap = await dungTapBai(c, { chon: CHON_CUNG_NHOM, thamSo: [baiMoi], tienTo: "kdm" });
              console.log(`tập bài: S03 ${tap.bai.S03} · S05 ${tap.bai.S05} · cho nghỉ trước ${tap.nghi} tin`);
              await baTransform(c, "mở lọc", listIds);
              for (const m of moi) await c.query(`UPDATE areas SET meta = $1::jsonb WHERE id = $2`, [JSON.stringify(m.meta), m.moiArea]);
            },
          };
          console.log(`tập S06: ${listIds.length} tin`);
          await c.query("SAVEPOINT chieu");
          const goc3 = await bamTrangThai(c);
          const ma = {};
          let vua = null;
          /** Trạng thái còn đúng lúc vừa thả mồi không; lệch thì ghi lỗi chung, nêu chiều sắp chạy và chiều để lại. */
          const conSach = async (ke) => {
            const sach = (await bamTrangThai(c)) === goc3;
            if (!sach) check(false, ke ? `chiều «${ke}» bắt đầu từ trạng thái lệch (sau chiều «${vua}»)` : `chiều «${vua}» để lại trạng thái lệch`);
            return sach;
          };
          for (const ten of Object.keys(CHIEU)) {
            if (vua && !(await conSach(ten))) break;
            console.log(`\n── chiều ${ten}`);
            for (const m of moi) console.log(m.dong);
            so = [];
            if (ten === "thường") for (const l of fails) check(false, l); // lượt nền đỏ thì chiều thường cũng đỏ, như khi chạy riêng
            try {
              const that = await doMotChieu(LUOT_DO[ten]);
              console.log(`băm trạng thái trước: ${goc3} · ${that} tin thật trỏ khu vực không hợp lệ`);
            } catch (e) {
              check(false, `phép đo dừng giữa chừng: ${e.message}`);
            }
            await c.query("ROLLBACK TO SAVEPOINT chieu");
            console.log(ketLuan(so));
            ma[ten] = so.length ? 1 : 0;
            console.log(`── hết chiều ${ten}: mã ${ma[ten]}`);
            so = fails;
            vua = ten;
          }
          console.log("");
          if (Object.keys(ma).length === Object.keys(CHIEU).length) await conSach(null);
          check(Object.entries(CHIEU).every(([t, m]) => ma[t] === m),
            `ba chiều: ${Object.entries(CHIEU).map(([t, m]) => `${t} mã ${ma[t] ?? "chưa chạy"} (phải ${m})`).join(" · ")}`);
          console.log(`lời gọi nạp: ${Object.entries(loiGoi).map(([t, n]) => `${t} ${n}`).join(" · ")}`);
        }
      } catch (e) {
        if (e !== DUNG_SAU_NEN) check(false, `phép đo dừng giữa chừng: ${e.message}`);
      } finally {
        await c.query("ROLLBACK");
      }
      const sauBam = await bam(c);
      const lechBang = soBam(goc, sauBam);
      const { rows: [mc] } = await c.query(`SELECT count(*)::int n FROM areas WHERE id = ANY($1)`, [moiKhuVuc]);
      check(lechBang.length === 0 && mc.n === 0,
        `ROLLBACK — ${lechBang.length ? `băm lệch gốc: ${lechBang.join(", ")}` : `${BANG_GHI.length} bảng băm bằng gốc`} · ops_audit +${sauBam[AUDIT].n - goc[AUDIT].n} dòng transform · ${mc.n} khu vực mồi`);
    }
  } finally {
    await c.end();
  }
  console.log(ketLuan(fails));
  process.exit(fails.length === 0 ? 0 : 1);
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
