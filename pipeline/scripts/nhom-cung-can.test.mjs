// GT19 gia-tot-khong-lap-can, AC-1 và AC-2: luật nhận tin cùng căn. Hàm thuần, không DB; chữ, mã và số đều bịa.
// Mỗi ca là một hàm nhận mô-đun cần đo, nên cùng bộ ca chạy trên bản thật (phải xanh) và trên bản sao bị phá một chỗ (phải đỏ đúng ca).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = new URL("../lib/nhom-cung-can.mjs", import.meta.url);
const that = await import(GOC.href);

/** Chữ không trùng ba-từ-liền nào giữa hai tin. */
const chuRieng = (id) => Array.from({ length: 12 }, (_, i) => `${id}tu${i}`).join(" ");
const tin = (offerId, ghiDe = {}) => ({
  offerId, duAn: "da-1", phuong: "p-1", loaiNha: "apartment", pn: 2, gia: 100, m2: 100, maCan: new Set(), maHang: new Set(), toa: null, truc: null,
  tang: new Set(), phanKhu: new Set(), huong: new Set(), chu: [chuRieng(offerId)], ...ghiDe,
});
const S = (...x) => new Set(x);
const nhom = (m, ...ds) => { const g = m.gomCungCan(ds); return ds.map((t) => g.get(t.offerId) ?? null); };
const chung = (m, a, b, vi) => { const [x, y] = nhom(m, a, b); assert.ok(x !== null && x === y, `${vi}: phải chung nhóm`); };
const tach = (m, a, b, vi) => assert.deepEqual(nhom(m, a, b), [null, null], `${vi}: phải tách`);
const hoanVi = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => hoanVi([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));

const HANG = S("Z12345"); // mã hàng bịa, dùng làm dấu nhận khi ca đo thứ khác
const cungHang = (id, g = {}) => tin(id, { maHang: HANG, ...g });
const tu = (n) => Array.from({ length: n }, (_, i) => `w${i}`).join(" ");

// Dấu loại: [tên, bên a, bên b trái, bên thiếu]
const DAU_LOAI = [
  ["ma-can", { maCan: S("S9.0812") }, { maCan: S("S9.1015") }, { maCan: S() }],
  ["toa", { toa: "toa-1" }, { toa: "toa-2" }, { toa: null }],
  ["truc", { truc: "truc-1" }, { truc: "truc-2" }, { truc: null }],
  ["tang", { tang: S(8) }, { tang: S(12) }, { tang: S() }],
  ["phan-khu", { phanKhu: S("da-1:mot") }, { phanKhu: S("da-1:hai") }, { phanKhu: S() }],
  ["huong", { huong: S("DN") }, { huong: S("TB") }, { huong: S() }],
  // Dấu nhận ở đây phải là mã căn, vì chính mã hàng trái nhau.
  ["ma-hang", { maHang: S("Z12345"), maCan: S("S9.0812") }, { maHang: S("Z54321"), maCan: S("S9.0812") }, { maHang: S(), maCan: S("S9.0812") }],
];

