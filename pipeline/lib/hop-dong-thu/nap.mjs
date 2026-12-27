// nap.mjs — BT4 test hợp đồng thu hai phía, phía nạp (hồ sơ test-hop-dong-hai-phia AC-5): dựng bộ mẫu của khối thu thành bản thu,
// chạy BỘ NẠP THẬT như tiến trình con, đọc lại bảng chờ rồi so với giá trị vàng ở vang/<khoá>@<phiên bản>.json.
// Khối này gọi collector/contract/mau/dung.mjs như một tiến trình, không nhập mã của khối thu (bảng luật ranh giới).
// Hàm thuần, không tự nối DB: bên gọi đưa `hoi(sql, thamSo) → rows`. Không in tên nguồn thật: mọi chữ ra ngoài đi qua cheTen.
//
// Khuôn một tệp vàng (người viết tính tay từ mẫu, KHÔNG chép từ kết quả nạp):
//   { "khoa", "phienBan",
//     "bang": [ { "ban": "<tên bản thu trong mẫu>", "ten": "<bảng>", "soDong": n, "theo": "<cột khoá dòng>",
//                 "loc"?: { "cot": "<cột>", "giaTri": ["…"] },        // bảng không có snapshot_id (S02) hay dòng của phiên bản khác (S06 v5)
//                 "dong": { "<khoá dòng>": { "<cột | cột.đường.json>": <giá trị> } } } ],
//     "mangNghia": ["<bảng>.<cột>", …],                               // giá, diện tích, trạng thái, chữ bài
//     "khongMangNghiaVi"?: "<lý do>", "khongNap"?: { "<tên bản thu>": "<lý do>" }, "taiBuAnh"?: "<tên bản thu>",
//     "canTruoc"?: "<khoá>@<phiên bản>" }                             // cặp phải nạp trước (S06 v5 chỉ cập nhật dòng của v1)
// Giá trị số trong JSON so như số, chữ so nguyên văn, null là NULL.
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const DAY = dirname(fileURLToPath(import.meta.url));
export const THU_MUC_VANG = join(DAY, "vang");

/** Bộ nạp thật của từng khoá nguồn, đúng lệnh mà lịch gọi (S09, S16 chỉ nhận DB thử khi không có cờ máy thu). */
export const BO_NAP = {
  S01: "import-airbnb.mjs",
  S02: "transform-airdna.mjs",
  S03: "import-airbnb.mjs",
  S06: "import-chotot.mjs",
  "s08-danh-muc": "import-airbnb.mjs",
  "s09-danh-ba": "import-s09-danh-ba.mjs",
  "s10-bang-hang": "import-airbnb.mjs",
  "s16-thuoc-tinh": "import-s16-chi-tiet.mjs",
};

const TEN_COT = /^[a-z_][a-z0-9_]*$/;
/** Ô không đổi khi bộ nạp đọc sai: mã, giờ, phiên bản, loại — không được khai là ô mang nghĩa. */
const KHONG_MANG_NGHIA = /(^|_)(id|ids|key|dong|kind|version|snapshot|fetched_at|captured_at|collected_at|list_time|posted_at|created_at|updated_at)$/;
export const O_TOI_THIEU = 3;

export const nhan = (v) => `${v.khoa}@${v.phienBan}`;

