// ghi-cham.mjs — GT9 E11 (AC-11), lối A sau S4 vòng 4: ghi câu chấm của Mạnh (trang cham-nhap-may.html của the-cham.mts --nhap-may)
// vào mau-do-dung.csv. Chỉ dòng «nhap-may» được ghi đè; dòng đã «manh-cham» giữ nguyên trừ khi câu nêu đích danh stt của nó.
// Câu: các vế cách nhau bằng «·», «;» hay xuống dòng — «<stt>: đúng cả» · «<stt>: sai giá, pn» · «<stt>: không có pn» (ghép được:
// «<stt>: sai giá, không có pn») · «còn lại đúng cả». «Đúng cả» cho một trường mà tin để trống ghi «khong-co».
// Tên trường: loại, giá, pn (số phòng ngủ), dt (diện tích). Dòng nhap-may không được câu nêu tới và không có «còn lại đúng cả» thì
// giữ nhap-may (do-dung.mjs còn đỏ). Chạy: node probes/ghi-cham.mjs "<câu>" [--thu]   (--thu: in thay đổi, không ghi)
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(new URL("../../..", import.meta.url).pathname);
const TEP = resolve(ROOT, "_acceptance/bai-anh-thanh-tin-s03/mau-do-dung.csv");
const TRUONG = { "loại": ["kind_ok", "kind"], "loai": ["kind_ok", "kind"], "giá": ["price_ok", "price_vnd"], "gia": ["price_ok", "price_vnd"],
  pn: ["bedrooms_ok", "bedrooms"], dt: ["area_ok", "area_m2"] };
const COT = ["kind_ok", "price_ok", "bedrooms_ok", "area_ok"];

/** Tách câu thành { theoStt: Map<stt, {sai:Set, khongCo:Set}>, conLai: boolean }; vế không hiểu → ném, không đoán. */
export function phanTich(cau) {
  const theoStt = new Map();
  let conLai = false;
  for (const ve of cau.split(/[·;\n]/).map((x) => x.trim()).filter(Boolean)) {
    if (/^còn lại đúng cả$/i.test(ve)) { conLai = true; continue; }
    const m = ve.match(/^(\d{1,3})\s*:\s*(.+)$/);
    if (!m) throw new Error(`vế không hiểu: «${ve}»`);
    const kq = { sai: new Set(), khongCo: new Set() };
    if (!/^đúng cả$/i.test(m[2].trim())) {
      let loai = null;
      for (const tu of m[2].split(",").map((x) => x.trim().toLowerCase())) {
        const t = tu.replace(/^(sai|không có)\s+/, (_, l) => { loai = l; return ""; }).trim();
        if (!loai || !TRUONG[t]) throw new Error(`vế không hiểu: «${ve}» (trường «${t}»)`);
        kq[loai === "sai" ? "sai" : "khongCo"].add(TRUONG[t][0]);
      }
    }
    theoStt.set(m[1], kq);
  }
  return { theoStt, conLai };
}

/** Áp câu đã tách lên các dòng; trả { dong, doi: string[] }. */
export function apDung(dong, { theoStt, conLai }) {
  const doi = [];
  for (const stt of theoStt.keys()) if (!dong.some((r) => r.stt === stt)) throw new Error(`stt ${stt} không có trong bảng`);
  const ra = dong.map((r) => {
    const ke = theoStt.get(r.stt);
    if (!ke && !(conLai && r.ghi_chu === "nhap-may")) return r;
    const moi = { ...r, ghi_chu: "manh-cham" };
    for (const [ok, tin] of Object.values(TRUONG)) {
      moi[ok] = ke?.sai.has(ok) ? "sai" : ke?.khongCo.has(ok) || r[tin] === "" ? "khong-co" : "dung";
    }
    const truoc = COT.map((k) => r[k]).join("/"), sau = COT.map((k) => moi[k]).join("/");
    doi.push(`stt ${r.stt}: ${r.ghi_chu} ${truoc} → manh-cham ${sau}`);
    return moi;
  });
  return { dong: ra, doi };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cau = process.argv[2];
  if (!cau) { console.error('dùng: node probes/ghi-cham.mjs "<câu chấm>" [--thu]'); process.exit(2); }
  const [dau, ...hang] = readFileSync(TEP, "utf8").trim().split("\n");
  const cot = dau.split(",");
  const dong = hang.map((l) => Object.fromEntries(l.split(",").map((v, i) => [cot[i], v.trim()])));
  const { dong: ra, doi } = apDung(dong, phanTich(cau));
  console.log(doi.join("\n") || "ghi-cham: không dòng nào đổi");
  const con = ra.filter((r) => r.ghi_chu === "nhap-may").length;
  console.log(`ghi-cham: đổi ${doi.length} dòng · còn ${con} dòng nhap-may`);
  if (!process.argv.includes("--thu")) writeFileSync(TEP, [dau, ...ra.map((r) => cot.map((k) => r[k]).join(","))].join("\n") + "\n");
}
