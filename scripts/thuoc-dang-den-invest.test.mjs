// TT1 thuoc-dang-den-invest-theo-nguon — phần thuần: bộ đọc nhật ký sync (E2), ma trận phán (E4), lỗi CLI (E8).
// Không chạm DB. Ca DB (E1, E3, E5–E7) ở thuoc-dang-den-invest.db.test.mjs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  NGUON,
  PHAN,
  THUOC,
  cauDo,
  chonLuotHien,
  docHangSoVisible,
  docLuotRieng,
  docLuotSync,
  docTepRieng,
  dungBang,
  inBang,
  inLamGiau,
  maRunSangGio,
  maThoat,
  phan,
  tepNhatKyDay,
} from "./thuoc-dang-den-invest.mjs";
import { NHAT_KY_DAY } from "../pipeline/lan-nhanh-s03.mjs";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = path.join(DIR, "thuoc-dang-den-invest.mjs");
// Đoạn cắt nguyên văn từ pipeline/logs/cloud-sync.log của máy thu (30/11): 45 dòng đầu (đời cũ, dòng rác) + dòng lượt
// của ~64 lượt cuối, kèm SYNC FAIL thật. Không soạn tay.
const LOG_TRICH = path.join(DIR, "fixtures/thuoc-dang-den/cloud-sync-trich.txt");
const PHUT = 60_000;

// ---------- E2: bộ đọc nhật ký sync ----------

/** Phép kiểm của E2, nhận một bộ đọc; trả tên các ca đỏ. Dùng chung cho bộ đọc thật và bản đột biến (chiều đỏ). */
function kiemBoDoc(doc, text) {
  const loi = [];
  const dong = text.split("\n");
  const soXongCoGio = dong.filter((d) => /^sync xong 20\d\d-/.test(d)).length;
  const gioFail = dong
    .filter((d) => d.startsWith("SYNC FAIL"))
    .map((d) => /(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z)/.exec(d)?.[1])
    .filter(Boolean);
  const luot = doc(text);
  if (luot.length !== soXongCoGio) loi.push(`số lượt ${luot.length} ≠ ${soXongCoGio} dòng sync xong có giờ`);
  const xongIso = new Set(luot.map((l) => l.xong.toISOString()));
  if (gioFail.some((g) => xongIso.has(g))) loi.push("SYNC FAIL không được tính");
  for (const l of luot) {
    const d = l.xong - l.bat_dau;
    if (!(d >= 0 && d <= 60 * PHUT)) {
      loi.push("mã run là UTC");
      break;
    }
  }
  for (let i = 1; i < luot.length; i++) {
    if (luot[i].bat_dau < luot[i - 1].bat_dau) {
      loi.push("lượt không theo giờ bắt đầu");
      break;
    }
  }
  return loi;
}

test("E2 bộ đọc lấy đúng các lượt từ đoạn log thật đã ghim", () => {
  const text = readFileSync(LOG_TRICH, "utf8");
  const dong = text.split("\n");
  assert.ok(dong.filter((d) => /^sync xong 20/.test(d)).length >= 50, "đoạn log phải có ≥ 50 lượt");
  assert.ok(dong.some((d) => d.startsWith("SYNC FAIL")), "đoạn log phải có SYNC FAIL thật");
  assert.ok(dong.some((d) => d.startsWith("sync xong:")), "đoạn log phải có dòng «sync xong:» đời cũ");
  assert.ok(dong.some((d) => d.trim() && !/^(sync|SYNC|kiem-sau|cửa sổ)/.test(d)), "đoạn log phải có dòng rác");
  assert.deepEqual(kiemBoDoc(docLuotSync, text), []);
  const luot = docLuotSync(text);
  console.log(`E2: ${luot.length} lượt; đầu ${luot[0].bat_dau.toISOString()}, cuối ${luot.at(-1).xong.toISOString()}`);
});

