// luat-danh-ba.test.mjs — LC3: phần thuần của tám kiểm luật danh bạ (đếm trên cây, xét cũ mới). Không DB, không mạng.
//   node --test pipeline/tests/luat-danh-ba.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import * as GOC from "../lib/luat-danh-ba.mjs";
import { dotBien } from "./luat-danh-ba-dot-bien.mjs";

// ---------------------------------------------------------------- chuỗi đêm (AC-4)
const K = (chu, rong = false) => [...chu].map((k) => ({ k, ten: k, ...(rong ? { rong } : {}) }));
/** Chạy một chuỗi đêm; mỗi phần tử là danh sách khoá, null là đêm không đo được, hay { khoa, ban }. Trả [kết quả, số mới] từng đêm. */
function dem(M, ma, chuoi, o = {}) {
  let truoc = null;
  return chuoi.map((x) => {
    const { khoa, ban = 1 } = x === null || Array.isArray(x) ? { khoa: x } : x;
    const r = M.xetDem({ ma, ban, khoa, truoc, ...o });
    truoc = { ban: r.ban, da_biet: r.daBiet, vang: r.vang };
    return [r.status, r.moi.length];
  });
}
const CU = ["warn", 0], DAT = ["pass", 0], BO = ["skip", 0];

test("LC3-AC-4/dem-dau: đêm đầu năm khoá thì mọi khoá là cũ, đêm sau y nguyên vẫn còn vi phạm cũ", () => {
  assert.deepEqual(dem(GOC, "L1", [K("abcde"), K("abcde")]), [CU, CU]);
});
test("LC3-AC-4/them-mot: thêm một thì không đạt, đêm sau còn đó vẫn không đạt, hết khoá ấy thì về vi phạm cũ", () => {
  assert.deepEqual(dem(GOC, "L1", [K("abcde"), K("abcdef"), K("abcdef"), K("abcde")]), [CU, ["fail", 1], ["fail", 1], CU]);
});
const botMotThemMot = (M) => dem(M, "L1", [K("abcde"), K("abcdf")]);
test("LC3-AC-4/doi-cho: bớt một thêm một, tổng vẫn năm, vẫn không đạt", () => {
  assert.deepEqual(botMotThemMot(GOC), [CU, ["fail", 1]]);
});
test("LC3-AC-4/quay-lai: khoá cũ hết rồi quay lại là vi phạm mới", () => {
  assert.deepEqual(dem(GOC, "L1", [K("ab"), K("a"), K("ab")]), [CU, CU, ["fail", 1]]);
});
test("LC3-AC-4/bay-dem: khoá cũ của L7 vắng sáu đêm đo được rồi quay lại vẫn là cũ, vắng bảy đêm thì là mới; đêm không đo được không tính", () => {
  const vang = (n) => Array.from({ length: n }, () => K("a"));
  assert.deepEqual(dem(GOC, "L7", [K("ab"), ...vang(6), K("ab")]).at(-1), CU);
  assert.deepEqual(dem(GOC, "L7", [K("ab"), ...vang(7), K("ab")]).at(-1), ["fail", 1]);
  assert.deepEqual(dem(GOC, "L7", [K("ab"), ...vang(6), null, K("ab")]).at(-1), CU);
  // Có lại rồi vắng tiếp thì đếm lại từ đầu: phải là bảy đêm liền nhau.
  assert.deepEqual(dem(GOC, "L7", [K("ab"), ...vang(6), K("ab"), ...vang(6), K("ab")]).at(-1), CU);
  assert.deepEqual(dem(GOC, "L1", [K("ab"), ...vang(1), K("ab")]).at(-1), ["fail", 1], "luật khác không có bảy đêm");
});
test("LC3-AC-4/moi-l7-vang: khoá mới của L7 vắng một đêm thì theo các khoá còn lại, quay lại vẫn không đạt", () => {
  assert.deepEqual(dem(GOC, "L7", [K("a"), K("ab"), K("a"), K("ab")]), [CU, ["fail", 1], CU, ["fail", 1]]);
});
test("LC3-AC-4/bat-dau-rong: L8 có khoá ở đêm đầu và L7 trỏ nút nghỉ ở đêm đầu đều không đạt", () => {
  assert.deepEqual(dem(GOC, "L8", [K("a"), K("a")]), [["fail", 1], ["fail", 1]]);
  assert.deepEqual(dem(GOC, "L7", [[...K("ab"), ...K("n", true)]]), [["fail", 1]]);
});
test("LC3-AC-4/khong-khoa: không còn khoá nào thì đạt", () => {
  assert.deepEqual(dem(GOC, "L1", [[], K("a"), []]), [DAT, ["fail", 1], DAT]);
});
test("LC3-AC-4/khong-do-duoc: đêm giữa không đo được giữ nguyên tập cũ; đêm đầu không đo được thì đêm đo được kế mới là đêm đầu", () => {
  assert.deepEqual(dem(GOC, "L1", [K("ab"), null, K("ab"), K("abc")]), [CU, BO, CU, ["fail", 1]]);
  assert.deepEqual(dem(GOC, "L1", [null, K("ab"), K("abc")]), [BO, CU, ["fail", 1]]);
  const r = GOC.xetDem({ ma: "L7", ban: 1, khoa: null, truoc: { ban: 1, da_biet: ["x"], vang: { y: 3 } } });
  assert.deepEqual([r.daBiet, r.vang], [["x"], { y: 3 }]);
});
test("LC3-AC-4/doi-ban: đổi số bản thì lập lại tập cũ và ghi rõ; khoá bắt đầu rỗng vẫn đỏ; đêm đổi bản mà không đo được thì đêm sau mới lập lại", () => {
  const r = GOC.xetDem({ ma: "L1", ban: 2, khoa: K("abc"), truoc: { ban: 1, da_biet: [GOC.bamKhoa("a")], vang: {} } });
  assert.deepEqual([r.status, r.lapLai, r.daBiet.length, r.ban], ["warn", true, 3, 2]);
  assert.equal(GOC.xetDem({ ma: "L1", ban: 1, khoa: K("a"), truoc: null }).lapLai, false, "đêm đầu không phải lập lại");
  assert.deepEqual(dem(GOC, "L8", [K("a"), { khoa: K("a"), ban: 2 }]), [["fail", 1], ["fail", 1]]);
  assert.deepEqual(dem(GOC, "L1", [K("a"), { khoa: null, ban: 2 }, { khoa: K("ab"), ban: 2 }, { khoa: K("abc"), ban: 2 }]), [CU, BO, CU, ["fail", 1]]);
});
test("LC3-AC-4/mat-moc: luật từng có dòng mà không dòng nào đọc được thì mốc lập lại và nói ra; chưa từng có dòng thì là đêm đầu", () => {
  const dem1 = [{ ma: "L1", ban: 1, khoa: K("ab"), daXet: 9, phu: {}, lyDo: null }];
  const lapLai = (cu, ngay = "2027-01-04") => { const d = GOC.dungDong(dem1, cu, ngay)[0]; return [d.status, d.detail.moi, d.detail.lap_lai]; };
  const hong = { id: 1, ma: "L1", ngay: null, detail: null }, tot = { id: 2, ma: "L1", ngay: "2027-01-03", detail: { ban: 1, da_biet: [GOC.bamKhoa("a")], vang: {} } };
  assert.deepEqual(lapLai([]), ["warn", 0, false]);
  assert.deepEqual(lapLai([hong]), ["warn", 0, true]);
  assert.deepEqual(lapLai([{ ...hong, ma: "L2" }]), ["warn", 0, false]);
  assert.deepEqual(lapLai([hong, tot]), ["fail", 1, false], "còn một dòng đọc được thì vẫn so với nó");
});
test("LC3-AC-4/theo-chu: lối kia của Hỏi-1: sáu luật còn khoá là không đạt; L2, L3 chỉ không đạt khi có khoá mới", () => {
  for (const ma of ["L1", "L4", "L5", "L6", "L7", "L8"])
    assert.deepEqual(dem(GOC, ma, [K("ab"), K("ab"), []], { theoChu: true }).map((x) => x[0]), ["fail", "fail", "pass"], ma);
  for (const ma of ["L2", "L3"]) assert.deepEqual(dem(GOC, ma, [K("ab"), K("ab"), K("abc")], { theoChu: true }), [CU, CU, ["fail", 1]], ma);
});
test("LC3-AC-4/chieu-do: bản mã so tổng số thay vì so tập thì ca bớt một thêm một không còn đỏ, và bị bắt", async () => {
  const M = await dotBien([["const moi = khoa.filter((x) => !biet.has(bamKhoa(x.k)));", "const moi = khoa.slice(biet.size);"]]);
  assert.throws(() => assert.deepEqual(botMotThemMot(M), [CU, ["fail", 1]]), assert.AssertionError);
});

