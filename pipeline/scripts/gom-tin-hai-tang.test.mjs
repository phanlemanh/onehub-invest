// GT5 khoa-gom-hai-tang: hàm gom hai tầng — AC-2 (bản chữ), AC-3 (khoá có người), AC-4 (bản chữ thiếu trường), AC-5 (phân khu),
// AC-8 (model không vào khoá). Một assert kết quả mỗi ô. Chữ viết ngắn theo dạng bài thật (kho công khai: không chép chữ bài vào test).
// Sửa sau vòng 6 (hội đồng): bài mẫu KHÔNG gán tay trường nào bộ gom đọc. Bài chữ đi đúng đường của transform bước 2–3
// (docBaiS03 → nhanBaiS03 → suyLoaiBaiS03 → giá/m²); bài chỉ có ảnh đi đúng đường GT9 (nhãn model → xetBaiAnh). Bài mẫu mà đường thật
// không đưa tới bước gom (nhãn dạng bài, không ra loại tin, giá phi lý, không có giá) thì ném, không thành ô.
import { test } from "node:test";
import { strict as assert } from "node:assert";
import { gomHaiTang, nguoiDang, doGiong } from "../lib/gom-tin-hai-tang.mjs";
import { dungTuDien, tapPhanKhu } from "../lib/gom-tin-phan-khu.mjs";
import { maMoi } from "../lib/gom-tin-ma.mjs";
import { normText } from "../lib/norm-text.mjs";
import { xetBaiAnh } from "../lib/bai-anh-thanh-tin.mjs";
import { gatSo, repostKey, docBaiS03, nhanBaiS03, suyLoaiBaiS03, lyDoGiaPhiLy } from "../transform-zalo.mjs";

const TD = dungTuDien([
  { du_an: "16", name: "The Origami", aliases: [], bi_danh: ["ori"] },
  { du_an: "16", name: "The Rainbow", aliases: [], bi_danh: ["rb"] },
]);
let n = 0;
const ngayIso = (ngay) => new Date(Date.UTC(2026, 10, ngay, 8)).toISOString();
const maBai = () => `p${String(++n).padStart(4, "0")}`;

/** Chữ bài qua đúng đường của transform bước 2–3; bài không tới bước gom thì ném. */
function docThat(text) {
  const { chu, pr } = docBaiS03(text);
  const nhan = nhanBaiS03(chu);
  if (nhan) throw new Error(`bài mẫu không tới bước gom (nhãn dạng bài «${nhan}»): ${text}`);
  suyLoaiBaiS03(pr, chu, {});
  if (!pr.kind) throw new Error(`bài mẫu không tới bước gom (không ra loại tin): ${text}`);
  if (lyDoGiaPhiLy(pr)) throw new Error(`bài mẫu không tới bước gom (giá phi lý ${lyDoGiaPhiLy(pr)}): ${text}`);
  if (!pr.pricePerm2Vnd && pr.priceVnd && pr.areaM2) pr.pricePerm2Vnd = Math.round(pr.priceVnd / pr.areaM2);
  if (pr.priceVnd == null && pr.pricePerm2Vnd == null) throw new Error(`bài mẫu không tới bước gom (không có giá, độ tin cậy thấp): ${text}`);
  return pr;
}

/**
 * Một bài chữ đã đọc. Trường của khoá rút từ chữ bằng bộ đọc thật; chỉ nhận siêu dữ liệu của bài (người gửi, ngày) và `phuong`
 * (bước gắn phường cần DB; hàm gom không đọc, chỉ repostKey của khoá cũ đọc). Trường gán tay → ném.
 */
function bai({ sender = "u1", text = "Bán căn Origami S1006 2pn 69m2 giá 3,2 tỷ full đồ", ngay = 1, phuong = null, ...thua } = {}) {
  if (Object.keys(thua).length) throw new Error(`bài mẫu không nhận trường gán tay: ${Object.keys(thua).join(", ")}`);
  return { ...docThat(text), phuong, post: { post_id: maBai(), posted_at: ngayIso(ngay), sender_id: sender, text } };
}

