// ban-chep.mts <lệnh> — bộ đo của HT11 (so-nguon-s11-s08-dung-trang-thai) trên BẢN CHÉP DB máy thu của riêng lượt. Gọi qua ban-chep.sh.
//   ba-o (E8) · the-s08 (E3) · do-tuoi (E4) · s11-s07 (E5) · test-so-nguon (E9) · s07-con-nguyen (E11)
//   doi-chieu (E7): chỉ đếm, không ghi; chạy trên DB đang phục vụ bản chạy giao diện (oneinvest_ht11).
// Mọi lệnh trừ doi-chieu đặt ba ô S08 và năm ô S07 về probes/s08-truoc.json, s07-truoc.json rồi mới áp 179, nên chấm lại sau khi
// máy thu đã áp vẫn đo đúng. Đầu ra chỉ mang mã nguồn, tên cột, số đếm: không tên nguồn thật, không source_ids, không snapshot_id.
// Thoát 0 khi khớp hết, 1 khi lệch, 2 khi sai đối số hay sai đích.
import { spawnSync, type SpawnSyncOptionsWithStringEncoding } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import pg from "../../../pipeline/node_modules/pg/lib/index.js";

type Dong = Record<string, any>;
const GOC = join(import.meta.dirname, "..", "..", "..");
const RA = join(GOC, ".acceptance-runs/so-nguon-s11-s08-dung-trang-thai");
const URL_ = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_(suite_[a-z0-9_]+|ht11)$/.test(URL_)) {
  console.error("ban-chep: DATABASE_URL phải là bản chép oneinvest_suite_* hoặc oneinvest_ht11");
  process.exit(2);
}
const doc = (tep: string) => readFileSync(join(GOC, tep), "utf8");
const S08 = JSON.parse(doc("_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/s08-truoc.json"));
const S07 = JSON.parse(doc("_acceptance/so-nguon-s11-s08-dung-trang-thai/probes/s07-truoc.json"));
// Giá trị mong đợi viết cứng theo hợp đồng, không đọc từ 179.
const BANG_S08 = ["stg_s08_inventory", "stg_s08_project"];
const BANG_S07 = ["stg_s07_project", "stg_s07_project_card", "stg_s07_sitemap_url"];
const NOTE_S08 = "Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)";
const LY_DO_S07 = "ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026";
const KHI_NAO_S07 = "chỉ khi Mạnh có lời riêng cho thu lại S07";

const nhatKy: string[] = [];
const loi: string[] = [];
const noi = (cau: string) => { nhatKy.push(cau); console.log(cau); };
const kiem = (dung: unknown, cau: string) => { if (!dung) { loi.push(cau); noi(`LỆCH: ${cau}`); } };
const bang = (a: unknown, b: unknown) => isDeepStrictEqual(a, b);
const md5 = (s: string) => createHash("md5").update(s, "utf8").digest("hex");
const lay = (m: any, ten: string) => m[ten] ?? m.default?.[ten];

// ---------- Hàm dùng chung ----------
/** Sổ nguồn: mã → mọi cột của dòng. */
async function anhSo(c: pg.Client): Promise<Map<string, Dong>> {
  const { rows } = await c.query("SELECT code, to_jsonb(r) AS d FROM source_registry r ORDER BY code");
  return new Map(rows.map((r: Dong) => [r.code, r.d]));
}
/** «mã.cột» của mọi ô khác nhau; mã chỉ có ở một phía là «mã.(vắng)». Không in giá trị. */
function lechSo(a: Map<string, Dong>, b: Map<string, Dong>): string[] {
  const ra: string[] = [];
  for (const ma of new Set([...a.keys(), ...b.keys()])) {
    const x = a.get(ma), y = b.get(ma);
    if (!x || !y) { ra.push(`${ma}.(vắng)`); continue; }
    for (const cot of new Set([...Object.keys(x), ...Object.keys(y)])) if (!bang(x[cot], y[cot])) ra.push(`${ma}.${cot}`);
  }
  return ra.sort();
}
const soO = (a: Map<string, Dong>) => [...a.values()].reduce((s, d) => s + Object.keys(d).length, 0);

async function datVeTruoc(c: pg.Client): Promise<void> {
  const so = await anhSo(c);
  const s08 = so.get("S08"), s07 = so.get("S07");
  if (!s08 || !s07) throw new Error("sổ của bản chép thiếu dòng S08 hoặc S07");
  const daAp = s08.note === NOTE_S08 && s08.reason === null;
  if (!daAp && (md5(s08.reason ?? "") !== S08.md5_reason || md5(s08.note ?? "") !== S08.md5_note)) throw new Error("chữ S08 trên sổ đã đổi");
  noi(`Sổ của bản chép: ${daAp ? "đã áp 179, đặt lại chữ cũ" : "chưa áp 179, md5 reason và note khớp s08-truoc.json"}`);
  await c.query("UPDATE source_registry SET status = $1, stg_tables = $2, reason = $3, note = $4 WHERE code = 'S08'",
    [S08.status, S08.stg_tables, S08.reason, S08.note]);
  await c.query("UPDATE source_registry SET status = $1, reason = $2, resume_when = $3, cadence_hours = $4, stg_tables = $5 WHERE code = 'S07'",
    [S07.status, S07.reason, S07.resume_when, S07.cadence_hours, S07.stg_tables]);
  // Tiền đề của khối S07: chưa ai bật lại, không bản thu nào từ 05/12 giờ VN. Mất tiền đề thì 179 giữ S07 đang thu là đúng.
  const { rows: [t] } = await c.query(`SELECT max(s.collected_at) >= '2026-12-05T00:00:00+07:00'::timestamptz AS moi FROM airbnb_snapshots s
      WHERE ${SQL_LA_S07}`);
  if (t.moi) throw new Error("S07 đã có bản thu từ 05/12 giờ VN — tiền đề của phép đo không còn, hỏi lại giám sát");
}
const SQL_LA_S07 = `(s.source = ANY (SELECT unnest(source_ids) FROM source_registry WHERE code = 'S07')
  OR ${BANG_S07.map((b) => `EXISTS (SELECT 1 FROM ${b} t WHERE t.snapshot_id = s.snapshot_id)`).join(" OR ")})`;
