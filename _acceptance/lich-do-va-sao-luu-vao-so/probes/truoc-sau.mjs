// truoc-sau.mjs — BT31-AC-1: chạy tệp bọc CŨ (bản chép ở probes/cu/, nguyên văn trừ hai mã phiên đã che) và MỚI của bốn lịch trên hai nhà giả giống hệt; so lời gọi, thứ tự,
// tệp để lại, nhật ký và mã thoát. Chỉ bốn khác biệt AC-1 cho phép. CHI_TIET=1 in cả hai bản của cảnh lệch.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { BANG, HO, LICH, buocCua, chay, doc, theoLo } from "./canh-gia.mjs";

// Băm của hai tệp đang chạy trên máy thu ngày 29/12, sau khi che đúng hai mã phiên giám sát (lời giám sát 29/12, 30/12); hồ sơ áp che rồi so lại trước khi thay.
const BAM = {
  "do-chi-tieu-thu.sh": "5e0a85b5cc0cb0c5c338075ae31b2abf4e3cd5540f8bdece0c55eca7d8d6c0e8",
  "sao-luu-ssd.sh": "2e40fbb76fad1f856c59a68b7035013b1d13868977609f0d3d05aa47009e4a33",
};
const cu = Object.fromEntries(Object.keys(BAM).map((t) => [t, readFileSync(path.join(HO, `cu/${t}.txt`), "utf8")]));
for (const [t, b] of Object.entries(BAM)) assert.equal(createHash("sha256").update(cu[t]).digest("hex"), b, `bản chép ${t} lệch băm đã ghi`);
const moi = Object.fromEntries(Object.keys(BAM).map((t) => [t, doc(`scripts/${t}`)]));

const boGio = (s) => s.split("\n").filter((l) => !/^JOB (STEP|FAIL) \[/.test(l)).join("\n");
const bang = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const CU = new Map();
async function lech(chuMoi, { ds = BANG, coThuVien = true } = {}) {
  const kq = await theoLo(ds, async (b) => {
    const { tep } = LICH[b.lich], laDo = b.lich === "do-chi-tieu-thu", gop = !laDo && b.lich !== "goi-tay";
    if (!CU.has(b.khoa)) CU.set(b.khoa, chay(b, cu[tep], { gop }));
    const c = await CU.get(b.khoa), m = await chay(b, chuMoi[tep], { coThuVien }), sai = [];
    if (c.ma !== b.maCu) sai.push(`cảnh giả sai: bản cũ thoát ${c.ma}, đợi ${b.maCu}`);
    if (m.ma !== b.maMoi) sai.push("mã thoát");
    // Câu đếm thêm ON_ERROR_STOP: đúng một lần, chỉ ở lịch đo.
    const co = " -v ON_ERROR_STOP=1", goi = m.goi.map((g) => g.replace(co, ""));
    if (!bang(goi, c.goi) || m.goi.filter((g) => g.includes(co)).length !== (laDo ? 1 : 0)) sai.push("lời gọi");
    if (!bang(m.tep, c.tep)) sai.push("tệp để lại");
    if (boGio(m.ra) !== c.ra || boGio(m.loi) !== c.loi) sai.push("chữ in ra");
    const gio = buocCua(laDo ? m.loi : m.ra), dong = (m.ra + m.loi).match(/^JOB (STEP|FAIL) \[/gm)?.length ?? 0;
    const doi = coThuVien ? b.buoc : [], hong = doi.filter((x) => !x.endsWith(":0")).length;
    if (!bang(gio.map((x) => x.chu), doi) || gio.some((x) => x.job !== b.lich) || dong !== doi.length + hong) sai.push("dòng giờ");
    if (sai.length && process.env.CHI_TIET) console.error(JSON.stringify({ khoa: b.khoa, cu: c, moi: m }, null, 1));
    return sai.length ? `${b.khoa}: ${sai.join(", ")}` : null;
  });
  return kq.filter(Boolean);
}

try {
  assert.deepEqual(await lech(moi), [], "BT31-AC-1 bản mới khác bản cũ");
  assert.deepEqual(await lech(moi, { coThuVien: false }), [], "BT31-AC-1 vắng thư viện in giờ thì bản mới khác bản cũ");
  const DO = "do-chi-tieu-thu.sh", SL = "sao-luu-ssd.sh", cua = (l, loc) => BANG.filter((b) => b.lich === l && loc(b)).map((b) => b.khoa);
  const coBuoc = (b) => b.buoc.length > 1;
  // [tên, tệp, chữ, thay bằng, cảnh phải bị gọi tên]
  const PHA = [
    ["bỏ luật chờ khoá", SL, '[ -e "$KHOA_S4" ] || break;', "break;", ["sao-luu-ssd · khoá giữ suốt", "sao-luu-ssd · khoá nhả giữa chừng", "sao-luu-ssd-kiem-db · khoá giữ suốt"]],
    ["nuốt mã 20", SL, "exit 20;", "exit 0;", cua("sao-luu-ssd", (b) => b.maMoi === 20)],
    ["bỏ một bước", SL, "    job_step sao-luu-ssd ban-tu-lieu buoc_ban_tu_lieu\n", "", cua("sao-luu-ssd", coBuoc).filter((k) => !k.endsWith("ổ vắng"))],
    ["đổi thứ tự hai bước", DO, "job_run do-chi-tieu-thu do-so-luong do_so_luong\njob_run do-chi-tieu-thu do-tre do_tre\n", "job_run do-chi-tieu-thu do-tre do_tre\njob_run do-chi-tieu-thu do-so-luong do_so_luong\n",
      cua("do-chi-tieu-thu", () => true)],
    ["in dòng giờ ở lượt tự bỏ", SL, 'log "kiem-db bỏ: giờ $gio VN, load1 $l1"; exit 0;', 'log "kiem-db bỏ: giờ $gio VN, load1 $l1"; job_step sao-luu-ssd-kiem-db kiem-o true; exit 0;', ["sao-luu-ssd-kiem-db · tải cao"]],
    ["ghi dòng giờ vào tệp ngày", DO, "job_run do-chi-tieu-thu do-tre do_tre\n", 'job_run do-chi-tieu-thu do-tre do_tre 2>> "$OUT"\n', cua("do-chi-tieu-thu", () => true)],
  ];
  for (const [ten, tep, tu, thanh, doi] of PHA) {
    assert.equal(moi[tep].split(tu).length, 2, `bản phá «${ten}» không thấy đúng một chỗ`);
    const ra = await lech({ ...moi, [tep]: moi[tep].replace(tu, () => thanh) }, { ds: BANG.filter((b) => LICH[b.lich].tep === tep) });
    assert.deepEqual(ra.map((x) => x.slice(0, x.lastIndexOf(": "))).sort(), [...doi].sort(), `BT31-AC-1 chiều đỏ lọt hay lệch khác chỗ: ${ten}`);
  }
  const dem = (l) => BANG.filter((b) => b.lich === l).length, tay = dem("goi-tay");
  console.log(`BT31-AC-1 đạt: ${BANG.length - tay} cảnh (đo chỉ tiêu ${dem("do-chi-tieu-thu")} · sao lưu ${dem("sao-luu-ssd")} · kiểm ${dem("sao-luu-ssd-kiem")} · kiểm DB ${dem("sao-luu-ssd-kiem-db")}) và ${tay} lệnh gọi tay; có và vắng thư viện in giờ; ${PHA.length} bản phá đều bị bắt`);
} catch (e) { console.error(e.message); process.exit(1); }
