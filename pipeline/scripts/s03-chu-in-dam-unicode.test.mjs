// PL46 s03-chu-in-dam-unicode-doc-nham-thue — transform S03 đọc chữ bài qua NFKC (AC-1…AC-4, AC-6, AC-9).
// Ma trận: mười câu thường × năm kiểu chữ sinh bằng `kieu()` bên dưới; mỗi bản kiểu qua bước khứ hồi NFKC trước khi dùng.
// Đối chứng AC-6 ghim «trước PL46» bằng bản transform-zalo.mjs của main ngay trước nhánh (GOC_PL46), rút qua git show.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import * as cur from "../transform-zalo.mjs";
import { nhanhCuaBai } from "../lib/nhanh-bai-s03.mjs";

const PIPE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** main ngay trước nhánh PL46 (đã có PL43 + PL44) — mốc «như hiện nay» của AC-6 và AC-9. */
const GOC_PL46 = "c308f12764eaff845cc58caacd950e64a7c25790";

// ---- Sinh kiểu chữ ----
const HO = {
  "đậm có chân": { A: 0x1d400, a: 0x1d41a, d: 0x1d7ce },
  "đậm không chân": { A: 0x1d5d4, a: 0x1d5ee, d: 0x1d7ec },
  "nghiêng": { A: 0x1d434, a: 0x1d44e, d: null, ngoaiLe: { h: 0x210e } },
  "chữ số đậm": { A: null, a: null, d: 0x1d7ce },
  "toàn khổ": { A: 0xff21, a: 0xff41, d: 0xff10 },
};

/** Đổi A–Z, a–z, 0–9 sang họ `ho`; NFD trước để dấu tổ hợp («́», «̂») đứng sau chữ đổi kiểu, như bài thật. */
export function kieu(s, ho, { chiHoa = false } = {}) {
  const h = HO[ho];
  let out = "";
  for (const ch of s.normalize("NFD")) {
    const c = ch.codePointAt(0);
    if (h.ngoaiLe?.[ch]) out += String.fromCodePoint(h.ngoaiLe[ch]);
    else if (c >= 0x41 && c <= 0x5a && h.A != null) out += String.fromCodePoint(h.A + c - 0x41);
    else if (c >= 0x61 && c <= 0x7a && h.a != null && !chiHoa) out += String.fromCodePoint(h.a + c - 0x61);
    else if (c >= 0x30 && c <= 0x39 && h.d != null && !chiHoa) out += String.fromCodePoint(h.d + c - 0x30);
    else out += ch;
  }
  return out;
}

const CAU = [
  "HÀNG BÁN 1PN+ GIÁ BÁN: 2,15 tỷ BTP",
  "Bán studio giá 2 tỷ 150",
  "CHO THUÊ căn 2PN 2WC giá 8tr",
  "CHO THUÊ studio giá 5tr8",
  "2PN2WC full 9tr",
  "Studio full 6tr ở liền",
  "LH 0912 345 678 cho thuê 7tr",
  "KHÁCH CẦN 1PN+ / FULL / 8TR / KHU BS ORI",
  "KHÁCH EM / CẦN 2PN+ / ORI / 7TR5 -8TR",
];
/** Câu trộn: chỉ chữ in hoa đổi kiểu («𝐁𝐀́𝐍 căn 2pn giá 2,15 𝐭𝐲̉» trong bài thật). */
const CAU_TRON = "BÁN căn 2pn giá 2,15 tỷ";

const banKieu = () => {
  const out = [];
  for (const ho of Object.keys(HO)) {
    for (const c of CAU) out.push({ ho, c, k: kieu(c, ho) });
    // Câu trộn: họ có chữ thì chỉ đổi chữ in hoa; họ chỉ có chữ số («chữ số đậm») thì đổi chữ số — ô nào cũng mang chữ kiểu thật.
    out.push({ ho, c: CAU_TRON, k: kieu(CAU_TRON, ho, { chiHoa: HO[ho].A != null }) });
  }
  return out;
};

/** Đường đọc một bài đúng như runTransformZalo (nhóm «cả hai»): docBaiS03 → suyLoaiBaiS03 — hai hàm transform tự gọi. */
const doc = (m, text) => {
  const { chu, pr } = m.docBaiS03(text);
  const nguon = m.suyLoaiBaiS03(pr, chu, { mucDich: "ca-hai" });
  return { kind: pr.kind, nguon, priceVnd: pr.priceVnd, bedrooms: pr.bedrooms, phone: pr.phone };
};
/** Có ít nhất một ký tự chữ kiểu (Mathematical Alphanumeric hoặc toàn khổ). */
const CO_KIEU = /[\u{1D400}-\u{1D7FF}\u{210E}\u{FF01}-\u{FF5E}]/u;