const ap179 = async (c: pg.Client) => { await c.query(doc("db/migrations/179_so_nguon_s08_s07.sql")); };
const lui179 = async (c: pg.Client) => { await c.query(doc("db/migrations/lui/lui-179.sql")); };
/** Chạy fn trong giao dịch rồi hoàn lại. */
async function thu<T>(c: pg.Client, fn: () => Promise<T>): Promise<T> {
  await c.query("BEGIN");
  try { return await fn(); } finally { await c.query("ROLLBACK"); }
}

/** Bước nguồn kho thật, ghi, với một mốc giờ; trả thẻ mới nhất từng mã. */
async function doKho(c: pg.Client, now: Date): Promise<Map<string, Dong>> {
  const { buocNguonKho } = await import("../../../pipeline/lib/nguon-kho.mjs");
  await buocNguonKho({ write: true, env: { DATABASE_URL: URL_ }, now });
  const { rows } = await c.query(`SELECT DISTINCT ON (entity) entity, status, detail::text AS detail FROM dq_check_results
     WHERE check_name = 'kho-luot-thu' ORDER BY entity, checked_at DESC, id DESC`);
  return new Map(rows.map((r: Dong) => [r.entity, { status: r.status, d: JSON.parse(r.detail) }]));
}

/** Đếm độc lập bằng một câu SQL riêng (không gọi 605 hay nguon-kho.mjs). `snapGan` chỉ dùng trong tiến trình, không in. */
async function demDocLap(c: pg.Client, ma: "S07" | "S08") {
  const bangs = ma === "S08" ? BANG_S08 : BANG_S07;
  const { rows } = await c.query(`
    WITH d AS (SELECT s, count(*)::int AS n FROM (${bangs.map((b) => `SELECT snapshot_id::text AS s FROM ${b} WHERE snapshot_id IS NOT NULL`).join(" UNION ALL ")}) u GROUP BY s),
         l AS (SELECT d.s, d.n, a.collected_at AS luc FROM d LEFT JOIN airbnb_snapshots a ON a.snapshot_id::text = d.s),
         r AS (SELECT a.snapshot_id::text AS s, 0 AS n, a.collected_at AS luc FROM airbnb_snapshots a
                WHERE a.source = ANY (SELECT unnest(source_ids) FROM source_registry WHERE code = $1) AND a.collected_at IS NOT NULL
                  AND NOT EXISTS (SELECT 1 FROM d WHERE d.s = a.snapshot_id::text)
                  AND a.collected_at > coalesce((SELECT max(luc) FROM l), '-infinity') ORDER BY a.collected_at DESC LIMIT 1)
    SELECT * FROM l UNION ALL SELECT * FROM r ORDER BY luc NULLS FIRST, s`, [ma]);
  const gan = rows.at(-1), truoc = rows.at(-2);
  return {
    lanThu: rows.length,
    ganLuc: gan?.luc ? new Date(gan.luc).toISOString() : null,
    ganDong: gan?.n ?? 0,
    truocDong: truoc?.n ?? null,
    tong: rows.reduce((s: number, r: Dong) => s + r.n, 0),
    snapGan: gan?.s as string | undefined,
  };
}
type Dem = Awaited<ReturnType<typeof demDocLap>>;
const trangThaiRieng = (d: Dem) => (d.tong === 0 || (d.truocDong !== null && d.ganDong * 100 < d.truocDong * 95) ? "fail" : "pass");
const soThe = (t: Dong, d: Dem): string[] => [
  ...(t.d.lan_thu === d.lanThu ? [] : [`số lần thu ${t.d.lan_thu} ≠ ${d.lanThu}`]),
  ...((t.d.lan_gan?.luc ?? null) === d.ganLuc ? [] : ["giờ lần gần nhất"]),
  ...((t.d.lan_gan?.dong ?? 0) === d.ganDong ? [] : [`dòng lần gần nhất ${t.d.lan_gan?.dong} ≠ ${d.ganDong}`]),
  ...(t.d.tong_dong === d.tong ? [] : [`tổng dòng ${t.d.tong_dong} ≠ ${d.tong}`]),
];
const vi = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("vi-VN"));
const bangThe = (ten: string, the: Map<string, Dong>) => {
  noi(`\n### Thẻ nguồn kho — ${ten}\n\n| Mã | Trạng thái | Số lần thu | Lần gần nhất | Dòng | Tổng | Cảnh báo |\n|---|---|---|---|---|---|---|`);
  for (const [ma, t] of the) noi(`| ${ma} | ${t.status} | ${vi(t.d.lan_thu)} | ${t.d.lan_gan?.luc ?? "—"} | ${vi(t.d.lan_gan?.dong)} | ${vi(t.d.tong_dong)} | ${(t.d.canh_bao ?? []).map((x: Dong) => x.ma).join(", ") || "—"} |`);
  noi("");
};
const kiemS07Dung = async (c: pg.Client) => {
  const s = (await anhSo(c)).get("S07")!;
  kiem(s.status === "paused" && s.reason === LY_DO_S07 && s.resume_when === KHI_NAO_S07, "S07 sau 179 không mang đúng ba giá trị tạm dừng");
};

