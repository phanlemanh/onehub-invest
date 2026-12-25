// DA83 phan-khu-thay-cum — luật chọn tên phân khu trả ra (E1). Bảng ca chín ô viết trước theo bảng phủ của contract.md, không lấy từ đầu
// ra của luật. Hàm thuần, không DB. Chiều đỏ: bản sao của chính tệp luật, đổi đúng một chỗ, chạy lại cùng bảng ca.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import * as luat from "./phan-khu-tra-ra.mjs";

const DU_AN = 1;
let ma = 100;
/** Nút dựng tay; `cum` là dấu cụm của nguồn, luật KHÔNG đọc — chỉ để bản sao sai ở chiều đỏ có cái mà đọc. */
const nut = (name, them = {}) => ({ id: ma++, name, aliases: [name.toLowerCase()], node_type: "subzone", parent_id: DU_AN, nghi: false, cum: null, ...them });

const sapphire = nut("The Sapphire");
const s1 = nut("S1", { parent_id: sapphire.id, cum: "S1", aliases: ["s1", "the sapphire 1"] });
const s2 = nut("S2", { parent_id: sapphire.id, cum: "S2", aliases: ["s2", "the sapphire 2"] });
const cha = nut("The London");
/** Mỗi dòng: tên ca, ô của bảng phủ, nút xét, có vào danh sách của dự án không, phép hỏi một nút ra gì. */
const CA = [
  ["phan-khu-rieng", "tên riêng", nut("Hải Âu"), "giữ", "Hải Âu"],
  ["cum-duoi-phan-khu", "cụm có dấu", s1, "bỏ", "The Sapphire"],
  ["cum-thu-hai", "cụm có dấu", s2, "bỏ", "The Sapphire"],
  ["r1-khong-dau", "dạng mã, không dấu", nut("R1"), "bỏ", null],
  ["nghi", "nút nghỉ", nut("London", { nghi: true, parent_id: cha.id }), "bỏ", null],
  ["tmdv", "loại hàng", nut("TMDV"), "bỏ", null],
  ["tmdv-so", "loại hàng", nut("TMDV1"), "bỏ", null],
  ["parking", "loại hàng", nut("Parking zone"), "bỏ", null],
  ["nha-de-xe", "loại hàng", nut("Nhà để xe"), "bỏ", null],
  ["technopark", "loại hàng", nut("Technopark"), "bỏ", null],
  ["bi-danh-cum", "bí danh của cụm", nut("Sapphire 2"), "bỏ", null],
  ["ten-y-het", "tên y hệt", nut("little  hongkong"), "một lần", "little  hongkong"],
  ["ten-gan-giong", "tên gần giống", nut("Rainbow"), "giữ", "Rainbow"],
  ["cum-ten-rieng", "cụm có tên riêng", nut("Park Hill Premium", { cum: "PHP" }), "giữ", "Park Hill Premium"],
];
const KHAC = [sapphire, cha, nut("Little HongKong"), nut("The Rainbow"), { id: DU_AN, name: "Dự án thử", aliases: [], node_type: "project", parent_id: null, nghi: false }];
// Nút cũ hơn (mã nhỏ hơn) giữ cách viết: «Little HongKong» thắng «little  hongkong». «The Rainbow» cũng cũ hơn «Rainbow», nên bản sao gộp
// sai sẽ làm mất «Rainbow».
KHAC[2].id = 50;
KHAC[3].id = 51;
const TAT_CA = [...CA.map((c) => c[2]), ...KHAC];

/** Lỗi của một bản luật trên bảng ca; mảng rỗng là đạt. */
function soat(ban) {
  const loi = [];
  const ds = ban.tenPhanKhuCuaDuAn(TAT_CA);
  for (const [ten, , n, danhSach, motNut] of CA) {
    const so = ds.filter((t) => t === n.name).length;
    if (danhSach === "giữ" && so !== 1) loi.push(`${ten}: «${n.name}» chờ giữ, danh sách có ${so}`);
    if (danhSach === "bỏ" && so !== 0) loi.push(`${ten}: «${n.name}» chờ bỏ, danh sách có ${so}`);
    if (danhSach === "một lần" && ds.filter((t) => /^little\s+hongkong$/i.test(t)).join() !== "Little HongKong") loi.push(`${ten}: chờ «Little HongKong» đúng một lần`);
    const ra = ban.phanKhuCuaNut(n.id, TAT_CA);
    if (ra !== motNut) loi.push(`${ten}: phép hỏi nút «${n.name}» ra ${ra}, chờ ${motNut}`);
  }
  return loi;
}

