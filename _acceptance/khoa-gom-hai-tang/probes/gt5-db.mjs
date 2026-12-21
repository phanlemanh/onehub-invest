#!/usr/bin/env node
// GT5 khoa-gom-hai-tang — lệnh con đo trên BẢN CHÉP DB máy thu (DATABASE_URL phải là oneinvest_gt5_*; DB chung bị từ chối).
//   chup <tệp.json>                       chụp thành phần tin S03 đang sống: offer_id → post_ids đã sắp; kèm <tệp.json>.ban-ghi.json =
//                                         mọi bản ghi tin S03 kể cả đã nghỉ (offer_id → [khoá gốc, nghỉ 0|1, post_ids]) — trạng thái
//                                         trước lượt nạp kế, để `treo` dựng lại luật thừa kế khoá (PL14) độc lập với offer-key.mjs
//   so-sanh <a.json> <b.json> bang|khac|thanh-phan
//                                         so hai bản chụp; bang: thoát 1 ghim offer_id lệch; khac: thoát 1 khi giống hệt;
//                                         thanh-phan: thoát 1 khi tập thành phần tin (bộ bài của từng tin) khác, bỏ qua offer_id —
//                                         «tắt lại thì quay về khoá cũ» của AC-7 (khoá = khoá gom; mã tin đo riêng bằng treo)
//   cong-tac bat|tat <lý do>              ghi một dòng ops_audit gom-tin:hai-tang
//   treo <truoc.json>                     <truoc.json> là bản chụp NGAY TRƯỚC lượt nạp vừa chạy. Đo ba luật của AC-7 (sửa sau vòng 7):
//                                         (1) mỗi offer_id cũ còn sống; hoặc nghỉ với superseded_by trỏ ĐÚNG tin sống nhận nhiều bài của nó
//                                         nhất (hoà → offer_id nhỏ nhất, như đối soát 101); hoặc nghỉ không nối khi không bài nào của nó
//                                         còn trong tin sống (rời kho — S4 vòng 3). (2) Luật thừa kế đa số (PL14), cần <truoc.json>.ban-ghi.json:
//                                         mỗi cặp (tin sống T, bản ghi khoá mới k) có n bài chung mà T không mang k thì phải có lý do của lối
//                                         nhận tham lam — T đã nhận một khoá có ≥ n bài chung, hoặc tin sống mang k có ≥ n bài chung với k.
//                                         Thoát 1 ghim offer_id ở mọi vi phạm.
//   treo --chuoi <truoc.json>             <truoc.json> cũ hơn lượt trước đó (vd đường chuẩn sau bật rồi tắt): mỗi offer_id cũ còn sống,
//                                         hoặc chuỗi superseded_by của nó dừng ở một tin sống, hoặc dừng ở một tin nghỉ không nối (tin
//                                         ấy rời kho ở lượt của nó); trỏ bản ghi không có hay lặp vòng là treo. Chế độ này chỉ đo tính
//                                         toàn vẹn của chuỗi — đích đa số, rời kho đúng, thừa kế đo chặt ở từng lượt bằng `treo` không cờ.
//   bang-doi <tệp.tsv> <truoc.json> <sau.json>  bảng đổi theo bài khớp hai bản chụp (mọi bài đổi tin có một dòng, không dòng thừa)
//   nhan <nguồn> <đích>                   CREATE DATABASE <đích> TEMPLATE <nguồn> (cả hai oneinvest_gt5_*); kiểm chỗ trống trước (du-cho)
//   xoa [--cho <giây>] <tên>              DROP DATABASE oneinvest_gt5_* nếu có; --cho: DB không nhận kết nối thì thử lại mỗi 15 giây tới hạn
//   doi-ten <cũ> <mới>                    ALTER DATABASE … RENAME (cả hai oneinvest_gt5_*) — ca cuối dùng chính bản chép, không nhân thêm
//   du-cho [--bo-staging] <DB nguồn>      rào an toàn (không phải phép đo của hợp đồng): ổ dữ liệu Postgres (docker exec GT5_CONTAINER,
//                                         mặc định one-invest-db) phải còn ≥ 2 × cỡ bản chép + 2G đệm WAL, không thì thoát 2. Cỡ bản chép
//                                         đo mỗi lần chạy: cỡ DB nguồn, trừ dữ liệu hai bảng staging db/db-thu.sh bỏ khi có --bo-staging
//                                         (đường chép bằng pg_dump; nhân TEMPLATE chép trọn). Sự cố 18/12: E9 chép bốn bản 7G cùng lúc, ổ
//                                         colima đầy, DB máy thu sập; giám sát phán ngưỡng theo cỡ bản chép thật cùng đêm
//   ghi-so <tên> · quet                   sổ DB thử (GT5_SO_DB, mặc định ~/.local/share/onehub/gt5-db-thu/<tên> chứa pid chủ GT5_CHU_PID):
//                                         nhan/doi-ten/ghi-so ghi, xoa gạch; quet xoá DB của chủ đã thoát — lối dọn khi trap EXIT mất kết nối
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { xetNoi, xetThuaKe } from "./gt5-duong-noi.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const pg = (await import(join(ROOT, "pipeline/node_modules/pg/lib/index.js"))).default;
const URL_ = process.env.DATABASE_URL ?? "";
const TEN_DB = (u) => u.replace(/\?.*$/, "").split("/").pop();
const laThu = (t) => /^oneinvest_gt5_[a-z0-9_]+$/.test(t);
const [lenh, ...a] = process.argv.slice(2);

