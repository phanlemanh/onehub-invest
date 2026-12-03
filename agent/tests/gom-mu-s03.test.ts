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
    // @ts-expect-error — mô-đun .mjs của pipeline, không có kiểu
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

  test("cheSdt: cách viết SĐT thường gặp thì che, giá và ngày thì giữ", () => {
    const che = ["(097)3034567", "0973/034/567", "0973 - 034 - 567", "0973..034..567", "973034567", "(+84) 912 345 678", "+84 (0)912345678", "0912,345,678", "84912345678",
      "84 973 034 567", "84.973.034.567"];
    const giu = ["giá 10.500.000.000", "gia 4.084.500.000", "5.000.000.000", "30.000.000.000", "3.000.000.000\n50m2", "950000000", "02/12/2026 10:30", "84 3.500.000.000", "84 950.000.000"];
    assert.deepEqual([che.length, giu.length], [11, 9]);
    for (const s of che) {
      assert.match(cheSdt(s), /\[SĐT\]/, `để lọt: ${s}`);
      assert.ok(!/\d{3}/.test(cheSdt(s)), `còn số: ${s} → ${cheSdt(s)}`);
    }
    for (const s of giu) assert.equal(cheSdt(s), s, `che nhầm: ${s}`);
    assert.equal(cheSdt("nhận nhà 02/12/2026 097 303 4567"), "nhận nhà 02/12/2026 [SĐT]");
    assert.equal(cheSdt("lh 02/12/2026, 091.234.5678"), "lh 02/12/2026, [SĐT]");
  });

  test("cheSdt: 84 viết liền hay tách cách thì che, đúng dạng giá mới giữ", () => {
    for (const x of ["84912345000", "84 912 345 000", "84 912.345.678"]) assert.ok(!/\d{3}/.test(cheSdt(`lh ${x}`)), `để lọt: ${x}`);
    for (const x of ["84 950.000.000", "84 950,000,000", "84 3.500.000.000"]) assert.equal(cheSdt(x), x, `che nhầm: ${x}`);
  });

  test("cheSdt: ngày đứng một mình giữ, SĐT viết từng cặp số không bị cắt thành ngày", () => {
    for (const x of ["02/12/2026", "02.12.2026", "02-12-26", "nhận nhà 2/12/26 nhé", "02.12.26, full đồ"]) assert.equal(cheSdt(x), x, `che nhầm: ${x}`);
    for (const x of ["09.12.25.56.78", "09-12-25-56-78", "09.12.25 56 78", "09 12 25 56 78"]) assert.equal(cheSdt(x), "[SĐT]", `để lọt: ${x}`);
  });

  test("cheSdt: quét mọi cách viết ngày × cách viết SĐT × dấu nối × thứ tự, không còn dãy từ ba số ngoài ngày", () => {
    const ngay = ["02/12/2026", "02-12-2026", "02.12.2026", "2/12/2026", "02/12/26", "02-12-26", "02.12.26", "2.12.26", "31/1/26"];
    const sdt = ["0973034567", "097 303 4567", "097.303.4567", "0973-034-567", "0973/034/567", "(097)3034567", "0973 - 034 - 567", "09 73 03 45 67",
      "09.73.03.45.67", "+84 973 034 567", "(+84) 973034567", "+84 (0)973034567", "84 973 034 567", "84.973.034.567", "84912345000", "973034567"];
    const noi = [" ", ", ", " - ", ": ", "\n", " lh "];
    let dem = 0;
    const lot: string[] = [];
    for (const n of ngay) for (const p of sdt) for (const k of noi) for (const x of [`${n}${k}${p}`, `${p}${k}${n}`]) {
      dem++;
      const c = cheSdt(x);
      if (!c.includes("[SĐT]") || !c.includes(n) || /\d{3}/.test(c.replace(n, ""))) lot.push(`${JSON.stringify(x)} → ${JSON.stringify(c)}`);
    }
    assert.equal(dem, 9 * 16 * 6 * 2);
    assert.deepEqual(lot.slice(0, 5), [], `${lot.length}/${dem} cách viết sai`);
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
    const du = layMau(tapBai(), "2026-W49", { moiTang: 99 }); // mọi người vào mẫu: hai ca dưới không phụ thuộc lượt rút
    const cua = (s: string) => du.ban.filter((b) => b.sender_id === s);
    assert.equal(cua("nang0").length, 30, CA[1]);
    // ca 3, 4, 5
    assert.equal(m.loai.thieu_sender, 1, CA[2]);
    assert.equal(m.loai.bai_thu, 1, CA[3]);
    assert.equal(m.loai.khong_tin, 1, CA[4]);
    assert.ok(!m.ban.some((b) => b.chu.includes("không tin") || b.chu.includes("bài thử")), CA[4]);
    // ca 6
    assert.equal(cua("vua1").length, 12, CA[5]);
    const v1 = cua("vua1").filter((b) => b.chu === "vua1 căn 0 2pn 10tr");
    assert.deepEqual(v1.map((b) => [b.so_lan, b.post_ids.length]), [[2, 2]], CA[5]);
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

describe("gom — gom mù qua bảng chọn PL30, trần tuần (AC-3, AC-4, E3, E4)", async () => {
  const { MockLanguageModelV4 } = await import("ai/test");
  const { bangGia, gomMu, nhomGoi, kiemDauRa, DONG_CHAM_TRAN, tienMatToken, tienTuanDaChi, VIEC, uocLoi } = await import("../src/enrich/gom-mu-s03/gom.js");
  type Mau = import("../src/enrich/gom-mu-s03/mau.js").Mau;
  type BanChu = import("../src/enrich/gom-mu-s03/mau.js").BanChu;
  type AiCallRecord = import("../src/runtime/ai-call-log.js").AiCallRecord;

  const CAU = {
    phien_ban: 1 as const, mac_dinh: "haiku", o: {},
    model: { haiku: { gateway: "anthropic/claude-haiku-5.5", gia_vao: 0.1, gia_ra: 0.5 }, la: { gateway: "openai/gpt-9", gia_vao: 1, gia_ra: 1 } },
  };
  const SENDER_THAT = "7354009768210001", OFFER = "offer_abc123def4567890", NHOM_THAT = "Hội cho thuê Ocean Park", KHOA_LUAT = "rent_lt|s1.03|sender:7354009768210001";
  const CAM = [OFFER, SENDER_THAT, NHOM_THAT, "zalo-N011", KHOA_LUAT];
  const ban = (nguoi: string, i: number, chu: string): BanChu => ({
    ma: `${nguoi}-${String(i).padStart(2, "0")}`, nguoi, sender_id: SENDER_THAT + nguoi, chu, so_lan: 3,
    dau: new Date("2026-11-30T03:00:00Z"), cuoi: new Date("2026-12-01T03:00:00Z"), post_ids: [`zalo-${nguoi}${i}`], offer_ids: [OFFER], bai_tin_max: 4, nhom_that: NHOM_THAT, khoa_luat: KHOA_LUAT,
  } as BanChu);
  const mau = (soNguoi: number): Mau => ({
    tuan: "2026-W49", tang: { nang: { nguoi: 0, chon: 0 }, vua: { nguoi: 0, chon: 0 }, nhe: { nguoi: 0, chon: 0 } },
    loai: { thieu_sender: 0, bai_thu: 0, khong_tin: 0 },
    ban: Array.from({ length: soNguoi }, (_, k) => `N0${k + 1}`).flatMap((n) => [ban(n, 1, `${n} s1.03 2pn 10tr`), ban(n, 2, `${n} s1.03 2pn 9tr5`)]),
  });
  const jsonDung = (prompt: string) => {
    const ma = [...prompt.matchAll(/\[(N\d{2}-\d{2})\]/g)].map((m) => m[1]);
    return JSON.stringify({ nhom: [{ ma }], loai: Object.fromEntries(ma.map((x) => [x, "mot_can"])) });
  };
  function modelGia(ghi: string[], tra: (p: string) => string = jsonDung, tok = { vao: 5000, ra: 900 }) {
    return (gateway: string) => new MockLanguageModelV4({
      modelId: gateway,
      doGenerate: async (o: { prompt: unknown }) => {
        const p = JSON.stringify(o.prompt); ghi.push(p);
        return {
          content: [{ type: "text", text: tra(p) }], finishReason: { unified: "stop", raw: "stop" },
          usage: { inputTokens: { total: tok.vao, noCache: tok.vao, cacheRead: undefined, cacheWrite: undefined }, outputTokens: { total: tok.ra, text: tok.ra, reasoning: undefined } },
          warnings: [],
        };
      },
    } as never) as never;
  }
  const so = () => { const r: AiCallRecord[] = []; return { r, ghi: async (x: AiCallRecord) => { r.push(x); } }; };

  test("model chỉ thấy chữ: yêu cầu không chứa offer_id, sender_id thật, tên nhóm, khoá luật", async () => {
    const ghi: string[] = [], s = so();
    const m = mau(1);
    const r = await gomMu({ mau: m, n: nhomGoi(CAU), tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall: s.ghi, taoModel: modelGia(ghi) });
    assert.equal(r.ma, 0, r.dong.join());
    assert.equal(ghi.length, 1);
    for (const cam of CAM) {
      assert.ok(JSON.stringify(m.ban).includes(cam), `fixture không mang giá trị cấm ${cam} — phép dò rỗng`);
      assert.ok(!ghi[0].includes(cam), `lọt vào yêu cầu: ${cam}`);
    }
    assert.ok(ghi[0].includes("N01-01") && ghi[0].includes("s1.03 2pn 9tr5"));
  });

  test("chiều đỏ: tiêm từng giá trị cấm vào chữ thì phép dò «mù» bắt được", async () => {
    for (const cam of CAM) {
      const ghi: string[] = [], s = so();
      const m = mau(1); m.ban[0] = { ...m.ban[0], chu: `${m.ban[0].chu} ${cam}` };
      await gomMu({ mau: m, n: nhomGoi(CAU), tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall: s.ghi, taoModel: modelGia(ghi) });
      assert.ok(ghi[0].includes(cam), `phép dò không phân biệt được yêu cầu có ${cam}`);
    }
  });

  test("model ngoài ba model duyệt bị từ chối trước lời gọi đầu", () => {
    assert.throws(() => nhomGoi(CAU, "la"), /không nằm trong ba model đã duyệt/);
  });

  test("mỗi lời một dòng sổ viec gom-mu-s03; quá nửa lời hỏng → mã 1", async () => {
    const ghi: string[] = [], s = so();
    let i = 0;
    const tra = (p: string) => (++i <= 3 ? (i === 1 ? "không phải json" : JSON.stringify({ nhom: [{ ma: ["N99-01"] }], loai: {} })) : jsonDung(p));
    const r = await gomMu({ mau: mau(5), n: nhomGoi(CAU), tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall: s.ghi, taoModel: modelGia(ghi, tra) });
    assert.equal(ghi.length, 5);
    assert.equal(s.r.length, 5);
    assert.ok(s.r.every((x) => x.viec === VIEC && x.trace === "gom-mu:2026-W49"));
    assert.equal(s.r.filter((x) => !x.ok).length, 3);
    assert.equal(r.ma, 1);
  });

  test("kiemDauRa: mã thiếu, mã lạ, mã ở hai nhóm, loại lạ → null", () => {
    const ma = ["N01-01", "N01-02"];
    assert.ok(kiemDauRa(JSON.stringify({ nhom: [{ ma }], loai: { "N01-01": "mot_can", "N01-02": "ro" } }), ma));
    assert.equal(kiemDauRa(JSON.stringify({ nhom: [{ ma: ["N01-01"] }], loai: { "N01-01": "mot_can", "N01-02": "ro" } }), ma), null);
    assert.equal(kiemDauRa(JSON.stringify({ nhom: [{ ma: [...ma, "N01-09"] }], loai: { "N01-01": "mot_can", "N01-02": "ro" } }), ma), null);
    assert.equal(kiemDauRa(JSON.stringify({ nhom: [{ ma }, { ma: ["N01-01"] }], loai: { "N01-01": "mot_can", "N01-02": "ro" } }), ma), null);
    assert.equal(kiemDauRa(JSON.stringify({ nhom: [{ ma }], loai: { "N01-01": "mot_can", "N01-02": "can_ho" } }), ma), null);
  });

  // Trần tuần — ma trận ba ca viết trước.
  const CA_TRAN = ["ước cộng đã chi vượt trần → 0 lời", "giữa lượt vượt → dừng trước lời vượt", "thử lại sau lượt hỏng cộng tiền đã chi của tuần"];
  test("trần tuần: ba ca", async () => {
    assert.equal(CA_TRAN.length, 3);
    const n = nhomGoi(CAU), m = mau(4);
    const uocMot = uocLoi(m.ban.slice(0, 2), n.gia);
    // (a)
    {
      const ghi: string[] = [], s = so();
      const r = await gomMu({ mau: m, n, tuLui: false, tranTuanUsd: 1, daChi: 1 - uocMot, recordCall: s.ghi, taoModel: modelGia(ghi) });
      assert.equal(ghi.length, 0, CA_TRAN[0]); assert.equal(r.ma, 3); assert.match(r.dong[0], new RegExp(DONG_CHAM_TRAN));
    }
    // (b) mỗi lời tốn đúng 0,3 USD (token lớn) → lời 4 vượt trần 1 USD
    {
      const ghi: string[] = [], s = so();
      const tok = { vao: 2_000_000, ra: 200_000 }; // 0,2 + 0,1 = 0,3 USD
      const r = await gomMu({ mau: m, n, tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall: s.ghi, taoModel: modelGia(ghi, jsonDung, tok) });
      assert.equal(r.ma, 3, CA_TRAN[1]);
      assert.ok(r.usd <= 1, "GOI VUOT TRAN");
      assert.equal(ghi.length, 3, CA_TRAN[1]);
    }
    // (c) lượt trước hỏng đã chi 0,7 → lượt này chỉ đi tới phần còn lại
    {
      const ghi: string[] = [], s = so();
      const tok = { vao: 2_000_000, ra: 200_000 };
      const r = await gomMu({ mau: m, n, tuLui: false, tranTuanUsd: 1, daChi: 0.7, recordCall: s.ghi, taoModel: modelGia(ghi, jsonDung, tok) });
      assert.ok(0.7 + r.usd <= 1 + 1e-9, "VUOT TRAN TUAN");
      assert.equal(ghi.length, 1, CA_TRAN[2]);
    }
  });

  test("lời lỗi không có token tính tiền mức cao nhất, cả trong lượt lẫn khi đọc lại sổ", async () => {
    const n = nhomGoi(CAU), s = so();
    const nem = () => new MockLanguageModelV4({ modelId: "x", doGenerate: async () => { throw new Error("hết giờ"); } } as never) as never;
    const r = await gomMu({ mau: mau(2), n, tuLui: false, tranTuanUsd: 1, daChi: 0, recordCall: s.ghi, taoModel: nem });
    assert.equal(r.ma, 1);
    const mot = tienMatToken(s.r[0].model, n.gia);
    assert.ok(mot > 0 && Math.abs(r.usd - 2 * mot) < 1e-12, "LOI MAT TOKEN TINH 0");
    assert.equal(tienMatToken("anthropic:x", n.gia), 3 * tienMatToken("gateway:x", n.gia), "đường anthropic tự gửi lại hai lần");
    // Sổ giả theo model: mỗi model nhân giá của chính nó, model lạ lấy giá cao nhất bảng.
    const ten = s.r[0].model;
    const q = { query: async () => ({ rows: [{ model: ten, vao: 1e6, ra: 0, mat: 2 }, { model: "gateway:la", vao: 1e6, ra: 0, mat: 0 }] }) } as never;
    assert.ok(Math.abs((await tienTuanDaChi(q, "2026-W49", bangGia(CAU))) - (0.1 + 2 * mot + 1)) < 1e-9);
  });
});

describe("so-sanh — luật so model, chọn thẻ (AC-5, E5)", async () => {
  const { soSanh, chonThe } = await import("../src/enrich/gom-mu-s03/so-sanh.js");
  type BanChu = import("../src/enrich/gom-mu-s03/mau.js").BanChu;
  type KetQuaNguoi = import("../src/enrich/gom-mu-s03/gom.js").KetQuaNguoi;
  const b = (ma: string, offer: string, bai = 3): BanChu => ({
    ma, nguoi: ma.slice(0, 3), sender_id: "s", chu: `${ma} gọi 0912345678`, so_lan: 1, dau: new Date(0), cuoi: new Date(0),
    post_ids: [`zalo-${ma}`], offer_ids: [offer], bai_tin_max: bai,
  });
  const mau = (ban: BanChu[]) => ({ tuan: "2026-W49", ban, tang: {} as never, loai: { thieu_sender: 0, bai_thu: 0, khong_tin: 0 } });
  const kq = (nguoi: string, nhom: string[][], loai: Record<string, string> = {}): KetQuaNguoi => ({
    nguoi, ok: true, nhom, loai: Object.fromEntries(nhom.flat().map((m) => [m, loai[m] ?? "mot_can"])) as never, vao: 1, ra: 1, usd: 0,
  });
  // Ma trận năm ca viết trước.
  const CA = [
    { ten: "luật gộp – model gộp", ban: [b("N01-01", "o1"), b("N01-02", "o1")], nhom: [["N01-01", "N01-02"]], gop: [0, 1], tach: [0, 1], lech: [] as string[] },
    { ten: "luật gộp – model tách", ban: [b("N01-01", "o1"), b("N01-02", "o1")], nhom: [["N01-01"], ["N01-02"]], gop: [1, 1], tach: [0, 1], lech: ["luat-gop-model-tach"] },
    { ten: "luật tách – model gộp", ban: [b("N01-01", "o1"), b("N01-02", "o2")], nhom: [["N01-01", "N01-02"]], gop: [0, 0], tach: [2, 2], lech: ["model-gop-luat-tach"] },
    { ten: "luật tách – model tách", ban: [b("N01-01", "o1"), b("N01-02", "o2")], nhom: [["N01-01"], ["N01-02"]], gop: [0, 0], tach: [0, 2], lech: [] },
    { ten: "bản rổ trong tin luật không vào cặp", ban: [b("N01-01", "o1"), b("N01-02", "o1")], nhom: [["N01-01"], ["N01-02"]], loai: { "N01-02": "ro" }, gop: [0, 0], tach: [0, 1], lech: [] },
  ];
  test("ma trận năm ca", () => {
    assert.equal(CA.length, 5);
    for (const c of CA) {
      const r = soSanh(mau(c.ban), [kq("N01", c.nhom, (c as { loai?: Record<string, string> }).loai)]);
      assert.deepEqual([r.gopNham.k, r.gopNham.n], c.gop, `${c.ten}: gộp nhầm`);
      assert.deepEqual([r.tachNham.k, r.tachNham.n], c.tach, `${c.ten}: tách nhầm`);
      assert.deepEqual(r.lech.map((x) => x.phia), c.lech, `${c.ten}: phía lệch`);
    }
  });
  test("chỉ bản «một căn» vào cặp: rổ, tìm, khác đều bị loại ở cả hai phía", () => {
    const ba = ["ro", "tim", "khac"];
    assert.equal(ba.length, 3);
    for (const l of ba) {
      const tach = soSanh(mau([b("N01-01", "o1"), b("N01-02", "o1")]), [kq("N01", [["N01-01"], ["N01-02"]], { "N01-02": l })]);
      assert.deepEqual([tach.gopNham.n, tach.tachNham.n, tach.lech.length], [0, 1, 0], `${l}: lọt vào cặp luật gộp`);
      const gop = soSanh(mau([b("N01-01", "o1"), b("N01-02", "o2")]), [kq("N01", [["N01-01", "N01-02"]], { "N01-02": l })]);
      assert.deepEqual([gop.tachNham.k, gop.tachNham.n, gop.lech.length], [0, 1, 0], `${l}: lọt vào cặp model gộp`);
    }
  });
  test("bản chữ thuộc nhiều tin: chung một tin là luật gộp, không thành «luật tách»", () => {
    const a = { ...b("N01-01", "o1"), offer_ids: ["o1", "o2"] }, x = b("N01-02", "o2");
    const g = soSanh(mau([a, x]), [kq("N01", [["N01-01", "N01-02"]])]);
    assert.deepEqual([g.gopNham.k, g.gopNham.n, g.tachNham.k, g.tachNham.n, g.lech.length], [0, 1, 0, 2, 0]);
    const t = soSanh(mau([a, x]), [kq("N01", [["N01-01"], ["N01-02"]])]);
    assert.deepEqual([t.gopNham.k, t.gopNham.n, t.lech.map((y) => y.phia)], [1, 1, ["luat-gop-model-tach"]]);
  });
  test("lời hỏng không vào số", () => {
    const r = soSanh(mau(CA[1].ban), [{ ...kq("N01", CA[1].nhom), ok: false }]);
    assert.deepEqual([r.gopNham.n, r.tachNham.n, r.lech.length], [0, 0, 0]);
  });
  test("chonThe: 35 cặp → 30, tin nhiều bài trước", () => {
    const lech = Array.from({ length: 35 }, (_, i) => ({ a: b(`N01-${i}`, "o", i), b: b(`N02-${i}`, "p", 1), phia: "luat-gop-model-tach" as const, bai_tin: i }));
    const c = chonThe(lech);
    assert.equal(c.length, 30);
    assert.equal(c[0].bai_tin, 34);
    assert.ok(c.every((x, i) => i === 0 || c[i - 1].bai_tin >= x.bai_tin));
  });
});
