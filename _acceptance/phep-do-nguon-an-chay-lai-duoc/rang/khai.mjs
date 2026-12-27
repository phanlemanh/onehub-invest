// khai.mjs — HT106 E10 (AC-7): bốn hồ sơ khai đúng bảy phép nghỉ, mỗi phép có phép thay chứng được bằng chính luật của kit, và chữ mô tả
// của 11 phép được sửa khớp với ca kiểm hiện hành (mã thoát 0 chưa đủ: năm phép từng đạt trong khi chữ tả mã cũ).
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { doc, docPhep, GOC, HO_SO, kit, nghi, TOI } from "./ho-so.mjs";

const [TIN, NAD, LH, SMP] = HO_SO;
/** Bảng của thiết kế: phép nghỉ → tiêu chí thay. */
const NGHI = { [`${TIN}/E1`]: "AC-5", [`${TIN}/E2`]: "AC-5", [`${TIN}/E10`]: "AC-5", [`${NAD}/E3`]: "AC-5", [`${TIN}/E11`]: "AC-6", [`${NAD}/E6`]: "AC-6", [`${SMP}/E5`]: "AC-6" };
/** 11 phép viết lại chữ: sửa thước 6, chỉ sửa chữ 5. Giá trị = điều chữ mới phải nêu, `so` rút từ mã đang chạy. */
const CHU_CU = [/SOURCE_HIDDEN/, /merge-base/, /chín trạng thái/, /\b216\b/, /điểm rẽ nhánh/];
const TONG = 35;

