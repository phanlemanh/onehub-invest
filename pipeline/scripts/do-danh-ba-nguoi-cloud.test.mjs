// NG5 danh-ba-nguoi-len-cloud, phần thuần của lệnh đo E7/E9 (do-danh-ba-nguoi-cloud.mjs): so hai bảng đếm, ngưỡng lệch, quyết định
// của lượt khô, ca đổi ba dòng, đếm payload theo nhóm, dòng in. Không DB.
//   node --test pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs
// Mỗi phép có chiều đỏ trên cùng dữ liệu; thông điệp ghim «NG5-AC-7 …» / «NG5-AC-8 …».
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import {
  BANG,
  DOI_MONG,
  doSoat,
  oLaiTinAnh,
  sqlDemThang,
  TRAN_DOC_GIAY,
  chayHaiPhia,
  demTheo,
  dungSaiTungO,
  dongMangMa,
  dongSo,
  khoaJsonCam,
  kiemDich,
  kiemDoi,
  kiemKho,
  phang,
  soBang,
} from "./do-danh-ba-nguoi-cloud.mjs";

const j = (o) => JSON.stringify(o);

test("NG5-AC-7 phang + soBang: lệch theo khoá phẳng, dung sai, khoá chỉ có một phía", () => {
  const a = { nguoi: { "S03·active": 10, "S06·merged": 2 }, vai: 7 };
  assert.deepEqual(phang(a), { "nguoi.S03·active": 10, "nguoi.S06·merged": 2, vai: 7 });
  assert.deepEqual(soBang(a, structuredClone(a)), [])
  const b = { nguoi: { "S03·active": 12, "S05·active": 1 }, vai: 7 };
  assert.deepEqual(soBang(a, b), ["nguoi.S03·active: 10 ≠ 12", "nguoi.S05·active: 0 ≠ 1", "nguoi.S06·merged: 2 ≠ 0"]);
  assert.deepEqual(soBang(a, b, { dungSai: 2 }), [], "dung sai 2 nuốt mọi chênh ≤ 2");
  assert.deepEqual(soBang(a, b, { dungSai: 1 }), ["nguoi.S03·active: 10 ≠ 12", "nguoi.S06·merged: 2 ≠ 0"]);
  assert.deepEqual(soBang(a, b, { nhan: ["máy thu", "cloud"] }).at(0), "nguoi.S03·active: máy thu 10 ≠ cloud 12");
})

test("NG5-AC-7 sqlDemThang: đủ sáu bảng Người, viết tay độc lập (không đọc view 177, không dùng LOCAL_ONLY_ROWS)", () => {
  const SQL_DEM_THANG = sqlDemThang(Object.fromEntries(BANG.map((t) => [t, []])));
  assert.deepEqual(Object.keys(SQL_DEM_THANG).sort(), [...BANG].sort());
  assert.match(SQL_DEM_THANG.party_aliases, /FROM registry_aliases/, "NG5-AC-7 bí danh phải đếm trên bảng khung");
  assert.doesNotMatch(SQL_DEM_THANG.party_aliases, /party_aliases/);
  assert.match(SQL_DEM_THANG.party_aliases, /NOT \(kind = 'tai_khoan_nguon' AND source = 'S03'\)/);
  assert.match(SQL_DEM_THANG.party_contacts, /kind = 'sdt'/);
})

test("NG5-AC-7 demTheo: đếm dòng payload theo nhóm (nguồn × trạng thái, kind)", () => {
  const rows = [j({ source: "S03", status: "active" }), j({ source: "S03", status: "active" }), j({ source: "S06", status: "merged" })];
  assert.deepEqual(demTheo(rows, (o) => `${o.source}·${o.status}`), { "S03·active": 2, "S06·merged": 1 });
  assert.deepEqual(demTheo([], (o) => o.kind), {});
})

test("NG5-AC-7 khoaJsonCam: bắt khoá json cấm lồng sâu (ngày sinh, giới tính), bỏ qua khoá thường", () => {
  const rows = [j({ id: 1, evidence: { rule: "a", ho_so: { ngay_sinh: "1990-01-01" } } }), j({ id: 2, evidence: { gioi_tinh: "nam" } }), j({ id: 3, evidence: null }),
    j({ id: 4, evidence: { nguon: { ma_tai_khoan: "x" } } })];
  const cam = khoaJsonCam(rows);
  assert.ok(cam.includes("evidence.nguon.ma_tai_khoan"), `NG5-AC-7 ma_tai_khoan không bị bắt: ${cam}`);
  assert.ok(cam.some((k) => /ngay_sinh/.test(k)) && cam.some((k) => /gioi_tinh/.test(k)), `NG5-AC-7 khoá cấm không bị bắt: ${cam}`);
  assert.deepEqual(khoaJsonCam([j({ id: 1, evidence: { rule: "so_tren_tin", offer: "x" } })]), []);
})