export function docVang(thuMuc = THU_MUC_VANG) {
  if (!existsSync(thuMuc)) return [];
  return readdirSync(thuMuc).filter((f) => f.endsWith(".json")).sort((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .map((f) => ({ tep: f, ...JSON.parse(readFileSync(join(thuMuc, f), "utf8")) }));
}

/** Lỗi khuôn của một tệp vàng. Rỗng là đủ điều kiện để so. */
export function soatVang(v) {
  const loi = [];
  const n = nhan(v);
  if (!BO_NAP[v.khoa]) loi.push(`${n}: khoá nguồn chưa có bộ nạp`);
  if (v.tep && v.tep !== `${n}.json`) loi.push(`${n}: tên tệp vàng phải là ${n}.json`);
  if (!Array.isArray(v.bang) || v.bang.length === 0) return [...loi, `${n}: không ghim bảng nào`];
  const oDaGhim = new Map();
  for (const b of v.bang) {
    const cho = `${n} ${b.ten}`;
    if (!TEN_COT.test(b.ten ?? "") || !TEN_COT.test(b.theo ?? "") || (b.loc && !TEN_COT.test(b.loc.cot ?? ""))) loi.push(`${cho}: tên bảng hay cột sai khuôn`);
    if (typeof b.ban !== "string") loi.push(`${cho}: thiếu «ban»`);
    if (!Number.isInteger(b.soDong) || b.soDong < 0) loi.push(`${cho}: «soDong» phải là số nguyên`);
    if (b.loc && !(Array.isArray(b.loc.giaTri) && b.loc.giaTri.length)) loi.push(`${cho}: «loc» thiếu giá trị`);
    for (const o of Object.values(b.dong ?? {})) {
      for (const [cot, gt] of Object.entries(o)) {
        if (!TEN_COT.test(cot.split(".")[0])) loi.push(`${cho}: cột «${cot}» sai khuôn`);
        const k = `${b.ten}.${cot}`;
        oDaGhim.set(k, oDaGhim.get(k) || gt !== null);
      }
    }
  }
  if (oDaGhim.size < O_TOI_THIEU) loi.push(`${n}: ghim ${oDaGhim.size} ô, cần ít nhất ${O_TOI_THIEU}`);
  const nghia = v.mangNghia ?? [];
  if (nghia.length === 0 && !(typeof v.khongMangNghiaVi === "string" && v.khongMangNghiaVi.trim())) loi.push(`${n}: không ô nào mang nghĩa và không ghi lý do`);
  for (const k of nghia) {
    if (!oDaGhim.get(k)) loi.push(`${n}: ô mang nghĩa «${k}» chưa ghim giá trị nào khác null`);
    if (KHONG_MANG_NGHIA.test(k.split(".").pop())) loi.push(`${n}: «${k}» là mã, giờ hay phiên bản, không phải ô mang nghĩa`);
  }
  return loi;
}

/** Mẫu dựng ra và tệp vàng phải phủ nhau hai chiều, tới từng bản thu. */
export function soatPhu(dsMau, dsVang) {
  const loi = [];
  const vang = new Map(dsVang.map((v) => [nhan(v), v]));
  const mau = new Map();
  for (const m of dsMau) mau.set(nhan(m), [...(mau.get(nhan(m)) ?? []), m.ten]);
  for (const [n, bans] of mau) {
    const v = vang.get(n);
    if (!v) { loi.push(`${n}: có mẫu mà chưa có giá trị vàng phía nạp`); continue; }
    const doc = new Set((v.bang ?? []).map((b) => b.ban));
    for (const t of bans) if (!doc.has(t) && !v.khongNap?.[t]) loi.push(`${n}: bản thu «${t}» không bảng nào đọc lại và không ghi lý do`);
    for (const t of [...doc, ...Object.keys(v.khongNap ?? {})]) if (!bans.includes(t)) loi.push(`${n}: giá trị vàng nhắc bản thu «${t}» không có trong mẫu`);
  }
  for (const n of vang.keys()) if (!mau.has(n)) loi.push(`${n}: có giá trị vàng mà không có mẫu`);
  return loi;
}

/** Câu đọc lại một bảng. Mỗi ô lấy dạng chữ; đường JSON đi bằng tham số nên không ghép chữ của tệp vàng vào SQL. */
export function cauDoc(b, snapshotId) {
  const cot = [...new Set(Object.values(b.dong ?? {}).flatMap((o) => Object.keys(o)))];
  const thamSo = [b.loc ? b.loc.giaTri.map(String) : [snapshotId]];
  const chon = cot.map((c, i) => {
    const [goc, ...duong] = c.split(".");
    if (duong.length === 0) return `"${goc}"::text AS o${i}`;
    thamSo.push(duong);
    return `"${goc}"::jsonb #>> $${thamSo.length}::text[] AS o${i}`;
  });
  const sql = `SELECT ${[`"${b.theo}"::text AS khoa_dong`, ...chon].join(", ")} FROM "${b.ten}" WHERE "${b.loc?.cot ?? "snapshot_id"}"::text = ANY ($1::text[])`;
  return { sql, thamSo, cot };
}

const khacO = (can, co) => (can === null ? co !== null : typeof can === "number" ? co === null || co === "" || Number(co) !== can : String(can) !== co);

/** So các dòng đọc được với một bảng vàng; mỗi lỗi mở đầu bằng cặp nguồn × phiên bản để dòng đỏ gọi đúng tên. */
export function soBang(v, b, cot, rows) {
  const n = nhan(v);
  const loi = [];
  if (rows.length !== b.soDong) loi.push(`${n} ${b.ten}: ${rows.length} dòng, cần ${b.soDong}`);
  for (const [k, o] of Object.entries(b.dong ?? {})) {
    const hop = rows.filter((r) => r.khoa_dong === k);
    if (hop.length !== 1) { loi.push(`${n} ${b.ten}[${k}]: ${hop.length} dòng mang khoá này, cần 1`); continue; }
    for (const [c, can] of Object.entries(o)) {
      const co = hop[0][`o${cot.indexOf(c)}`];
      if (khacO(can, co)) loi.push(`${n} ${b.ten}[${k}].${c}: ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
    }
  }
  return loi;
}

/** Biến trỏ DB riêng ở job pipeline của CI: npm test ở đó chạy trên DB tên oneinvest, mà bộ nạp S09, S16 chỉ nhận oneinvest_suite_*. */
export const BIEN_DB = "HOP_DONG_DATABASE_URL";
/** Test chạy ở đâu. Trên CI thiếu cả hai biến là lỗi, không bỏ qua; chỉ chạy tay một tệp ở máy mới được bỏ qua có tên. */
export function cheDoDb(env) {
  const url = env.DATABASE_URL || env[BIEN_DB];
  if (url) return { url };
  if (env.CI === "true") return { loi: `CI thiếu DATABASE_URL và ${BIEN_DB} — test phía nạp không được bỏ qua trên CI` };
  return { boQua: "thiếu DATABASE_URL — chạy qua db/db-thu.sh oneinvest_suite_<bộ> --chay-trong" };
}

/** Thay mọi tên nguồn thật bằng mã của sổ, tên dài trước để tên ngắn không cắt ngang tên dài. */
export function cheTen(chu, soTen) {
  const cap = Object.entries(soTen).flatMap(([ma, ds]) => ds.filter(Boolean).map((t) => [t, ma])).sort((a, b) => b[0].length - a[0].length);
  return cap.reduce((s, [t, ma]) => s.replaceAll(t, ma), String(chu));
}

/** Sổ tên của DB thử: { "S01": ["…"], … } — migration tự chèn, nên kho không cần giữ thêm chuỗi tên nào. */
export async function soTenNguon(hoi) {
  const rows = await hoi("SELECT code, source_ids FROM source_registry WHERE cardinality(source_ids) > 0 ORDER BY code", []);
  return Object.fromEntries(rows.map((r) => [r.code, r.source_ids]));
}

/** Dựng bộ mẫu thành bản thu bằng lệnh của khối thu. Trả [{ khoa, phienBan, ten, duong }]. */
export function dungMau({ goc, ra, soTen, chi }) {
  const lenh = join(goc, "collector/contract/mau/dung.mjs");
  const r = spawnSync(process.execPath, [lenh, "--ra", ra, "--ten", "-", ...(chi ? ["--chi", chi] : [])], { input: JSON.stringify(soTen), encoding: "utf8", maxBuffer: 1 << 26 });
  if (r.status !== 0) throw new Error(`dựng mẫu thoát ${r.status}: ${cheTen(r.stderr, soTen).trim()}`);
  return r.stdout.split("\n").filter(Boolean).map((d) => JSON.parse(d));
}

/** Chạy bộ nạp thật trên một bản thu. `pipe` là thư mục pipeline (bản chép khi thử phép đo). */
export function chayBoNap({ pipe, khoa, duong, dbUrl, soTen }) {
  const r = spawnSync(process.execPath, [join(pipe, BO_NAP[khoa]), duong], { cwd: pipe, encoding: "utf8", env: { ...process.env, DATABASE_URL: dbUrl }, maxBuffer: 1 << 26 });
  return { ma: r.status, chu: cheTen(`${r.stdout ?? ""}${r.stderr ?? ""}`, soTen) };
}

/** Một cặp: nạp mọi bản thu, so bảng; nạp lần hai, so lại (số dòng không đổi). Trả { loi, dong } — dong là dòng báo cáo. */
export async function kiemCap({ vang, mau, pipe, dbUrl, soTen, hoi }) {
  const n = nhan(vang);
  const loi = [];
  const dem = [];
  for (const lan of [1, 2]) {
    for (const m of mau) {
      if (vang.khongNap?.[m.ten]) continue;
      const r = chayBoNap({ pipe, khoa: vang.khoa, duong: m.duong, dbUrl, soTen });
      if (r.ma !== 0) return { loi: [...loi, `${n} «${m.ten}» lần ${lan}: bộ nạp thoát ${r.ma}: ${r.chu.trim().split("\n").slice(-6).join(" | ")}`], dong: null };
    }
    for (const b of vang.bang) {
      const { sql, thamSo, cot } = cauDoc(b, mau.find((m) => m.ten === b.ban).duong.split("/").pop());
      const rows = await hoi(sql, thamSo);
      loi.push(...soBang(vang, b, cot, rows).map((l) => (lan === 2 ? `nạp lần hai — ${l}` : l)));
      if (lan === 1) dem.push(`${b.ten} ${rows.length} dòng [${cot.join(", ")}]`);
    }
    if (loi.length) break;
  }
  const nghia = vang.mangNghia?.length ? `mang nghĩa: ${vang.mangNghia.join(", ")}` : `không có ô mang nghĩa: ${vang.khongMangNghiaVi}`;
  return { loi, dong: `${n}: ${dem.join(" · ")} · ${nghia}` };
}