test("E2 mã run đọc là UTC, ngày ảo bị bỏ", () => {
  assert.equal(maRunSangGio("20261130021534").toISOString(), "2026-11-30T02:15:34.000Z");
  assert.equal(maRunSangGio("20261131000000"), null);
  assert.equal(maRunSangGio("2026113002153"), null);
  // dòng đời cũ, SYNC FAIL, dòng rác: không lượt nào
  const rac = [
    "sync xong: 240502 dòng, 17 bảng; leak gate PASS",
    "SYNC FAIL [swap] 2026-11-29T08:05:19.935Z: mgmt 524: <!DOCTYPE html>",
    "  WARN swap chậm: 99.8 s (ngưỡng 75 s)",
    "kiem-sau: lượt xong sau mốc: sync xong 2026-11-29T20:27:36.946Z (run 20261129201007-c87308): 1 dòng",
    "",
  ].join("\n");
  assert.deepEqual(docLuotSync(rac), []);
});

test("E2 chọn lượt hiện = lượt đầu có giờ bắt đầu ≥ mốc đủ trường, kể cả ca bằng giây", () => {
  const luot = docLuotSync(
    [
      "sync xong 2026-11-30T02:34:41.499Z (run 20261130021534-31d722): 1 dòng",
      "sync xong 2026-11-30T03:11:26.770Z (run 20261130025326-5d33f3): 1 dòng",
    ].join("\n"),
  );
  assert.equal(chonLuotHien(luot, "2026-11-30T02:15:34.000Z").xong.toISOString(), "2026-11-30T02:34:41.499Z");
  assert.equal(chonLuotHien(luot, "2026-11-30T02:15:34.001Z").xong.toISOString(), "2026-11-30T03:11:26.770Z");
  assert.equal(chonLuotHien(luot, "2026-11-30T02:00:00Z").xong.toISOString(), "2026-11-30T02:34:41.499Z");
  assert.equal(chonLuotHien(luot, "2026-11-30T02:53:26.001Z"), null, "sau lượt cuối → chờ sync");
  assert.equal(chonLuotHien(luot, null), null, "thiếu mốc → không có lượt");
});

test("E2 chiều đỏ: bộ đọc nhận SYNC FAIL hoặc đọc mã run theo giờ VN thì phép kiểm đỏ đúng tên", () => {
  const text = readFileSync(LOG_TRICH, "utf8");
  const nhanFail = (t) => [
    ...docLuotSync(t),
    ...t
      .split("\n")
      .filter((d) => d.startsWith("SYNC FAIL"))
      .map((d) => {
        const g = new Date(/(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d+Z)/.exec(d)[1]);
        return { bat_dau: new Date(g - 10 * PHUT), xong: g };
      }),
  ];
  assert.ok(kiemBoDoc(nhanFail, text).includes("SYNC FAIL không được tính"));
  const theoGioVN = (t) => docLuotSync(t).map((l) => ({ ...l, bat_dau: new Date(l.bat_dau - 7 * 60 * PHUT) }));
  assert.ok(kiemBoDoc(theoGioVN, text).includes("mã run là UTC"));
});

// ---------- E4: ma trận phán ----------

const HOM_NAY = "2026-11-30";
const NGAY_TRON = "2026-11-29";