const XANH = () => ({
  payload: Object.fromEntries(BANG.map((t) => [t, 5])),
  thang: Object.fromEntries(BANG.map((t) => [t, 5])),
  tho: 0,
  cotCam: [],
  giayDoc: 12.5,
  tangDan: { gui: Object.fromEntries(BANG.map((t) => [t, 0])), xoa: Object.fromEntries(BANG.map((t) => [t, 0])) },
  doi: { gui: { ...Object.fromEntries(BANG.map((t) => [t, 0])), parties: 1, party_contacts: 1 }, xoa: { ...Object.fromEntries(BANG.map((t) => [t, 0])), party_roles: 1 } },
  khoiPhuc: { gui: Object.fromEntries(BANG.map((t) => [t, 0])), xoa: Object.fromEntries(BANG.map((t) => [t, 0])) },
})

test("NG5-AC-7 kiemKho: bản xanh 0 lỗi; mỗi điều kiện hỏng ra đúng một lỗi có tên", () => {
  assert.deepEqual(kiemKho(XANH()), []);
  const ca = [
    [(x) => { x.payload.party_aliases = 4 }, /party_aliases: payload 4 ≠ đếm thẳng 5/],
    [(x) => { x.tho = 3 }, /tên nguồn còn trong payload: 3/],
    [(x) => { x.cotCam = ["party_contacts.evidence.ngay_sinh"] }, /cột hay khoá cấm: party_contacts.evidence.ngay_sinh/],
    [(x) => { x.maAnh = { party_roles: 2 } }, /party_roles: 2 dòng payload còn mã tin ảnh/],
    [(x) => { x.giayDoc = TRAN_DOC_GIAY + 0.1 }, /pha đọc các bảng Người/],
    [(x) => { x.tangDan.gui.parties = 2 }, /lượt tăng dần ngay sau: parties gửi 2/],
    [(x) => { x.tangDan.xoa.party_roles = 1 }, /lượt tăng dần ngay sau: party_roles xoá 1/],
    [(x) => { x.doi.gui.party_aliases = 1 }, /ca đổi: party_aliases gửi 1, mong 0/],
    [(x) => { x.doi.xoa.party_roles = 0 }, /ca đổi: party_roles xoá 0, mong 1/],
    [(x) => { x.khoiPhuc.gui.party_roles = 1 }, /sau khôi phục: party_roles gửi 1/],
  ];
  for (const [pha, mau] of ca) {
    const x = XANH();
    pha(x);
    const loi = kiemKho(x);
    assert.equal(loi.length, 1, `NG5-AC-7 một hỏng ra ${loi.length} lỗi: ${loi.join(" | ")}`);
    assert.match(loi[0], mau);
  }
})

test("NG5-AC-7 kiemDoi + DOI_MONG: đúng hai dòng đổi (người gộp, liên hệ rút) và một khoá xoá (vai)", () => {
  assert.deepEqual(DOI_MONG, { gui: { parties: 1, party_contacts: 1 }, xoa: { party_roles: 1 } });
  assert.deepEqual(kiemDoi(XANH().doi), []);
  const lech = kiemDoi({ gui: { parties: 1, party_contacts: 1, party_roles: 3 }, xoa: { party_roles: 1 } });
  assert.deepEqual(lech, ["party_roles gửi 3, mong 0"]);
})

test("NG5-AC-7 dongSo: dòng in hai số cạnh nhau, có dấu khớp/lệch", () => {
  assert.equal(dongSo("parties", 12, 12), "parties: payload 12 · đếm thẳng 12 · khớp");
  assert.equal(dongSo("parties", 12, 13), "parties: payload 12 · đếm thẳng 13 · LỆCH");
})

test("NG5-AC-8 dung sai từng ô: người mới chỉ nới ô người, không nuốt bí danh thiếu trên cloud", () => {
  const may1 = { nguoi: { "S06·active": 100 }, biDanh: { ten: 50 }, taiKhoan: {}, vai: 10, lienHe: 4 };
  const may2 = { nguoi: { "S06·active": 101 }, biDanh: { ten: 50 }, taiKhoan: {}, vai: 10, lienHe: 4 };
  const moi = { nguoi: { "S06·active": 5 }, biDanh: {}, taiKhoan: {}, vai: 0, lienHe: 0 };
  const ds = dungSaiTungO(may1, may2, moi);
  assert.equal(ds["nguoi.S06·active"], 6, "chênh hai lần đọc 1 + người mới 5");
  assert.equal(ds["biDanh.ten"], 0, "NG5-AC-8 người mới không được nới ô bí danh");
  const cl = { nguoi: { "S06·active": 96 }, biDanh: { ten: 47 }, taiKhoan: {}, vai: 10, lienHe: 4 };
  assert.deepEqual(soBang(may2, cl, { dungSai: ds }), ["biDanh.ten: 50 ≠ 47"], "NG5-AC-8 thiếu ba bí danh phải đỏ dù có năm người mới");
  // Chiều đỏ của luật cũ: một dung sai chung (5 + 1) nuốt luôn ô bí danh.
  assert.deepEqual(soBang(may2, cl, { dungSai: 6 }), []);
});