const ket = async (fn, url = URL_) => {
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try { return await fn(c); } finally { await c.end(); }
};
const QUAN_TRI = URL_.replace(/\/[^/?]+(\?|$)/, "/postgres$1") || "postgres://oneinvest:oneinvest@localhost:5433/postgres";
const SO = process.env.GT5_SO_DB ?? join(homedir(), ".local/share/onehub/gt5-db-thu");
const CHU = process.env.GT5_CHU_PID ?? String(process.ppid);
const soGhi = (t) => { mkdirSync(SO, { recursive: true }); writeFileSync(join(SO, t), `${CHU}\n`); };
const soGach = (t) => rmSync(join(SO, t), { force: true });
const conSong = (pid) => { try { process.kill(Number(pid), 0); return true; } catch (e) { return e.code === "EPERM"; } };
const gb = (n) => `${(Number(n) / 2 ** 30).toFixed(1)}G`;
const ngu = (ms) => new Promise((r) => setTimeout(r, ms));
const BO_STAGING = ["stg_calendar", "stg_abnb_nights"]; // cùng danh sách --exclude-table-data của db/db-thu.sh
const DEM_WAL = 2 * 2 ** 30;
async function duCho(nguon, boStaging = false) {
  const tong = await ket(async (c) => (await c.query("SELECT pg_database_size($1)::bigint AS n", [nguon])).rows[0]?.n, QUAN_TRI);
  let bo = 0;
  if (boStaging && tong != null) {
    const urlNguon = QUAN_TRI.replace(/\/postgres(\?|$)/, `/${nguon}$1`);
    bo = await ket(async (c) => Number((await c.query(
      "SELECT COALESCE(sum(pg_total_relation_size(to_regclass(t))), 0)::bigint AS n FROM unnest($1::text[]) t WHERE to_regclass(t) IS NOT NULL",
      [BO_STAGING])).rows[0].n), urlNguon);
  }
  const co = tong == null ? null : Number(tong) - bo;
  let trong = NaN;
  try {
    trong = Number(execFileSync("docker", ["exec", process.env.GT5_CONTAINER ?? "one-invest-db", "df", "-B1", "--output=avail", "/var/lib/postgresql"],
      { encoding: "utf8" }).trim().split("\n").pop());
  } catch { /* đo không được → dừng dưới đây */ }
  if (!Number.isFinite(trong) || co == null) { console.error(`ĐỎ: không đo được chỗ trống ổ DB hay cỡ ${nguon} — dừng, không chép`); process.exit(2); }
  const can = 2 * co + DEM_WAL;
  const moTa = `bản chép ${gb(co)} (${nguon} ${gb(tong)}${bo ? `, bỏ staging ${gb(bo)}` : ""}) · cần 2 × bản chép + 2.0G = ${gb(can)}`;
  if (trong < can) { console.error(`ĐỎ: ổ DB còn ${gb(trong)} · ${moTa} — dừng, không chép`); process.exit(2); }
  console.log(`chỗ trống: ổ DB còn ${gb(trong)} · ${moTa}`);
}
async function xoaDb(ten, choGiay) {
  const han = Date.now() + choGiay * 1000;
  for (;;) {
    try { await ket(async (c) => c.query(`DROP DATABASE IF EXISTS ${ten} WITH (FORCE)`), QUAN_TRI); soGach(ten); return true; }
    catch (e) {
      if (Date.now() >= han) { console.error(`ĐỎ: chưa xoá được DB thử ${ten} (${e.message}) — còn trong sổ ${SO}, lượt probe kế tự dọn (quet)`); return false; }
      await ngu(15_000);
    }
  }
}
const docJson = (p) => JSON.parse(readFileSync(p, "utf8"));
const bam = (o) => createHash("sha256").update(JSON.stringify(Object.entries(o).sort())).digest("hex").slice(0, 16);