/** Đường đọc bằng chữ gốc (không NFKC) — đối chứng chiều đỏ của lỗi. */
const docGoc = (text) => {
  const pr = cur.parsePost(text, { luat: cur.LUAT_PL44 });
  const r = cur.suyLoai(pr, text, "ca-hai", null, { pl43: cur.LUAT_PL44 });
  pr.kind = r.kind;
  return { kind: pr.kind, nguon: r.nguon, priceVnd: pr.priceVnd, bedrooms: pr.bedrooms };
};

test("PL46-AC-1 khứ hồi: mỗi bản kiểu đổi ký tự và NFKC về đúng câu thường", () => {
  for (const { ho, c, k } of banKieu()) {
    assert.match(k, CO_KIEU, `kiểu chưa đổi ký tự: ${ho} × ${c}`);
    assert.equal(k.normalize("NFKC"), c.normalize("NFC"), `kiểu chưa đổi ký tự: ${ho} × ${c}`);
  }
});

test("PL46-AC-1 ma trận 50 ô: loại, giá, PN, SĐT, nhánh Yêu cầu của bản kiểu bằng câu thường", () => {
  const ds = banKieu();
  assert.equal(ds.length, 50);
  for (const { ho, c, k } of ds) assert.deepEqual(doc(cur, k), doc(cur, c), `${ho} × ${c}`);
});

test("PL46-AC-2 bài bán in đậm là tin bán 2,15 tỷ; chữ gốc thì không (chiều đỏ của lỗi)", () => {
  const bai = [
    "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP",
    "𝐁𝐀́𝐍 𝐒𝐓𝐔𝐃𝐈𝐎 … 𝐆𝐢𝐚́ 2 𝐭𝐲̉ 150",
  ];
  for (const t of bai) {
    const r = doc(cur, t);
    assert.equal(r.kind, "sale", t);
    assert.equal(r.priceVnd, 2_150_000_000, t);
    const g = docGoc(t);
    assert.ok(g.kind !== "sale" || g.priceVnd == null, `chữ gốc đã đọc đúng, ca không còn là lỗi: ${t}`);
  }
});

test("PL46-AC-3 bài thuê in đậm thành tin thuê; chữ gốc không ra loại khi giá viết chữ kiểu", () => {
  // Đối chứng chữ gốc ghim theo đo trên luật PL43 + PL44 (30/11): «5tr8» viết chữ thường nên chữ gốc đã ra thuê từ PL43;
  // chỉ ca giá chữ kiểu «𝟴𝘁𝗿» còn là lỗi (sổ quyết định PL46, dòng fix S3).
  const ca = [
    ["𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - ORI - Căn 2PN 2WC - 𝐆𝐢𝐚́ 𝟴𝘁𝗿", 8_000_000, 2, null],
    ["𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - Căn Studio - 𝐆𝐢𝐚́ 5tr8", 5_800_000, 0, "rent_lt"],
  ];
  for (const [t, gia, pn, goc] of ca) {
    const r = doc(cur, t);
    assert.equal(r.kind, "rent_lt", t);
    assert.equal(r.priceVnd, gia, t);
    assert.equal(r.bedrooms, pn, t);
    assert.equal(docGoc(t).kind, goc, `đối chứng chữ gốc lệch ghim: ${t}`);
  }
});

test("PL46-AC-4 câu tìm in đậm là Yêu cầu; tin rao in đậm nhận khách 1 nữ vẫn là tin thuê", () => {
  for (const t of ["𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI", "𝐊𝐇𝐀́𝐂𝐇 𝐄𝐌 / 𝐂𝐀̂̀𝐍 2PN+ / ORI / 7TR5 -8TR"]) {
    const r = doc(cur, t);
    assert.equal(r.nguon, "yeu-cau", t);
    assert.equal(r.kind, null, t);
  }
  const doiChung = "𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ căn 1PN full đồ giá 7tr nhận khách 1 nữ";
  assert.equal(doc(cur, doiChung).kind, "rent_lt", doiChung);
});

