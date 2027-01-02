// node --test scripts/bao-cao-ngay.test.mjs
// Báo cáo số liệu ngày: phần thuần (chấm, so hôm qua, ô nghi tụt, gợi ý, markdown) + bất biến chỉ đọc / SPL của CLI.
// Ca DB (cuối tệp) chạy gom() trên DB local trong giao dịch READ ONLY; bỏ qua khi không kết nối được.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, test } from "node:test";

import { bienDong, chamBang, danhGia, demBacDich, demNs1, dungMarkdown, fmt, fmtNgay, goiY, loaiBacDich, oBacGiam, soHomQua, tongDat, trongBayNgay } from "./lib/bao-cao-ngay.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const MT = JSON.parse(readFileSync(path.join(HERE, "bao-cao-ngay/muc-tieu.json"), "utf8"));

describe("danhGia", () => {
  test("hướng tăng: đạt, vàng, đỏ", () => {
    const mt = { huong: "tang", dich: 50, do: 20 };
    assert.equal(danhGia(55, mt), "dat");
    assert.equal(danhGia(30, mt), "vang");
    assert.equal(danhGia(10, mt), "do");
  });
  test("hướng giảm: ngưỡng đỏ 0 nghĩa là mọi số > 0 đều đỏ", () => {
    const mt = { huong: "giam", dich: 0, do: 0 };
    assert.equal(danhGia(0, mt), "dat");
    assert.equal(danhGia(1, mt), "do");
  });
  test("không đích → theo dõi; null → thiếu số", () => {
    assert.equal(danhGia(5, { huong: "tang", dich: null }), "theo");
    assert.equal(danhGia(null, { huong: "tang", dich: 1 }), "thieu");
  });
});

describe("bienDong", () => {
  test("đi ngược hướng tốt quá ngưỡng là xấu, trong ngưỡng thì không", () => {
    assert.equal(bienDong(90, 100, { huong: "tang" }, 5).xau, true);
    assert.equal(bienDong(97, 100, { huong: "tang" }, 5).xau, false);
    assert.equal(bienDong(110, 100, { huong: "giam" }, 5).xau, true);
  });
  test("từ 0 lên khi hướng giảm là xấu (pct không tính được)", () => {
    const b = bienDong(2, 0, { huong: "giam" });
    assert.equal(b.pct, null);
    assert.equal(b.xau, true);
  });
  test("thiếu hôm qua → null", () => assert.equal(bienDong(5, null, { huong: "tang" }), null));
});

describe("oBacGiam", () => {
  const r = (market_id, data_level, n, unit = "tin_le", property_type = "house") => ({ market_id, property_type, unit, data_level, n });
  test("tin rời ô (gắn căn) không tính là tụt", () => {
    const { nghi, roi } = oBacGiam([r("m", "B1", 200), r("m", "B0", 10)], [r("m", "B1", 70), r("m", "B0", 10)]);
    assert.equal(nghi.length, 0);
    assert.equal(roi.length, 1);
  });
  test("bậc trên co, bậc dưới tăng tương ứng → nghi tụt", () => {
    const { nghi } = oBacGiam([r("m", "B1", 200), r("m", "B0", 10)], [r("m", "B1", 150), r("m", "B0", 60)]);
    assert.equal(nghi.length, 1);
    assert.match(nghi[0].o, /m\|house\|tin_le\|≥B1/);
  });
  test("co nhỏ hơn ngưỡng tuyệt đối hoặc ô nhỏ → bỏ qua (nhiễu)", () => {
    assert.equal(oBacGiam([r("m", "B1", 500), r("m", "B0", 0)], [r("m", "B1", 490), r("m", "B0", 10)]).nghi.length, 0);
    assert.equal(oBacGiam([r("m", "B1", 30), r("m", "B0", 0)], [r("m", "B1", 0), r("m", "B0", 30)]).nghi.length, 0);
  });
});

