// so-that.mts — PB43 E7: chạy hàm THẬT của hai gói trên mọi tin mỗi mặt trả ra, bản chép DB máy thu ở M5, chỉ đọc.
// Bộ dò dưới đây viết riêng theo từng từ, KHÔNG import mẫu nào của ten-duong.ts: sai cùng một chỗ thì không che nhau.
// Chạy từ gốc kho: node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts
import { tenDuong as cuaApp } from "../../../app/src/lib/ten-duong.ts";
import { tenDuong as cuaApi } from "../../../data-api/src/lib/ten-duong.ts";
import { docTin, mocDb } from "./doc-ban-chep.mjs";

type Tin = { id: string; d: string | null; hien: boolean };
type Ham = (v: string | null) => string | null;
const TRAN = 30;
const che = (s: string | null) => (s === null ? "(trống)" : s.replace(/\d/g, "•"));

// ── Bộ dò theo từ ───────────────────────────────────────────────────────────────────────────────────────────────────
const NGO = new Set(["ngõ", "ngo", "ngách", "ngach", "hẻm", "hẽm", "hem", "kiệt", "kiêt", "kiet"]);
const TRUOC_KIET = new Set(["thường", "thuờng", "thương", "văn", "tuấn", "anh", "thuong", "van", "tuan"]);
const NGAY = new Set(["3/2", "8/3", "26/3", "30/4", "1/5", "19/5", "27/7", "2/9", "23/9", "22/12"]);
const CHI_DUONG = new Set(["đường", "phố", "lộ", "đại", "kênh", "mùng", "mồng", "gần", "khu", "đ"]);
const SAU_SO = new Set(["tháng", "thang", "nối", "cũ", "mới", "mở", "tầng", "lầu", "mặt"]);
const laHanhChinh = (s: string) => /^(phường|quận|huyện|xã (?!đàn)|thị trấn|thị xã|tp|t\.p|thành phố|tỉnh (?!lộ)|khu phố|kp|tổ \d|ấp (?!bắc)|thôn(?!\p{L})|p\.? ?\d|q\.? ?\d|f\.? ?\d)/u.test(s);
const tach = (v: string) => v.normalize("NFC").toLowerCase().split(/,(?!\d)|(?<!\d),/).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
/** Đoạn mở đầu bằng đơn vị hành chính: bỏ từ chỉ đơn vị và số hay tên liền nó, phần còn lại vẫn phải dò. */
const sauDonVi = (s: string) => s.replace(/^(?:khu phố|thị trấn|thị xã|thành phố|phường|quận|huyện|xã|tỉnh|tổ|ấp|thôn|kp|tp|t\.p|p|q|f)[. ]*(?:\d+[a-zđ]?(?:[/-]\d+)?(?![\p{L}\d]))?/u, "").trim();
const MA_DUONG = /^(?:ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht|p|q|f)\d/;
const coSo = (w: string | undefined) => w !== undefined && /^\d/.test(w);

