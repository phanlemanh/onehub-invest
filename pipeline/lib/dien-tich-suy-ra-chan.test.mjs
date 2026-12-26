// node --test pipeline/lib/dien-tich-suy-ra-chan.test.mjs — HT64 sync-khong-ket-vi-dai E4, E6 (thuần, không DB): phán ô chặn theo luật
// A · B · C và vùng đệm h. Ma trận viết trước ở Cổng Phạm vi 11/12 (Hỏi-1 = B, Hỏi-2 = 2 điểm).
import assert from "node:assert/strict";
import { test } from "node:test";
import { LUAT, LUAT_DANG_CHAY, LY_DO_CHAN, oChan, oNho, phanChan, VUNG_DEM, ghiDai } from "./dien-tich-suy-ra.mjs";

// Bảng thử ngược đo 11/12 14:42 trên DB máy thu.
const BANG_1112 = [
  { kind: "rent_lt", muc: "truc", n_thu: 2, trung: 0 },
  { kind: "rent_lt", muc: "toa", n_thu: 192, trung: 149 },
  { kind: "rent_lt", muc: "phan_khu", n_thu: 216, trung: 174 },
  { kind: "sale", muc: "truc", n_thu: 456, trung: 411 },
  { kind: "sale", muc: "toa", n_thu: 1137, trung: 971 },
  { kind: "sale", muc: "phan_khu", n_thu: 570, trung: 500 },
];
const o = (chan) => chan.map((c) => c.o).sort();
const BA_O_THUE = ["rent_lt:phan_khu", "rent_lt:toa", "rent_lt:truc"];

test("HT64-AC-6/ma-tran: bảng 11/12 — A, C chặn ba ô thuê; B chặn đúng thuê · toà; bán không ô nào", () => {
  assert.deepEqual(o(phanChan(BANG_1112, { luat: LUAT.A })), BA_O_THUE);
  assert.deepEqual(o(phanChan(BANG_1112, { luat: LUAT.B })), ["rent_lt:toa"]);
  assert.deepEqual(o(phanChan(BANG_1112, { luat: LUAT.C })), BA_O_THUE);
  // Luật A trùng hàm cũ oChan (ca GC2-AC-6/o-chan giữ nghĩa).
  assert.deepEqual(o(phanChan(BANG_1112, { luat: LUAT.A })), o(oChan(BANG_1112)));
  // Lý do: ô dưới ngưỡng tự nó là duoi-nguong; ô kéo theo loại là ca-loai.
  const c = Object.fromEntries(phanChan(BANG_1112, { luat: LUAT.C }).map((x) => [x.o, x.ly_do]));
  assert.deepEqual(c, { "rent_lt:toa": LY_DO_CHAN.duoi, "rent_lt:truc": LY_DO_CHAN.caLoai, "rent_lt:phan_khu": LY_DO_CHAN.caLoai });
});

test("HT64-AC-6/truc-2-2: thuê · trục 2/2 — A, B chặn đúng thuê · toà; C chặn cả loại thuê (325/410)", () => {
  const b = BANG_1112.map((r) => (r.kind === "rent_lt" && r.muc === "truc" ? { ...r, trung: 2 } : r));
  assert.deepEqual(o(phanChan(b, { luat: LUAT.A })), ["rent_lt:toa"]);
  assert.deepEqual(o(phanChan(b, { luat: LUAT.B })), ["rent_lt:toa"]);
  const c = phanChan(b, { luat: LUAT.C });
  assert.deepEqual(o(c), BA_O_THUE);
  const caLoai = c.find((x) => x.ly_do === LY_DO_CHAN.caLoai);
  assert.equal(`${caLoai.trung}/${caLoai.n}`, "325/410");
});

// Chuỗi sáu lượt một ô đủ mẫu (n = 1000): 79,2 · 80,6 · 79,8 · 80,9 · 81,5 · 82,1 %. Mỗi lượt đọc ô chặn của lượt liền trước.
const CHUOI = [792, 806, 798, 809, 815, 821];
function chay(h) {
  let truoc = [];
  const trangThai = [];
  const lyDo = [];
  for (const trung of CHUOI) {
    const chan = phanChan([{ kind: "rent_lt", muc: "toa", n_thu: 1000, trung }], { luat: LUAT.B, truoc, h });
    trangThai.push(chan.length > 0);
    lyDo.push(chan[0]?.ly_do ?? null);
    truoc = chan;
  }
  const doi = [];
  for (let i = 1; i < trangThai.length; i++) if (trangThai[i] !== trangThai[i - 1]) doi.push(i + 1);
  return { doi, lyDo };
}

test("HT64-AC-4/chuoi: ma trận bốn hàng viết trước — h 1 → lượt 5; h 2 → lượt 6; h 3 → không đổi; không đệm → ba lần", () => {
  assert.deepEqual(chay(0.01).doi, [5]);
  const h2 = chay(0.02);
  assert.deepEqual(h2.doi, [6]);
  assert.deepEqual(h2.lyDo, [LY_DO_CHAN.duoi, LY_DO_CHAN.dem, LY_DO_CHAN.duoi, LY_DO_CHAN.dem, LY_DO_CHAN.dem, null]);
  assert.deepEqual(chay(0.03).doi, []);
  // Đối chứng dương: không vùng đệm thì thước thấy ba lần lật (lượt 2, 3, 4).
  assert.deepEqual(chay(0).doi, [2, 3, 4]);
});