// ---- AC-6: khoanh về transform S03 ----
function git(...args) {
  return execFileSync("git", ["-C", PIPE, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
}

async function napBanGoc() {
  let src;
  try {
    src = git("show", `${GOC_PL46}:pipeline/transform-zalo.mjs`);
  } catch (e) {
    assert.fail(`không rút được transform-zalo.mjs của ${GOC_PL46} (cần lịch sử git đầy đủ): ${e.message}`);
  }
  src = src.replace(/from "\.\/([^"]+)"/g, (_m, rel) => `from ${JSON.stringify(pathToFileURL(path.join(PIPE, rel)).href)}`);
  const dir = mkdtempSync(path.join(PIPE, "scripts", ".pl46-goc-"));
  const f = path.join(dir, "transform-zalo.mjs");
  writeFileSync(f, src);
  try {
    return await import(pathToFileURL(f).href);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Hàm của transform-zalo.mjs mà transform-fb (S05), vlm-anh, eval-classify, yeu-cau.mjs nhập — mỗi hàm một cách gọi trên câu kiểu `k`.
const HAM_NHAP = [
  ["normText", (m, k) => m.normText(k)],
  ["gatSo", (m, k) => m.gatSo(k)],
  ["extractPhones", (m, k) => m.extractPhones(k)],
  ["parseVnNumber", (m, k) => m.parseVnNumber(k)],
  ["soTy", (m, k) => m.soTy(k)],
  ["lyDoGiaPhiLy", (m, k) => m.lyDoGiaPhiLy(m.parsePost(k))],
  ["coDauHieuBds", (m, k) => m.coDauHieuBds(k)],
  ["maToaCan", (m, k) => m.maToaCan(k)],
  ["matchPhuong", (m, k, _b, ph) => m.matchPhuong(`${k} Mễ Trì`, ph)],
  ["chonSdtTin", (m, _k, b) => m.chonSdtTin(b)],
  ["chonNguoiGuiTin", (m, _k, b) => m.chonNguoiGuiTin(b)],
  ["demTinNhieuSdt", (m, _k, b) => m.demTinNhieuSdt([{ baiSdt: b }])],
];

test("PL46-AC-6 parsePost và laYeuCau đọc chữ kiểu y như trước PL46 (đường gọi khác của parser không đổi)", async () => {
  const goc = await napBanGoc();
  for (const { ho, c, k } of banKieu()) {
    assert.deepEqual(cur.parsePost(k), goc.parsePost(k), `parsePost mặc định đổi: ${ho} × ${c}`);
    assert.deepEqual(cur.parsePost(k, { luat: cur.LUAT_PL44 }), goc.parsePost(k, { luat: goc.LUAT_PL44 }), `parsePost luật PL44 đổi: ${ho} × ${c}`);
    assert.equal(cur.laYeuCau(k), goc.laYeuCau(k), `laYeuCau đổi: ${ho} × ${c}`);
    // Vòng 2 (finding AC-6): đo ĐẦU RA của từng hàm transform-zalo.mjs mà bốn đường kia nhập, không chỉ tệp gọi chúng.
    const bai = [{ post_id: "pl46-a", posted_at: "2099-01-01T00:00:00Z", sender_id: null, phones: cur.extractPhones(k) },
      { post_id: "pl46-b", posted_at: "2099-01-02T00:00:00Z", sender_id: "pl46-nguoi", phones: ["0912000000"] }];
    const phuong = [["vn-hanoi-me-tri", "Phường Mễ Trì"], ["vn-hanoi-dich-vong", "Phường Dịch Vọng"]];
    for (const [ten, goi] of HAM_NHAP) {
      assert.equal(typeof cur[ten], "function", `hàm ${ten} vắng khỏi transform-zalo.mjs`);
      assert.deepEqual(goi(cur, k, bai, phuong), goi(goc, k, bai, phuong), `${ten} đổi kết quả: ${ho} × ${c}`);
    }
  }
  // transform-fb (S05), đường ảnh, eval-classify, yeu-cau.mjs gọi parser như cũ: tệp không đổi so với mốc.
  for (const tep of ["pipeline/transform-fb.mjs", "pipeline/lib/eval-classify.mjs", "pipeline/lib/yeu-cau.mjs"]) {
    const doi = git("diff", "--name-only", GOC_PL46, "--", path.join(PIPE, "..", tep)).trim();
    assert.equal(doi, "", `đường gọi đổi so với trước PL46: ${tep}`);
  }
  // Đường ảnh (vlm-anh.mjs): GT2 lop-bai-dang-chung đổi phần ghép ảnh của tệp (lớp lần đăng), không đổi đường gọi parser — so đúng
  // các dòng nhắc hàm của transform-zalo.mjs, kèm đối chứng: phép lọc phải bắt được ít nhất một dòng ở cả hai phía.
  const dongParser = (src) => src.split("\n").filter((l) => /\b(parsePost|laYeuCau|coDauHieuBds|gatSo|docBaiS03|LUAT_PL44)\b|transform-zalo/.test(l));
  const vlmGoc = dongParser(git("show", `${GOC_PL46}:pipeline/lib/vlm-anh.mjs`));
  const vlmNay = dongParser(readFileSync(path.join(PIPE, "lib", "vlm-anh.mjs"), "utf8"));
  assert.ok(vlmGoc.length > 0, "đối chứng: phép lọc dòng gọi parser rỗng ở mốc");
  assert.deepEqual(vlmNay, vlmGoc, "đường gọi parser đổi so với trước PL46: pipeline/lib/vlm-anh.mjs");
});

// ---- AC-9: nhánh bài trên Ops (Hỏi-1 «Thêm») ----
const DONG_QUYET = 'if (!parsePost(bai.text ?? "").kind && laYeuCau(bai.text)) return NHANH.yeuCau;';

test("PL46-AC-9 nhánh bài trên Ops bằng nhánh transform đọc NFKC ở cả 50 câu", () => {
  for (const { ho, c, k } of banKieu()) {
    const { chu, pr } = cur.docBaiS03(k);
    const mongDoi = !pr.kind && cur.laYeuCau(chu, cur.LUAT_PL44) ? "yeu-cau" : null;
    const thuc = nhanhCuaBai({ post_id: "pl46-thu", text: k }, new Set());
    assert.equal(thuc === "yeu-cau" ? "yeu-cau" : null, mongDoi, `nhánh Ops lệch: ${ho} × ${c}`);
  }
});

test("PL46-AC-9 dòng quyết nhánh của nhanh-bai-s03 giữ nguyên văn mốc (ghim DF6-AC-1)", () => {
  const nay = readFileSync(path.join(PIPE, "lib", "nhanh-bai-s03.mjs"), "utf8");
  const goc = git("show", `${GOC_PL46}:pipeline/lib/nhanh-bai-s03.mjs`);
  assert.ok(goc.includes(DONG_QUYET), "mốc không còn dòng quyết nhánh — sửa hằng DONG_QUYET của test");
  // GT8 (ro-quang-cao-ngoai-so-tin, Hỏi-2 + phán GS 01/12): nhánh Yêu cầu nay theo nhanBaiS03 — đích đột biến DF6-AC-1 là dòng mới.
  assert.ok(nay.includes('if (nhan === "tim") return NHANH.yeuCau;'), "dòng quyết nhánh của nhanh-bai-s03.mjs đã đổi");
});

// ---- tangLoai (lát nhãn s03-loai-tin, đối chiếu SLT-DC-9) cùng chữ đọc với transform ----
test("PL46 tangLoai đọc NFKC như transform: bài chữ kiểu transform tự ra loại là chu-bai", () => {
  const posts = [
    { post_id: "pl46-tl-ban", text: "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP", conversation_id: "pl46-tl" },
    { post_id: "pl46-tl-thue", text: "𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - ORI - Căn 2PN 2WC - 𝐆𝐢𝐚́ 𝟴𝘁𝗿", conversation_id: "pl46-tl" },
    { post_id: "pl46-tl-tim", text: "𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI", conversation_id: "pl46-tl" },
  ];
  const tang = cur.tangLoai(posts, { khoaNhom: () => null });
  for (const p of posts) {
    const { pr } = cur.docBaiS03(p.text);
    const mong = pr.kind ? "chu-bai" : cur.suyLoaiBaiS03(pr, cur.chuDocS03(p.text), { mucDich: "ca-hai" }) && pr.kind ? "moi-nhan" : "van-bo";
    assert.equal(tang.get(p.post_id), mong, `tangLoai lệch transform: ${p.text}`);
  }
  assert.equal(tang.get("pl46-tl-tim"), "van-bo", "câu tìm in đậm phải là van-bo");
});