// ---------- E8 ba-o ----------
async function baO(c: pg.Client) {
  await datVeTruoc(c);
  const a0 = await anhSo(c);
  kiem(a0.size > 2 && soO(a0) > 0, "tập ô so rỗng");
  const doi = await thu(c, async () => {
    await c.query("UPDATE source_registry SET reason = 'c' || substr(reason, 2) WHERE code = 'S08'");
    const t = await anhSo(c);
    await ap179(c);
    return lechSo(t, await anhSo(c));
  });
  kiem(!doi.includes("S08.reason") && doi.includes("S08.note"), "đối chứng: sửa một ký tự reason mà 179 vẫn đổi reason (hoặc không đổi note)");
  noi(`Đối chứng sửa một ký tự reason: ô S08 đổi = ${doi.filter((x) => x.startsWith("S08.")).join(", ")} (reason giữ)`);
  await ap179(c);
  const a1 = await anhSo(c), s = a1.get("S08")!;
  const lech = lechSo(a0, a1);
  kiem(s.reason === null, "S08.reason sau 179 không phải NULL");
  kiem(s.note === NOTE_S08, "S08.note sau 179 không đúng câu mới");
  kiem(bang(s.stg_tables, BANG_S08), "S08.stg_tables sau 179 không đúng hai bảng");
  kiem(bang(lech.filter((x) => !x.startsWith("S07.")), ["S08.note", "S08.reason", "S08.stg_tables"]), `ô đổi ngoài dự kiến: ${lech.join(", ")}`);
  kiem(bang(lech.filter((x) => x.startsWith("S07.")), ["S07.reason", "S07.resume_when", "S07.status"]), "ô S07 đổi ngoài ba ô tạm dừng");
  await kiemS07Dung(c);
  noi(`Sau 179: so ${soO(a0)} ô trên ${a0.size} dòng, đổi ${lech.length}: ${lech.join(", ")}`);
  await lui179(c);
  const lechLui = lechSo(a0, await anhSo(c));
  kiem(lechLui.length === 0, `sau lui-179 còn lệch: ${lechLui.join(", ")}`);
  noi(`Sau lui-179: lệch ${lechLui.length} ô`);
}

// ---------- E3 the-s08 ----------
async function theS08(c: pg.Client) {
  const { tinhNguonKho } = await import("../../../pipeline/lib/nguon-kho.mjs");
  await datVeTruoc(c);
  const now = new Date();
  const t0 = await doKho(c, now);
  bangThe("trước 179", t0);
  await ap179(c);
  await kiemS07Dung(c);
  const t1 = await doKho(c, now);
  bangThe("sau 179", t1);
  const a = t0.get("S08")!, b = t1.get("S08")!, d = await demDocLap(c, "S08");
  kiem(a.status === "warn" && bang(a.d.canh_bao.map((x: Dong) => x.ma), ["chua-khai-bang-nap"]), "S08 trước 179 không phải warn với đúng một cảnh báo chua-khai-bang-nap");
  kiem(!b.d.canh_bao.some((x: Dong) => x.ma === "chua-khai-bang-nap"), "S08 sau 179 còn cảnh báo chua-khai-bang-nap");
  kiem(d.lanThu > 0, "đếm độc lập S08 ra 0 lần thu — phép so vô nghĩa");
  for (const l of soThe(b, d)) kiem(false, `S08 so đếm độc lập: ${l}`);
  kiem(b.status === trangThaiRieng(d), `S08 trạng thái ${b.status} ≠ tính riêng ${trangThaiRieng(d)}`);
  noi(`S08 đếm độc lập: ${vi(d.lanThu)} lần thu · gần nhất ${d.ganLuc} ${vi(d.ganDong)} dòng · lần trước ${vi(d.truocDong)} · tổng ${vi(d.tong)} · trạng thái ${trangThaiRieng(d)}`);
  const x = t0.get("S07")!, y = t1.get("S07")!;
  kiem(x.status !== "skip", "S07 trước 179 đã là skip");
  kiem(y.status === "skip" && y.d.trang_thai_nguon === "paused", "S07 sau 179 không phải skip/paused");
  for (const k of ["lan_thu", "lan_gan", "tong_dong"]) kiem(bang(x.d[k], y.d[k]), `S07.${k} đổi sau 179`);
  kiem(y.d.lan_thu > 0 && y.d.tong_dong > 0, "S07 không còn lần thu cuối và tổng dòng");
  const khac = [...t0.keys()].filter((ma) => ma !== "S07" && ma !== "S08");
  kiem(khac.length > 0 && t0.size === t1.size, "không có thẻ nguồn kho khác để so, hoặc số thẻ đổi");
  for (const ma of khac) kiem(bang(t0.get(ma), t1.get(ma)), `thẻ ${ma} đổi sau 179`);
  const lechBo = await thu(c, async () => {
    await c.query("UPDATE source_registry SET stg_tables = ARRAY['stg_s08_inventory'] WHERE code = 'S08'");
    const the = (await tinhNguonKho(c)).find((t: Dong) => t.code === "S08");
    return soThe({ d: the.detail }, d);
  });
  kiem(lechBo.some((l) => l.startsWith("tổng dòng")), "đối chứng: bỏ stg_s08_project mà phép so tổng dòng không lệch");
  noi(`Đối chứng bỏ stg_s08_project: ${lechBo.join("; ") || "không lệch"}`);
}

// ---------- E4 do-tuoi ----------
const SQL_Q1 = `SELECT DISTINCT ON (check_name, entity) check_name, entity, status FROM dq_check_results
   WHERE checked_at >= now() - interval '26 hours' ORDER BY check_name, entity, checked_at DESC`;