test("DA83-luat/bang-ca: chín ô, 14 ca đúng cột «Trả ra»", () => {
  assert.equal(new Set(CA.map((c) => c[1])).size, 9, "đủ chín ô của bảng phủ");
  assert.deepEqual(soat(luat), []);
});

test("DA83-luat/danh-sach: tên đúng thứ tự tiếng Việt, không phụ thuộc thứ tự nút vào", () => {
  const cho = ["Hải Âu", "Little HongKong", "Park Hill Premium", "Rainbow", "The London", "The Rainbow", "The Sapphire"];
  assert.deepEqual(luat.tenPhanKhuCuaDuAn(TAT_CA), cho);
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([...TAT_CA].reverse()), cho);
});

test("DA83-luat/bien: rỗng, mã chuỗi như pg trả, vòng lặp cha con, cha vắng, cha nghỉ", () => {
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([]), []);
  assert.equal(luat.phanKhuCuaNut(999, TAT_CA), null);
  const chuoi = TAT_CA.map((n) => ({ ...n, id: String(n.id), parent_id: n.parent_id === null ? null : String(n.parent_id) }));
  assert.equal(luat.phanKhuCuaNut(String(s1.id), chuoi), "The Sapphire");
  assert.equal(luat.phanKhuCuaNut(s1.id, chuoi), "The Sapphire");
  const vong = [nut("S3"), nut("S4")];
  vong[0].parent_id = vong[1].id;
  vong[1].parent_id = vong[0].id;
  assert.equal(luat.phanKhuCuaNut(vong[0].id, vong), null);
  assert.equal(luat.phanKhuCuaNut(s1.id, [s1]), null);
  assert.equal(luat.phanKhuCuaNut(s1.id, [s1, { ...sapphire, nghi: true }]), null);
  assert.equal(luat.phanKhuCuaNut(s1.id, [{ ...s1, aliases: null }, sapphire]), "The Sapphire");
  const toa = nut("The Beverly", { node_type: "building" });
  assert.equal(luat.phanKhuCuaNut(toa.id, [toa]), null);
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([toa]), []);
});

test("DA83-luat/bi-danh-cum: chỉ cụm cùng danh sách nút mới loại tên; cụm nghỉ không loại", () => {
  const sp2 = nut("Sapphire 2");
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([sp2]), ["Sapphire 2"]);
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([sp2, s2]), []);
  assert.deepEqual(luat.tenPhanKhuCuaDuAn([sp2, { ...s2, nghi: true }]), ["Sapphire 2"]);
});

/** Bản sao của tệp luật, thay đúng một chỗ `cu` bằng `moi`. */
async function banSao(cu, moi) {
  const nguon = readFileSync(new URL("./phan-khu-tra-ra.mjs", import.meta.url), "utf8");
  assert.equal(nguon.split(cu).length, 2, `chỗ thay «${cu}» phải có đúng một lần trong tệp luật`);
  return import(`data:text/javascript;base64,${Buffer.from(nguon.replace(cu, () => moi)).toString("base64")}`);
}

test("DA83-luat/chieu-do-dau-cum: xét theo dấu cụm thay vì theo tên → cum-ten-rieng, r1-khong-dau đỏ", async () => {
  const loi = soat(await banSao("const laDangMa = (n) => /^[A-Z]{1,2}\\d{1,2}$/i.test(n.name.trim());", "const laDangMa = (n) => Boolean(n.cum);"));
  assert.ok(loi.includes("cum-ten-rieng: «Park Hill Premium» chờ giữ, danh sách có 0"), loi.join("\n"));
  assert.ok(loi.includes("r1-khong-dau: «R1» chờ bỏ, danh sách có 1"), loi.join("\n"));
});

test("DA83-luat/chieu-do-gop: gộp theo khoá bỏ «The» → ten-gan-giong đỏ", async () => {
  const loi = soat(await banSao("const k = khoaTrung(ten);", "const k = khoa(ten);"));
  assert.ok(loi.includes("ten-gan-giong: «Rainbow» chờ giữ, danh sách có 0"), loi.join("\n"));
});