/** Một bài chỉ có ảnh qua đúng đường GT9: nhãn đọc gộp của model → xetBaiAnh → dòng vào bước gom; mọi trường do model đọc. */
function anh({ sender = "u1", ngay = 1, kind = "sale", gia = 3.2e9, pn = 2, dt = 69, toa = null } = {}) {
  const post = { post_id: maBai(), posted_at: ngayIso(ngay), sender_id: sender, text: "" };
  const o = { kind: { v: kind }, price_min_vnd: { v: gia }, bedrooms: { v: pn }, area_m2: { v: dt }, ...(toa ? { building: { v: toa } } : {}) };
  const nhan = { post_id: post.post_id, label_id: n, model: "m", prompt_version: "x", json_ok: true, listing_intent: "offer", o };
  const r = xetBaiAnh({ posts: [post], parsed: [], nhan: [nhan], tep: new Map(), fromDate: null });
  if (r.parsed.length !== 1) throw new Error(`bài ảnh mẫu không qua xetBaiAnh: ${JSON.stringify(r.dem)}`);
  return r.parsed[0];
}

const gom = (ds, o = {}) => gomHaiTang(ds, { tuDien: TD, gatSo, ...o });
const soTin = (ds, o) => gom(ds, o).length;
const chuCua = (b) => normText(gatSo(b.post.text ?? ""));
const giongNhau = (a, b) => doGiong(chuCua(a), chuCua(b));

/** Trường khoá mà hai bài khác nhau, rút cùng cách hàm gom rút (để mỗi ô khẳng định đúng một nguyên nhân). */
function truongKhac(a, b) {
  const f = (x) => ({
    "người": nguoiDang(x, x.post), "loại": x.kind, "giá": x.priceVnd ?? x.pricePerm2Vnd, "số phòng": x.bedrooms, "diện tích": x.areaM2,
    "phân khu": tapPhanKhu(x.post.text ?? "", TD).join(","),
    "mã": [...new Set([...maMoi(gatSo(x.post.text ?? "")), ...(x.unit ? [String(x.unit).toUpperCase()] : [])])].sort().join(","),
  });
  const A = f(a), B = f(b);
  return Object.keys(A).filter((k) => String(A[k]) !== String(B[k]));
}

// ---- AC-2: tầng một ----
test("GT5-AC-2 ô 1: cùng người cùng chữ → 1 tin", () => assert.equal(soTin([bai(), bai({ ngay: 2 })]), 1));
test("GT5-AC-2 ô 2: cùng người, chữ chỉ khác SĐT và link → 1 tin", () => assert.equal(soTin([
  bai({ text: "Bán căn Origami S1006 2pn 69m2 giá 3,2 tỷ lh 0912345678" }),
  bai({ text: "Bán căn Origami S1006 2pn 69m2 giá 3,2 tỷ lh 0987654321 https://x.y/z" })]), 1));
test("GT5-AC-2 ô 3: cùng người, chữ khác, trường khác (diện tích) → 2 tin", () =>
  assert.equal(soTin([bai(), bai({ text: "Bán căn Origami S1006 2pn 75m2 giá 3,2 tỷ" })]), 2));
test("GT5-AC-2 ô 4: khác người cùng chữ → 2 tin", () => assert.equal(soTin([bai({ sender: "u1" }), bai({ sender: "u2" })]), 2));
const CO_SDT = (sdt) => `Bán căn Origami S1006 2pn 69m2 giá 3,2 tỷ lh ${sdt}`;
test("GT5-AC-2 ô 5: không sender, cùng SĐT → 1 tin; khác SĐT → 2 tin", () => {
  assert.equal(soTin([bai({ sender: null, text: CO_SDT("0912345678") }), bai({ sender: null, text: CO_SDT("0912345678"), ngay: 2 })]), 1);
  assert.equal(soTin([bai({ sender: null, text: CO_SDT("0912345678") }), bai({ sender: null, text: CO_SDT("0987654321") })]), 2);
});
test("GT5-AC-2 ô 6: không sender, không SĐT → mỗi bài một tin", () => assert.equal(soTin([bai({ sender: null }), bai({ sender: null })]), 2));
test("GT5-AC-2 sender chuỗi rỗng coi như vắng (rơi sang SĐT)", () => {
  assert.equal(nguoiDang({ phones: ["0912345678"] }, { sender_id: "" }), "phone:0912345678");
  assert.equal(soTin([bai({ sender: "", text: CO_SDT("0912345678") }), bai({ sender: "  ", text: CO_SDT("0912345678") })]), 1);
});