// thang-bac-moi-b0-b5 (E6 · AC-6): hai ảnh chụp khác thang không so; NS1, NS1b đếm theo thang mới.
describe("TB-AC-6 đổi thang", () => {
  const s = (scale) => (market_id, unit, data_level, n, property_type = "apartment") => ({ market_id, property_type, unit, data_level, n, scale });
  const cu = s("thang-2310"), moi = s("thang-0811");
  const truoc = [cu("m", "can", "B2", 68543), cu("m", "tin_le", "B1", 1698), cu("m", "tin_le", "B0", 3459)];
  const sau = [moi("m", "tin_le", "B1", 75000), moi("m", "tin_le", "B0", 3459)];
  test("TB-AC-6 NS3 không so khác thang: không ô co lại hay rời ô, có dòng «đổi thang, không so»", () => {
    const o = oBacGiam(truoc, sau);
    assert.deepEqual([o.nghi, o.roi], [[], []], "TB-AC-6 đổi thang thành tụt");
    assert.deepEqual(o.doiThang, { truoc: "thang-2310", sau: "thang-0811" });
    const md = dungMarkdown({ ngay: "2026-11-12", doLuc: "07:30", mucTieuTrangThai: "de-xuat", homQuaNgay: null, bang: [], goiY: [], lat: null, oGiam: o });
    assert.match(md, /đổi thang \(thang-2310 → thang-0811\), không so/);
    // chiều đỏ: cùng hai ảnh chụp mà bỏ cột scale (luật cũ) → báo rời ô
    const bo = (rows) => rows.map(({ scale, ...x }) => x);
    const cuLuat = oBacGiam(bo(truoc), bo(sau));
    assert.ok(cuLuat.roi.length > 0 && !cuLuat.doiThang, "đối chứng: luật cũ phải đọc ô can co lại thành rời ô");
  });
  test("TB-AC-6 cùng thang vẫn so như cũ", () => {
    const o = oBacGiam([moi("m", "tin_le", "B1", 200, "house"), moi("m", "tin_le", "B0", 10, "house")],
      [moi("m", "tin_le", "B1", 100, "house"), moi("m", "tin_le", "B0", 20, "house")]);
    assert.equal(o.doiThang, undefined);
    assert.equal(o.roi.length, 1);
  });
  test("TB-AC-6 NS1 theo thang mới: 0 căn từ B3, không cộng dòng thang cũ (kèm chiều đỏ)", () => {
    assert.deepEqual(demNs1(sau), { NS1: 0, NS1b: 0 });
    // đối chứng dương: dòng thang mới từ B3 được đếm
    assert.deepEqual(demNs1([...sau, moi("m", "can", "B5", 2), moi("m", "can", "B3", 3, "house")]), { NS1: 2, NS1b: 5 });
    // dòng thang cũ ở B3 trở lên (căn = cụm properties của 23/10) không được cộng; dòng không ghi thang là thang cũ
    const lanCu = [cu("m", "can", "B5", 700), cu("m", "can", "B3", 40, "house"), { ...cu("m", "can", "B4", 9), scale: undefined }];
    assert.deepEqual(demNs1([...sau, ...lanCu]), { NS1: 0, NS1b: 0 });
    // chiều đỏ: bộ đếm bỏ cột thang (luật trước vòng này) cộng cả 749 đơn vị thang cũ
    const boThang = (rows) => demNs1(rows.map((r) => ({ ...r, scale: "thang-0811" })));
    assert.throws(() => assert.deepEqual(boThang([...sau, ...lanCu]), { NS1: 0, NS1b: 0 }, "TB-AC-6 NS1 cộng dòng thang cũ"),
      /TB-AC-6 NS1 cộng dòng thang cũ/);
  });
  test("TB-AC-6 một ảnh chụp: không so, không lỗi", () => {
    assert.deepEqual(oBacGiam([], sau), { nghi: [], roi: [] });
  });
});