/** 24 ca viết trước: 2 nguồn × {p50 đạt/vượt} × {p90 đạt/vượt} × {trọn ngày, hôm nay, rỗng}. */
function maTran() {
  const ca = [];
  for (const nguon of NGUON) {
    const th = THUOC[nguon];
    for (const p50Vuot of [false, true]) {
      for (const p90Vuot of [false, true]) {
        // «đạt» lấy đúng biên: bằng thước là xanh
        const p50 = p50Vuot ? th.p50 + 0.1 : th.p50;
        const p90 = p90Vuot ? th.p90 + 0.1 : th.p90;
        const vuot = p50Vuot || p90Vuot;
        ca.push({ ten: `${nguon} p50${p50Vuot ? "↑" : "="} p90${p90Vuot ? "↑" : "="} trọn`, o: { nguon, n: 10, p50, p90 }, homNay: false, mong: vuot ? PHAN.do : PHAN.xanh });
        ca.push({ ten: `${nguon} p50${p50Vuot ? "↑" : "="} p90${p90Vuot ? "↑" : "="} hôm nay`, o: { nguon, n: 10, p50, p90 }, homNay: true, mong: PHAN.doNgay });
        ca.push({ ten: `${nguon} p50${p50Vuot ? "↑" : "="} p90${p90Vuot ? "↑" : "="} rỗng`, o: { nguon, n: 0, p50: null, p90: null }, homNay: false, mong: PHAN.khongSo });
      }
    }
  }
  return ca;
}

/** Phép kiểm của E4 trên một cặp (phán, mã thoát); trả tên ca đỏ. */
function kiemPhan(phanFn, maThoatFn) {
  const loi = [];
  for (const c of maTran()) {
    const got = phanFn(c.o, c.homNay);
    if (got !== c.mong) loi.push(`${c.ten}: ${got} ≠ ${c.mong}`);
    const ma = maThoatFn([{ phan: got }]);
    const mongMa = c.mong === PHAN.do || c.mong === PHAN.khongSo ? 1 : 0;
    if (ma !== mongMa) loi.push(c.homNay ? "dở ngày không tính" : `${c.ten}: thoát ${ma} ≠ ${mongMa}`);
  }
  return [...new Set(loi)];
}

test("E4 ma trận phán 24 ca, biên bằng thước là xanh", () => {
  assert.equal(maTran().length, 24);
  assert.deepEqual(kiemPhan(phan, maThoat), []);
});

test("E4 mã thoát gộp: một ô đỏ hoặc không có số → 1; chỉ dở ngày → 0", () => {
  const bang = dungBang(
    [
      { nguon: "S03", ngay: NGAY_TRON, n: 3, p50: 10, p90: 30, p50_san_sang: 5, cho_sync: 0, thieu_moc: 0, chua_hien: 0 },
      { nguon: "S06", ngay: NGAY_TRON, n: 3, p50: 20, p90: 100, p50_san_sang: 5, cho_sync: 0, thieu_moc: 0, chua_hien: 0 },
      { nguon: "S03", ngay: HOM_NAY, n: 3, p50: 999, p90: 999, p50_san_sang: 5, cho_sync: 1, thieu_moc: 1, chua_hien: 0 },
    ],
    [NGAY_TRON, HOM_NAY],
    HOM_NAY,
  );
  assert.deepEqual(
    bang.map((d) => `${d.nguon} ${d.ngay} ${d.phan}`),
    [`S03 ${NGAY_TRON} xanh`, `S03 ${HOM_NAY} dở ngày`, `S06 ${NGAY_TRON} xanh`, `S06 ${HOM_NAY} dở ngày`],
  );
  assert.equal(maThoat(bang), 0, "hôm nay vượt thước không tính");
  const thieu = dungBang([{ nguon: "S03", ngay: NGAY_TRON, n: 3, p50: 10, p90: 30 }], [NGAY_TRON], HOM_NAY);
  assert.equal(thieu.find((d) => d.nguon === "S06").phan, PHAN.khongSo, "nguồn vắng cả ngày → không có số");
  assert.equal(maThoat(thieu), 1);
});

test("E4 chiều đỏ: ô hôm nay vượt thước mà mã thoát ra 1 thì phép kiểm đỏ «dở ngày không tính»", () => {
  const phanSai = (o, laHomNay) => phan(o, false) === PHAN.do && laHomNay ? PHAN.do : phan(o, laHomNay);
  assert.ok(kiemPhan(phanSai, maThoat).some((l) => l.includes("dở ngày không tính") || l.includes("hôm nay")));
  const thoatSai = (dong) => (dong.some((d) => d.phan !== PHAN.xanh) ? 1 : 0);
  assert.ok(kiemPhan(phan, thoatSai).includes("dở ngày không tính"));
});