// ---- AC-3: tầng hai, khoá có người ----
// Mỗi ô: [trường, bài một, bài hai]; bài một rỗng là bài mặc định. Ô «loại» dùng giá thuê ở cả hai bài: bộ đọc đổi «cho thuê … 3,2 tỷ»
// không ghi /tháng thành tin bán (chinhLoaiThueTy), nên cặp bán/thuê cùng giá tỷ không có trên đường thật (vòng 6, hội đồng).
const KHAC_MOT_TRUONG = [
  ["người", {}, { sender: "u9" }],
  ["loại", { text: "Bán căn Origami S1006 2pn 69m2 giá 15tr" }, { text: "Cho thuê căn Origami S1006 2pn 69m2 giá 15tr" }],
  ["giá", {}, { text: "Bán căn Origami S1006 2pn 69m2 giá 3,3 tỷ" }],
  ["số phòng", {}, { text: "Bán căn Origami S1006 3pn 69m2 giá 3,2 tỷ" }],
  ["diện tích", {}, { text: "Bán căn Origami S1006 2pn 70m2 giá 3,2 tỷ" }],
  ["phân khu", {}, { text: "Bán căn Rainbow S1006 2pn 69m2 giá 3,2 tỷ" }],
  ["mã", {}, { text: "Bán căn Origami S1007 2pn 69m2 giá 3,2 tỷ" }],
];
// Hai nhánh của khoá cũ (repostKey): «đủ phường và diện tích» (khoá cũ không có người) và «thiếu phường» (khoá cũ thêm người, mã).
// Khoá mới không đọc phường, nên cùng ma trận phải ra cùng kết quả ở cả hai nhánh: mỗi ô khác đúng một trường ra hai tin.
const NHANH = [["đủ phường + diện tích", { phuong: "vn-hanoi-p1" }], ["thiếu phường", { phuong: null }]];
for (const [nhanh, nen] of NHANH) {
  const b = (o = {}) => bai({ ...nen, ...o });
  test(`GT5-AC-3 [${nhanh}] bài mẫu nằm đúng nhánh của khoá cũ`, () => {
    // đối chứng nhánh: khoá cũ nhánh đủ bỏ qua người (hai người cùng khoá), nhánh thiếu phường có người (hai khoá)
    const [x, y] = [b(), b({ sender: "u9" })];
    assert.equal(repostKey(x, x.post) === repostKey(y, y.post), nen.phuong != null, `nhánh ${nhanh}`);
  });
  for (const [ten, oA, oB] of KHAC_MOT_TRUONG) {
    test(`GT5-AC-3 [${nhanh}] khác đúng trường ${ten} → 2 tin`, () => {
      const [x, y] = [b(oA), b(oB)];
      assert.deepEqual(truongKhac(x, y), [ten], `bài mẫu ô ${ten} phải khác đúng trường ${ten} trên đầu ra bộ đọc`);
      assert.equal(soTin([x, y]), 2, `nhánh ${nhanh}, trường ${ten}`);
    });
  }
  test(`GT5-AC-3 [${nhanh}] khớp đủ bảy trường, chữ khác nhau → 1 tin`, () =>
    assert.equal(soTin([b(), b({ text: "Chính chủ bán Origami S1006, 2pn 69m2, giá 3,2 tỷ, nhà đẹp" })]), 1, `nhánh ${nhanh}`));
}