const doc = (m, id, chu) => tin(id, { maHang: S(...m.maHang(chu)) });
const AC1 = {
  "nhận: chung mã căn đầy đủ": (m) => chung(m, tin("a", { maCan: S("S9.0812") }), tin("b", { maCan: S("S9.0812") }), "mã căn"),
  "nhận: chung mã toà thôi thì chưa đủ": (m) => tach(m, tin("a", { maCan: S("S9") }), tin("b", { maCan: S("S9") }), "chỉ mã toà"),
  "nhận: chung mã hàng": (m) => chung(m, doc(m, "a", "Bán căn 2PN, mã #Z12345 xem nhà"), doc(m, "b", "căn góc z12345."), "mã hàng"),
  "biên chữ: giống đúng 0,8": (m) => chung(m, tin("a", { chu: [tu(7)] }), tin("b", { chu: [tu(6)] }), "4/5"),
  "biên chữ: giống 0,79": (m) => tach(m, tin("a", { chu: [tu(21)] }), tin("b", { chu: [tu(17)] }), "15/19"),
  "biên giá: lệch đúng 5%": (m) => chung(m, cungHang("a"), cungHang("b", { gia: 95 }), "giá 95"),
  "biên giá: lệch 5,1%": (m) => tach(m, cungHang("a"), cungHang("b", { gia: 94.9 }), "giá 94,9"),
  "biên diện tích: lệch đúng 3%": (m) => chung(m, cungHang("a"), cungHang("b", { m2: 97 }), "97 m²"),
  "biên diện tích: lệch 3,1%": (m) => tach(m, cungHang("a"), cungHang("b", { m2: 96.9 }), "96,9 m²"),
  "không dấu nào": (m) => tach(m, tin("a"), tin("b"), "chữ khác hẳn"),
  "chữ rỗng hai bên": (m) => tach(m, tin("a", { chu: [] }), tin("b", { chu: [] }), "không có chữ"),
  "khác dự án": (m) => tach(m, cungHang("a"), cungHang("b", { duAn: "da-2" }), "dự án"),
  "một bên thiếu dự án": (m) => tach(m, cungHang("a"), cungHang("b", { duAn: null }), "thiếu dự án"),
  "cùng thiếu dự án, cùng phường": (m) => chung(m, cungHang("a", { duAn: null }), cungHang("b", { duAn: null }), "cùng phường"),
  "cùng thiếu dự án, khác phường": (m) => tach(m, cungHang("a", { duAn: null }), cungHang("b", { duAn: null, phuong: "p-2" }), "khác phường"),
  "cùng thiếu cả dự án lẫn phường": (m) => tach(m, cungHang("a", { duAn: null, phuong: null }), cungHang("b", { duAn: null, phuong: null }), "không rõ ở đâu"),
  "khác loại nhà": (m) => tach(m, cungHang("a"), cungHang("b", { loaiNha: "villa" }), "loại nhà"),
  "khác số phòng ngủ": (m) => tach(m, cungHang("a"), cungHang("b", { pn: 3 }), "phòng ngủ"),
  "không phải mã hàng: ngày tháng": (m) => tach(m, doc(m, "a", "nhận nhà T122026 full đồ"), doc(m, "b", "bàn giao T122026"), "T122026"),
  "không phải mã hàng: tháng một chữ số": (m) => tach(m, doc(m, "a", "nhận nhà T62027"), doc(m, "b", "bàn giao T62027"), "T62027"),
  "không phải mã hàng: quý và năm": (m) => tach(m, doc(m, "a", "miễn lãi tới Q42026"), doc(m, "b", "nhận nhà Q42026, N12026"), "Q42026"),
  ...Object.fromEntries(["Q4.2026", "Q4-2026", "QUY4.2026", "LS2026", "HTLS2027", "N2026", "HTLS62027"].map((ma) => [`không phải mã căn: ${ma}`,
    (m) => tach(m, tin("a", { maCan: S(ma) }), tin("b", { maCan: S(ma) }), ma)])),
  "nhận: mã căn bốn phần": (m) => chung(m, tin("a", { maCan: S("S1.03", "S1.03.08.12") }), tin("b", { maCan: S("S1.03", "S1.03.08.12") }), "S1.03.08.12"),
  "nhận: một mã căn hai cách viết": (m) => chung(m, tin("a", { maCan: S("S9.08", "S9.08.12") }), tin("b", { maCan: S("S9-0812") }), "S9.08.12 với S9-0812"),
  "không phải mã hàng: mã căn viết liền": (m) => tach(m, doc(m, "a", "Toà S9 căn S90812 tầng đẹp"), doc(m, "b", "bán S90812, toà S9"), "S90812"),
  "không phải mã hàng: mã căn có dấu chấm": (m) => assert.deepEqual(m.maHang("căn S9.0812 và S10-1203"), []),
  "không phải mã hàng: số điện thoại": (m) => tach(m, doc(m, "a", "LH 0912345678, ĐT091234"), doc(m, "b", "gọi 0912345678 ĐT091234"), "SĐT"),
  "không phải mã hàng: giá tiền": (m) => tach(m, doc(m, "a", "giá 2650000000"), doc(m, "b", "2650000000 bao phí, x26500tr"), "giá"),
  "mã hàng: hai mã khác nhau trong một bài": (m) => assert.deepEqual(m.maHang("Z12345 hoặc #K654321, Z12345"), ["K654321", "Z12345"]),
  "mã nhóm là mã tin nhỏ nhất": (m) => assert.deepEqual(nhom(m, cungHang("c"), cungHang("a"), cungHang("b"), tin("d")), ["a", "a", "a", null]),
  "xáo thứ tự mười tin": (m) => {
    const ds = [cungHang("t0"), cungHang("t1", { gia: 104 }), cungHang("t2", { gia: 108 }), cungHang("t3", { pn: null }), tin("t4", { maCan: S("S9.0812") }),
      tin("t5", { maCan: S("S9.0812"), maHang: HANG }), tin("t6", { chu: [tu(7)] }), tin("t7", { chu: [tu(6)] }), tin("t8", { chu: [tu(7)], pn: null }), tin("t9")];
    const chuan = (g) => [...g].sort(([a], [b]) => (a < b ? -1 : 1));
    const goc = chuan(m.gomCungCan(ds));
    assert.ok(goc.length > 4);
    for (let k = 1; k < 10; k++) assert.deepEqual(chuan(m.gomCungCan([...ds.slice(k), ...ds.slice(0, k)].reverse())), goc, `xoay ${k}`);
  },
};

