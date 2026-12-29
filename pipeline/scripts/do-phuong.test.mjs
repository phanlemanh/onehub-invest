// do-phuong.test.mjs — PL22 Việc 2 (AC-2): dò phường bản mới ra đúng kết quả của bản cũ. Bản cũ CHÉP NGUYÊN ở đây (từ transform-zalo.mjs
// tại main 1f98ef2bb), vì Việc 6 nối bản mới vào chính matchPhuongThiTruong. Danh bạ thật pipeline/data/dvhc, không DB.
import assert from "node:assert/strict";
import { test } from "node:test";

import { MA_TINH_THI_TRUONG, docDanhBa } from "../lib/dvhc.mjs";
import { dungDsPhuong, doPhuong } from "../lib/do-phuong.mjs";

const HUONG_GHEP = /^(?:đông|tây)\s*(?:nam|bắc)$/u;
function banCu(text, entries) {
  const textLower = text.normalize("NFC").toLowerCase();
  const tenHuongHopLe = (v, chu) => !HUONG_GHEP.test(v) || new RegExp(`(?<![\\p{L}])(?:phường|p\\.|p|xã)\\s*${v}(?![\\p{L}])`, "u").test(chu);
  let best = null;
  let bestLen = 0;
  let tranh = false;
  for (const e of entries) {
    const slug = e.id.slice(e.market.length + 1);
    const variants = [e.name, slug.replace(/-/g, " "), e.name.replace(/^(Quận|Huyện|Phường|Thị xã|Thị trấn|Xã)\s+/i, "")]
      .map((v) => v.normalize("NFC").toLowerCase());
    let len = 0;
    for (const v of variants) {
      if (v.length < 2 || /^[\d\s]+$/.test(v)) continue;
      if (!tenHuongHopLe(v, textLower)) continue;
      if (textLower.includes(v) && v.length > len) len = v.length;
    }
    if (len === 0) continue;
    if (len > bestLen) { best = { id: e.id, slug, market: e.market }; bestLen = len; tranh = false; }
    else if (len === bestLen && best && best.market !== e.market) tranh = true;
  }
  return tranh ? null : best;
}

const bo = (s) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D");
const slug = (s) => bo(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const { xa } = docDanhBa();
const ENTRIES = xa.filter((x) => MA_TINH_THI_TRUONG[x.maTinh]).map((x) => {
  const market = MA_TINH_THI_TRUONG[x.maTinh];
  return { id: `${market}-${slug(x.ten)}`, name: `${x.loai} ${x.ten}`, market };
});
const HAI = [{ id: "m1-tay-nam", name: "Phường Tây Nam", market: "m1" }, { id: "m1-lang", name: "Phường Láng", market: "m1" },
  { id: "m1-lang-thuong", name: "Phường Láng Thượng", market: "m1" }, { id: "m2-hoa-binh", name: "Phường Hoà Bình", market: "m2" },
  { id: "m1-hoa-binh", name: "Xã Hoà Bình", market: "m1" }, { id: "m1-3", name: "Quận 3", market: "m1" },
  { id: "m2-an-a", name: "Phường An (A.1)", market: "m2" }, { id: "m1-minh-chau", name: "Phường Minh Châu", market: "m1" }];

const BAI = ["", "a", "Bán nhà hướng Tây Nam 50m2", "nhà ở phường Tây Nam, hướng đông", "p.tây nam giá 5 tỷ", "ptây namx", "Láng Thượng, Đống Đa",
  "ngõ Láng", "ngo lang thuong", "Hoà Bình", "xã Hoà Bình và Láng", "Hoà Bình rồi Minh Châu", "Quận 3 giá 3 tỷ", "3", "Phường An (A.1) sát chợ", "an (a.1)",
  "LÁNG THƯỢNG".normalize("NFD"), "PHƯỜNG LÁNG".normalize("NFD"), "😀 láng 😀"];

test("PL22-V2 bài cấy: hướng nhà, dấu tổ hợp, ký tự đặc biệt, hai thị trường, tên toàn số", () => {
  const ds = dungDsPhuong(HAI);
  for (const b of BAI) assert.deepEqual(doPhuong(b, ds), banCu(b, HAI), JSON.stringify(b));
  // Đáp án tính tay của các ca dễ sai, để hai bản cùng sai thì vẫn đỏ.
  assert.equal(doPhuong("Bán nhà hướng Tây Nam 50m2", ds), null);
  assert.equal(doPhuong("p.tây nam giá 5 tỷ", ds).id, "m1-tay-nam");
  assert.equal(doPhuong("Láng Thượng, Đống Đa", ds).id, "m1-lang-thuong");
  assert.equal(doPhuong("LÁNG THƯỢNG".normalize("NFD"), ds).id, "m1-lang-thuong");
  assert.equal(doPhuong("Hoà Bình", ds), null, "tên trùng hai thị trường thì không đoán");
  assert.equal(doPhuong("Quận 3 giá 3 tỷ", ds).id, "m1-3");
});

test("PL22-V2 danh bạ thật: mỗi tên của mọi xã trong bốn cách viết, và bài ghép hai tên", () => {
  assert.ok(ENTRIES.length > 1000, `danh bạ thật phải có hơn nghìn xã, có ${ENTRIES.length}`);
  const ds = dungDsPhuong(ENTRIES);
  let khop = 0;
  let so = 0;
  for (let i = 0; i < ENTRIES.length; i++) { // bậc hai theo số xã, khoảng hai mươi giây
    const a = ENTRIES[i];
    const b = ENTRIES[(i * 31 + 17) % ENTRIES.length];
    for (const chu of [`Bán căn hộ ${a.name} giá 5 tỷ`, a.name.toUpperCase().normalize("NFD"), `${bo(a.name)} 70m2`, `${a.name} gần ${b.name}, hướng Đông Nam`]) {
      const cu = banCu(chu, ENTRIES);
      assert.deepEqual(doPhuong(chu, ds), cu, chu);
      so++;
      if (cu) khop++;
    }
  }
  assert.equal(so, ENTRIES.length * 4, "phải so đủ mọi xã, bốn cách viết");
  assert.ok(khop > ENTRIES.length, `chỉ ${khop} bài khớp, ca không đo gì`);
});

test("PL22-V2 chiều đỏ: bỏ chuẩn hoá NFC thì bài viết dấu tổ hợp lệch bản cũ", () => {
  const ds = dungDsPhuong(HAI);
  const pha = (t) => doPhuong({ normalize: () => t }, ds); // chữ vào không được chuẩn hoá
  const b = "phường láng thượng".normalize("NFD");
  assert.equal(pha(b.normalize("NFC")).id, "m1-lang-thuong", "bản phá vẫn chạy với chữ đã dựng sẵn");
  assert.notDeepEqual(pha(b), banCu(b, HAI));
});