// ---- AC-4: bản chữ thiếu trường, luật nhập vào đúng một tin đầy đủ ----
const DU = "Bán căn Origami S1006 2pn 69m2 giá 3,2 tỷ full đồ view hồ";
const thieuDt = (o = {}) => bai({ text: "Bán căn Origami S1006 2pn giá 3,2 tỷ full đồ view hồ", ...o });
test("GT5-AC-4 thiếu diện tích, đúng một ứng viên, chữ giống ≥ ngưỡng, trong 7 ngày → nhập", () =>
  assert.equal(soTin([bai({ text: DU, ngay: 1 }), thieuDt({ ngay: 3 })], { nguongChu: 0.5 }), 1));
test("GT5-AC-4 chữ giống dưới ngưỡng → tin riêng", () => assert.equal(soTin([bai({ text: DU }), thieuDt()], { nguongChu: 0.99 }), 2));
test("GT5-AC-4 ngoài cửa sổ 7 ngày → tin riêng", () => assert.equal(soTin([bai({ text: DU, ngay: 1 }), thieuDt({ ngay: 9 })], { nguongChu: 0.5 }), 2));
test("GT5-AC-4 biên đúng 7 ngày → còn trong cửa sổ", () => assert.equal(soTin([bai({ text: DU, ngay: 1 }), thieuDt({ ngay: 8 })], { nguongChu: 0.5 }), 1));
test("GT5-AC-4 không ứng viên (người khác) → tin riêng", () => assert.equal(soTin([bai({ text: DU, sender: "u2" }), thieuDt()], { nguongChu: 0.5 }), 2));
test("GT5-AC-4 hai ứng viên → tin riêng, không bắc cầu hai tin đầy đủ", () =>
  assert.equal(gom([bai({ text: DU }), bai({ text: DU.replace("69m2", "75m2") }), thieuDt()], { nguongChu: 0.5 }).length, 3));
test("GT5-AC-4 thiếu số phòng cũng nhập theo cùng luật", () =>
  assert.equal(soTin([bai({ text: DU }), bai({ text: "Bán căn Origami S1006 69m2 giá 3,2 tỷ full đồ view hồ" })], { nguongChu: 0.5 }), 1));
test("GT5-AC-4 thiếu phân khu cũng nhập theo cùng luật", () =>
  assert.equal(soTin([bai({ text: DU }), bai({ text: "Bán căn S1006 2pn 69m2 giá 3,2 tỷ full đồ view hồ" })], { nguongChu: 0.5 }), 1));
test("GT5-AC-4 thiếu mã cũng nhập theo cùng luật", () =>
  assert.equal(soTin([bai({ text: DU }), bai({ text: "Bán căn Origami 2pn 69m2 giá 3,2 tỷ full đồ view hồ" })], { nguongChu: 0.5 }), 1));

// Cụm chữ của bốn trường có thể vắng, kèm giá trị khác cho ô «trường có mặt khác».
const CUM = { "số phòng": ["2pn", "3pn"], "diện tích": ["69m2", "75m2"], "phân khu": ["Origami", "Rainbow"], "mã": ["S1006", "S1007"] };
const THU_TU = ["phân khu", "mã", "số phòng", "diện tích"];
/** Chữ bài: bỏ cụm của các trường trong `bo`, thay cụm theo `thay`; `dau`, `gia`, `giua` đổi lời mở, giá, thân; `duoi` nối đuôi. */
const chuBai = ({ bo = [], thay = [], dau = "Bán căn", gia = "3,2 tỷ", giua = "full đồ view hồ nhà mới", duoi = "" } = {}) =>
  `${dau} ${THU_TU.filter((t) => !bo.includes(t)).map((t) => CUM[t][thay.includes(t) ? 1 : 0]).join(" ")} giá ${gia} ${giua}${duoi}`;
const KHAC_HAN = "liên hệ chính chủ thương lượng nhanh trong tuần này";