const BAC_CAU = {
  "mã căn": [{ maCan: S("S9.0812") }, {}, { maCan: S("S9.1015") }],
  "phòng ngủ": [{ pn: 2 }, { pn: null }, { pn: 3 }],
  "phân khu": [{ phanKhu: S("da-1:mot") }, {}, { phanKhu: S("da-1:hai") }],
  "giá": [{ gia: 100 }, { gia: 104 }, { gia: 108 }],
  "diện tích": [{ m2: 100 }, { m2: 102.5 }, { m2: 105 }],
};
const AC2 = {
  ...Object.fromEntries(DAU_LOAI.flatMap(([ten, a, b, thieu]) => [
    [`trái ${ten}`, (m) => { tach(m, cungHang("a", a), cungHang("b", b), ten); assert.deepEqual(m.traiNhau(cungHang("a", a), cungHang("b", b)), [ten]); }],
    [`thiếu ${ten} một bên`, (m) => chung(m, cungHang("a", a), cungHang("b", thieu), `thiếu ${ten}`)],
  ])),
  "mã căn viết ngắn và viết đủ không trái nhau": (m) => chung(m, cungHang("a", { maCan: S("S9") }), cungHang("b", { maCan: S("S9.0812") }), "S9 với S9.0812"),
  ...Object.fromEntries(Object.entries(BAC_CAU).map(([ten, [a, b, c]]) => [`bắc cầu ${ten}`, (m) => {
    for (const ds of hoanVi([cungHang("a", a), cungHang("b", b), cungHang("c", c)])) {
      const g = m.gomCungCan(ds);
      assert.ok(g.size === 2 && g.get("a") !== g.get("c"), `bắc cầu ${ten}, thứ tự ${ds.map((t) => t.offerId).join("")}: ${JSON.stringify([...g])}`);
    }
  }])),
};
// Hai mã cùng mức thì so ở mức ấy: chung tên toà không gỡ được chỗ trái ở số căn.
const TRAI_MA = {
  "chung toà, khác căn": [["S9", "S9.0812"], ["S9", "S9.0815"]],
  "chung toà có đuôi số, khác căn": [["S1.03", "S1.03.08.12"], ["S1.03", "S1.03.15.12"]],
  "chung toà, khác trục": [["S9", "S9.XX12"], ["S9", "S9.XX15"]],
  "chung toà, một bên đủ căn, một bên chỉ có trục khác": [["S9", "S9.0812"], ["S9", "S9XX15"]],
  "chung mốc năm, khác căn": [["LS2026", "S9.0812"], ["LS2026", "S9.0815"]],
};
const HOP_MA = {
  "một bên chỉ có toà": [["S9", "S9.0812"], ["S9"]],
  "một bên chỉ có trục": [["S9", "S9.0812"], ["S9", "S9.XX12"]],
  "một bên chỉ có mốc năm": [["S9.0812"], ["Q4.2026"]],
  "bài nhiều căn có căn chung": [["S9.0812", "S9.1015"], ["S9", "S9.1015"]],
};
Object.assign(AC2, Object.fromEntries([
  ...Object.entries(TRAI_MA).map(([ten, [a, b]]) => [`mã trái: ${ten}`, (m) => { tach(m, cungHang("a", { maCan: S(...a) }), cungHang("b", { maCan: S(...b) }), ten); }]),
  ...Object.entries(HOP_MA).map(([ten, [a, b]]) => [`mã hợp: ${ten}`, (m) => chung(m, cungHang("a", { maCan: S(...a) }), cungHang("b", { maCan: S(...b) }), ten)]),
]));
const HUONG = {
  "hướng: ghi đủ và viết tắt": (m) => {
    assert.deepEqual(m.huongTrongChu("Hướng ban công: Đông Nam, cửa mát"), ["DN"]);
    assert.deepEqual(m.huongTrongChu("BC ĐN"), ["DN"]);
    assert.deepEqual(m.huongTrongChu("hướng Tây Bắc / Đông Bắc"), ["DB", "TB"]);
    assert.deepEqual(m.huongTrongChu("khu Đông Nam thành phố, giá tốt"), []);
  },
};