// ---------- E8: không đo được → thoát 2 ----------

const tam = mkdtempSync(path.join(tmpdir(), "tt1-e8-"));
const logChiFail = path.join(tam, "chi-fail.log");
writeFileSync(
  logChiFail,
  readFileSync(LOG_TRICH, "utf8")
    .split("\n")
    .filter((d) => d.startsWith("SYNC FAIL") || d.startsWith("sync xong:"))
    .join("\n"),
);
const logRong = path.join(tam, "rong.log");
writeFileSync(logRong, "");

function chay(args, env) {
  const r = spawnSync(process.execPath, [SCRIPT, ...args], {
    encoding: "utf8",
    timeout: 60_000,
    env: { PATH: process.env.PATH, HOME: process.env.HOME, DATABASE_URL: "postgres://127.0.0.1:9/z", CLOUD_SYNC_LOG: LOG_TRICH, ...env },
  });
  return { ma: r.status, out: r.stdout, err: r.stderr };
}

/** Phép kiểm của E8 trên một kết quả chạy; trả tên ca đỏ. */
function kiemThoat2(ten, kq) {
  const loi = [];
  if (kq.ma !== 2) loi.push(`${ten}: thoát ${kq.ma} ≠ 2`);
  if (kq.out !== "") loi.push(`${ten}: stdout không rỗng`);
  const dong = kq.err.split("\n").filter(Boolean);
  if (dong.length !== 1) loi.push(`${ten}: stderr ${dong.length} dòng ≠ 1`);
  return loi;
}

const CA_E8 = [
  ["DB cổng chết", [], {}],
  ["nhật ký sync vắng", [], { CLOUD_SYNC_LOG: path.join(tam, "khong-co.log") }],
  ["log chỉ có SYNC FAIL", [], { CLOUD_SYNC_LOG: logChiFail }],
  ["log rỗng", [], { CLOUD_SYNC_LOG: logRong }],
  ["cờ lạ", ["--bay"], {}],
  ["--ngay sai dạng", ["--ngay", "30/11/2026"], {}],
  ["--so-ngay không phải số", ["--so-ngay", "ba"], {}],
  ["--ngay cùng --so-ngay", ["--ngay", "2026-11-26", "--so-ngay", "3"], {}],
];

for (const [ten, args, env] of CA_E8) {
  test(`E8 ${ten} → thoát 2, một dòng lý do, stdout rỗng`, () => {
    const kq = chay(args, env);
    assert.deepEqual(kiemThoat2(ten, kq), [], kq.err);
    console.log(`E8 ${ten}: ${kq.err.trim()}`);
  });
}

test("E8 --json không cứu được lỗi: vẫn thoát 2", () => {
  assert.deepEqual(kiemThoat2("DB cổng chết --json", chay(["--json"], {})), []);
});

test("E8 chiều đỏ: log rỗng mà thoát 0 thì phép kiểm đỏ", () => {
  assert.ok(kiemThoat2("log rỗng", { ma: 0, out: "", err: "" }).length > 0);
  assert.ok(kiemThoat2("log rỗng", { ma: 0, out: "Thước …\n", err: "" }).some((l) => l.includes("thoát 0")));
});