// noi-can-vao-thang-bac (DO5 · AC-5, AC-10): «đạt bậc đích» theo khung 08/11, chỉ S03; ngày nối và số không so được.
describe("DO5 đạt bậc đích theo khung 08/11", () => {
  const tin = (property_type, data_level, them = {}) => ({ unit: "tin_le", source: "S03", property_type, data_level, ...them });
  const can = (property_type, data_level, them = {}) => ({ unit: "can", source: "S03", property_type, data_level, ...them });
  const truc = { muc: "truc", status: "gan" };
  const BANG = [
    [can("apartment", "B3"), "can-ho-dung-can", false], [can("apartment", "B4"), "can-ho-dung-can", false], [can("apartment", "B5"), "can-ho-dung-can", true],
    [tin("apartment", "B2", truc), "can-ho-toi-truc", true], [tin("apartment", "B1", truc), "can-ho-toi-truc", false], [tin("apartment", "B0", truc), "can-ho-toi-truc", false],
    [tin("apartment", "B2", { muc: "toa", status: "gan" }), "can-ho-chua-toi-truc", false], [tin("apartment", "B2"), "can-ho-chua-toi-truc", false],
    [tin("apartment", "B2", { muc: "toa", status: "xung_dot" }), "can-ho-chua-toi-truc", false],
    [tin("apartment", "B0", { muc: "can", status: "gan" }), "can-chua-tinh", false], [tin("house", "B2", { muc: "can", status: "gan" }), "can-chua-tinh", false],
    [tin("house", "B2"), "nha-dat-khong-so", true], [tin("land", "B2"), "nha-dat-khong-so", true], [tin("house", "B1"), "nha-dat-khong-so", false],
    [tin("house", "B2", { co_so_nha: true }), "nha-dat-co-so-nha", false], [tin("land", "B2", { co_so_nha: true }), "nha-dat-co-so-nha", false],
    [can("house", "B3"), "nha-dat-co-so-nha", false], [can("house", "B4"), "nha-dat-co-so-nha", true], [can("land", "B5"), "nha-dat-co-so-nha", true],
    [tin("room", "B2"), "loai-khac", false], [tin("commercial", "B2"), "loai-khac", false], [tin("unknown", "B0"), "loai-khac", false], [can("commercial", "B5"), "loai-khac", false],
    [tin("apartment", "B2", { source: "S06", ...truc }), "s06", false], [tin("house", "B2", { source: "S06" }), "s06", false],
    [tin("house", "B2", { source: "S05" }), "s05", false],
  ];
  test("bảng loại nhà × nơi gắn × bậc × số nhà × nguồn", () => {
    for (const [r, loai, dat] of BANG) assert.deepEqual(loaiBacDich(r), { loai, dat }, JSON.stringify(r));
    const d = demBacDich(BANG.map(([r]) => ({ ...r, n: 1 })));
    assert.equal(tongDat(d), BANG.filter(([, , x]) => x).length);
    assert.equal(Object.values(d).reduce((s, x) => s + x.tong, 0), BANG.length);
  });
  test("bảy ngày kể từ ngày nối; ngày thứ tám thì thôi; trước ngày nối thì không", () => {
    assert.deepEqual(["2027-01-08", "2027-01-09", "2027-01-15", "2027-01-16"].map((d) => trongBayNgay("2027-01-09", d)), [false, true, true, false]);
    assert.equal(trongBayNgay(null, "2027-01-09"), false);
  });
  test("hôm trước đếm theo cách khác, hay tệp cũ không ghi cách đếm → không so NS1, NS2; số khác vẫn so", () => {
    const so = { NS1: 5, NS1b: 3, NS2: 1 };
    assert.deepEqual(soHomQua({ so, ngu: {} }), { NS1b: 3 });
    assert.deepEqual(soHomQua({ so, ngu: { cachDem: { NS1: "khung-0811", NS2: "property_offers" } } }), { NS1: 5, NS1b: 3 });
    assert.deepEqual(soHomQua({ so, ngu: { cachDem: { NS1: "khung-0811", NS2: "offer_unit" } } }), so);
    assert.equal(soHomQua(null), null);
  });
  const bacDich = demBacDich([{ ...can("apartment", "B5"), n: 1 }, { ...can("apartment", "B3"), n: 37 }, { ...tin("apartment", "B2", truc), n: 1180 }, { ...tin("unknown", "B0"), n: 4366 },
    { ...tin("house", "B2", { source: "S06" }), n: 23569 }]);
  const md = (noiCan, so, homQua = null) => dungMarkdown({ ngay: "2027-01-10", doLuc: "07:30", mucTieuTrangThai: "da-duyet", homQuaNgay: null, bang: chamBang(so, homQua, MT), goiY: [], lat: null,
    oGiam: { nghi: [], roi: [] }, noiCan, bacDich, canChuaTinh: { tong: 78, chua: 31, thieu: { "thiếu diện tích": 31, "thiếu giá": 0 } } });
  const dongNs1 = (s) => s.split("\n").find((l) => l.startsWith("| NS1 "));
  test("đã nối: từng loại, tin chưa được tính, câu ngày nối chỉ trong bảy ngày; không đích, không chấm đạt", () => {
    assert.deepEqual([MT.chi_so.NS1.dich, MT.chi_so.NS1.han], [null, null]);
    const s = md({ daNoi: true, ngayNoi: "2027-01-09", trongBayNgay: true }, { NS1: 1181, NS1b: 38, NS2: 78 });
    for (const h of ["căn hộ gắn đúng căn (đạt từ B5): 1 trên 38", "căn hộ gắn tới trục (đạt từ B2): 1.180 trên 1.180", "S06 23.569", "loại nhà khung không đặt bậc 4.366",
      "chưa được tính: 31 trên 78 — thiếu diện tích 31", "ngày 09/01/2027: số nhảy vì đổi cách đếm"]) assert.ok(s.includes(h), h);
    assert.match(dongNs1(s), /khung 08\/11.*\| 1\.181 \| — \|.*theo dõi/);
    assert.ok(!md({ daNoi: true, ngayNoi: "2027-01-01", trongBayNgay: false }, { NS1: 1181 }).includes("đổi cách đếm"));
  });
  test("chưa nối: ghi «chưa nối», không in số nào của khung", () => {
    const s = md({ daNoi: false, ngayNoi: null, trongBayNgay: false }, { NS1: null, NS1b: 0, NS2: 78 });
    assert.match(dongNs1(s), /\| chưa nối \|.*\| chưa nối \|$/);
    assert.ok(!/đạt từ B|đổi cách đếm|1\.181/.test(s));
  });
});