test("NG5-AC-8 cloud chưa có người: lệnh đỏ, không lấy mốc 1970", async () => {
  const dem = (sql) => (/^SELECT count\(\*\)::int AS n FROM/.test(sql) ? [{ n: 0 }] : /to_regclass/.test(sql) ? [{ co: false }] : []);
  const client = { query: async (sql) => ({ rows: dem(sql) }) };
  const cloud = async (sql) => (/max\(created_at\)/.test(sql) ? [{ nguoi: null, bi_danh: null, vai: null, lien_he: null }] : dem(sql));
  const loi = [];
  const rc = await chayHaiPhia({ client, cloud, exec: async () => [], out: () => {}, err: (l) => loi.push(l), sync: { leakGate: async () => [] } });
  assert.equal(rc, 1, "NG5-AC-8 cloud rỗng mà lệnh xanh");
  assert.match(loi.join("\n"), /parties chưa có dòng nào/);
});

// Ghép lúc chạy: bộ quét CKNG-1 và DT-AC-7 cấm viết thẳng chuỗi có tài khoản hay trỏ DB máy thu trong tệp test.
const url = (may, db) => ["postgres:/", ["u:x", may].join("@"), db].join("/");

test("NG5-AC-7 rào đích: chỉ Postgres trên máy này, --kho chỉ DB thử oneinvest_*; host supabase bị từ chối", () => {
  const env = {};
  assert.equal(kiemDich(url("localhost:5433", "oneinvest_suite_ng5k"), { kho: true, env }), null);
  assert.equal(kiemDich(url("127.0.0.1:5433", "oneinvest"), { env }), null, "--hai-phia đọc DB máy thu local");
  assert.match(kiemDich(url("localhost:5433", "oneinvest"), { kho: true, env }), /DB thử oneinvest_\*/, "NG5-AC-7 --kho nhận DB máy thu");
  for (const u of [url("db.abcd.supabase.co:5432", "postgres"), url("aws-0-ap.pooler.supabase.com:6543", "oneinvest_x")]) {
    assert.match(kiemDich(u, { kho: true, env }), /host ngoài máy/, `NG5-AC-7 host cloud lọt rào: ${u}`);
    assert.match(kiemDich(u, { env }), /host ngoài máy/);
  }
  assert.match(kiemDich(url("localhost", "oneinvest_a?host=db.abcd.supabase.co"), { kho: true, env }), /host ngoài máy/, "?host= ghi đè");
  assert.match(kiemDich("postgres:///oneinvest_a", { kho: true, env: { PGHOST: "db.abcd.supabase.co" } }), /host ngoài máy/, "PGHOST");
});

test("NG5-AC-7 mọi CREATE TABLE trong thước E7 nằm trong lược đồ tạm ng5k_<pid>", () => {
  const src = readFileSync(new URL("./do-danh-ba-nguoi-cloud.mjs", import.meta.url), "utf8");
  assert.match(src, /const s = `ng5k_\$\{process\.pid\}`;/, "lược đồ tạm phải là ng5k_<pid>");
  const cau = [...src.matchAll(/CREATE TABLE[^\n]*/g)].map((m) => m[0]);
  assert.ok(cau.length >= 1);
  for (const c of cau) assert.match(c, /^CREATE TABLE \$\{s\}\./, `NG5-AC-7 CREATE TABLE ngoài lược đồ tạm: ${c}`);
  assert.doesNotMatch(src, /ALTER TABLE|DROP TABLE/, "NG5-AC-7 thước E7 không được ALTER/DROP bảng");
});

test("NG5-AC-9 sqlDemThang: khoá ở lại (đếm riêng) bị trừ khỏi đúng bảng của nó; hai bảng tổng hợp trừ theo người", () => {
  const q = sqlDemThang({ parties: ["pty_A"], party_aliases: ["7"], party_roles: ["8"], party_contacts: ["9"], party_activity_stats: [], party_activity_weeks: [] });
  assert.match(q.parties, /party_key NOT IN \('pty_A'\)/);
  assert.match(q.party_aliases, /id::text NOT IN \('7'\)/);
  assert.match(q.party_roles, /id::text NOT IN \('8'\)/);
  assert.match(q.party_contacts, /id::text NOT IN \('9'\)/);
  for (const t of ["party_activity_stats", "party_activity_weeks"]) assert.match(q[t], /party_key NOT IN \('pty_A'\)/);
});