/** Con số mà chữ phải mang, đọc từ ca kiểm và phép phá — không gõ lại ở đây. */
function soThat(goc) {
  const rut = (tep, re) => { const m = re.exec(doc(goc, tep)); if (!m) throw new Error(`không rút được số ở ${tep}`); return m[1]; };
  const nad = "data-api/test/nguon-an-dong.test.ts";
  const tin = doc(goc, `_acceptance/${TIN}/probes/pha.mjs`);
  // Đếm lại ma trận viết trước của phép phá bằng chính đoạn mã dựng nó.
  const doan = tin.slice(tin.indexOf("const LOC = ["), tin.indexOf("const PB7 = ["));
  const [lot, dc, ngan] = new Function(`${doan}\nreturn [LOT.size, DC.size, DC_NGAN.size];`)();
  return {
    trangThai: rut(nad, /assert\.equal\(TRANG_THAI\.length, (\d+),/), hong: String(rut(nad, /assert\.equal\(so, (\d+), "PB10 ma trận sổ hỏng × đường/) / rut(nad, /assert\.equal\(O\.length, (\d+),/)),
    o: rut(nad, /assert\.equal\(so, (\d+), "PB10 ma trận sổ hỏng × đường/), duong: rut(nad, /assert\.equal\(O\.length, (\d+),/),
    lot: String(lot), dc: String(dc), ngan: String(ngan),
  };
}
const canNeu = (s) => ({
  [`${TIN}/E6`]: ["pha: đủ 4 ô", s.lot, s.dc, s.ngan, "theo-so-ngan"], [`${TIN}/E7`]: ["bỏ lọc", "source_rights"],
  [`${LH}/E8b`]: ["README", "/v1/projects", "/v1/me"], [`${LH}/E9`]: ["pha: đủ 8 ô"],
  [`${SMP}/E1`]: ["README"], [`${SMP}/E2`]: ["/v1/projects/{projectId}", "/v1/me"],
  [`${NAD}/E1`]: [`${s.trangThai} trạng thái`, `${s.hong} trạng thái còn lại`, "danh sách mã trần"], [`${NAD}/E2`]: [`${s.o} ô`, `${s.hong} trạng thái × ${s.duong} đường`],
  [`${NAD}/E4`]: ["4 đường"], [`${TIN}/E8`]: ["SOURCE_RIGHTS"], [`${TIN}/E9`]: ["source_rights"],
});

/** Mọi lỗi khai ở một gốc cây (không xét chữ ký). */
export function kiem(goc) {
  const loi = [], ds = docPhep(goc);
  if (ds.length !== TONG) loi.push(`đọc được ${ds.length} phép, cần ${TONG}`);
  for (const e of ds) {
    const ac = NGHI[e.ten];
    if (!e.cmd) loi.push(`${e.ten}: mất cmd`);
    if (!ac) { if (nghi(e) || e.superseded_by) loi.push(`${e.ten}: khai nghỉ ngoài bảng bảy phép`); continue; }
    if (e.status !== "not-run") loi.push(`${e.ten}: chưa khai status: not-run`);
    if (e.superseded_by !== `${TOI}#${ac}`) loi.push(`${e.ten}: superseded_by là «${e.superseded_by}», cần ${TOI}#${ac}`);
  }
  for (const [ten, neu] of Object.entries(canNeu(soThat(goc)))) {
    const chu = ds.find((e) => e.ten === ten)?.expected ?? "";
    for (const n of neu) {
      const co = /^\d+$/.test(n) ? new RegExp(`(?<!\\d)${n}(?!\\d)`).test(chu) : chu.includes(n);
      if (!co) loi.push(`${ten}: chữ không nêu «${n}»`);
    }
    for (const re of CHU_CU) if (re.test(chu)) loi.push(`${ten}: chữ còn «${re.source}» của mã cũ`);
  }
  return loi;
}
/** Luật phép thay của kit trên một gốc cây: { slug: { xungDot, thayBoi, lyDo } }. */
const luatKit = (goc) => Object.fromEntries(HO_SO.map((slug) => [slug, kit.notRunConflicts(doc(goc, `_acceptance/${slug}/evals.yaml`), doc(goc, `_acceptance/${slug}/evidence-report.md`), { root: goc, slug })]));

const tam = mkdtempSync(path.join(tmpdir(), "ht106-khai-"));
/** Bản sao đủ để kiểm, với trạng thái ký giả của HT106: chỉ ở thư mục tạm, để hỏi luật của kit trước khi có chữ ký thật. */
function banSao(ten, { ky = true, sua } = {}) {
  const g = path.join(tam, ten);
  for (const p of [...HO_SO, TOI].map((s) => `_acceptance/${s}`).concat(["data-api/test/nguon-an-dong.test.ts", "docs/superpowers/specs/2026-12-27-phep-do-nguon-an-chay-lai-duoc-design.md"])) {
    mkdirSync(path.dirname(path.join(g, p)), { recursive: true });
    cpSync(path.join(GOC, p), path.join(g, p), { recursive: true });
  }
  const ghi = (p, f) => { const cu = doc(g, p), moi = f(cu); if (moi === cu) throw new Error(`không cấy được ở ${p}`); writeFileSync(path.join(g, p), moi); };
  const hd = `_acceptance/${TOI}/contract.md`;
  const trangThai = `status: ${ky ? "signed-off" : "implemented"}`;
  if (!doc(g, hd).includes(`\n${trangThai}\n`)) ghi(hd, (s) => s.replace(/^status: .*$/m, trangThai));
  const phep = [...doc(g, `_acceptance/${TOI}/evals.yaml`).matchAll(/^ {2}- id: (E\d+)$/gm)].map((m) => m[1]);
  writeFileSync(path.join(g, `_acceptance/${TOI}/evidence-report.md`), `---\nverdict: PASS\nhuman_signoff: bản sao để thử luật\n---\n\n## Evidence\n\n${phep.map((id) => `- eval: ${id}\n  exit_code: 0\n`).join("\n")}`);
  sua?.(ghi);
  return g;
}
const loi = [];
try {
  loi.push(...kiem(GOC));
  const ds = docPhep(), so = soThat(GOC);
  console.log(`khai: ${ds.length} phép, ${ds.filter(nghi).length} nghỉ, ${ds.filter((e) => !nghi(e)).length} còn dùng`);
  console.log(`chu: 11 phép viết lại, số rút từ mã: ${so.trangThai} trạng thái sổ, ${so.hong} hỏng × ${so.duong} đường = ${so.o} ô, ${so.lot} chỗ lọt, ${so.dc} và ${so.ngan} chỗ đối chứng`);
  const dem = (l, f) => HO_SO.reduce((n, s) => n + l[s][f].length, 0);
  const daKy = luatKit(banSao("da-ky")), chuaKy = luatKit(banSao("chua-ky", { ky: false }));
  console.log(`luat-kit: hồ sơ này đã ký → ${dem(daKy, "xungDot")} xung đột, ${dem(daKy, "thayBoi")} phép được thay; chưa ký → ${dem(chuaKy, "xungDot")} xung đột`);
  if (dem(daKy, "xungDot") !== 0 || dem(daKy, "thayBoi") !== 7) loi.push(`luật phép thay của kit không nhận khi đã ký: ${HO_SO.flatMap((s) => daKy[s].lyDo.map((x) => `${s}/${x}`)).join("; ") || "thiếu phép"}`);
  if (dem(chuaKy, "xungDot") !== 7) loi.push(`chưa ký mà kit chỉ báo ${dem(chuaKy, "xungDot")} xung đột, cần 7`);

  // chiều đỏ, mỗi ô một bản sao
  const ev = (s) => `_acceptance/${s}/evals.yaml`;
  const khoi = (id, f) => (s) => s.replace(new RegExp(`  - id: ${id}\\n(?:(?!  - id: ).*\\n?)*`), (m) => f(m));
  const O = [
    ["bỏ superseded_by", TIN, khoi("E1", (m) => m.replace(/^ {4}superseded_by: .*\n/m, "")), `${TIN}/E1: superseded_by`],
    ["trỏ sai tiêu chí", NAD, khoi("E6", (m) => m.replace(`${TOI}#AC-6`, `${TOI}#AC-5`)), `${NAD}/E6: superseded_by`],
    ["phép nghỉ thứ tám", TIN, khoi("E3", (m) => m.replace(/^( {4}cmd: .*\n)/m, `$1    status: not-run\n    superseded_by: ${TOI}#AC-5\n`)), `${TIN}/E3: khai nghỉ ngoài bảng`],
    [`đổi ${so.o} thành 216`, NAD, khoi("E2", (m) => m.replaceAll(so.o, "216")), `${NAD}/E2: chữ không nêu «${so.o} ô»`],
  ];
  O.forEach(([ten, slug, sua, mong], i) => {
    let ra;
    try { ra = kiem(banSao(`do-${i}`, { sua: (ghi) => ghi(ev(slug), sua) })); } catch (e) { loi.push(`thước không đỏ ở «${ten}»: ${e.message}`); return; }
    if (ra.some((l) => l.startsWith(mong))) console.log(`chieu-do: ${ten} → ${ra.find((l) => l.startsWith(mong))}`);
    else loi.push(`thước không đỏ ở «${ten}»: ${ra[0] ?? "0 lỗi"}`);
  });
} finally { rmSync(tam, { recursive: true, force: true }); }
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(loi.length ? `khai: ${loi.length} lỗi` : "khai: đạt");
process.exit(loi.length ? 1 : 0);