// ---------------------------------------------------------------- bốn luật đọc cây (AC-2, AC-3: phần thuần)
let so = 0;
const nut = (node_type, name, them = {}) => ({ id: String(++so), node_type, name, parent_id: null, aliases: [], nghi: false, ...them });
const ten = (r) => r.khoa.map((x) => x.ten).sort();
const demL = (ma, ds, M = GOC) => M.demCay(ds)[ma];

test("LC3-AC-2/cay-l1: nút loại toà đếm một, nút đã nghỉ thì không", () => {
  const ds = [nut("project", "Alpha Park"), nut("building", "Beta One"), nut("building", "Cũ", { nghi: true })];
  const r = demL("L1", ds);
  assert.deepEqual([ten(r), r.daXet], [["Beta One"], 2]);
});
test("LC3-AC-2/cay-l2: gốc lồng tên trọn từ, gồm trùng y hệt cả tên một từ; không lẫn tên một từ, chung vài chữ, dự án có cha, nút nghỉ", () => {
  const r = (a, b, o = {}) => demL("L2", [nut("project", a), nut("project", b, o)]).khoa.length;
  assert.equal(r("Dream Home", "Dream Home Palace"), 1);
  assert.equal(r("DREAM-HOME", "Khu Dream  Home, Palace"), 1, "dấu câu và hoa thường");
  assert.equal(r("Alpha", "Alpha"), 1, "trùng y hệt, một từ");
  assert.equal(r("X City", "X City_CT"), 1, "gốc có hậu tố loại hình cạnh gốc không hậu tố");
  assert.equal(r("Alpha", "Alpha Park"), 0, "tên ngắn một từ");
  assert.equal(r("Dream Home", "Dream Homestay"), 0, "không trọn từ");
  assert.equal(r("Dream Home", "Dream Park"), 0, "chung vài chữ");
  assert.equal(r("Hải Âu", "Hai Au Park"), 0, "khác dấu là khác tên");
  assert.equal(r("Dream Home", "Dream Home Palace", { parent_id: "1" }), 0, "dự án con đã có cha");
  assert.equal(r("Dream Home", "Dream Home Palace", { nghi: true }), 0);
  const ba = demL("L2", [nut("project", "A B"), nut("project", "A B"), nut("project", "A B C")]);
  assert.deepEqual([ba.khoa.length, ba.phu.trung, new Set(ba.khoa.map((x) => x.k)).size, ba.daXet], [3, 1, 3, 3]);
});
test("LC3-AC-2/cay-l3: hậu tố loại hình của gốc và phân khu; chữ đứng giữa, cụm, phân khu ghi loại hàng chỉ hiện kèm", () => {
  const dung = ["Waterpoint_CT", "Ruby City CT2", "Blanca THẤP TẦNG", "Sun (shophouse)", "Moon Cao tầng", "Star_TT"];
  const sai = ["Tháp Ngọc", "ACT", "Cao tầng Sao Mai", "S1", "Contest", "Ruby CT2 Plaza"];
  for (const loai of ["project", "subzone"]) {
    for (const t of dung) assert.deepEqual(ten(demL("L3", [nut(loai, t)])), [t], `${loai} ${t}`);
    for (const t of sai) assert.deepEqual(ten(demL("L3", [nut(loai, t)])), [], `${loai} ${t}`);
  }
  // Tên lưu kiểu dấu rời (danh bạ thật có hai tên như vậy) phải được thấy như tên thường.
  assert.equal(demL("L3", [nut("project", "Sao Mai THẤP TẦNG".normalize("NFD"))]).khoa.length, 1);
  assert.equal(demL("L2", [nut("project", "The Sóng".normalize("NFD")), nut("project", "The Sóng")]).khoa.length, 1);
  assert.equal(demL("L3", [nut("project", "Waterpoint_CT", { nghi: true })]).khoa.length, 0);
  const r = demL("L3", [nut("project", "Cao tầng Sao Mai"), nut("subzone", "TMDV1"), nut("subzone", "Parking zone"), nut("subzone", "Technopark"), nut("subzone", "Nhà để xe"), nut("project", "Technopark")]);
  assert.deepEqual([r.khoa.length, r.phu.can_xet, r.phu.loai_hang, r.daXet], [0, 1, 4, 6]);
});
test("LC3-AC-2/cay-l5: phân khu cùng dự án chung tên hay bí danh; khác dự án, nút nghỉ thì không", () => {
  const du = (a, b, oA = {}, oB = {}) => {
    const p = nut("project", "P");
    return demL("L5", [p, nut("subzone", a, { parent_id: p.id, ...oA }), nut("subzone", b, { parent_id: p.id, ...oB })]).khoa.length;
  };
  assert.equal(du("Rainbow", "The Rainbow"), 1);
  assert.equal(du("Ktown", "The K-town"), 1);
  assert.equal(du("S2", "Sapphire 2", {}, { aliases: ["s2"] }), 1);
  assert.equal(du("Hải Âu", "Hai Au"), 1);
  assert.equal(du("Đảo Dừa", "dao dua", { node_type: "building" }), 1, "nút loại toà cũng xét");
  assert.equal(du("Rainbow", "Sunshine"), 0);
  assert.equal(du("Rainbow", "The Rainbow", {}, { nghi: true }), 0);
  const [p, q] = [nut("project", "P"), nut("project", "Q", { parent_id: "1" })];
  assert.equal(demL("L5", [p, { ...q, parent_id: p.id }, nut("subzone", "Rainbow", { parent_id: p.id }), nut("subzone", "Rainbow", { parent_id: q.id })]).khoa.length, 0, "hai dự án, dù dự án này là con dự án kia");
  const cum = nut("subzone", "Cụm", { parent_id: p.id });
  assert.equal(demL("L5", [p, cum, nut("subzone", "Rainbow", { parent_id: cum.id }), nut("subzone", "Rainbow", { parent_id: p.id })]).khoa.length, 1, "phân khu nằm trong phân khu vẫn cùng dự án");
  assert.equal(demL("L5", [p]).daXet, 0);
});
test("LC3-AC-2/cay-chieu-do: bỏ điều kiện của từng luật thì ca của luật ấy bị bắt", async () => {
  const hai = (M) => demL("L2", [nut("project", "Alpha"), nut("project", "Alpha Park")], M).khoa.length;
  assert.equal(hai(await dotBien([["a.tu < 2 && !trung", "false"]])), 1);
  const m1 = await dotBien([['n.node_type === "building"', "false"]]);
  assert.equal(demL("L1", [nut("building", "Beta")], m1).khoa.length, 0);
  const m3 = await dotBien([["const hauTo = (t) => ", "const hauTo = (t) => false && "]]);
  assert.equal(demL("L3", [nut("project", "Waterpoint_CT")], m3).khoa.length, 0);
  const p = nut("project", "P");
  const ds = [p, nut("subzone", "Rainbow", { parent_id: p.id }), nut("subzone", "The Rainbow", { parent_id: p.id })];
  assert.equal(demL("L5", ds, await dotBien([['.replace(/^the\\s+/, "")', ""]])).khoa.length, 0);
});
test("LC3-AC-4/bam: khoá băm theo id, tám ký tự, không mang tên", () => {
  const a = nut("building", "Tên cũ");
  const k = (t) => demL("L1", [{ ...a, name: t }]).khoa[0].k;
  assert.equal(k("Tên cũ"), k("Tên mới"), "đổi tên không thành vi phạm mới");
  assert.match(GOC.bamKhoa(k("x")), /^[0-9a-f]{8}$/);
  assert.deepEqual(GOC.LUAT.map((x) => x.ma), ["L1", "L5", "L3", "L2", "L6", "L4", "L7", "L8"]);
});
