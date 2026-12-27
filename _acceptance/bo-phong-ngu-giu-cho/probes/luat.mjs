// luat.mjs — E1 (AC-1): bảng viết tay mọi mã kiểu nhà của ba lần thu S16 (đếm từ tệp thu thô 18/11, 24/11, 27/11) × cao thấp tầng × phòng ngủ; bảy trường còn
// lại so từng dòng với bản luật ở commit gốc. Chiều đỏ: hai bản sao luật bị phá, cùng phép so. Không DB.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const GOC = resolve(import.meta.dirname, "../../..");
const COMMIT_GOC = "df5dabcc1";
const TEP = "pipeline/lib/thuoc-tinh-can-s16.mjs";
const NEU_SO = ["ONE_BEDROOM", "ONE_BEDROOM_1", "TWO_BEDROOMS", "TWO_BEDROOMS_1", "TWO_BEDROOMS_1_TOILET", "TWO_BEDROOMS_1_1_TOILET", "TWO_BEDROOMS_1_2_TOILET", "TWO_BEDROOMS_2_2_TOILET",
  "THREE_BEDROOMS", "FOUR_BEDROOMS", "FIVE_BEDROOMS", "STUDIO"];
const KHONG_NEU = ["", null, "UNDEF", "SHOP", "SHOP_HOUSE", "ROW_HOUSE", "DETACHED_VILLA", "SEMI_DETACHED_VILLA", "QUADRUPLE_DETACHED_VILLA", "DETACHED_VILLA_SHOP", "SEMI_DETACHED_VILLA_SHOP",
  "COMMERCIAL_SERVICE", "MA_CHUA_TUNG_THAY"];
const tam = mkdtempSync(join(tmpdir(), "da84-luat-"));
const VOCAB = pathToFileURL(join(GOC, "pipeline/lib/vocab.generated.mjs")).href;
/** Nạp một bản luật từ chữ, giữ nguyên bảng từ vựng của kho. */
async function nap(ten, src) {
  const p = join(tam, `${ten}.mjs`);
  writeFileSync(p, src.replace("./vocab.generated.mjs", VOCAB));
  return (await import(pathToFileURL(p).href)).phatBieuTuDong;
}
const nay = readFileSync(join(GOC, TEP), "utf8");
const thay = (tu, sang) => { if (!nay.includes(tu)) throw new Error("luat: chỗ phá không còn trong luật"); return nay.replace(tu, sang); };

const dong = [];
for (const kieu of [...NEU_SO, ...KHONG_NEU]) for (const cao of ["HIGH_RISE", "LOW_RISE", "", null]) for (const pn of [null, 0, 1, 2, 3]) for (const loai of ["APARTMENT", "SHOP_HOUSE", "UNDEF"]) {
  dong.push({ height_type: cao, house_style: kieu, bedroom: pn, bathroom: pn === 2 ? 1 : 0, property_type: loai, area_using: 70, area_building: pn === 3 ? null : 80, direction: "SE", balcony_direction: "N_E" });
}
const mong = (r) => (r.height_type === "HIGH_RISE" && NEU_SO.includes(r.house_style)
  ? (r.bedroom === null ? "bỏ: trong" : r.bedroom === 0 ? "bỏ: bang-0" : `có: ${r.bedroom}`) : "bỏ: giu-cho");
const ra = (kq) => [...kq.phat.filter((x) => x.field === "bedrooms").map((x) => `có: ${x.value}`), ...kq.bo.filter((x) => x.field === "bedrooms").map((x) => `bỏ: ${x.ly_do}`)].join(" + ");
const khac = (kq) => JSON.stringify([kq.phat, kq.bo].map((ds) => ds.filter((x) => x.field !== "bedrooms")));
const ten = (r) => `${r.height_type || "không rõ"} · ${r.house_style || "trống"} · ${r.bedroom ?? "trống"}`;
const sai = (luat) => dong.filter((r) => ra(luat(r)) !== mong(r));

const loi = [];
const kiem = (dat, chu) => { console.log(`${dat ? "ok" : "ĐỎ"} ${chu}`); if (!dat) loi.push(chu); };
try {
  const moi = await nap("moi", nay), goc = await nap("goc", execFileSync("git", ["show", `${COMMIT_GOC}:${TEP}`], { cwd: GOC, encoding: "utf8" }));
  const s = sai(moi);
  kiem(!s.length, `${dong.length} dòng, ${NEU_SO.length + KHONG_NEU.length} mã kiểu nhà: phòng ngủ đúng bảng viết tay${s.slice(0, 3).map((r) => ` · sai ở ${ten(r)}: ${ra(moi(r))}, cần ${mong(r)}`).join("")}`);
  kiem(sai(goc).length > 0, `luật ở commit gốc sai ${sai(goc).length} dòng của cùng bảng`);
  const lech = dong.filter((r) => khac(moi(r)) !== khac(goc(r)));
  kiem(!lech.length, `bảy trường còn lại trùng luật ở commit gốc${lech.slice(0, 3).map((r) => ` · lệch ở ${ten(r)}`).join("")}`);
  const boKieu = sai(await nap("bo-kieu", thay('cao === "HIGH_RISE" && kieuNeuSoPhong(r)', 'cao === "HIGH_RISE"')));
  kiem(boKieu.some((r) => r.height_type === "HIGH_RISE" && r.house_style === "SHOP" && r.bedroom === 1), `chiều đỏ: bỏ điều kiện kiểu nhà thì ${boKieu.length} dòng sai, có ${ten(boKieu.find((r) => r.house_style === "SHOP") ?? dong[0])}`);
  const boCao = sai(await nap("bo-cao", thay('cao === "HIGH_RISE" && kieuNeuSoPhong(r)', "kieuNeuSoPhong(r)")));
  kiem(boCao.some((r) => r.height_type === "LOW_RISE" && r.house_style === "TWO_BEDROOMS" && r.bedroom === 2), `chiều đỏ: bỏ điều kiện cao tầng thì ${boCao.length} dòng sai, có ${ten(boCao.find((r) => r.house_style === "TWO_BEDROOMS") ?? dong[0])}`);
  let nem = false;
  try { moi({ ...dong[0], house_style: undefined }); } catch { nem = true; }
  kiem(nem, "dòng thiếu hẳn cột house_style thì luật ném lỗi, không lặng lẽ bỏ phòng ngủ");
} finally { rmSync(tam, { recursive: true, force: true }); }
if (loi.length) { console.error(`luat: ${loi.length} lỗi`); process.exit(1); }