/** Chữ ngẫu nhiên có hạt giống, ít từ để hai bài hay trùng nhau từng đoạn. */
const chuNgau = (hat, n) => { let x = hat; return Array.from({ length: n }, () => { x = (x * 48271) % 2147483647; return `v${x % 5}`; }).join(" "); };
test("GT19-AC-1 độ giống chữ bằng đúng doGiong của bộ gom tin", async () => {
  const { doGiong } = await import("../lib/gom-tin-hai-tang.mjs");
  const bai = ["", "  ", "một", "một hai", "một hai ba", "một  hai ba ", ...Array.from({ length: 30 }, (_, i) => chuNgau(i + 7, 3 + (i % 11) * 4))];
  for (const x of bai) for (const y of bai) assert.equal(that.giongChu(tin("a", { chu: [x] }), tin("b", { chu: [y] })), doGiong(x, y), `«${x}» × «${y}»`);
  const nhieu = [bai.slice(6, 12), bai.slice(12, 18)], cap = nhieu[0].slice(0, 4).flatMap((x) => nhieu[1].slice(0, 4).map((y) => doGiong(x, y)));
  assert.equal(that.giongChu(tin("a", { chu: nhieu[0] }), tin("b", { chu: nhieu[1] })), Math.max(...cap));
});
test("GT19-AC-5 chữ của mỗi tin chỉ đọc một lần, dù so với bao nhiêu tin", () => {
  let doc = 0;
  const ds = Array.from({ length: 60 }, (_, i) => { const t = tin(`t${String(i).padStart(2, "0")}`), chu = [`${tu(20)} ${chuNgau(i + 3, 30)}`]; return Object.defineProperty(t, "chu", { get() { doc++; return chu; } }); });
  that.gomCungCan(ds);
  assert.ok(doc <= ds.length, `đọc chữ ${doc} lần cho ${ds.length} tin`);
});

for (const [ten, f] of Object.entries(AC1)) test(`GT19-AC-1 ${ten}`, () => f(that));
for (const [ten, f] of Object.entries({ ...AC2, ...HUONG })) test(`GT19-AC-2 ${ten}`, () => f(that));

// ---- Chiều đỏ: bản sao của tệp, thay đúng một chỗ ----
const nguon = readFileSync(GOC, "utf8");
async function banPha(cu, moi) {
  assert.equal(nguon.split(cu).length, 2, `chuỗi phá phải có đúng một chỗ: ${cu}`);
  const d = mkdtempSync(join(tmpdir(), "gt19-"));
  try {
    const p = join(d, "ban-sao.mjs");
    writeFileSync(p, nguon.replace(cu, moi).replace(/from "(\.[^"]+)"/g, (_, x) => `from "${new URL(x, GOC).href}"`));
    return await import(pathToFileURL(p).href);
  } finally { rmSync(d, { recursive: true, force: true }); }
}
/** Tên các ca đỏ trên một mô-đun. */
const caDo = (m, bo) => Object.entries(bo).filter(([, f]) => { try { f(m); return false; } catch { return true; } }).map(([t]) => t);