if (["chup", "cong-tac", "treo"].includes(lenh) && !laThu(TEN_DB(URL_))) {
  console.error(`ĐỎ: DATABASE_URL phải trỏ DB thử oneinvest_gt5_* (đang: ${TEN_DB(URL_) || "vắng"})`); process.exit(2);
}

if (lenh === "chup") {
  const tin = await ket(async (c) => (await c.query(
    `SELECT offer_id, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL ORDER BY offer_id`)).rows);
  const o = Object.fromEntries(tin.map((t) => [t.offer_id, [...t.post_ids].sort()]));
  writeFileSync(a[0], JSON.stringify(o));
  const banGhi = await ket(async (c) => (await c.query(
    `SELECT offer_id, originating_system_key, retired_at, post_ids FROM sale_offer_records WHERE source = 'S03'`)).rows);
  writeFileSync(`${a[0]}.ban-ghi.json`, JSON.stringify(Object.fromEntries(banGhi.map((x) =>
    [x.offer_id, [x.originating_system_key, x.retired_at == null ? 0 : 1, (x.post_ids ?? []).map(String)]]))));
  console.log(`chụp ${tin.length} tin · ${tin.reduce((s, t) => s + t.post_ids.length, 0)} bài · băm ${bam(o)}`);
} else if (lenh === "so-sanh") {
  const [A, B] = [docJson(a[0]), docJson(a[1])];
  const thanhPhan = (o) => new Set(Object.values(o).map((p) => p.join(",")));
  const [ta, tb] = [thanhPhan(A), thanhPhan(B)];
  const lechId = [...new Set([...Object.keys(A), ...Object.keys(B)])].filter((k) => (A[k] ?? []).join(",") !== (B[k] ?? []).join(","));
  const lechTP = [...ta].filter((x) => !tb.has(x)).length + [...tb].filter((x) => !ta.has(x)).length;
  console.log(`so sánh: ${Object.keys(A).length} tin → ${Object.keys(B).length} tin · offer_id lệch ${lechId.length} · thành phần lệch ${lechTP}`);
  if (a[2] === "bang" && lechId.length) { console.log(`ĐỎ: thành phần tin khác đường chuẩn, offer_id lệch: ${lechId.slice(0, 5).join(", ")}`); process.exit(1); }
  if (a[2] === "khac" && !lechId.length) { console.log("ĐỎ: bật mà thành phần tin giống hệt đường chuẩn (đối chứng dương hỏng)"); process.exit(1); }
  if (a[2] === "thanh-phan" && lechTP) {
    const mau = [...ta].filter((x) => !tb.has(x)).slice(0, 3).map((x) => `${x.split(",").length} bài`);
    console.log(`ĐỎ: tập thành phần tin khác đường chuẩn: ${lechTP} thành phần lệch (mẫu bên trước: ${mau.join(", ")})`); process.exit(1);
  }
  console.log({ bang: "đạt: thành phần tin giống hệt", thanh_phan: "đạt: tập thành phần tin giống hệt (mã tin đo riêng)" }[a[2].replace("-", "_")]
    ?? "đạt: thành phần tin khác (đối chứng dương)");
} else if (lenh === "cong-tac") {
  const bat = a[0] === "bat";
  const id = await ket(async (c) => (await c.query(
    `INSERT INTO ops_audit (actor, action, env, detail) VALUES ('gt5-probe', 'gom-tin:hai-tang', 'local', $1::jsonb) RETURNING id`,
    [JSON.stringify({ bat, ly_do: a[1] ?? "probe" })])).rows[0].id);
  console.log(`công tắc: dòng ${id} bat=${bat}`);
} else if (lenh === "treo") {
  const chuoi = a[0] === "--chuoi";
  const tepTruoc = chuoi ? a[1] : a[0];
  const chupTruoc = docJson(tepTruoc);
  const truoc = Object.keys(chupTruoc);
  const [banGhiNay, songRows] = await ket(async (c) => [
    (await c.query(`SELECT offer_id, retired_at, superseded_by FROM sale_offer_records WHERE source = 'S03'`)).rows,
    (await c.query(`SELECT offer_id, post_ids FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL`)).rows,
  ]);
  const song = new Map(songRows.map((t) => [t.offer_id, (t.post_ids ?? []).map(String)]));
  const { nghi, treo, saiDich, roiKho } = xetNoi(chupTruoc, banGhiNay, song, chuoi);
  console.log(`đường nối: ${truoc.length} offer_id cũ · ${nghi} nghỉ · ${roiKho.length} rời kho (không bài nào còn trong tin sống) · ` +
    `${treo.length} không có đường nối · ${saiDich.length} nối sai đích${chuoi ? " · theo chuỗi" : ""}`);
  // Luật thừa kế đa số (PL14): dựng lại từ trạng thái bản ghi TRƯỚC lượt, không gọi offer-key.mjs.
  let thuaKe = [];
  if (!chuoi) {
    let bg = null;
    try { bg = docJson(`${tepTruoc}.ban-ghi.json`); } catch { /* bản chụp đời trước — báo dưới */ }
    if (!bg) { console.log(`ĐỎ: thiếu ${tepTruoc}.ban-ghi.json — không đo được luật thừa kế đa số`); process.exit(1); }
    const r = xetThuaKe(bg, song);
    thuaKe = r.viPham;
    console.log(`thừa kế đa số: ${r.soKhoa} bản ghi khoá mới trước lượt · ${r.cap} cặp (tin sống, khoá cũ) có bài chung · ${thuaKe.length} vi phạm`);
  }
  if (treo.length) console.log(`ĐỎ: offer_id cũ không có đường nối: ${treo.slice(0, 5).join(", ")}`);
  if (saiDich.length) console.log(`ĐỎ: superseded_by nối sai đích: ${saiDich.slice(0, 5).join(", ")}`);
  if (thuaKe.length) console.log(`ĐỎ: tin sống không thừa kế khoá đa số: ${thuaKe.slice(0, 5).join(", ")}`);
  if (treo.length || saiDich.length || thuaKe.length) process.exit(1);
  console.log(chuoi ? "đạt: mọi offer_id cũ còn sống, rời kho, hoặc chuỗi nối dừng ở tin sống"
    : "đạt: mọi offer_id cũ còn sống, rời kho, hoặc nối đúng tin nhận nhiều bài nhất; tin sống thừa kế khoá đa số");
} else if (lenh === "bang-doi") {
  const dong = readFileSync(a[0], "utf8").trim().split("\n").slice(1).filter(Boolean).map((l) => l.split("\t"));
  const tinCua = (o) => { const m = new Map(); for (const [k, ps] of Object.entries(o)) for (const p of ps) m.set(p, k); return m; };
  const [T, S] = [tinCua(docJson(a[1])), tinCua(docJson(a[2]))];
  const doi = [...S].filter(([p, k]) => (T.get(p) ?? "") !== k).map(([p]) => p);
  const trongBang = new Set(dong.map((d) => d[0]));
  const thieu = doi.filter((p) => !trongBang.has(p));
  const sai = dong.filter(([p, cu, moi]) => (T.get(p) ?? "") !== cu || S.get(p) !== moi).map((d) => d[0]);
  console.log(`bảng đổi: ${dong.length} dòng · bài đổi tin theo hai bản chụp ${doi.length} · thiếu ${thieu.length} · sai ${sai.length}`);
  if (thieu.length || sai.length) { console.log(`ĐỎ: bảng đổi lệch, post_id: ${[...thieu, ...sai].slice(0, 5).join(", ")}`); process.exit(1); }
  console.log("đạt: bảng đổi theo bài khớp hai bản chụp");
} else if (lenh === "xoa") {
  const cho = a[0] === "--cho" ? Number(a[1]) : 0; const ten = a[0] === "--cho" ? a[2] : a[0];
  if (!laThu(ten ?? "") || !Number.isFinite(cho)) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt5_* (${ten})`); process.exit(2); }
  if (!(await xoaDb(ten, cho))) process.exit(1);
  console.log(`xoá ${ten}`);
} else if (lenh === "nhan" || lenh === "doi-ten") {
  for (const t of a.slice(0, 2)) if (!laThu(t ?? "")) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt5_* (${t})`); process.exit(2); }
  if (lenh === "nhan") await duCho(a[0]);
  await ket(async (c) => {
    await c.query(`DROP DATABASE IF EXISTS ${a[1]} WITH (FORCE)`);
    await c.query(lenh === "nhan" ? `CREATE DATABASE ${a[1]} TEMPLATE ${a[0]}` : `ALTER DATABASE ${a[0]} RENAME TO ${a[1]}`);
  }, QUAN_TRI);
  soGhi(a[1]); if (lenh === "doi-ten") soGach(a[0]);
  console.log(lenh === "nhan" ? `nhân ${a[0]} → ${a[1]}` : `đổi tên ${a[0]} → ${a[1]}`);
} else if (lenh === "du-cho") {
  const bs = a[0] === "--bo-staging"; const ng = bs ? a[1] : a[0];
  if (!/^oneinvest(_[a-z0-9_]+)?$/.test(ng ?? "")) { console.error(`ĐỎ: DB nguồn phải là oneinvest hay oneinvest_* (${ng})`); process.exit(2); }
  await duCho(ng, bs);
} else if (lenh === "ghi-so") {
  if (!laThu(a[0] ?? "")) { console.error(`ĐỎ: chỉ nhận DB oneinvest_gt5_* (${a[0]})`); process.exit(2); }
  soGhi(a[0]);
} else if (lenh === "quet") {
  let ten = []; try { ten = readdirSync(SO).filter(laThu); } catch { /* chưa có sổ */ }
  const mo = ten.filter((t) => !conSong(readFileSync(join(SO, t), "utf8").trim()));
  let xong = 0; for (const t of mo) if (await xoaDb(t, 0)) xong++;
  if (mo.length) console.log(`quét sổ DB thử: ${mo.length} DB của chủ đã thoát · xoá ${xong}`);
} else {
  console.error("lệnh: chup | so-sanh | cong-tac | treo | bang-doi | nhan | xoa | doi-ten | du-cho | ghi-so | quet"); process.exit(2);
}
