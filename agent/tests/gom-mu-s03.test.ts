// gom-mu-s03.test.ts — GT4 kiem-dinh-gop-trung: ca thuần (không DB, không model thật) của thước gom tuần.
// Hồ sơ _acceptance/kiem-dinh-gop-trung/ (E1–E5). Ca DB ở gom-mu-s03-db.itest.ts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { cheSdt, demNhan, khungTuan, type Nhan, tiLeNen, tuanIso, wilson } from "../src/enrich/gom-mu-s03/thuan.js";

const BAM = JSON.parse(readFileSync(join(import.meta.dirname, "fixtures/gt4-nhan-nen-bam.json"), "utf8"));
const SDT = /(?:\+?84|0)[\s.\-]?\d(?:[\s.\-]?\d){7,9}/;
const pct = (x: number) => Math.round(x * 100);

/** Bảng nhãn giả dựng từ chính số đếm của tệp băm (không chép chữ nhãn). */
const tuDem = (dem: Record<string, number>): Nhan[] => Object.entries(dem).flatMap(([k, n]) => Array<Nhan>(n).fill(k as Nhan));

describe("thuan — wilson, đếm nhãn, che SĐT, tuần ISO", () => {
  test("wilson TS khớp bản pipeline/lib/do-hang-ngay.mjs trên ma trận viết trước", async () => {
    const goc = (await import("../../pipeline/lib/do-hang-ngay.mjs")) as { wilson: (k: number, n: number) => { thap: number; cao: number } | null };
    const ma: [number, number][] = [[0, 0], [0, 5], [5, 5], [20, 80], [6, 40], [1, 200]];
    assert.equal(ma.length, 6);
    for (const [k, n] of ma) {
      const a = wilson(k, n), b = goc.wilson(k, n);
      if (b === null) { assert.equal(a, null, `wilson(${k},${n}) phải null như bản pipeline`); continue; }
      assert.ok(a, `wilson(${k},${n}) null`);
      assert.ok(Math.abs(a.thap - b.thap) < 1e-12 && Math.abs(a.cao - b.cao) < 1e-12, `wilson(${k},${n}) lệch bản pipeline`);
    }
  });

  test("tiLeNen trên bảng giả dựng từ số đếm của tệp băm ra đúng số audit", () => {
    const gop = tuDem(BAM.tep["nhan-gop-80.csv"].dem), tach = tuDem(BAM.tep["nhan-tach-40.csv"].dem);
    const r = tiLeNen(gop, tach);
    const kv = BAM.ky_vong;
    for (const [o, x, y] of [["gop-nham", r.gopNham, kv.gop_nham], ["tach-nham", r.tachNham, kv.tach_nham]] as const) {
      assert.deepEqual([x.k, x.n, pct(x.k / x.n), pct(x.thap), pct(x.cao)], [y.k, y.n, y.phan_tram, y.thap, y.cao], `ô ${o} lệch số audit`);
    }
  });

  test("chiều đỏ cùng bảng: đổi một nhãn khac → cung thì ô gop-nham lệch", () => {
    const gop = tuDem(BAM.tep["nhan-gop-80.csv"].dem);
    gop[gop.indexOf("khac")] = "cung";
    const r = tiLeNen(gop, tuDem(BAM.tep["nhan-tach-40.csv"].dem));
    assert.notEqual(r.gopNham.k, BAM.ky_vong.gop_nham.k, "gop-nham: đổi nhãn mà số không lệch — hàm đếm không đọc nhãn");
    assert.equal(r.gopNham.k, 19);
  });

  test("demNhan đếm đủ mọi nhãn", () => {
    assert.deepEqual(demNhan(["cung", "khac", "khac", "ro"]), { cung: 1, khac: 2, ro: 1, tim: 0, "khong-biet": 0, "khong-phai-tin": 0 });
  });

  test("cheSdt che mọi dạng SĐT và URL, giữ chữ khác", () => {
    const ma = ["gọi 0912345678 nhé", "lh 0912 345 678", "zalo +84 912.345.678", "xem https://vd.example/x?y=1 ạ", "2pn 64m² 12tr"];
    assert.equal(ma.length, 5);
    for (const s of ma.slice(0, 4)) {
      const c = cheSdt(s);
      assert.ok(!SDT.test(c), `còn SĐT sau che: ${c}`);
      assert.ok(!/https?:\/\//.test(c), `còn URL sau che: ${c}`);
    }
    assert.equal(cheSdt(ma[4]), ma[4]);
    assert.match(cheSdt(ma[0]), /\[SĐT\]/);
    assert.match(cheSdt(ma[3]), /\[URL\]/);
  });

  test("tuanIso theo giờ VN và khungTuan bao đúng bảy ngày", () => {
    assert.equal(tuanIso(new Date("2026-12-01T17:30:00Z")), "2026-W49"); // 00:30 thứ Tư 02/12 VN
    assert.equal(tuanIso(new Date("2026-11-29T16:59:00Z")), "2026-W48"); // 23:59 CN 29/11 VN
    assert.equal(tuanIso(new Date("2026-11-29T17:00:00Z")), "2026-W49"); // 00:00 thứ Hai 30/11 VN
    const k = khungTuan("2026-W49");
    assert.equal(k.tu.toISOString(), "2026-11-29T17:00:00.000Z"); // 00:00 thứ Hai 30/11 VN
    assert.equal(k.den.getTime() - k.tu.getTime(), 7 * 86400e3);
    assert.equal(tuanIso(k.tu), "2026-W49");
    assert.equal(tuanIso(new Date(k.den.getTime() - 1)), "2026-W49");
    assert.equal(tuanIso(k.den), "2026-W50");
  });
});

describe("nen — thước nền đọc nhãn ở kho riêng (AC-1, E1b)", async () => {
  const { mkdtempSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { createHash } = await import("node:crypto");
  const { kiemNen, thuMucNhanRieng } = await import("../src/enrich/gom-mu-s03/nen.js");

  /** Thư mục tạm có hai CSV giả dựng từ số đếm + tệp băm tạm tính lại (không dùng nhãn thật). */
  function dung(sua?: (gop: string[]) => void) {
    const dir = mkdtempSync(join(tmpdir(), "gt4-nen-"));
    const csv = (dem: Record<string, number>, cot: string[], viet: (x: string, i: number) => string) => {
      const ds = tuDem(dem) as string[];
      return { ds, chu: [cot.join(","), ...ds.map(viet)].join("\n") + "\n" };
    };
    const g = csv(BAM.tep["nhan-gop-80.csv"].dem, ["stt", "tang", "nhan", "ly_do"], (x, i) => `${i},2-3,${x},ly do ${i}, có phẩy`);
    if (sua) { sua(g.ds); g.chu = ["stt,tang,nhan,ly_do", ...g.ds.map((x, i) => `${i},2-3,${x},ly do ${i}`)].join("\n") + "\n"; }
    const t = csv(BAM.tep["nhan-tach-40.csv"].dem, ["stt", "tang", "nhan", "ly_do"], (x, i) => `${i},gia,${x},lý do`);
    writeFileSync(join(dir, "nhan-gop-80.csv"), g.chu);
    writeFileSync(join(dir, "nhan-tach-40.csv"), t.chu);
    const sha = (s: string) => createHash("sha256").update(s).digest("hex");
    const bam = structuredClone(BAM);
    bam.tep["nhan-gop-80.csv"].sha256 = sha(sua ? ["stt,tang,nhan,ly_do", ...tuDem(BAM.tep["nhan-gop-80.csv"].dem).map((x, i) => `${i},2-3,${x},ly do ${i}`)].join("\n") + "\n" : g.chu);
    bam.tep["nhan-tach-40.csv"].sha256 = sha(t.chu);
    if (sua) bam.tep["nhan-gop-80.csv"].sha256 = sha(g.chu); // băm lại tệp băm tạm theo tệp đã đổi nhãn
    return { dir, bam };
  }

  test("khớp băm và số đếm → mã 0, in số audit", () => {
    const { dir, bam } = dung();
    const r = kiemNen(dir, bam);
    assert.equal(r.ma, 0, r.dong.join("\n"));
    assert.equal(r.dong[0], "gop-nham 20/80 25% [17–35] · tach-nham 6/40 15% [7–29]");
  });

  test("thiếu tệp riêng → mã 2 BLOCKED có lý do", () => {
    const r = kiemNen(mkdtempSync(join(tmpdir(), "gt4-rong-")), BAM);
    assert.equal(r.ma, 2);
    assert.match(r.dong[0], /^BLOCKED thiếu nhãn riêng .*nhan-gop-80\.csv$/);
  });

  test("chiều đỏ: sửa một byte → BAM LECH gọi tên tệp", () => {
    const { dir, bam } = dung();
    const p = join(dir, "nhan-gop-80.csv");
    writeFileSync(p, readFileSync(p, "utf8").replace("ly do 3", "ly do X"));
    const r = kiemNen(dir, bam);
    assert.equal(r.ma, 1);
    assert.equal(r.dong[0], "BAM LECH nhan-gop-80.csv");
  });

  test("chiều đỏ: đổi một nhãn (băm khớp tệp mới) → DEM LECH gọi tên nhãn", () => {
    const { dir, bam } = dung((ds) => { ds[ds.indexOf("khac")] = "cung"; });
    const r = kiemNen(dir, bam);
    assert.equal(r.ma, 1);
    assert.ok(r.dong.includes("DEM LECH nhan-gop-80.csv: khac 19 ≠ 20"), r.dong.join("\n"));
  });

  test("thuMucNhanRieng suy từ checkout chính, biến môi trường thắng", () => {
    assert.match(thuMucNhanRieng(import.meta.dirname, {}), /research-local\/s03-gom-tin-audit-20261109$/);
    assert.equal(thuMucNhanRieng(import.meta.dirname, { GT4_NHAN_DIR: "/x" }), "/x");
  });
});

describe("mau — mẫu tuần phân tầng, tái lập (AC-2, E2)", async () => {
  const { layMau, chuanHoa } = await import("../src/enrich/gom-mu-s03/mau.js");
  type BaiVao = import("../src/enrich/gom-mu-s03/mau.js").BaiVao;
  const T0 = new Date("2026-11-30T03:00:00Z");
  let seq = 0;
  const bai = (sender: string | null, chu: string, o: Partial<BaiVao> = {}): BaiVao => ({
    post_id: `zalo-${++seq}`, sender_id: sender, text: chu, posted_at: new Date(T0.getTime() + seq * 60e3),
    offer_id: `offer_${sender}_${chu.length}`, n_reposts_tin: 3, snapshot_id: "s__zalo", agent_id: null, group_name: "nhom that", ...o,
  });
  /** Người có n bản chữ khác nhau, mỗi bản 1 bài. */
  const nguoi = (s: string, n: number) => Array.from({ length: n }, (_, i) => bai(s, `${s} căn ${i} 2pn 10tr`));

  // Ma trận viết trước — 7 ca.
  const CA = [
    "ba tầng đủ người (nặng 5, vừa 5, nhẹ 5 người)",
    "người nặng 45 bản chữ bị cắt còn 30",
    "bài thiếu người gửi bị loại và đếm",
    "bài thử (testMarker) bị loại và đếm",
    "bài không thuộc tin sống bị loại và đếm",
    "chữ khác hoa thường/URL/khoảng trắng gộp một bản chữ",
    "tầng nhẹ chỉ 2 người → lấy hết, ghi số thật",
  ];
  const tapBai = (): BaiVao[] => {
    seq = 0;
    const ds: BaiVao[] = [];
    for (let i = 0; i < 5; i++) ds.push(...nguoi(`nang${i}`, i === 0 ? 45 : 31));
    for (let i = 0; i < 5; i++) ds.push(...nguoi(`vua${i}`, 12));
    for (let i = 0; i < 2; i++) ds.push(...nguoi(`nhe${i}`, 4));
    ds.push(bai(null, "không người gửi"));
    ds.push(bai("vua0", "bài thử", { group_name: "TEST-G1" }));
    ds.push(bai("vua0", "không tin", { offer_id: null }));
    ds.push(bai("vua1", "VUA1 căn 0  2PN 10tr https://x.example/a"));
    return ds;
  };

  test("ma trận bảy ca", () => {
    assert.equal(CA.length, 7);
    const m = layMau(tapBai(), "2026-W49");
    // ca 1, 7
    assert.deepEqual(m.tang, { nang: { nguoi: 5, chon: 4 }, vua: { nguoi: 5, chon: 4 }, nhe: { nguoi: 2, chon: 2 } }, CA[0] + " / " + CA[6]);
    // ca 2
    const theo = new Map<string, number>();
    for (const b of m.ban) theo.set(b.sender_id, (theo.get(b.sender_id) ?? 0) + 1);
    for (const [s, n] of theo) assert.ok(n <= 30, `${CA[1]}: ${s} có ${n}`);
    if (theo.has("nang0")) assert.equal(theo.get("nang0"), 30, CA[1]);
    // ca 3, 4, 5
    assert.equal(m.loai.thieu_sender, 1, CA[2]);
    assert.equal(m.loai.bai_thu, 1, CA[3]);
    assert.equal(m.loai.khong_tin, 1, CA[4]);
    assert.ok(!m.ban.some((b) => b.chu.includes("không tin") || b.chu.includes("bài thử")), CA[4]);
    // ca 6
    const v1 = m.ban.filter((b) => b.sender_id === "vua1" && b.chu === chuanHoa("vua1 căn 0 2pn 10tr"));
    if (theo.has("vua1")) assert.equal(v1.length <= 1, true, CA[5]);
    assert.equal(chuanHoa("VUA1 căn 0  2PN 10tr https://x.example/a"), "vua1 căn 0 2pn 10tr", CA[5]);
    // mã giả không lộ sender
    assert.ok(m.ban.every((b) => /^N\d{2}-\d{2}$/.test(b.ma)));
  });

  test("cùng tuần hai lần ra cùng mẫu, khác tuần ra mẫu khác", () => {
    const a = layMau(tapBai(), "2026-W49"), b = layMau(tapBai(), "2026-W49"), c = layMau(tapBai(), "2026-W50");
    assert.deepEqual(a.ban.map((x) => [x.ma, x.sender_id, x.chu]), b.ban.map((x) => [x.ma, x.sender_id, x.chu]), "MAU KHONG TAI LAP");
    assert.notDeepEqual(a.ban.map((x) => x.chu), c.ban.map((x) => x.chu));
  });

  test("chiều đỏ: hạt giống theo giờ chạy thì mẫu không tái lập", () => {
    const a = layMau(tapBai(), "2026-W49", { hat: `x${process.hrtime.bigint()}` });
    const b = layMau(tapBai(), "2026-W49", { hat: `y${process.hrtime.bigint()}` });
    assert.notDeepEqual(a.ban.map((x) => x.chu), b.ban.map((x) => x.chu), "phép đo tái lập không phân biệt được hạt giống");
  });
});