test("HT10-AC-8 bộ đọc TT1 đọc dòng «sync xong … ; kieu tang-dan|tron» trộn với dòng cũ; SYNC FAIL [tran] không tính (kèm chiều đỏ)", async () => {
  const { dongXong } = await import("../pipeline/sync-cloud.mjs");
  const moi = (kieu, bd, xong) =>
    dongXong({ runId: `${bd.replace(/\D/g, "").slice(0, 14)}-0a1b2c`, total: 5, counts: { sale_offers: 5 }, timings: { read: 1 }, kieu }, new Date(bd), new Date(xong));
  const text = [
    readFileSync(LOG_TRICH, "utf8"),
    moi("tron", "2026-12-03T03:00:00Z", "2026-12-03T03:06:40Z"),
    "SYNC FAIL [tran] 2026-12-03T03:08:00.000Z: quá trần 100 s (lượt tang-dan) ở pha read: 101.0 s",
    moi("tang-dan", "2026-12-03T03:08:10Z", "2026-12-03T03:09:10Z"),
    moi("tang-dan", "2026-12-03T03:10:10Z", "2026-12-03T03:11:05Z"),
  ].join("\n");
  assert.deepEqual(kiemBoDoc(docLuotSync, text), []);
  const luot = docLuotSync(text);
  assert.equal(luot.at(-1).xong.toISOString(), "2026-12-03T03:11:05.000Z");
  // Chiều đỏ: dòng mới bỏ «(run …)» ở phần đầu → bộ đọc TT1 không thấy lượt, phép kiểm đỏ.
  const hong = text.replace(/ \(run (2026120303\d{4})-0a1b2c\)/g, "");
  assert.notDeepEqual(kiemBoDoc(docLuotSync, hong), []);
});

test("HT85-AC-9 ba dòng mới của lượt đồng bộ (đổi kiểu, cloud khác sổ, hỏng ở pha) không thành lượt trong bộ đọc TT1; chiều đỏ: dòng mở bằng «sync xong» thì lệch", () => {
  const goc = readFileSync(path.join(DIR, "fixtures/dong-bo-tang-dan/cloud-sync-0512.txt"), "utf8").split("\n");
  const chen = (dong) => goc.flatMap((d) => (d.startsWith("  kiểu lượt:") ? [d, ...dong] : [d])).join("\n");
  const n = docLuotSync(goc.join("\n")).length;
  assert.ok(n >= 8, `đoạn thật phải có lượt xong, đang ${n}`);
  assert.equal(docLuotSync(chen(["  đổi kiểu: tron (đổi 200001 dòng, quá 200000); trần 1500 s", "  kiểu lượt: tron (cloud khác sổ: sale_offers 7 so 6); trần 1500 s",
    "  kiểu lượt: tron (lượt trước hỏng ở pha gate); trần 1500 s"])).length, n);
  const xong = goc.find((d) => d.startsWith("sync xong"));
  assert.notEqual(docLuotSync(chen([xong.replace(/: .*/, ": đổi quá nhiều")])).length, n, "đối chứng: bộ đọc không phân biệt được dòng mở bằng «sync xong»");
});

// ---------- PL22: lượt đẩy riêng ----------

const DONG_DAY = (o) => JSON.stringify({ run: "20261226030000-0a1b2c", bat_dau: "2026-12-26T03:00:00.500Z", xong: "2026-12-26T03:00:09.100Z", gui: ["offer_a"], rut: [], ...o });

test("PL22 thước: S03 p50 ≤ 10, p90 ≤ 30; S06 giữ 30 và 120", () => {
  assert.deepEqual(THUOC, { S03: { p50: 10, p90: 30 }, S06: { p50: 30, p90: 120 } });
});

test("PL22 nhật ký đẩy riêng: lấy dòng đủ giờ có tin gửi, xếp theo giờ bắt đầu; dòng hỏng, dòng cụt, dòng chỉ rút bị bỏ", () => {
  const bao = [];
  const luot = docLuotRieng(["", DONG_DAY({ bat_dau: "2026-12-26T03:05:00Z", gui: ["offer_b", "offer_c"] }), DONG_DAY({}), DONG_DAY({}).slice(0, 60), DONG_DAY({ xong: "x" }), DONG_DAY({ bat_dau: null }),
    DONG_DAY({ gui: [], rut: ["offer_a"] }), DONG_DAY({ gui: "offer_a" }), "null", "3"].join("\n"), (x) => bao.push(x));
  assert.equal(bao.length, 1);
  assert.match(bao[0], /bỏ 6 dòng không đọc được/, "dòng trống và dòng chỉ rút không tính là hỏng");
  assert.deepEqual(luot.map((l) => [l.bat_dau.toISOString(), l.gui]), [["2026-12-26T03:00:00.500Z", ["offer_a"]], ["2026-12-26T03:05:00.000Z", ["offer_b", "offer_c"]]]);
});