/** Số đứng đầu là lời tả hay một phần tên: tháng (hai chữ số), nối dài, mở rộng; còn mặt tiền, tầng, lầu chỉ khi là một chữ số. */
const soLaTen = (w: string[]) => /^(?:tháng|thang)$/.test(w[1]) ? /^\d{1,2}$/.test(w[0]) : /^(?:nối|mở)$/.test(w[1]) ? !w[0].includes("/") : /^(?:tầng|lầu|mặt)$/.test(w[1]) && /^\d$/.test(w[0]);
/** Lý do một chuỗi còn lộ: «nha» số nhà, «ngo» số ngõ. */
function doLo(v: string | null): Set<"nha" | "ngo"> {
  const ra = new Set<"nha" | "ngo">();
  if (!v) return ra;
  for (const doan of tach(v)) {
    const hc = laHanhChinh(doan), w = (hc ? sauDonVi(doan) : doan).split(/[\s(]+/).filter(Boolean);
    const sach = w.map((x) => x.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ""));
    w.forEach((_, i) => {
      const t = sach[i], ke = sach[i + 1] === "số" ? sach[i + 2] : sach[i + 1];
      if (NGO.has(t) && coSo(ke) && !(t.startsWith("ki") && TRUOC_KIET.has(sach[i - 1] ?? ""))) ra.add("ngo");
      // Mã hẻm có chữ: là số của hẻm khi kèm gạch chéo hay còn tên đường phía sau.
      const maSau = sach.slice(i + 1).join(" ");
      if (NGO.has(t) && !(t.startsWith("ki") && TRUOC_KIET.has(sach[i - 1] ?? "")) && /^[a-zđ]{1,2}\d/.test(ke ?? "") && !MA_DUONG.test(ke!)
        && (/\/\d/.test(ke!) || (/ \p{L}{2,}/u.test(maSau) && !laHanhChinh(maSau.slice(maSau.indexOf(ke!) + ke!.length).trim())))) ra.add("ngo");
      if (hc && t === "số" && coSo(sach[i + 1]) && !CHI_DUONG.has(sach[i - 1] ?? "")) ra.add("nha");
      if ((t === "nhà" && sach[i + 1] === "số" && coSo(sach[i + 2])) || (t === "số" && sach[i + 1] === "nhà" && coSo(sach[i + 2]))) ra.add("nha");
      if (/\d[a-zđ]?\/[\da-zđ]*\d/.test(t)) {
        const truoc = sach.slice(0, i), sau = sach.slice(i + 1).join(" ");
        const ngay = NGAY.has(t) && (truoc.length === 0 || CHI_DUONG.has(truoc.at(-1)!)) && (sau === "" || /^nối dài/.test(sau) || laHanhChinh(sau));
        const lien = /^(khu|ấp|tỉnh)$/.test(truoc.at(-1) ?? "") && truoc.at(-2) === "liên";
        if (!ngay && !lien) ra.add("nha");
      }
    });
    if (hc) continue;
    if (coSo(sach[0]) && !(SAU_SO.has(sach[1] ?? "") && soLaTen(sach)) && !NGAY.has(sach[0]) && !/^2 bà trưng/.test(doan)) ra.add("nha");
    if (sach[0] === "số" && coSo(sach[1])) ra.add("nha");
    if (/^(lô|căn|block|nhà)$/.test(sach[0]) && /\d/.test(sach[1] ?? "") && !(SAU_SO.has(sach[2] ?? "") && soLaTen(sach.slice(1)))) ra.add("nha");
    if (sach[0] === "đường" && /^\d{3,}[a-zđ]?$/.test(sach[1] ?? "") && /^\p{L}{2,}$/u.test(sach[2] ?? "") && !SAU_SO.has(sach[2]) && !laHanhChinh(sach.slice(2).join(" "))) ra.add("ngo");
  }
  return ra;
}

// ── Bất biến trên mọi tin ───────────────────────────────────────────────────────────────────────────────────────────
const HO = /(?:đường số|phố số|quốc lộ|tỉnh lộ|đường tỉnh|hương lộ|liên khu|liên ấp|đường huyện|vành đai|tháng)\s+\d+[a-zđ]?(?![\p{L}\d])/giu;
const NGUYEN_DOAN = [/^(?:đường\s+)?(?:đt|dt|ql|tl|đh|dh|dx|đx|hl)\s?\d+[a-z]?$/iu, /^(?:đường\s+)?(?!sn\d)[a-z]{1,2}\d+[a-z]?$/iu, /^đường \d+[a-z]?$/iu, /^(?:đường\s+)?\d+ tháng \d+$/iu, /^(?:đường\s+)?(?:30\/4|3\/2|2\/9|19\/5|1\/5)$/u];
const gon = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ");
/** Phần tên mang số có ở đầu vào mà mất ở đầu ra. */
function matTen(vao: string, ra: string): string[] {
  const r = gon(ra), mat = [...gon(vao).matchAll(HO)].map((m) => m[0]);
  for (const d of tach(vao)) if (!laHanhChinh(d) && NGUYEN_DOAN.some((x) => x.test(d))) mat.push(d);
  return mat.filter((x) => !r.includes(x));
}
const BO = new Set("số nhà sn lô căn block địa chỉ đc ngõ ngo ngách ngach hẻm hem hẽm kiệt kiet kiêt trong đường phố bis".split(" "));
const tu = (s: string) => gon(s).match(/(?<![\p{L}\d])\p{L}{2,}(?![\p{L}\d])/gu) ?? [];
const kiet = (s: string) => (gon(s).match(/(?:thường|văn|tuấn|anh) kiệt/gu) ?? []).length;
/** Ngoặc ghi số nhà hay số hẻm cũ, mới («(số mới 1242)») là số nhà, không phải tên đường. */
const SO_CU_MOI = /\((?:hẻm|ngõ|ngách|kiệt|số nhà|số)\s[^()\p{L}]*(?:(?:cũ|mới)\s*)?\d*\s*(?:cũ|mới)?\s*\)/giu;
const matChu = (goc: string, ra: string) => {
  const vao = goc.replace(SO_CU_MOI, " ");
  const co = new Set(tu(ra));
  return tu(vao).some((x) => !co.has(x) && !BO.has(x) && !/^x+$/.test(x)) || kiet(vao) > kiet(ra);
};
/** Phần của một đoạn sau số nhà, chữ cụm và dấu đứng đầu. */
const sauSo = (d: string) => { const w = d.split(/[\s-]+/); while (w.length && (BO.has(w[0]) || /\d/.test(w[0]) || !/\p{L}/u.test(w[0]))) w.shift(); return w.join(" "); };
/** Ô thành null chỉ khi không có tên đường. Xét TỪNG đoạn, kể cả sau phường, tổ, ấp: đoạn có số nhà hay cụm ngõ kèm chữ, đoạn có chữ
 *  «đường», và đoạn đứng trước mọi đơn vị hành chính đều là tên đường. Chỉ còn tên quận, tỉnh viết trống sau phường thì không phải. */