const PHA_1 = [
  ["bỏ dấu mã căn", 'if (chungMaCan(a, b)) return "ma-can";', "", "nhận: chung mã căn đầy đủ"],
  ["bỏ dấu mã hàng", 'if (chung(a.maHang, b.maHang)) return "ma-hang";', "", "nhận: chung mã hàng"],
  ["bỏ dấu chữ", 'if (giongChu(a, b) >= NGUONG.chu) return "chu";', "", "biên chữ: giống đúng 0,8"],
  ["nới giá", "gia: 0.05", "gia: 0.06", "biên giá: lệch 5,1%"],
  ["siết giá", "gia: 0.05", "gia: 0.049", "biên giá: lệch đúng 5%"],
  ["nới diện tích", "dienTich: 0.03", "dienTich: 0.04", "biên diện tích: lệch 3,1%"],
  ["siết diện tích", "dienTich: 0.03", "dienTich: 0.029", "biên diện tích: lệch đúng 3%"],
  ["nới chữ", "chu: 0.8", "chu: 0.78", "biên chữ: giống 0,79"],
  ["siết chữ", "chu: 0.8", "chu: 0.81", "biên chữ: giống đúng 0,8"],
  ["bỏ bộ lọc tháng năm ở mã hàng", "if (MOC_THOI_GIAN.test(ma)) continue;", "", "không phải mã hàng: ngày tháng"],
  ["bỏ bộ lọc tháng năm ở mã căn", ".filter((ma) => !MOC_THOI_GIAN.test(ma))", "", "không phải mã căn: LS2026"],
  ["bỏ bộ lọc mã căn viết liền", "if (laMaCanVietLien(ma, s)) continue;", "", "không phải mã hàng: mã căn viết liền"],
];
for (const [ten, cu, moi, ca] of PHA_1) test(`GT19-AC-1 chiều đỏ: ${ten}`, async () => {
  const d = caDo(await banPha(cu, moi), AC1);
  assert.ok(d.includes(ca), `${ten}: ca «${ca}» phải đỏ, đang đỏ: ${d.join(" · ") || "không ca nào"}`);
});
for (const [ten] of DAU_LOAI) test(`GT19-AC-2 chiều đỏ: bỏ dấu loại ${ten}`, async () => {
  const dong = nguon.split("\n").find((l) => l.trim().startsWith(`["${ten}",`));
  assert.ok(dong, `không thấy dòng dấu loại ${ten}`);
  const d = caDo(await banPha(`${dong}\n`, ""), AC2);
  assert.ok(d.includes(`trái ${ten}`), `bỏ ${ten}: ca «trái ${ten}» phải đỏ, đang đỏ: ${d.join(" · ") || "không ca nào"}`);
  assert.deepEqual(d.filter((x) => x.startsWith("trái ")), [`trái ${ten}`], "chỉ đúng dấu bị bỏ được đỏ");
});
test("GT19-AC-2 chiều đỏ: chung tên toà gỡ được chỗ trái ở số căn", async () => {
  const d = caDo(await banPha("const muc = Math.min(mucCao(a), mucCao(b));", "const muc = 0;"), AC2);
  assert.deepEqual(d, ["chung toà, khác căn", "chung toà có đuôi số, khác căn", "chung toà, khác trục", "chung toà, một bên đủ căn, một bên chỉ có trục khác"].map((t) => `mã trái: ${t}`));
});
test("GT19-AC-2 chiều đỏ: chỉ đòi hợp với một tin của nhóm", async () => {
  const d = caDo(await banPha("A.every((x) => B.every((y) => hopNhau(x, y)))", "A.some((x) => B.some((y) => hopNhau(x, y)))"), AC2);
  assert.deepEqual(d, Object.keys(BAC_CAU).map((t) => `bắc cầu ${t}`));
});