const truTap = (a: string[], b: string[]) => { const con = [...b]; return a.filter((x) => { const i = con.indexOf(x); if (i < 0) return true; con.splice(i, 1); return false; }); };
const khoaHang = (r: Dong) => `${r.code}/${r.city ?? "-"}`;
const lechHang = (a: Dong[], b: Dong[]) => {
  const x = new Map(a.map((r) => [khoaHang(r), r])), y = new Map(b.map((r) => [khoaHang(r), r]));
  return [...new Set([...x.keys(), ...y.keys()])].filter((k) => !bang(x.get(k), y.get(k)));
};
async function doTuoi(c: pg.Client) {
  const { readFreshness: banCli } = await import("../../../scripts/lib/freshness.mjs");
  const banApp = lay(await import("../../../app/src/lib/freshness.ts"), "readFreshness");
  const { dongDoQ1 } = await import("../../../scripts/lib/bao-cao-ngay.mjs");
  const { gom } = await import("../../../scripts/bao-cao-ngay.mjs");
  const { buocNguonKho } = await import("../../../pipeline/lib/nguon-kho.mjs");
  const now = new Date();
  const q1 = async (): Promise<string[]> => dongDoQ1((await c.query(SQL_Q1)).rows).map((r: Dong) => r.nhan).sort();
  const chup = async () => {
    const { ngu } = await gom(c, { now });
    return { cli: (await banCli(c, { now })) as Dong[], app: (await banApp(c, { now })) as Dong[], q1: await q1(), qua: [...(ngu.freshnessBad ?? []), ...(ngu.daBiet ?? [])] as string[] };
  };
  await datVeTruoc(c);
  kiem(bang((await anhSo(c)).get("S08")!.stg_tables, []), "phía trước: stg_tables S08 không rỗng");
  await doKho(c, now);
  const a = await chup();
  await ap179(c);
  await kiemS07Dung(c);
  kiem(bang((await anhSo(c)).get("S08")!.stg_tables, BANG_S08), "phía sau: stg_tables S08 không đúng hai bảng");
  await doKho(c, now);
  const b = await chup();
  for (const ban of ["cli", "app"] as const) {
    const so = (ds: Dong[], ma: string) => ds.filter((r) => r.code === ma).length;
    kiem(so(a[ban], "S07") === 1 && so(b[ban], "S07") === 0, `bản ${ban}: hàng S07 trước ${so(a[ban], "S07")}, sau ${so(b[ban], "S07")} (mong 1, 0)`);
    kiem(so(a[ban], "S08") > 0 && so(b[ban], "S08") > 0, `bản ${ban}: không có hàng S08`);
    const l = lechHang(a[ban].filter((r) => r.code !== "S07"), b[ban]);
    kiem(bang(a[ban].filter((r) => r.code !== "S07"), b[ban]), `bản ${ban}: hàng ngoài S07 lệch: ${l.join(", ")}`);
    noi(`Độ tươi bản ${ban}: trước ${a[ban].length} hàng, sau ${b[ban].length}; S07 ở phía trước: ${a[ban].filter((r) => r.code === "S07").map(khoaHang).join(", ")}`);
  }
  kiem(bang(a.q1, b.q1), `tập kiểm đỏ Q1 đổi: thêm ${truTap(b.q1, a.q1).join(", ") || "—"}, bớt ${truTap(a.q1, b.q1).join(", ") || "—"}`);
  const bot = truTap(a.qua, b.qua), them = truTap(b.qua, a.qua);
  kiem(bot.length === 1 && bot[0].startsWith("S07/vn ") && them.length === 0, `báo cáo ngày: bớt «${bot.join("; ")}», thêm «${them.join("; ")}» (mong bớt đúng một mục S07/vn)`);
  noi(`Q1: ${a.q1.length} kiểm đỏ ở cả hai phía. Báo cáo ngày quá hạn: ${a.qua.length} → ${b.qua.length}, bớt: ${bot.join("; ")}`);

  const nhip = await thu(c, async () => {
    await c.query("UPDATE source_registry SET cadence_hours = 1 WHERE code = 'S08'");
    return [lechHang(b.cli, await banCli(c, { now })), lechHang(b.app, await banApp(c, { now }))];
  });
  kiem(nhip.every((l) => l.length > 0 && l.every((k) => k.startsWith("S08/"))), `đối chứng nhịp S08 = 1: phép so gọi ${nhip.flat().join(", ") || "không hàng nào"}`);
  const cay = await thu(c, async () => {
    await c.query("INSERT INTO dq_check_results (checked_at, check_name, entity, status, detail) VALUES (now(), 'ht11-doi-chung', 'S08', 'fail', '{}')");
    return truTap(await q1(), b.q1);
  });
  kiem(bang(cay, ["ht11-doi-chung:S08"]), `đối chứng cấy kiểm đỏ: phép so gọi ${cay.join(", ") || "không gì"}`);
  const rut = await thu(c, async () => {
    const d = await demDocLap(c, "S08");
    const giu = Math.floor((d.truocDong ?? 0) * 0.94);
    // Bớt dòng của lần gần nhất tới còn 94% lần trước, bảng tồn trước rồi bảng dự án.
    let con = d.ganDong - giu;
    for (const t of BANG_S08) if (con > 0) con -= (await c.query(`DELETE FROM ${t} WHERE ctid = ANY (ARRAY(SELECT ctid FROM ${t} WHERE snapshot_id::text = $1 LIMIT $2))`, [d.snapGan, con])).rowCount ?? 0;
    await buocNguonKho({ client: c, write: true, now });
    const { rows: [r] } = await c.query("SELECT status FROM dq_check_results WHERE check_name = 'kho-luot-thu' AND entity = 'S08' ORDER BY checked_at DESC, id DESC LIMIT 1");
    return { status: r?.status, q1: await q1() };
  });
  kiem(rut.status === "fail" && bang(rut.q1, b.q1), `đối chứng S08 co rút 6%: thẻ ${rut.status}, tập Q1 ${bang(rut.q1, b.q1) ? "giữ" : "đổi"}`);
  noi(`Đối chứng: nhịp S08 = 1 → ${nhip[0].join(", ")} · cấy kiểm đỏ → ${cay.join(", ")} · co rút 6% → thẻ S08 ${rut.status}, Q1 giữ`);
}