describe("goiY và markdown", () => {
  const so = { NS3: 0, P1: 2, H1: 651, H1b: 0, C1: 0.11, Q1: 0, C4: 0 };
  const bang = chamBang(so, null, MT);
  test("bảng mục tiêu đề xuất → gợi ý cho Mạnh; độ tươi, thẻ chờ → cho điều phối", () => {
    const g = goiY(bang, { mucTieuTrangThai: "de-xuat", freshnessBad: ["S01/vn 354h>192h"] });
    assert.ok(g.some((x) => x.cho === "manh" && x.id === "MT"));
    assert.ok(g.some((x) => x.cho === "dieu-phoi" && x.id === "P1" && x.cau.includes("S01/vn")));
    assert.ok(g.some((x) => x.cho === "dieu-phoi" && x.id === "H1"));
    assert.ok(!g.some((x) => x.cho === "manh" && ["P1", "H1", "Q1"].includes(x.id)), "việc vận hành không đẩy lên Mạnh");
  });
  test("đã duyệt thì không còn gợi ý MT", () => {
    assert.ok(!goiY(bang, { mucTieuTrangThai: "da-duyet" }).some((x) => x.id === "MT"));
  });
  test("markdown có đủ phần và nhãn trạng thái mục tiêu", () => {
    const md = dungMarkdown({ ngay: "2026-11-07", doLuc: "07:30", mucTieuTrangThai: "de-xuat", homQuaNgay: null, bang, goiY: goiY(bang, { mucTieuTrangThai: "de-xuat" }), lat: null, oGiam: { nghi: [], roi: [] } });
    for (const h of ["## Lệch đích và tụt", "## Bảng số", "Cho Mạnh:", "Cho phiên điều phối:", "ĐỀ XUẤT, chưa duyệt"]) assert.ok(md.includes(h), h);
  });
  test("định dạng số và ngày", () => {
    assert.equal(fmt(0.00037), "0,00037");
    assert.equal(fmt(34121), "34.121");
    assert.equal(fmtNgay("2026-11-30"), "30/11");
  });
});

