// PL46 AC-7 — phần thuần của thước do-chu-in-dam.mjs: ngưỡng, phép đếm ô, tệp mẫu. Phần DB chạy bằng `--kiem` trên bản chép (E7).
import { test } from "node:test";
import assert from "node:assert/strict";

import { BAI_ORIGAMI, NGUONG, coKieuChu, demO, kiemNguong, laBaiBanKieu, laYeuCauKieu, vietMau } from "./do-chu-in-dam.mjs";

const truoc = { tin: 10_000, ro: 69, gia_tot_thue_ro: 7 };
const sauDat = { tin: 10_089, ro: 69, gia_tot_thue_ro: 7, thue_co_bai_ban_kieu: 0, origami_ban: 0, yeu_cau_kieu: 347, yeu_cau_kieu_parser: 347, o_g_tong: 3, o_g_con: 0, offer_thuong_doi: 2 };

test("PL46-AC-7 kiemNguong: số đạt mọi ngưỡng → rỗng", () => {
  assert.deepEqual(kiemNguong({ truoc, sau: sauDat, mau: { n: 20, tong: 89 } }), []);
});

test("PL46-AC-7 kiemNguong: vượt từng ngưỡng gọi đúng tên ngưỡng", () => {
  const ca = [
    [{ thue_co_bai_ban_kieu: 1 }, "thueCoBaiBanKieuTran"],
    [{ origami_ban: 1 }, "origami"],
    [{ tin: truoc.tin + NGUONG.tinTangTu - 1 }, "tinTangTu"],
    [{ tin: truoc.tin + NGUONG.tinTangDen + 1 }, "tinTangDen"],
    [{ yeu_cau_kieu: NGUONG.yeuCauSan, yeu_cau_kieu_parser: NGUONG.yeuCauSan }, "yeuCauSan"],
    [{ yeu_cau_kieu: 347, yeu_cau_kieu_parser: 340 }, "yeuCauLech"],
    [{ o_g_con: 1 }, "oGTran"],
    [{ offer_thuong_doi: NGUONG.offerThuongDoiTran + 1 }, "offerThuongDoiTran"],
    [{ ro: truoc.ro + 1 }, "ro"],
    [{ gia_tot_thue_ro: truoc.gia_tot_thue_ro + 1 }, "giaTotThueRo"],
  ];
  for (const [doi, ten] of ca) {
    const hong = kiemNguong({ truoc, sau: { ...sauDat, ...doi } });
    assert.equal(hong.length, 1, `${ten}: ${JSON.stringify(hong)}`);
    assert.ok(hong[0].startsWith(`${ten}:`), `${ten}: ${hong[0]}`);
  }
  assert.ok(kiemNguong({ truoc, sau: sauDat, mau: { n: 3, tong: 89 } })[0].startsWith("mau:"));
});

test("PL46-AC-7 kiemNguong (sửa 30/11): ô G rỗng không hỏng; hai đường đếm lệch đúng 2% vẫn đạt", () => {
  assert.deepEqual(kiemNguong({ truoc, sau: { ...sauDat, o_g_tong: 0, o_g_con: 0 } }), []);
  assert.deepEqual(kiemNguong({ truoc, sau: { ...sauDat, yeu_cau_kieu: 350, yeu_cau_kieu_parser: 343 } }), []);
  assert.deepEqual(kiemNguong({ truoc, sau: { ...sauDat, yeu_cau_kieu: 251, yeu_cau_kieu_parser: 251 } }), []);
});

test("PL46-AC-7 kiemNguong: thiếu trường số ném lỗi gọi tên trường", () => {
  const { yeu_cau_kieu: _bo, ...thieu } = sauDat;
  assert.throws(() => kiemNguong({ truoc, sau: thieu }), /thước thiếu trường sau\.yeu_cau_kieu/);
  assert.throws(() => kiemNguong({ truoc: { tin: 1, ro: 1 }, sau: sauDat }), /thước thiếu trường truoc\.gia_tot_thue_ro/);
});