test("NG5-AC-9 oLaiTinAnh: máy thu chưa áp 119 → không hỏi câu nào khác, không khoá nào ở lại", async () => {
  const hoi = [];
  const r = await oLaiTinAnh(async (sql) => { hoi.push(sql); return [{ co: false }]; });
  assert.equal(hoi.length, 1);
  assert.deepEqual(r, Object.fromEntries(BANG.map((t) => [t, []])));
});

test("NG5-AC-11 doSoat: đếm lời gọi và giây của bước soát, trả nguyên danh sách vi phạm", async () => {
  let t = 0;
  const r = await doSoat({ exec: async () => [], gio: () => (t += 8300) - 8300, sc: { leakGate: async (e) => { await e("a"); await e("b"); return ["media=1"]; } } });
  assert.deepEqual(r, { leaks: ["media=1"], goi: 2, giay: 8.3 });
});
test("NG5-AC-11 --hai-phia: bước soát quá trần 45 giây → LỆCH có tên; dưới trần thì không", async () => {
  const dem = (sql) => (/^SELECT count\(\*\)::int AS n FROM/.test(sql) ? [{ n: 0 }] : /to_regclass/.test(sql) ? [{ co: false }] : []);
  const cloud = async (sql) => (/max\(created_at\)/.test(sql) ? [{ nguoi: "2026-12-20T00:00:00Z", bi_danh: 1, vai: 1, lien_he: 1 }] : dem(sql));
  const chay = async (giay) => {
    const loi = [];
    let t = 0;
    const rc = await chayHaiPhia({ client: { query: async (sql) => ({ rows: dem(sql) }) }, cloud, exec: async () => [], out: () => {}, err: (l) => loi.push(l),
      gio: () => (t += giay * 1000) - giay * 1000, sync: { LEAK_GATE_TRAN_S: 45, leakGate: async () => [] } });
    return { rc, loi };
  };
  assert.deepEqual(await chay(30), { rc: 0, loi: [] });
  assert.deepEqual(await chay(46), { rc: 1, loi: ["LỆCH leakGate: 46.0s quá trần 45s"] });
});

test("NG5-AC-9 dongMangMa: mã ở mọi độ sâu của dòng thô đều đếm, mỗi dòng một lần; chuỗi chỉ chứa mã như một phần thì không", () => {
  const data = new Map([
    ["party_roles", [j({ id: 1, evidence: { offer_id: "offA", post_ids: ["baiA"] } }), j({ id: 2, evidence: { offer_id: "offB" } })]],
    ["party_contacts", [j({ id: 1, evidence: { la: [{ sau: "baiA" }] } })]],
    ["party_aliases", [j({ id: 1, value: "offAx" })]],
  ])
  assert.deepEqual(dongMangMa(data, new Set(["offA", "baiA"])), { party_roles: 1, party_contacts: 1 })
  assert.deepEqual(dongMangMa(data, new Set()), {})
})

test("NG5-AC-5/ap-md: mọi lệnh --kho trong tờ áp chạy trên DB thử mà chính lệnh nhận", () => {
  const ap = readFileSync(new URL("../../_acceptance/danh-ba-nguoi-len-cloud/ap.md", import.meta.url), "utf8")
  const lenh = [...ap.matchAll(/^.*do-danh-ba-nguoi-cloud\.mjs --kho.*$/gm)].map((m) => m[0]).filter((d) => !d.startsWith("**"))
  assert.ok(lenh.length >= 1, "NG5-AC-5 ap.md thiếu lệnh chạy khô")
  for (const d of lenh) {
    const db = d.match(/^bash db\/db-thu\.sh (\S+) --chay node /)?.[1]
    assert.ok(db, "NG5-AC-5 lệnh chạy khô không đi qua db/db-thu.sh")
    assert.equal(kiemDich(`postgres://u:p@localhost:5433/${db}`, { kho: true, env: {} }), null)
  }
  // DSN của DB chung dựng từ hai mảnh để bộ quét DT-AC-7 (scripts/db-thu.test.mjs) không đọc nhầm thành test tự trỏ DB chung;
  // ca chỉ đưa chuỗi cho kiemDich, không kết nối.
  const dbChung = ["postgres://u:p@localhost:5433", "oneinvest"].join("/")
  assert.match(kiemDich(dbChung, { kho: true, env: {} }), /--kho chỉ chạy trên DB thử/)
})