const nullDung = (vao: string) => {
  let thayHC = false;
  for (const d of tach(vao)) {
    const hc = laHanhChinh(d), than = hc ? sauDonVi(d) : d, con = sauSo(than);
    const coTen = tu(con).some((x) => !BO.has(x)) && !laHanhChinh(con);
    const sauSoNha = hc ? /(?:^| )(?:số nhà|ngõ|ngách|hẻm|kiệt|\d+[a-zđ]?\/\d+)/u.test(than) && /\d[^ ]* +(?:đường |phố )?\p{L}{2,}/u.test(than) && !laHanhChinh(than.replace(/^.*\d[^ ]* +/u, "")) : con !== than;
    if (coTen && ((!hc && !thayHC) || sauSoNha || /(?:^| )(?:đường|đại lộ) \p{L}{2,}/u.test(than))) return false;
    if (hc || laHanhChinh(con)) thayHC = true;
  }
  return true;
};

function do_(ten: string, ds: Tin[], truoc: Ham, f: Ham) {
  const r = { tin: ds.length, truoc: 0, truocNha: 0, truocNgo: 0, sau: 0, matTen: 0, matChu: 0, trong: 0, trongLa: 0, soTran: 0, doi: 0 };
  const vd: Record<string, string[]> = { sot: [], matTen: [], matChu: [], trongLa: [] };
  for (const t of ds) {
    if (!t.d?.trim()) continue;
    const a = truoc(t.d), b = f(t.d), lo = doLo(a);
    if (lo.size) r.truoc++;
    if (lo.has("nha")) r.truocNha++;
    if (lo.has("ngo")) r.truocNgo++;
    if (doLo(b).size) { r.sau++; vd.sot.push(che(b)); }
    if (matTen(t.d, b ?? "").length) { r.matTen++; vd.matTen.push(`${che(t.d)} → ${che(b)}`); }
    if (b === null) {
      if (a !== null) r.trong++;
      if (!nullDung(t.d)) { r.trongLa++; vd.trongLa.push(che(t.d)); }
      continue;
    }
    if (gon(a ?? "") !== gon(b)) r.doi++;
    if (matChu(t.d, b)) { r.matChu++; vd.matChu.push(`${che(t.d)} → ${che(b)}`); }
    if (/\p{L}{2,} \d+[a-zđ]?$/u.test(tach(b)[0]) && !gon(b).match(HO) && !NGUYEN_DOAN.some((x) => x.test(tach(b)[0]))) r.soTran++;
  }
  console.log(`\n== ${ten}: ${r.tin} tin`);
  console.log(`lộ số nhà hay số ngõ: ${r.truoc} → ${r.sau} (trần ${TRAN}) · trước: số nhà ${r.truocNha}, số ngõ ${r.truocNgo}`);
  console.log(`phần tên mang số bị mất: ${r.matTen} · mất chữ của tên đường: ${r.matChu} · ô thành trống: ${r.trong}, sai dạng: ${r.trongLa}`);
  console.log(`đổi chữ (không kể trống): ${r.doi} · số trần cuối tên, giữ theo phạm vi: ${r.soTran}`);
  const dem = (x: string[]) => [...x.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((p, q) => q[1] - p[1]).slice(0, 40).map(([k, n]) => `    ${n}× ${k}`).join("\n");
  for (const [k, x] of Object.entries(vd)) if (x.length) console.log(`  [${k}]\n${dem(x)}`);
  const loi: string[] = [];
  if (r.sau > TRAN) loi.push(`PB43 còn lộ: ${ten} ${r.sau} tin`);
  if (r.matTen) loi.push(`PB43 mất phần tên mang số: ${ten} ${r.matTen} tin`);
  if (r.matChu) loi.push(`PB43 mất chữ: ${ten} ${r.matChu} tin`);
  if (r.trongLa) loi.push(`PB43 trống sai dạng: ${ten} ${r.trongLa} tin`);
  return { r, loi };
}

const tin = docTin() as Tin[];
const hien = tin.filter((t) => t.hien);
const NGUYEN_O: Ham = (v) => v?.trim() || null;
const PHEP_CU: Ham = (v) => v?.replace(/^[\d\s/.,-]+/, "").trim() || null;
console.log("mốc bản chép:", mocDb());
const api = do_("API", tin, NGUYEN_O, cuaApi);
const trang = do_("trang tin", hien, PHEP_CU, cuaApp);

// Chiều đỏ trên cùng dữ liệu: phép cũ còn lộ hàng nghìn tin; phép coi mọi chữ kiệt là cụm thì mất chữ.
const im = console.log;
console.log = () => {};
const doCu = do_("đối chứng phép cũ", hien, PHEP_CU, PHEP_CU), doKiet = do_("đối chứng kiệt", hien, PHEP_CU, (v) => cuaApp(v)?.replace(/\s*kiệt(?!\p{L})/giu, "") || null);
// Phép luôn trả trống thì mất tên đường; phép xoá mọi số thì mất phần tên mang số; bản cắt bỏ đoạn hành chính thì ô «Tổ 5 hẻm 12 …» còn lộ.
const doTrong = do_("đối chứng trống", hien, PHEP_CU, () => null), doSo = do_("đối chứng xoá số", hien, PHEP_CU, (v) => cuaApp(v)?.replace(/\d+/g, "").trim() || null);
const CAY = ["Tổ 5 hẻm 12 đường Lê Lợi", "Ấp 2 số 45 Lê Lợi", "Phường 5 45/6 Lê Lợi", "Hẻm C7D Phạm Hùng", "Hẻm KC32/90 Trần Xuân Soạn", "123 mặt tiền Lê Lợi", "Số 45 cũ Lê Lợi"];
const cayMu = CAY.filter((x) => !doLo(x).size), cayLo = CAY.filter((x) => doLo(cuaApi(x)).size);
const cayTrong = ["Phường 5, 45 Lê Lợi", "Khu phố 3, hẻm 45/6 Lê Lợi"].filter((x) => nullDung(x));
console.log = im;
const dungDo = !cayMu.length && !cayLo.length && !cayTrong.length && doTrong.loi.some((x) => x.startsWith("PB43 trống sai dạng")) && doSo.loi.some((x) => x.startsWith("PB43 mất phần tên mang số")) && doCu.r.sau >= 2000 && doCu.loi.some((x) => x.startsWith("PB43 còn lộ")) && doKiet.loi.some((x) => x.startsWith("PB43 mất chữ"));
console.log(`\nCHIEU DO: ${doCu.loi[0]} · ${doKiet.loi.find((x) => x.includes("mất chữ"))} · ${doTrong.loi.find((x) => x.includes("sai dạng"))} · ${doSo.loi.find((x) => x.includes("mang số"))} · ô cấy bộ dò thấy ${CAY.length - cayMu.length}/${CAY.length}`);
if (cayMu.length || cayLo.length || cayTrong.length) console.log("Ô CẤY SAI", { cayMu, cayLo, cayTrong });
const loi = [...api.loi, ...trang.loi, ...(dungDo ? [] : ["chiều đỏ không đỏ: bộ dò mù"])];
console.log(loi.length ? `SO THAT FAIL\n  ${loi.join("\n  ")}` : "SO THAT PASS");
process.exit(loi.length ? 1 : 0);