describe("bất biến của CLI", () => {
  const src = readFileSync(path.join(HERE, "bao-cao-ngay.mjs"), "utf8");
  test("mọi truy vấn trong giao dịch READ ONLY rồi ROLLBACK; không câu ghi nào", () => {
    assert.match(src, /BEGIN READ ONLY/);
    assert.match(src, /ROLLBACK/);
    assert.doesNotMatch(src, /\b(INSERT|UPDATE|DELETE|TRUNCATE|DROP|ALTER|CREATE)\s/);
  });
  test("SPL: không đọc tên nguồn thật; không gọi model", () => {
    assert.doesNotMatch(src, /real_name|source_ids/);
    assert.doesNotMatch(src, /gateway|anthropic|fetch\(/i);
  });
  test("mọi chỉ số trong muc-tieu.json có tên, nhóm, hướng", () => {
    for (const [id, mt] of Object.entries(MT.chi_so)) {
      assert.ok(mt.ten && mt.nhom && ["tang", "giam"].includes(mt.huong), id);
    }
    assert.ok(["de-xuat", "da-duyet"].includes(MT.trang_thai));
  });
});

/** Phần tử độ tươi không mang đúng mã nguồn `S` + hai chữ số (S01…S99) — báo cáo ngày không được in tên nguồn thật.
 * Hồ sơ thuoc-lech-ma-nguon-va-lich-s05 AC-1: bộ đăng ký nay có S10 trở lên, khuôn cũ `^S0\d` đỏ oan. */
function chiMaNguon(ds) {
  return ds.filter((x) => !/^S\d{2}\//.test(x));
}

/** TL-AC-2 không dựa vào sức khoẻ nguồn (khai-slo-s10-s11 AC-4): đếm mã từ S10 trên TOÀN danh sách độ tươi `fr` (mọi
 * trạng thái), nhãn của mọi hàng ấy phải qua `chiMaNguon`, và mỗi hàng hỏng phải có mặt trong báo cáo (`freshnessBad` hoặc
 * `daBiet`). Bản cũ chỉ đếm trong `freshnessBad`, nên S10, S11 có SLO và còn tươi thì ca đỏ oan dù báo cáo đúng. */
function kiemTuS10(fr, ngu) {
  const tuS10 = fr.filter((r) => /^S[1-9]\d$/.test(r.code));
  const nhan = (r) => `${r.code}/${r.city ?? "-"}`;
  const trongBaoCao = [...(ngu.freshnessBad ?? []), ...(ngu.daBiet ?? [])];
  const loi = [
    ...chiMaNguon(tuS10.map((r) => `${nhan(r)} ${r.status}`)),
    ...tuS10.filter((r) => r.status !== "fresh" && !trongBaoCao.some((x) => x.startsWith(`${nhan(r)} `))).map((r) => `thiếu ${nhan(r)}`),
  ];
  return { hai: tuS10.length, loi };
}

describe("TL-AC-2 kiểm mã từ S10 không dựa vào sức khoẻ (khai-slo-s10-s11 AC-4)", () => {
  const fr = [
    { code: "S01", city: "vn", status: "fresh" },
    { code: "S10", city: "vn", status: "fresh" },
    { code: "S11", city: null, status: "none" },
  ];
  test("S10 tươi, S11 chưa có dữ liệu và có trong báo cáo → qua, đếm 2", () => {
    assert.deepEqual(kiemTuS10(fr, { freshnessBad: ["S11/- ?h>192h"], daBiet: [] }), { hai: 2, loi: [] });
  });
  test("S10, S11 đều tươi → vẫn qua, đếm 2 (bản cũ đếm 0 và đỏ oan)", () => {
    const tuoi = fr.map((r) => ({ ...r, status: "fresh" }));
    assert.deepEqual(kiemTuS10(tuoi, { freshnessBad: [], daBiet: [] }), { hai: 2, loi: [] });
  });
  test("hàng hỏng nằm ở ô đã biết cũng tính là có mặt", () => {
    assert.deepEqual(kiemTuS10(fr, { freshnessBad: [], daBiet: ["S11/- ?h>192h — đang thử (tới 2026-11-20)"] }).loi, []);
  });
  test("chiều đỏ: S11 hỏng mà báo cáo không có → gọi tên S11/-", () => {
    assert.deepEqual(kiemTuS10(fr, { freshnessBad: [], daBiet: [] }).loi, ["thiếu S11/-"]);
  });
});

describe("TL-AC-1 hàm kiểm mã nguồn hai chiều", () => {
  test("S01, S10, S11 qua; tên lạ, chữ thường, một chữ số bị gọi tên", () => {
    assert.deepEqual(chiMaNguon(["S01/vn 461h>48h", "S10/- ?h>null", "S11/- ?h>null"]), []);
    const hong = ["chotot/vn 3h>2h", "s10/- ?h>null", "S1/- ?h>null"];
    assert.deepEqual(chiMaNguon(["S01/vn 1h>2h", ...hong]), hong);
  });
});

describe("gom() trên DB local (chỉ đọc)", async () => {
  const require = createRequire(new URL("../app/package.json", import.meta.url));
  const pg = require("pg");
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL ?? "postgres://oneinvest:oneinvest@localhost:5433/oneinvest" });
  let ok = true;
  try {
    await client.connect();
  } catch {
    ok = false;
  }
  test("ra đủ số chính, không để giao dịch mở", { skip: !ok && "không kết nối được DB local" }, async () => {
    const { gom } = await import("./bao-cao-ngay.mjs");
    // NK1: bản chép DB thử chưa áp 122 thì áp; DB khác mà thiếu cột thì ném lỗi (phép không sau khi máy thu áp).
    try {
      // Trong try: DB thiếu cột mà không phải DB thử thì hàm ném — finally vẫn đóng client, lượt test không treo.
      await (await import("./lib/so-nguon-122.mjs")).ap122NeuThieu(client);
      const kq = await gom(client);
      for (const id of ["NS1", "F3", "F5", "P1", "P2a", "H1", "Q1"]) assert.ok(id in kq.so, id);
      const [{ s }] = (await client.query("SELECT current_setting('transaction_read_only') s")).rows;
      assert.equal(s, "off", "gom() phải ROLLBACK, không để lại giao dịch chỉ đọc đang mở");
      assert.deepEqual(chiMaNguon(kq.ngu.freshnessBad), [], "độ tươi chỉ mang mã nguồn Sxx");
      // TL-AC-2: nguồn S10 trở lên trong bộ đăng ký phải đi qua đúng hàm kiểm (không chỉ S0x). Đếm trên toàn danh sách
      // độ tươi, mọi trạng thái — không dựa vào việc nguồn đang hỏng (khai-slo-s10-s11 AC-4).
      const [{ n: dangKy }] = (await client.query(
        "SELECT count(*)::int n FROM source_registry WHERE status = 'active' AND code ~ '^S[1-9][0-9]$'")).rows;
      const { readFreshness } = await import("./lib/freshness.mjs");
      const { hai, loi } = kiemTuS10(await readFreshness(client), kq.ngu);
      console.log(`TL-AC-2 độ tươi mã từ S10: ${hai} (bộ đăng ký active có ${dangKy})`);
      if (dangKy > 0) assert.ok(hai > 0, "độ tươi không có mã nào từ S10 dù bộ đăng ký có");
      assert.deepEqual(loi, [], "mã từ S10 trong độ tươi: nhãn phải là mã Sxx, hàng hỏng phải có trong báo cáo");
      // Chiều đỏ trên chính danh sách thật: thêm một tên nguồn lạ thì hàm gọi đúng tên ấy.
      assert.deepEqual(chiMaNguon([...kq.ngu.freshnessBad, "chotot/x"]), ["chotot/x"], "độ tươi chỉ mang mã nguồn Sxx");
    } finally {
      await client.end();
    }
  });
});