// Ma trận E4 luật nhập: trường thiếu × số ứng viên × cửa sổ × độ giống, ngưỡng mặc định 0,3 — một assert kết quả mỗi ô (48 ô).
// Tin đủ đăng ngày 1; bản thiếu đăng ngày 3 (trong 7 ngày) hay ngày 12 (ngoài). Hai ứng viên khác nhau đúng ở trường bản thiếu vắng.
for (const ten of THU_TU) {
  for (const soUng of [0, 1, 2]) for (const [cs, ngay] of [["trong cửa sổ", 3], ["ngoài cửa sổ", 12]]) for (const giong of [true, false]) {
    const ky = soUng === 1 && ngay === 3 && giong ? 1 : 1 + Math.max(soUng, 1);
    test(`GT5-AC-4 ma trận thiếu ${ten} · ${soUng} ứng viên · ${cs} · chữ ${giong ? "giống" : "khác"} → ${ky} tin`, () => {
      const thieu = bai({ text: giong ? chuBai({ bo: [ten] }) : chuBai({ bo: [ten], dau: "Cần bán gấp", giua: KHAC_HAN }), ngay });
      const ds = [thieu];
      if (soUng === 0) ds.push(bai({ text: chuBai(), sender: "u2" })); // tin đủ của người khác: không là ứng viên
      if (soUng >= 1) ds.push(bai({ text: chuBai() }));
      if (soUng === 2) ds.push(bai({ text: chuBai({ thay: [ten] }) }));
      assert.equal(soTin(ds), ky);
    });
  }
}
test("GT5-AC-4 ngưỡng mặc định 0,3 (Hỏi-6 B, Mạnh 20/11) và cửa sổ mặc định 7 ngày", () => {
  assert.equal(soTin([bai({ text: DU }), thieuDt()]), 1, "chữ giống hệt trừ phần thiếu");
  assert.equal(soTin([bai({ text: DU }), thieuDt({ text: "Cần bán gấp Origami S1006 2pn 3,2 tỷ liên hệ chủ nhà" })]), 2, "giống dưới 0,3");
});
test("GT5-AC-4 hai bản chữ cùng thiếu trường («?» = «?») không tự khớp ở tầng hai → 2 tin", () => {
  // Ca từ mẫu giữ riêng một: môi giới đăng hai căn khác nhau cùng giá, cùng số phòng, cùng không ghi diện tích, mã, phân khu.
  const a = bai({ text: "Cho thuê căn 2pn full đồ view hồ giá 11tr" });
  const b = bai({ text: "Cho thuê căn 2pn nội thất cơ bản view nội khu giá 11tr" });
  assert.equal(soTin([a, b]), 2); // chữ giống ≈ 0,12, dưới ngưỡng của luật cùng thiếu
});