// ---------- E5 s11-s07 ----------
// Trần thời gian: lệnh con treo thì lượt đo đỏ có tên lệnh, không đứng giữ khe chấm (sự cố 22/12, 66 phút).
const TRAN_CON_MS = 10 * 60_000;
const TRAN_LUOT_MS = (process.argv[2] === "s07-con-nguyen" ? 25 : 15) * 60_000;
function moiTruong(them: Record<string, string> = {}) {
  const { WEBHOOK_URL: _bo, NODE_TEST_CONTEXT: _bo2, ...con } = process.env;
  return { ...con, DATABASE_URL: URL_, ...them } as NodeJS.ProcessEnv;
}
function goi(doi: string[], them?: Record<string, string>) {
  const r = spawnSync(process.execPath, doi, { cwd: GOC, env: moiTruong(them), encoding: "utf8", maxBuffer: 256 * 1024 * 1024, timeout: TRAN_CON_MS, detached: true } as SpawnSyncOptionsWithStringEncoding);
  if ((r.error as NodeJS.ErrnoException | undefined)?.code === "ETIMEDOUT") {
    // node --test chết vì tín hiệu để lại tiến trình con: diệt cả nhóm.
    try { process.kill(-r.pid, "SIGKILL"); } catch { /* nhóm đã thoát */ }
    throw new Error(`quá trần ${TRAN_CON_MS / 60000} phút: node ${doi.join(" ")}`);
  }
  return { ma: r.status, out: r.stdout ?? "", err: r.stderr ?? "" };
}
async function s11S07(c: pg.Client) {
  const now = new Date().toISOString();
  const chup = () => {
    const chu = goi(["scripts/check-freshness.mjs", "--now", now]), js = goi(["scripts/check-freshness.mjs", "--json", "--now", now]);
    let hang: Dong[] = [];
    try { hang = JSON.parse(js.out); } catch { kiem(false, "check-freshness --json không in mảng JSON"); }
    // Chỉ dòng nguồn: dòng sao lưu, nhịp sống S03, đồng bộ cloud đo máy thật, không thuộc hàng này.
    return { dong: `${chu.out}\n${chu.err}`.split("\n").map((l) => l.trim()).filter((l) => /^S\d\d[/:]/.test(l)), hang, ma: [chu.ma, js.ma] };
  };
  const cua = (x: ReturnType<typeof chup>, ma: string) => [x.dong.filter((l) => l.startsWith(ma)).length, x.hang.filter((r) => r.code === ma).length];
  await datVeTruoc(c);
  const a = chup();
  await ap179(c);
  await kiemS07Dung(c);
  const b = chup();
  kiem(bang(cua(a, "S07"), [1, 1]) && a.dong.some((l) => l.startsWith("S07") && l.includes("quá hạn")), `trước 179: dòng S07 (chữ, json) = ${cua(a, "S07")}, mong đúng một dòng quá hạn`);
  kiem(bang(cua(b, "S07"), [0, 0]), `sau 179: còn dòng S07 (chữ, json) = ${cua(b, "S07")}`);
  kiem(bang(cua(b, "S11"), [0, 0]), `sau 179: có dòng S11 (chữ, json) = ${cua(b, "S11")}`);
  kiem(b.hang.length > 0, "sau 179: 0 hàng đo được");
  kiem(bang(a.dong.filter((l) => !l.startsWith("S07")), b.dong) && bang(a.hang.filter((r) => r.code !== "S07"), b.hang), "dòng của mã khác đổi sau 179");
  const so = await anhSo(c);
  for (const ma of ["S07", "S11"]) kiem(so.get(ma)?.status === "paused" && (so.get(ma)?.reason ?? "").trim() !== "", `sổ: ${ma} không phải paused kèm lý do`);
  noi(`check-freshness: trước ${a.hang.length} hàng (thoát ${a.ma}), sau ${b.hang.length} hàng (thoát ${b.ma}); mã thoát không phải điều kiện`);
  noi(`Dòng quá hạn còn lại sau 179: ${b.dong.join(" · ") || "không có"}`);
  for (const ma of ["S11", "S07"]) {
    const cu = so.get(ma)!.status;
    await c.query("UPDATE source_registry SET status = 'active' WHERE code = $1", [ma]);
    const x = chup();
    await c.query("UPDATE source_registry SET status = $2 WHERE code = $1", [ma, cu]);
    kiem(cua(x, ma)[1] > 0, `đối chứng: đổi ${ma} thành active mà đầu ra không có hàng ${ma}`);
    noi(`Đối chứng ${ma} active: dòng (chữ, json) = ${cua(x, ma)}`);
  }
}