test("Q1 không đếm kho-luot-thu (thẻ nguồn kho ở /ops/collections); kiểm khác vẫn đếm, dòng không đỏ không đếm", async () => {
  const { dongDoQ1 } = await import("./lib/bao-cao-ngay.mjs");
  const rows = [
    { check_name: "kho-luot-thu", entity: "S10", status: "fail" },
    { check_name: "do3-thay-doi", entity: "x", status: "fail" },
    { check_name: "freshness", entity: "S01/vn", status: "pass" },
  ];
  assert.deepEqual(dongDoQ1(rows), [{ nhan: "do3-thay-doi:x" }]);
  // Báo cáo thật phải đi qua đúng hàm này: câu đọc dq của gom() không được tự lọc dòng đỏ ở chỗ khác.
  const ma = readFileSync(new URL("./bao-cao-ngay.mjs", import.meta.url), "utf8");
  assert.match(ma, /tachDaBiet\(dongDoQ1\(dq\), "Q1"/);
});

describe("ô đã biết và ngày thu trọn (07/11, liên lạc soát báo cáo ngày đầu)", async () => {
  const { tachDaBiet } = await import("./lib/bao-cao-ngay.mjs");
  const { ngayTron } = await import("./bao-cao-ngay.mjs");
  const cfg = [{ id: "P1", o: "S01/vn", ly_do: "đang thử", den: "2026-11-14" }];
  test("ô đã biết còn hạn không tính đỏ; hết hạn thì tính lại; khác chỉ số thì không áp", () => {
    const it = [{ nhan: "S01/vn" }, { nhan: "S06/hcmc" }];
    assert.deepEqual(tachDaBiet(it, "P1", cfg, "2026-11-07").tinh.map((x) => x.nhan), ["S06/hcmc"]);
    assert.equal(tachDaBiet(it, "P1", cfg, "2026-11-15").tinh.length, 2);
    assert.equal(tachDaBiet(it, "Q1", cfg, "2026-11-07").tinh.length, 2);
  });
  test("ngày d trọn khi lần thu cuối đã qua 00:00 giờ VN ngày d+1", () => {
    assert.equal(ngayTron("2026-11-06"), Date.parse("2026-11-06T17:00:00Z"));
    assert.ok(Date.parse("2026-11-06T07:05:00Z") < ngayTron("2026-11-06"), "thu 14:05 VN cùng ngày → chưa trọn");
  });
});
