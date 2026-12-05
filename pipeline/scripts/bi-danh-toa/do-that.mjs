#!/usr/bin/env node
// do-that.mjs — DA75 bi-danh-toa-con-thieu: chạy khô luật gắn PL20 trên DB (phiên chỉ đọc) và so với `offer_building` hiện tại.
// AC-5: không tin nào đổi toà, rời toà ≤ 3 (in mã tin + lý do), rời vùng = 0 ở mọi dự án. AC-6: Smart City ≥ 27% số tin gắn toà (Mạnh 03/12),
// tin OP1 ghi H2 gắn toà ≥ 70, OP1 và GP gắn toà không giảm. Chỉ in số đếm và mã tin; không in chữ bài.
//   node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc [--mau 30 [--ra <tệp>]] [--lech-toa] [--roi-vung] [--bo-he]
// Chiều đỏ: --lech-toa đổi toà của một tin trong kết quả, --roi-vung bỏ vùng của một tin OP1, --bo-he chạy không hệ dự án con.
import { mkdirSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

import { boDonVi, chuoiVung } from "../../lib/ghep-tin-danh-muc.mjs";
import { DU_AN_GAN, HE_DU_AN_CON, docDauVao, tinhGan } from "../../lib/ghep-tin-danh-muc-doc.mjs";

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
// Bản mẫu có đoạn chữ bài S03: mặc định chỉ ghi vào .acceptance-runs/ (gitignored), không vào kho công khai (GS phán 30/11).
const MAU_MAC_DINH = resolve(GOC, ".acceptance-runs/bi-danh-toa-con-thieu/mau-moi-gan.md");
export const NGUONG = Object.freeze({ sc_ti_le: 0.27, h2_toa: 70, roi_toa: 3 });
const HAT = "da75-mau-1";
const SLUG_SC = "vinhomes-smart-city";

const boDau = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "D").toUpperCase();
const coTen = (s, ten) => new RegExp(`(?<![A-Z0-9.])${ten}(?![A-Z0-9]|\\.[A-Z0-9])`).test(` ${boDonVi(boDau(s))} `);

/** Băm chuỗi ra số 32 bit (FNV-1a) — xếp mẫu theo hạt giống cố định, không phụ thuộc thứ tự đọc DB. */
function bam(s) { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h; }

/** Đoạn chữ ±30 ký tự quanh tên toà; dãy từ 8 chữ số trở lên (SĐT) thành «#». */
function doan(chu, ten) {
  const s = String(chu ?? "").replace(/\s+/g, " ");
  const i = boDau(s).search(new RegExp(`(?<![A-Z0-9.])${ten}(?![A-Z0-9])`));
  if (i < 0) return "";
  return s.slice(Math.max(0, i - 30), i + ten.length + 30).replace(/(?:\d[\s.]?){8,}/g, "#");
}

export function soSanh(theoTin, cu, tinTheoId) {
  const doi = { doi_toa: [], roi_toa: [], roi_vung: [], moi_toa: [] };
  for (const [o, m] of theoTin) {
    const a = cu.get(o);
    if (a?.muc === "toa" && m.status === "gan" && m.muc === "toa" && a.building_key !== m.k) doi.doi_toa.push(o);
    if (a?.muc === "toa" && !(m.status === "gan" && m.muc === "toa")) doi.roi_toa.push({ o, ly_do: m.ly_do ?? m.status });
    if (a?.muc === "vung" && m.status !== "gan") doi.roi_vung.push({ o, du_an: tinTheoId.get(o)?.du_an, ly_do: m.ly_do ?? m.status });
    if (a?.muc !== "toa" && m.status === "gan" && m.muc === "toa") doi.moi_toa.push(o);
  }
  return doi;
}