test("HT64-AC-4/hang: luật và vùng đệm đang chạy là lối Mạnh chốt ở Cổng Phạm vi", () => {
  assert.equal(LUAT_DANG_CHAY, LUAT.B);
  assert.equal(VUNG_DEM, 0.02);
  // Mặc định của phanChan là luật đang chạy: bảng 11/12 không truyền luật → chỉ thuê · toà.
  assert.deepEqual(o(phanChan(BANG_1112)), ["rent_lt:toa"]);
});

test("HT64-AC-4/doi-luat: ô chặn theo cả loại ở sổ cũ chỉ còn giữ khi chính nó dưới 80 % + h", () => {
  const truoc = [{ o: "rent_lt:phan_khu", ly_do: LY_DO_CHAN.caLoai }];
  const pk = (trung) => [{ kind: "rent_lt", muc: "phan_khu", n_thu: 200, trung }];
  assert.deepEqual(phanChan(pk(165), { truoc }), []); // 82,5 % ≥ 82 % → mở
  assert.deepEqual(phanChan(pk(162), { truoc }).map((c) => c.ly_do), [LY_DO_CHAN.dem]); // 81 % → giữ vùng đệm
  // Sổ cũ ghi ô dạng chuỗi cũng đọc được.
  assert.deepEqual(phanChan(pk(162), { truoc: ["rent_lt:phan_khu"] }).map((c) => c.ly_do), [LY_DO_CHAN.dem]);
  // Ô chưa từng chặn ở 81 % thì phát (vùng đệm chỉ giữ, không chặn mới).
  assert.deepEqual(phanChan(pk(162)), []);
});

test("HT64-AC-4/bien-dung-moc: ô đã chặn đạt ĐÚNG 80 % + h thì mở (không lệch vì cộng số thực 0,8 + 0,02)", () => {
  const o1 = (n, trung) => [{ kind: "rent_lt", muc: "toa", n_thu: n, trung }];
  const truoc = ["rent_lt:toa"];
  // h = 2: đúng 82 % ở ba cỡ mẫu → mở; 81,9 % (một tin dưới mốc) → giữ vùng đệm.
  for (const [n, t] of [[50, 41], [100, 82], [200, 164], [1000, 820]]) assert.deepEqual(phanChan(o1(n, t), { truoc }), [], `${t}/${n}`);
  assert.deepEqual(phanChan(o1(1000, 819), { truoc }).map((c) => c.ly_do), [LY_DO_CHAN.dem]);
  // h = 1 và h = 3 cũng dính lỗi cộng số thực (0,8 + 0,01 và 0,8 + 0,03 đều lệch lên): đúng mốc thì mở.
  assert.deepEqual(phanChan(o1(100, 81), { truoc, h: 0.01 }), []);
  assert.deepEqual(phanChan(o1(100, 83), { truoc, h: 0.03 }), []);
  // Đúng 80 % ở ô chưa chặn → phát; một tin dưới → dưới ngưỡng.
  assert.deepEqual(phanChan(o1(50, 40)), []);
  assert.deepEqual(phanChan(o1(50, 39)).map((c) => c.ly_do), [LY_DO_CHAN.duoi]);
});

test("HT64-AC-5/o-nho: ô dưới 30 tin thử không phán riêng, và được liệt kê cho dòng log", () => {
  assert.deepEqual(oNho(BANG_1112), ["rent_lt:truc"]);
  // Ô nhỏ nằm trong sổ cũ cũng không bị giữ bằng vùng đệm — không phán được thì không chặn riêng.
  assert.deepEqual(phanChan([{ kind: "rent_lt", muc: "truc", n_thu: 2, trung: 0 }], { truoc: ["rent_lt:truc"] }), []);
});

test("PL22/gan-mot-lan: lượt ghi tính view gắn đúng một lần, dọn bảng tạm kể cả khi hỏng; lượt chỉ đếm không tạo bảng", async () => {
  const chay = async (tuyChon, hong = null) => {
    const cau = [];
    const client = { query: async (q) => {
      cau.push(q);
      if (hong?.test(q)) throw new Error("hỏng giả");
      return { rows: /to_regclass/.test(q) ? [{ ok: false }] : /try_advisory/.test(q) ? [{ duoc: true }] : [] };
    } };
    const loi = await ghiDai(client, tuyChon).then(() => null, (e) => e.message);
    return { loi, tinhView: cau.filter((q) => /FROM offer_unit x/.test(q)).length, tao: cau.filter((q) => /CREATE TEMP TABLE/.test(q)).length,
      tuDon: cau.some((q) => /CREATE TEMP TABLE dtsr_gan ON COMMIT DROP/.test(q)), giaoDich: cau.filter((q) => /^(BEGIN|COMMIT|ROLLBACK)$/.test(q)) };
  };
  const ghi = await chay({ write: true });
  assert.deepEqual([ghi.loi, ghi.tinhView, ghi.tao, ghi.tuDon], [null, 1, 1, true]);
  assert.deepEqual(ghi.giaoDich, ["BEGIN", "COMMIT", "BEGIN", "COMMIT"], "phần tính và phần ghi mỗi phần một giao dịch");
  const hong = await chay({ write: true }, /percentile_cont/);
  assert.equal(hong.loi, "hỏng giả");
  assert.deepEqual(hong.giaoDich, ["BEGIN", "ROLLBACK"], "hỏng giữa phần tính mà giao dịch còn mở, bảng tạm còn lại");
  const dem = await chay({ write: false });
  assert.deepEqual([dem.loi, dem.tinhView, dem.tao, dem.giaoDich], [null, 2, 0, []]);
});