// ---------- E9 test-so-nguon ----------
async function testSoNguon(c: pg.Client) {
  const chay = (tep: string) => {
    const r = goi(["--test", "--test-reporter=tap", tep]);
    const ca = [...r.out.matchAll(/^\s*(not ok|ok) \d+ - (.*)$/gm)].map((m) => ({ dat: m[1] === "ok", ten: m[2].replace(/\s*# (SKIP|TODO).*$/, ""), bo: /# SKIP/.test(m[2]) }));
    const dem = (k: string) => Number(r.out.match(new RegExp(`^# ${k} (\\d+)`, "m"))?.[1] ?? NaN);
    return { ...r, ca, pass: dem("pass"), fail: dem("fail"), skipped: dem("skipped") };
  };
  const khoi = (r: ReturnType<typeof chay>) => r.ca.filter((x) => /^(chiều đỏ )?NK-AC-1[ :]/.test(x.ten) && x.ten !== "NK-AC-1 migration 122");
  const luotSo = (ten: string) => {
    const r = chay("scripts/so-nguon-kho.test.mjs"), k = khoi(r), daChay = k.filter((x) => !x.bo).length;
    kiem(daChay > 0, `${ten}: khối NK-AC-1 chạy 0 ca`);
    noi(`so-nguon-kho · ${ten}: ${r.pass} đạt, ${r.fail} đỏ, ${r.skipped} bỏ qua; khối NK-AC-1 ${daChay} ca chạy, ${k.length - daChay} bỏ qua`);
    return { r, k };
  };
  const xanh = (ten: string) => {
    const { r, k } = luotSo(ten);
    kiem(r.fail === 0 && r.ma === 0, `${ten}: ${r.fail} ca đỏ (${r.ca.filter((x) => !x.dat).map((x) => x.ten).join("; ")})`);
    kiem(k.every((x) => !x.bo), `${ten}: khối NK-AC-1 có ca bỏ qua`);
    kiem(k.some((x) => x.dat && !x.bo && x.ten.includes("bảng mong đợi lệch một nhịp")), `${ten}: ca «bảng mong đợi lệch một nhịp» không xanh`);
  };
  const hong = (ten: string, chuoi: string) => {
    const { r, k } = luotSo(ten);
    kiem(k.some((x) => !x.dat), `${ten}: khối NK-AC-1 không có ca đỏ`);
    kiem(`${r.out}${r.err}`.includes(chuoi), `${ten}: đầu ra không có «${chuoi}»`);
  };
  // Chạy TRỌN tệp rồi chấm riêng khối NK5-AC-7: lọc bằng --test-name-pattern thì Node 24.21 không gọi after() của tệp, kết nối DB
  // không đóng và tiến trình đứng mãi; --test-force-exit thì mất kết quả từng ca. Ca đỏ ở khối khác chỉ tính khi 179 làm nó đỏ.
  const doKhac: string[][] = [];
  const nk5 = (ten: string) => {
    const r = chay("scripts/check-freshness.test.mjs"), cua = r.ca.filter((x) => x.ten.includes("NK5-AC-7"));
    const daChay = cua.filter((x) => !x.bo).length, hong = cua.filter((x) => !x.dat), bo = cua.length - daChay;
    kiem(daChay > 0 && hong.length === 0 && bo === 0, `NK5-AC-7 ${ten}: ${daChay} ca chạy, ${hong.length} đỏ, ${bo} bỏ qua (${hong.map((x) => x.ten).join("; ")})`);
    kiem(r.pass > 0, `check-freshness ${ten}: không đọc được tổng kết của tệp`);
    doKhac.push(r.ca.filter((x) => !x.dat && !x.ten.includes("NK5-AC-7")).map((x) => x.ten));
    noi(`check-freshness NK5-AC-7 · ${ten}: ${daChay} ca chạy, ${hong.length} đỏ, ${bo} bỏ qua; trọn tệp ${r.pass} đạt, ${r.fail} đỏ, ${r.skipped} bỏ qua`);
  };
  await datVeTruoc(c);
  xanh("trước 179"); nk5("trước 179");
  await ap179(c);
  await kiemS07Dung(c);
  xanh("sau 179"); nk5("sau 179");
  const doMoi = doKhac[1].filter((x) => !doKhac[0].includes(x));
  kiem(doMoi.length === 0, `check-freshness: 179 làm đỏ thêm ${doMoi.join("; ")}`);
  await c.query("UPDATE source_registry SET stg_tables = ARRAY['stg_s08_inventory'] WHERE code = 'S08'");
  hong("S08 khai một bảng", "S08: stg_tables lệch bảng mong đợi");
  await c.query("UPDATE source_registry SET stg_tables = $1 WHERE code = 'S08'", [BANG_S08]);
  await c.query("UPDATE source_registry SET cadence_hours = NULL WHERE code = 'S07'");
  hong("S07 nhịp NULL", "S07: cadence_hours lệch bảng mong đợi");
}

// ---------- E11 s07-con-nguyen ----------
/** Khoá xếp chữ, mảng xếp theo nội dung: thứ tự trả về của câu SQL không tính là khác. */
const chuan = (v: any): any => {
  if (v instanceof Date) return v.toISOString();
  if (Array.isArray(v)) return v.map(chuan).map((x) => [JSON.stringify(x) ?? "null", x] as const).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((x) => x[1]);
  if (v && typeof v === "object") return Object.fromEntries(Object.keys(v).sort().map((k) => [k, chuan(v[k])]));
  return v;
};
const bam = (v: unknown) => createHash("sha256").update(JSON.stringify(chuan(v)) ?? "null").digest("hex");
const TAP: Record<string, string> = {
  ...Object.fromEntries(BANG_S07.map((b) => [b, `SELECT to_jsonb(t) AS j FROM ${b} t`])),
  "airbnb_snapshots (S07)": `SELECT to_jsonb(s) AS j FROM airbnb_snapshots s WHERE ${SQL_LA_S07}`,
  "project_links (S07)": "SELECT to_jsonb(t) AS j FROM project_links t WHERE source = 'S07'",
  "registry_aliases (S07)": "SELECT to_jsonb(t) AS j FROM registry_aliases t WHERE source = 'S07'",
};
async function bamTap(c: pg.Client) {
  const ra: Record<string, { n: number; h: string }> = {};
  for (const [ten, sql] of Object.entries(TAP)) {
    const { rows: [r] } = await c.query(`SELECT count(*)::int AS n, md5(coalesce(string_agg(h, '' ORDER BY h), '')) AS h FROM (SELECT md5(j::text) AS h FROM (${sql}) x) y`);
    ra[ten] = { n: r.n, h: r.h };
  }
  return ra;
}
const lechTap = <T,>(a: Record<string, T>, b: Record<string, T>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !bang(a[k], b[k]));

/** Gói cloud của một lượt khô trọn: băm nội dung từng bảng; dq_check_results giữ từng dòng (bỏ `id` do sổ cấp số). */
async function goiCloud(fill?: string[]) {
  const { syncOnce, execKho, localTypes } = await import("../../../pipeline/sync-cloud.mjs");
  const local = new pg.Client({ connectionString: URL_, types: localTypes, options: "-c default_transaction_read_only=on" });
  await local.connect();
  try {
    const r = await syncOnce({ local, exec: execKho, log: () => {}, kho: true, kieu: "tron", so: { trangThai: "rong", bang: new Map() }, ...(fill ? { fill } : {}) });
    const bangBam: Record<string, { n: number; h: string }> = {};
    const dq = new Map<string, string>();
    for (const [t, rows] of r.data as Map<string, string[]>) {
      if (t === "dq_check_results") for (const j of rows) {
        const { id: _id, ...d } = JSON.parse(j);
        dq.set(`${d.check_name}:${d.entity}@${d.checked_at}`, JSON.stringify(chuan(d)));
      } else {
        const h = createHash("sha256");
        for (const x of rows.map((j) => createHash("sha1").update(j).digest("latin1")).sort()) h.update(x, "latin1");
        bangBam[t] = { n: rows.length, h: h.digest("hex") };
      }
    }
    return { bang: bangBam, dq };
  } finally { await local.end(); }
}

// Trường theo giờ đọc (đồng hồ của lượt, hoặc cửa sổ now() trong SQL): hai lượt cách nhau vài phút khác nhau dù sổ không đổi.
const BO_GIO = ["pushedAt", "measured_at", "items_24h", "realPosts7d", "mockPosts7d"];
const boGio = (v: any, duong = ""): any => {
  if (Array.isArray(v)) return v.map((x) => boGio(x, `${duong}[]`));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).filter(([k]) => !BO_GIO.includes(k) && `${duong}.${k}` !== ".rotation.next").map(([k, x]) => [k, boGio(x, `${duong}.${k}`)]));
  return v;
};
const duongLech = (a: any, b: any, d = ""): string[] => {
  if (bang(a, b)) return [];
  if (a && b && typeof a === "object" && typeof b === "object" && Array.isArray(a) === Array.isArray(b))
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => duongLech(a[k], b[k], `${d}.${k}`));
  return [d || "."];
};
function banTin(now: Date, tam: string, ten: string): Dong {
  const ra = join(tam, `${ten}.json`);
  // Thư mục nhà, gốc nhật ký và launchctl giả: bản tin chỉ phản ánh DB bản chép, không đọc cấu hình hay khoá của máy.
  const r = goi(["pipeline/push-ops-facts.mjs", "--kho", "--ra", ra], {
    HOME: tam, ONEINVEST_ROOT: tam, OPENCLAW_LOG_DIR: tam, LAUNCHCTL: "/usr/bin/true", ONEINVEST_CRON_DIR: join(GOC, "pipeline/cron"), OPS_FACTS_NOW: now.toISOString(),
  });
  if (r.ma !== 0) kiem(false, `push-ops-facts --kho phía ${ten} thoát ${r.ma}`);
  return JSON.parse(readFileSync(ra, "utf8"));
}

async function s07ConNguyen(c: pg.Client) {
  const { docBanGhi } = await import("../../../pipeline/lib/ban-ghi-nguon.mjs");
  // app/src/lib/db.ts đọc DATABASE_URL lúc nạp: tên DB đã kiểm ở đầu tệp.
  const docDanhBa = lay(await import("../../../app/src/lib/ops/registry/doc.ts"), "docDanhBa");
  const getPublicProject = lay(await import("../../../app/src/lib/projects-public.ts"), "getPublicProject");
  const now = new Date();
  const tam = mkdtempSync(join(tmpdir(), "ht11-"));
  try {
    const { rows: ds } = await c.query(`SELECT slug FROM project_public_profiles WHERE project_node_id::text IN
      (SELECT asset_node_id::text FROM project_links WHERE source = 'S07' AND asset_node_id IS NOT NULL) ORDER BY slug COLLATE "C" LIMIT 20`);
    const chup = async (ten: string) => {
      const duAn: Record<string, string> = {};
      let rong = 0;
      for (const { slug } of ds) { const p = await getPublicProject(slug); if (!p) rong++; duAn[slug] = bam(p); }
      const banGhi = await docBanGhi(c, "S07");
      const danhBa = await docDanhBa();
      await doKho(c, now);
      const t = Date.now(), cloud = await goiCloud();
      noi(`Phía ${ten}: ${banGhi.length} bản ghi S07, ${danhBa.nut.length} nút danh bạ, ${ds.length - rong}/${ds.length} dự án công khai, gói cloud ${Object.keys(cloud.bang).length + 1} bảng (${Math.round((Date.now() - t) / 1000)} giây)`);
      return { tap: await bamTap(c), nBanGhi: banGhi.length, nNut: danhBa.nut.length, rong, bo: { docBanGhi: bam(banGhi), docDanhBa: bam(danhBa), ...duAn }, cloud, tin: banTin(now, tam, ten) };
    };
    await datVeTruoc(c);
    const a = await chup("truoc");
    await ap179(c);
    await kiemS07Dung(c);
    const b = await chup("sau");

    for (const [ten, v] of Object.entries(a.tap)) kiem(v.n > 0, `tập ${ten} rỗng — phép so vô nghĩa`);
    kiem(lechTap(a.tap, b.tap).length === 0, `dữ liệu S07 đổi: ${lechTap(a.tap, b.tap).join(", ")}`);
    kiem(a.nBanGhi > 0 && a.nNut > 0 && ds.length > 0 && a.rong === 0, `bộ đọc rỗng: ${a.nBanGhi} bản ghi, ${a.nNut} nút, ${ds.length - a.rong}/${ds.length} dự án`);
    kiem(lechTap(a.bo, b.bo).length === 0, `đầu ra bộ đọc đổi: ${lechTap(a.bo, b.bo).join(", ")}`);
    noi(`Dữ liệu S07: ${Object.entries(b.tap).map(([t, v]) => `${t} ${vi(v.n)}`).join(" · ")} — băm bằng nhau hai phía`);

    const lechBang = lechTap(a.cloud.bang, b.cloud.bang);
    kiem(Object.keys(a.cloud.bang).length > 5 && a.cloud.dq.size > 0, "gói cloud gần như rỗng");
    kiem(lechBang.length === 0, `gói cloud: bảng ngoài dq_check_results đổi: ${lechBang.join(", ")}`);
    const dongDq = [...new Set([...a.cloud.dq.keys(), ...b.cloud.dq.keys()])].filter((k) => a.cloud.dq.get(k) !== b.cloud.dq.get(k)).map((k) => k.split("@")[0]).sort();
    kiem(bang(dongDq, ["kho-luot-thu:S07", "kho-luot-thu:S08"]), `gói cloud: dòng dq_check_results đổi = ${dongDq.join(", ") || "không dòng nào"} (mong đúng S07, S08 của kho-luot-thu)`);
    noi(`Gói cloud: ${Object.keys(a.cloud.bang).length} bảng bằng nhau; dq_check_results đổi ${dongDq.join(", ")}`);

    const x = boGio(a.tin), y = boGio(b.tin);
    const s07 = x.sourceRuns.find((r: Dong) => r.code === "S07");
    kiem(s07?.status === "active" && x.blocks.freshness.rows?.filter((r: Dong) => r.code === "S07").length === 1, "bản tin phía trước: S07 không active hoặc không có đúng một hàng độ tươi");
    const mong = structuredClone(x);
    mong.sourceRuns.find((r: Dong) => r.code === "S07").status = "paused";
    mong.blocks.freshness.rows = (mong.blocks.freshness.rows ?? []).filter((r: Dong) => r.code !== "S07");
    const khac = duongLech(mong, y);
    kiem(khac.length === 0, `bản tin khác ngoài hai chỗ của S07: ${khac.slice(0, 12).join(", ")}`);
    const chu = JSON.stringify(b.tin);
    kiem(![LY_DO_S07, KHI_NAO_S07, "ngừng thu theo lời"].some((s) => chu.includes(s)), "bản tin mang câu lý do của S07");
    noi(`Bản tin: khác đúng sourceRuns S07.status và hàng S07 của blocks.freshness; trường giờ đã bỏ: ${[...BO_GIO, "rotation.next"].join(", ")}; khối không đo được ở bản chép: ${Object.entries(b.tin.blocks).filter(([, v]: any) => v.error).map(([k]) => k).join(", ") || "không"}`);

    // Đối chứng 1: xoá dòng dự án mới nhất của một mã có cả thẻ lẫn trang, hoàn lại sau khi đo.
    const mat = await thu(c, async () => {
      const { rowCount } = await c.query(`DELETE FROM stg_s07_project WHERE ctid = (SELECT ctid FROM stg_s07_project WHERE latitude IS NOT NULL ORDER BY pj_id, captured_at DESC LIMIT 1)`);
      return { rowCount, tap: lechTap(b.tap, await bamTap(c)), doc: bam(await docBanGhi(c, "S07")) !== b.bo.docBanGhi };
    });
    kiem(mat.rowCount === 1 && bang(mat.tap, ["stg_s07_project"]) && mat.doc, `đối chứng xoá một dòng: phép so gọi ${mat.tap.join(", ") || "không bảng nào"}, docBanGhi ${mat.doc ? "lệch" : "không lệch"}`);
    // Đối chứng 2: sửa một ô chữ của một nút danh bạ, giữ số dòng. Ghi thật vì syncOnce đọc bằng client riêng; bản chép sắp xoá.
    const { rowCount: sua } = await c.query("UPDATE asset_nodes SET name = name || ' ·' WHERE id = (SELECT min(id) FROM asset_nodes)");
    const g = await goiCloud(["asset_nodes"]);
    const n0 = b.cloud.bang.asset_nodes, n1 = g.bang.asset_nodes;
    kiem(sua === 1 && n0 && n1 && n0.n === n1.n && n0.h !== n1.h, "đối chứng sửa một ô danh bạ: phép so gói cloud không gọi asset_nodes, hoặc số dòng đổi");
    noi(`Đối chứng: xoá một dòng → ${mat.tap.join(", ")}, docBanGhi lệch · sửa một ô chữ → asset_nodes lệch, số dòng giữ ${vi(n1?.n)}`);
  } finally { rmSync(tam, { recursive: true, force: true }); }
}

// ---------- E7 doi-chieu ----------
async function doiChieu(c: pg.Client) {
  const so = await anhSo(c);
  noi("| Mã | Trạng thái sổ | Nhãn mong đợi | Lần thu gần nhất (UTC) | Dòng | Lần trước | Biến động | Tổng dòng | Số lần thu |\n|---|---|---|---|---|---|---|---|---|");
  for (const ma of ["S08", "S07"] as const) {
    const d = await demDocLap(c, ma), dung = so.get(ma)?.status !== "active";
    const nhan = dung ? "Tạm dừng, «Không đo»" : trangThaiRieng(d) === "pass" ? "đạt" : "đỏ";
    const bd = d.truocDong ? `${vi(d.ganDong - d.truocDong)} (${(((d.ganDong - d.truocDong) / d.truocDong) * 100).toFixed(1).replace(".", ",")}%)` : "—";
    kiem(d.lanThu > 0, `${ma}: 0 lần thu`);
    noi(`| ${ma} | ${so.get(ma)?.status} | ${nhan} | ${d.ganLuc} | ${vi(d.ganDong)} | ${vi(d.truocDong)} | ${bd} | ${vi(d.tong)} | ${vi(d.lanThu)} |`);
  }
}

const LENH: Record<string, [string, (c: pg.Client) => Promise<void>]> = {
  "ba-o": ["E8 ba ô S08 trên dòng thật", baO],
  "the-s08": ["E3 thẻ S08, S07", theS08],
  "do-tuoi": ["E4 độ tươi và báo cáo ngày", doTuoi],
  "s11-s07": ["E5 check-freshness", s11S07],
  "test-so-nguon": ["E9 test sổ nguồn", testSoNguon],
  "s07-con-nguyen": ["E11 dữ liệu S07 còn nguyên", s07ConNguyen],
  "doi-chieu": ["E7 bảng đối chiếu", doiChieu],
};
const ten = process.argv[2] ?? "";
if (!Object.hasOwn(LENH, ten) || process.argv.length > 3) { console.error(`cách dùng: ban-chep.mts <${Object.keys(LENH).join("|")}>`); process.exit(2); }
if (ten !== "doi-chieu" && URL_.endsWith("/oneinvest_ht11")) { console.error("ban-chep: oneinvest_ht11 chỉ nhận doi-chieu"); process.exit(2); }
const c = new pg.Client({ connectionString: URL_, statement_timeout: TRAN_CON_MS });
await c.connect();
setTimeout(() => { console.error(`ban-chep: quá trần ${TRAN_LUOT_MS / 60000} phút của lượt ${ten}`); process.exit(1); }, TRAN_LUOT_MS).unref();
const t0 = Date.now();
noi(`# HT11 thẻ S08 có số thật — ${LENH[ten][0]}\n\nLúc: ${new Date().toISOString()}\n`);
try { await LENH[ten][1](c); } catch (e: any) { loi.push(`lỗi khi đo: ${e.message}`); console.error(e.stack); }
noi(loi.length ? `\n## Lệch (${loi.length})\n\n${loi.map((x) => `- ${x}`).join("\n")}` : `\nKhớp hết (${Math.round((Date.now() - t0) / 1000)} giây).`);
mkdirSync(RA, { recursive: true });
writeFileSync(join(RA, ten === "doi-chieu" ? "e7-doi-chieu.md" : `ban-chep-${ten}.md`), `${nhatKy.join("\n")}\n`);
await c.end().catch(() => {});
process.exit(loi.length ? 1 : 0);