test("PL22 nhật ký đẩy riêng nằm cạnh nhật ký sync, biến của bộ đẩy thắng, vắng tệp là chưa có lượt nào", () => {
  assert.equal(tepNhatKyDay("/x/logs/cloud-sync.log", {}), "/x/logs/day-rieng.jsonl");
  assert.equal(tepNhatKyDay("/x/logs/cloud-sync.log", { S03_NHAT_KY_DAY: "/y/z.jsonl" }), "/y/z.jsonl");
  assert.deepEqual(docTepRieng(path.join(tam, "khong-co.jsonl")), []);
  // Đường mặc định của bộ đẩy phải đúng là tệp thước đọc khi nhật ký sync ở chỗ mặc định của cùng cây.
  assert.equal(NHAT_KY_DAY, tepNhatKyDay(path.join(DIR, "../pipeline/logs/cloud-sync.log"), {}), "bộ đẩy ghi tệp khác tệp lệnh đọc");
  const bo = readFileSync(path.join(DIR, "../pipeline/lan-nhanh-s03.mjs"), "utf8");
  assert.match(bo, /process\.env\.S03_NHAT_KY_DAY/);
});

test("PL22 tham số câu đo: $12 chỉ có khi câu đọc nó, chỉ giữ lượt trong cửa sổ", () => {
  const rieng = docLuotRieng([DONG_DAY({}), DONG_DAY({ bat_dau: "2026-12-01T00:00:00Z" })].join("\n"));
  const vao = { ngays: ["2026-12-26"], luot: [], rieng, hangSo: docHangSoVisible() };
  const { sql, params } = cauDo(vao);
  assert.ok(sql.includes("$12"));
  assert.deepEqual([params.length, JSON.parse(params[11])], [12, [["2026-12-26T03:00:00.500Z", "2026-12-26T03:00:09.100Z", ["offer_a"]]]]);
  assert.equal(cauDo({ ...vao, sql: "SELECT $11" }).params.length, 11);
  assert.equal(cauDo({ ...vao, rieng: undefined }).params[11], "[]");
});

test("PL22 cột kẹt: S03 in số, S06 để trống; phần làm giàu in riêng, không số thì gạch", () => {
  const bang = dungBang([{ nguon: "S03", ngay: NGAY_TRON, n: 3, p50: 5, p90: 9, ket_30: 2 }, { nguon: "S06", ngay: NGAY_TRON, n: 3, p50: 5, p90: 9, ket_30: null }], [NGAY_TRON], HOM_NAY);
  assert.deepEqual(bang.map((d) => [d.nguon, d.ket_30, d.phan]), [["S03", 2, PHAN.xanh], ["S06", null, PHAN.xanh]]);
  const chu = inBang(bang).split("\n");
  assert.match(chu[1], /chưa hiện +kẹt quá 30′ +phán$/);
  assert.match(chu[2], / 2 +xanh$/);
  assert.match(chu[3], / — +xanh$/);
  assert.equal(inLamGiau([{ ngay: NGAY_TRON, n: 4, dau_cuoi: { p50: 12.4, p90: "> 90′ (chưa tới)" } }, { ngay: HOM_NAY, n: 0, dau_cuoi: { p50: null, p90: null } }]),
    `Làm giàu S03, báo riêng (vào máy → đã làm giàu có trên API, theo thước vòng phút):\n  ${NGAY_TRON}  n=4  p50 12′  p90 > 90′ (chưa tới)\n  ${HOM_NAY}  n=0  p50 —  p90 —`);
});