test("PL46-AC-7 phép đếm riêng: chữ kiểu, bài bán chữ kiểu, câu tìm chữ kiểu", () => {
  assert.equal(coKieuChu("𝐁𝐀́𝐍 căn"), true);
  assert.equal(coKieuChu("ＢＡＮ"), true);
  assert.equal(coKieuChu("Bán căn 65m² giá 2 tỷ‼"), false);
  assert.equal(laBaiBanKieu("🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP"), true);
  assert.equal(laBaiBanKieu("Bán căn giá 2,15 tỷ"), false, "bài thường không phải bài bán chữ kiểu");
  assert.equal(laBaiBanKieu("𝐂𝐇𝐎 𝐓𝐇𝐔𝐄̂ - Căn Studio - 𝐆𝐢𝐚́ 5tr8"), false);
  assert.equal(laYeuCauKieu("𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI"), true);
  assert.equal(laYeuCauKieu("𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN+ / FULL / 8TR / KHU BS ORI", (t) => t ?? ""), false, "chữ gốc không nhận câu tìm in đậm");
});

test("PL46-AC-7 demO: tin thuê có bài bán chữ kiểu, ORIGAMI, ô G, offer_id bài thường đổi", () => {
  const ban = "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP";
  const chu = new Map([["b1", ban], [BAI_ORIGAMI, "CHO THUÊ ORIGAMI 47m² 5.500.000 đ/tháng"], ["t1", "Cho thuê 2PN 9tr"], ["g1", "𝐊𝐇𝐀́𝐂𝐇 𝐂𝐀̂̀𝐍 1PN"]]);
  const tin = [
    { offer_id: "o1", kind: "rent_lt", post_ids: [BAI_ORIGAMI, "b1"] },
    { offer_id: "o2", kind: "rent_lt", post_ids: ["g1"] },
  ];
  const truocTin = [{ offer_id: "o3", kind: "rent_lt", post_ids: ["t1"] }, ...tin];
  assert.deepEqual(demO({ tin, chu, oG: new Set(["g1"]), truocTin }),
    { thue_co_bai_ban_kieu: 1, origami_ban: 1, o_g_con: 1, offer_thuong_doi: 1 });
});

test("PL46-AC-7 demO ORIGAMI: chỉ đạt khi bài nằm trong đúng một tin thuê sống không bài bán chữ kiểu", () => {
  const ban = "🏠 𝐇𝐀̀𝐍𝐆 𝐁𝐀́𝐍 #RAINBOW 1PN+ 💰 𝐆𝐈𝐀́ 𝐁𝐀́𝐍: 2,15 𝐭𝐲̉ BTP";
  const chu = new Map([[BAI_ORIGAMI, "CHO THUÊ ORIGAMI 47m² 5.500.000 đ/tháng"], ["b1", ban]]);
  const ori = (tin, c = chu) => demO({ tin, chu: c }).origami_ban;
  assert.equal(ori([{ offer_id: "o1", kind: "rent_lt", post_ids: [BAI_ORIGAMI] }]), 0, "tin thuê chỉ bài thuê → đạt");
  assert.equal(ori([{ offer_id: "o1", kind: "rent_lt", post_ids: [BAI_ORIGAMI, "b1"] }]), 1, "còn bài bán chữ kiểu");
  assert.equal(ori([{ offer_id: "o1", kind: "sale", post_ids: [BAI_ORIGAMI] }]), 1, "tin thành tin bán");
  assert.equal(ori([]), 1, "bài rơi khỏi mọi tin");
  assert.equal(ori([{ offer_id: "o1", kind: "rent_lt", post_ids: [BAI_ORIGAMI] }, { offer_id: "o2", kind: "rent_lt", post_ids: [BAI_ORIGAMI] }]), 1, "bài ở hai tin");
  assert.equal(ori([{ offer_id: "o1", kind: "rent_lt", post_ids: [BAI_ORIGAMI] }], new Map()), 1, "bản chép vắng bài");
});

test("PL46-AC-7 vietMau: mục thiếu trường hay không che được tên nguồn thì ném", () => {
  const m = { ma_tin: "offer_x", kind: "sale", price_vnd: "2150000000", chu_bai: "Bán 2,15 tỷ" };
  assert.match(vietMau([m], { sha: "abc", tong: 1, che: (t) => t }), /offer_x/);
  assert.throws(() => vietMau([{ ma_tin: "offer_y" }], { sha: "abc", tong: 1, che: (t) => t }), /mẫu thiếu trường/);
  assert.throws(() => vietMau([m], { sha: "abc", tong: 1, che: () => null }), /không che được tên nguồn/);
});