// ---- AC-4 (Hỏi-6 lối B, Mạnh «GT5 chọn B» 20/11): bản chữ cùng người, cùng thiếu ĐÚNG các trường, trường có mặt khớp ----
// Ma trận lối B (sửa sau vòng 6, hội đồng): tập trường thiếu × biến thể, một assert kết quả mỗi ô (6 × 8 = 48 ô). Mỗi ô khẳng định
// trước rằng cặp bài khác đúng MỘT điều (trường khoá, ngày, độ giống) trên đầu ra bộ đọc, để kết quả có đúng một nguyên nhân.
const TAP_THIEU = [["số phòng"], ["diện tích"], ["phân khu"], ["mã"], ["số phòng", "diện tích"], ["phân khu", "mã"]];
const coMat = (t) => THU_TU.find((x) => !t.includes(x)); // trường có mặt đầu tiên
const BIEN_THE = [
  // [tên, chữ bài một, bài hai, số tin, trường khác mong đợi, điều kiện { gan: trong 7 ngày, giong: chữ giống ≥ 0,3 }]
  ["cùng hết", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, duoi: " tinh" }) }), 1, () => [], { gan: true, giong: true }],
  ["chữ dưới ngưỡng", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, dau: "Cần bán gấp", giua: KHAC_HAN }) }), 2, () => [], { gan: true, giong: false }],
  ["ngoài cửa sổ", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, duoi: " tinh" }), ngay: 12 }), 2, () => [], { gan: false, giong: true }],
  ["khác giá", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, gia: "3,3 tỷ", duoi: " tinh" }) }), 2, () => ["giá"], { gan: true, giong: true }],
  ["khác người", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, duoi: " tinh" }), sender: "u9" }), 2, () => ["người"], { gan: true, giong: true }],
  // Loại tin: hai bài cùng giá thuê (bộ đọc đổi «cho thuê … tỷ» không ghi /tháng thành tin bán).
  ["khác loại", (t) => chuBai({ bo: t, gia: "15tr" }), (t) => ({ text: chuBai({ bo: t, dau: "Cho thuê căn", gia: "15tr", duoi: " tinh" }) }), 2,
    () => ["loại"], { gan: true, giong: true }],
  ["trường có mặt khác", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: t, thay: [coMat(t)], duoi: " tinh" }) }), 2,
    (t) => [coMat(t)], { gan: true, giong: true }],
  ["tập thiếu khác", (t) => chuBai({ bo: t }), (t) => ({ text: chuBai({ bo: [...t, coMat(t)], duoi: " tinh" }) }), 2,
    (t) => [coMat(t)], { gan: true, giong: true }],
];
for (const t of TAP_THIEU) {
  for (const [ten, mot, hai, ky, khac, dk] of BIEN_THE) {
    test(`GT5-AC-4 B ma trận thiếu {${t.join(", ")}} · ${ten} → ${ky} tin`, () => {
      const a = bai({ text: mot(t), ngay: 1 });
      const b = bai({ ngay: 4, ...hai(t) });
      assert.deepEqual(truongKhac(a, b).sort(), khac(t).sort(), "bài mẫu khác sai trường");
      assert.equal(Math.abs(new Date(b.post.posted_at) - new Date(a.post.posted_at)) <= 7 * 86_400_000, dk.gan, "bài mẫu sai cửa sổ");
      assert.equal(giongNhau(a, b) >= 0.3, dk.giong, `bài mẫu sai độ giống (${giongNhau(a, b).toFixed(2)})`);
      assert.equal(soTin([a, b]), ky);
    });
  }
}
test("GT5-AC-4 B không người đăng (không sender, không SĐT) → 2 tin", () =>
  assert.equal(soTin([bai({ text: chuBai({ bo: ["diện tích"] }), sender: null }), bai({ text: chuBai({ bo: ["diện tích"], duoi: " tinh" }), sender: null })]), 2));
test("GT5-AC-4 B nhóm cùng thiếu vẫn nhập vào đúng một tin đầy đủ → 1 tin", () =>
  assert.equal(soTin([bai({ text: DU }), thieuDt(), thieuDt({ text: "Bán căn Origami S1006 2pn giá 3,2 tỷ full đồ view hồ đẹp", ngay: 2 })]), 1));
test("GT5-AC-4 B nhóm cùng thiếu, hai tin đầy đủ ứng viên → không bắc cầu", () =>
  assert.equal(gom([bai({ text: DU }), bai({ text: DU.replace("69m2", "75m2") }), thieuDt(), thieuDt({ ngay: 2 })]).length, 3));

// ---- AC-5: phân khu không bao giờ chung tin ----
test("GT5-AC-5 hai phân khu khác, cả hai không rỗng, mọi trường khác khớp → 2 tin", () =>
  assert.equal(soTin([bai({ text: "Bán ori S1006 2pn 69m2 giá 3,2 tỷ" }), bai({ text: "Bán rb S1006 2pn 69m2 giá 3,2 tỷ" })]), 2));
test("GT5-AC-5 nhánh thiếu trường cũng không nhập khác phân khu", () =>
  assert.equal(soTin([bai({ text: "Bán ori S1006 2pn 69m2 giá 3,2 tỷ full" }), bai({ text: "Bán rb S1006 2pn giá 3,2 tỷ full" })], { nguongChu: 0 }), 2));