async function main() {
  const co = process.argv.slice(2);
  const cho = new Set(["--chi-doc", "--mau", "--ra", "--lech-toa", "--roi-vung", "--bo-he"]);
  for (const a of co) if (a.startsWith("--") && !cho.has(a)) { console.error(`co la: ${a}`); process.exit(2); }
  if (!co.includes("--chi-doc")) { console.error("can --chi-doc: lenh nay chi do, khong ghi"); process.exit(2); }
  const lay = (k) => { const i = co.indexOf(k); return i < 0 ? null : co[i + 1]; };
  const nMau = lay("--mau") ? Number(lay("--mau")) : 0;
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  await c.connect();
  try {
    await c.query("SET default_transaction_read_only = on");
    const t0 = Date.now();
    const vao = await docDauVao(c, co.includes("--bo-he") ? { heDuAn: {} } : {});
    const { theoTin } = tinhGan(vao);
    const { rows: duAn } = await c.query(`SELECT id::text, slug FROM asset_nodes WHERE node_type = 'project' AND slug = ANY ($1)`,
      [[...DU_AN_GAN, ...Object.values(HE_DU_AN_CON).flat()]]);
    const slugTheoId = new Map(duAn.map((r) => [r.id, r.slug])), idTheoSlug = new Map(duAn.map((r) => [r.slug, r.id]));
    const { rows: ob } = await c.query(`SELECT offer_id, status, muc, building_key, subzone_node_id::text AS vung FROM offer_building`);
    const cu = new Map(ob.filter((r) => r.status === "gan").map((r) => [r.offer_id, r]));
    const tinTheoId = new Map(vao.tin.map((t) => [t.offer_id, t]));

    if (co.includes("--lech-toa")) {
      const [o, m] = [...theoTin].find(([o2, m2]) => cu.get(o2)?.muc === "toa" && m2.muc === "toa");
      const khac = [...vao.danhBa.get(m.du_an).upi.keys()].find((k) => k !== m.k);
      theoTin.set(o, { ...m, k: khac });
    }
    if (co.includes("--roi-vung")) {
      const idOp1 = idTheoSlug.get(DU_AN_GAN[0]);
      const [o] = [...theoTin].find(([o2, m2]) => m2.du_an === idOp1 && cu.get(o2)?.muc === "vung");
      theoTin.set(o, { status: "chua_gan", ly_do: "cay-roi-vung", du_an: idOp1 });
    }

    const doi = soSanh(theoTin, cu, tinTheoId);
    const loi = [], soDo = {};
    console.log(`do-that DA75 · ${vao.tin.length} tin căn hộ S03 · ${((Date.now() - t0) / 1000).toFixed(1)} giây`);
    for (const slug of DU_AN_GAN) {
      const id = idTheoSlug.get(slug);
      const tin = vao.tin.filter((t) => t.du_an === id).map((t) => t.offer_id);
      const dem = (f) => tin.filter(f).length;
      const truocToa = dem((o) => cu.get(o)?.muc === "toa"), sauToa = dem((o) => theoTin.get(o)?.status === "gan" && theoTin.get(o).muc === "toa");
      const truocVung = dem((o) => cu.get(o)?.muc === "vung"), sauVung = dem((o) => theoTin.get(o)?.status === "gan" && theoTin.get(o).muc === "vung");
      console.log(`${slug}: tin ${tin.length} · toà ${truocToa} → ${sauToa} · vùng ${truocVung} → ${sauVung}`);
      soDo[`${slug}.toa`] = sauToa;
      if (slug === SLUG_SC) {
        soDo[`${slug}.tin`] = tin.length;
        // Dự án 0 tin là không đo được, không phải đạt.
        const tiLe = tin.length ? sauToa / tin.length : 0;
        console.log(`Smart City tỉ lệ gắn toà: ${(tiLe * 100).toFixed(1)}% (cần ≥ ${NGUONG.sc_ti_le * 100}%)`);
        if (tiLe < NGUONG.sc_ti_le) loi.push(`Smart City gắn toà ${(tiLe * 100).toFixed(1)}% < ${NGUONG.sc_ti_le * 100}%`);
      }
      if (slug !== SLUG_SC && sauToa < truocToa) loi.push(`${slug} gắn toà giảm ${truocToa} → ${sauToa}`);
    }

    // Trước–sau theo tên toà (AC-6): toà có số tin đổi in từng dòng, toà không đổi chỉ đếm.
    for (const slug of DU_AN_GAN) {
      const id = idTheoSlug.get(slug), d = vao.danhBa.get(id), so = new Map();
      const cong = (k, i) => { if (!k) return; (so.get(k) ?? so.set(k, [0, 0]).get(k))[i]++; };
      for (const t of vao.tin) {
        if (t.du_an !== id) continue;
        const a = cu.get(t.offer_id), m = theoTin.get(t.offer_id);
        if (a?.muc === "toa") cong(a.building_key, 0);
        if (m?.status === "gan" && m.muc === "toa") cong(m.k, 1);
      }
      const tenCua = (k) => [...d.tenToa].filter(([, ks]) => ks.has(k)).map(([x]) => x).sort((x, y) => x.length - y.length)[0] ?? "(không tên)";
      const dong = [...so].map(([k, [x, y]]) => ({ ten: tenCua(k), x, y })).sort((p, q) => p.ten.localeCompare(q.ten));
      for (const r of dong.filter((v) => v.x !== v.y)) console.log(`  ${slug} · toà ${r.ten}: ${r.x} → ${r.y}`);
      console.log(`  ${slug}: ${dong.filter((v) => v.x === v.y).length} toà không đổi số tin`);
    }

    // H2 ở OP1: tin có bài ghi H2 (chữ hay ô tên toà) → bao nhiêu gắn toà mang tên H2.
    const idOp1 = idTheoSlug.get(DU_AN_GAN[0]), dOp1 = vao.danhBa.get(idOp1);
    const toaH2 = dOp1?.tenToa.get("H2") ?? new Set();
    const tinH2 = vao.tin.filter((t) => t.du_an === idOp1 && (t.post_ids ?? []).some((p) => {
      const b = vao.bai.get(p); return b && (coTen(b.chu, "H2") || b.cot.some((x) => coTen(x, "H2")));
    }));
    const ganH2 = tinH2.filter((t) => { const m = theoTin.get(t.offer_id); return m?.status === "gan" && m.muc === "toa" && toaH2.has(m.k); }).length;
    console.log(`ô H2 (OP1): ${ganH2}/${tinH2.length} tin gắn toà H2`);
    const lyDoH2 = {};
    for (const t of tinH2) {
      const m = theoTin.get(t.offer_id);
      if (m?.status === "gan" && m.muc === "toa" && toaH2.has(m.k)) continue;
      const k = m?.status === "gan" ? `gan-${m.muc}-khac` : m?.ly_do ?? m?.status ?? "khong-co";
      lyDoH2[k] = (lyDoH2[k] ?? 0) + 1;
    }
    console.log(`ô H2 (OP1) không gắn, theo lý do: ${JSON.stringify(lyDoH2)}`);
    if (ganH2 < NGUONG.h2_toa) loi.push(`ô «H2» không đạt: ${ganH2} < ${NGUONG.h2_toa}`);

    console.log(`doi toa: ${doi.doi_toa.length}${doi.doi_toa.length ? ` (${doi.doi_toa.slice(0, 10).join(", ")})` : ""}`);
    console.log(`roi toa: ${doi.roi_toa.length}${doi.roi_toa.length ? ` (${doi.roi_toa.slice(0, 10).map((x) => `${x.o}: ${x.ly_do}`).join("; ")})` : ""}`);
    console.log(`roi vung: ${doi.roi_vung.length}${doi.roi_vung.length ? ` (${doi.roi_vung.slice(0, 10).map((x) => `${x.o}: ${x.ly_do}`).join("; ")})` : ""}`);
    console.log(`moi gan toa: ${doi.moi_toa.length}`);
    // Dòng máy đọc: diễn tập so từng số với bảng «Số chạy thử» của hồ sơ áp.
    console.log(`so-do: ${JSON.stringify({ ...soDo, "h2.gan": ganH2, doi_toa: doi.doi_toa.length, roi_toa: doi.roi_toa.length, roi_vung: doi.roi_vung.length, moi_toa: doi.moi_toa.length })}`);
    if (doi.doi_toa.length) loi.push(`doi toa: ${doi.doi_toa.length}`);
    if (doi.roi_toa.length > NGUONG.roi_toa) loi.push(`roi toa: ${doi.roi_toa.length} > ${NGUONG.roi_toa}`);
    if (doi.roi_vung.length) loi.push(`roi vung: ${doi.roi_vung.length}`);

    if (nMau) {
      // Ba nhóm: Smart City ngoài Lumière Evergreen · toà của dự án con trong OP1 · A1–A3 (Lumière Evergreen).
      const conOp1 = idTheoSlug.get(HE_DU_AN_CON[DU_AN_GAN[0]][0]), conSc = idTheoSlug.get(HE_DU_AN_CON[SLUG_SC][0]);
      const nhom = (o) => {
        const m = theoTin.get(o), d = vao.danhBa.get(m.du_an), chuoi = chuoiVung(d.vungCuaToa.get(m.k), d);
        if (chuoi.has(conSc)) return "A1–A3 (Lumière Evergreen)";
        if (chuoi.has(conOp1)) return "OP1 · dự án con";
        return slugTheoId.get(m.du_an) === SLUG_SC ? "Smart City" : null;
      };
      const theoNhom = new Map();
      for (const o of doi.moi_toa) { const g = nhom(o); if (g) (theoNhom.get(g) ?? theoNhom.set(g, []).get(g)).push(o); }
      const moiNhom = Math.ceil(nMau / 3), dong = [];
      for (const [g, ds] of [...theoNhom].sort()) {
        for (const o of ds.sort((a, b) => bam(`${HAT}:${a}`) - bam(`${HAT}:${b}`)).slice(0, moiNhom)) {
          const m = theoTin.get(o), d = vao.danhBa.get(m.du_an);
          const ten = [...d.tenToa].find(([, ks]) => ks.has(m.k))?.[0] ?? "?";
          const bai = (tinTheoId.get(o).post_ids ?? []).map((p) => vao.bai.get(p)).filter(Boolean);
          const chu = bai.map((b) => doan(b.chu, ten)).find(Boolean) || bai.flatMap((b) => b.cot).find((x) => coTen(x, ten)) || "(chỉ model đọc)";
          dong.push(`| ${dong.length + 1} | ${g} | \`${o}\` | ${slugTheoId.get(m.du_an)} | ${ten} | ${chu.replace(/\|/g, "/")} |`);
        }
      }
      const ra = resolve(lay("--ra") ?? MAU_MAC_DINH);
      mkdirSync(dirname(ra), { recursive: true });
      writeFileSync(ra, `# DA75 — mẫu ${dong.length} tin mới gắn toà (hạt giống ${HAT})\n\n` +
        "Đoạn chữ ±30 ký tự quanh tên toà; dãy từ 8 chữ số thành «#». Chấm: đoạn chữ có cho thấy tin nói đúng toà được gắn không.\n\n" +
        "| # | Nhóm | Mã tin | Dự án | Toà gắn | Đoạn khớp |\n|---|---|---|---|---|---|\n" + dong.join("\n") + "\n");
      console.log(`mau: ${dong.length} tin → ${ra}`);
    }

    if (loi.length) { console.log(`KHONG DAT: ${loi.join(" · ")}`); process.exitCode = 1; } else console.log("DAT");
  } finally {
    await c.end();
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message ?? e); process.exit(1); });