test("GT5-AC-5 lối B cùng thiếu diện tích, khác phân khu → 2 tin", () =>
  assert.equal(soTin([bai({ text: "Bán ori S1006 2pn giá 3,2 tỷ full đồ" }), bai({ text: "Bán rb S1006 2pn giá 3,2 tỷ full đồ" })], { nguongChu: 0 }), 2));

// ---- AC-8: model không vào khoá ----
// Đường duy nhất trường do model đọc tới bước gom là bài chỉ có ảnh của GT9 (xetBaiAnh): chữ rỗng, nên phân khu và mã từ chữ vắng, độ
// giống chữ bằng 0. Bài ảnh không chung tin với bài nào, kể cả khi mọi trường model đọc trùng nhau hay trùng một tin chữ cùng người.
// Chiều đỏ ở ham-gom.sh: đột biến cho chữ rỗng thành một bản chữ chung, hay cho chữ rỗng giống nhau, phải làm đỏ ô dưới.
// Phần «bài rổ hàng, quảng cáo, bài tìm không vào tin» đo trên đầu ra thật của lượt nạp (probes/dang-bai.sh trên bản chép).
test("GT5-AC-8 hai bài ảnh cùng người, model đọc trùng mọi trường, gần ngày → 2 tin", () =>
  assert.equal(soTin([anh(), anh({ ngay: 2 })]), 2));
test("GT5-AC-8 hai bài ảnh cùng người, model đọc trùng mọi trường kể cả toà, ngưỡng chữ 0 → 2 tin", () =>
  assert.equal(soTin([anh({ toa: "S1" }), anh({ toa: "S1", ngay: 2 })], { nguongChu: 0 }), 2));
test("GT5-AC-8 bài ảnh model đọc trùng tin chữ cùng người không nhập vào tin ấy", () =>
  assert.equal(soTin([bai({ text: DU }), anh({ ngay: 2 })], { nguongChu: 0 }), 2));
test("GT5-AC-8 năm bài ảnh của một người → 5 tin, không dồn một tin", () =>
  assert.equal(soTin([1, 2, 3, 4, 5].map((ngay) => anh({ ngay, gia: ngay * 1e9 }))), 5));
test("GT5-AC-8 chữ có nội dung vẫn gom như cũ cạnh bài ảnh cùng người", () =>
  assert.equal(soTin([bai(), bai({ ngay: 2 }), anh({ ngay: 3 })]), 2));
test("GT5 độ giống của chữ rỗng là 0", () => {
  assert.equal(doGiong("", ""), 0);
  assert.equal(doGiong("ban can 2pn", ""), 0);
  assert.equal(doGiong("ban can 2pn", "ban can 2pn"), 1);
});
test("GT5 bài chữ chỉ có SĐT và link không tới bước gom (không loại tin, không giá)", () =>
  assert.throws(() => bai({ text: "0912345678 https://x.vn/a" }), /không tới bước gom/));
test("GT5 bài mẫu không nhận trường gán tay", () => assert.throws(() => bai({ dt: 69 }), /trường gán tay/));

// ---- Bất biến thứ tự ----
test("GT5 thứ tự đầu vào không đổi tập tin (20 lần đảo, seed cố định)", () => {
  const ds = [bai(), bai({ ngay: 2 }), bai({ sender: "u2" }), thieuDt({ ngay: 4 }), bai({ text: "Bán rb S2 1pn 40m2 giá 2 tỷ" })];
  const dau = (r) => r.map((t) => t.items.map((i) => i.post.post_id).join(",")).sort().join(" | ");
  const goc = dau(gom(ds, { nguongChu: 0.5 }));
  let s = 7;
  const rnd = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let k = 0; k < 20; k++) assert.equal(dau(gom([...ds].sort(() => rnd() - 0.5), { nguongChu: 0.5 })), goc, `lần đảo ${k}`);
});
