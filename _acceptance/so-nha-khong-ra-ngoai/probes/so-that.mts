// so-that.mts — PB43 E7: chạy hàm THẬT của hai gói trên mọi tin mỗi mặt trả ra, bản chép DB máy thu ở M5, chỉ đọc.
// Bộ dò dưới đây viết riêng theo từng từ, KHÔNG import mẫu nào của ten-duong.ts: sai cùng một chỗ thì không che nhau.
// Chạy từ gốc kho: node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/so-nha-khong-ra-ngoai/probes/so-that.mts
import { tenDuong as cuaApp } from "../../../app/src/lib/ten-duong.ts";
import { tenDuong as cuaApi } from "../../../data-api/src/lib/ten-duong.ts";
import { loiCuaO, sinhO } from "../../../data-api/test/sinh-o-dia-chi.ts";
import { docTin, mocDb } from "./doc-ban-chep.mjs";

type Tin = { id: string; d: string | null; hien: boolean };
type Ham = (v: string | null) => string | null;
const TRAN = 30;
const che = (s: string | null) => (s === null ? "(trống)" : s.replace(/\d/g, "•"));

// ── Bộ dò theo từ ───────────────────────────────────────────────────────────────────────────────────────────────────
const NGO = new Set(["ngõ", "ngo", "ngách", "ngach", "hẻm", "hẽm", "hèm", "hẻn", "hém", "hêm", "nghách", "hem", "kiệt", "kiêt", "kiet"]);
const TRUOC_KIET = new Set(["thường", "thuờng", "thương", "văn", "tuấn", "anh", "thuong", "van", "tuan"]);
const NGAY = new Set(["3/2", "8/3", "26/3", "30/4", "1/5", "19/5", "27/7", "2/9", "23/9", "22/12"]);
const CHI_DUONG = new Set(["đường", "phố", "lộ", "đại", "kênh", "mùng", "mồng", "gần", "khu", "đ", "đg", "duong", "xá", "cư", "tuyến", "hộp", "cây", "cầu", "đê", "dg", "tô"]);
/** Trước một ngày thì thêm: «mặt tiền 30/4», «đập 26/3», «tượng đài 2/9», «đối diện 30/4». */
const CHI_NGAY = new Set([...CHI_DUONG, "tiền", "đập", "đài", "diện"]);
/** Chữ «đường» gõ sai: «Đuong số 4», «Đướng Số 23». */
const chiDuong = (x: string | undefined) => x !== undefined && (CHI_DUONG.has(x) || /^đu\p{L}{0,3}g$/u.test(x.normalize("NFD").replace(/\p{M}/gu, "")));
const SAU_SO = new Set(["tháng", "nối", "cũ", "mới", "mở", "tầng", "lầu", "mặt"]);
const laHanhChinh = (s: string) => /^(phường|quận|huyện (?!trân công chúa|thanh quan)|xã (?!đàn)|thị trấn|thị xã|tp|t\.p|thành phố|tỉnh (?!lộ)|khu phố|kp|tổ \d|tổ dân phố|tdp(?!\p{L})|xóm \d|ấp (?!bắc)|thôn(?!\p{L})|p\.? ?\d|q\.? ?\d|f\.? ?\d)/u.test(s);
/** «Ð» (U+00D0) gõ thay «Đ» (U+0110). */
const tach = (v: string) => v.normalize("NFC").replace(/\u00D0/g, "Đ").toLowerCase().split(/,(?!\d)|(?<!\d),/).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
/** Đoạn mở đầu bằng đơn vị hành chính: bỏ từ chỉ đơn vị và số hay tên liền nó, phần còn lại vẫn phải dò. */
const sauDonVi = (s: string) => s.replace(/^(?:khu phố|thị trấn|thị xã|thành phố|phường|quận|huyện|xã|tỉnh|tổ dân phố(?: số)?|tdp|tổ|xóm|ấp|thôn|kp|tp|t\.p|p|q|f)[. ]*(?:\d+[a-zđ]?(?:[/-]\d+)?(?![\p{L}\d]))?/u, "").trim();
const MA_DUONG = /^(?:ql|tl|hl|đt|dt|đh|dh|đx|dx|tx|ht|p|q|f)\d/;
const LOI_TA = new Set("lầu lẩu tầng trệt tấm mặt mt m2 m² pn phòng ngủ wc tỷ tỉ triệu x".split(" "));
/** Chữ đứng trước một số mà số ấy là tên đường, đơn vị hay mốc. Số kẹp giữa hai tên sau MỌI chữ khác là số nhà: không liệt kê chữ mô tả, vì chữ lạ thì lọt. */
const TRUOC_SO_LA_TEN = new Set("đường đ đg dg duong dường phố số lộ lô đai ấp khu tổ thôn xóm khóm đội phường quận xã huyện p q f kp kdc kcn ngã nga cụm km đoàn dãy nhựa bao to lọ lo tl ql hl đt dt đh dh đx dx tx ht dn dđ tỉnh lực quốc xăng".split(" "));
const DIA_DANH_DANH_SO = /(?:thạnh (?:lộc|xuân)|(?:đông|bình) thạnh|hiệp (?:thành|bình)|an (?:thượng|cư)|bàu cát|tân thới (?:nhất|hiệp)|chánh hiệp|tân hiệp|phú đông|mỹ tây|xuân thới \p{L}+|bình hòa|thới an|mỹ phước|vĩnh phú|lái thiêu|bình phú|hòa phú)$/u;
const coSo = (w: string | undefined) => w !== undefined && /^\d/.test(w);
/** Mã nhà có thể mở đầu bằng chữ: «số A45», «số nhà B12». */
const coMa = (w: string | undefined) => w !== undefined && /^[a-zđ]{0,3}\d/.test(w);

/** Số đứng đầu là lời tả hay một phần tên: tháng (hai chữ số), nối dài, mở rộng; còn mặt tiền, tầng, lầu chỉ khi là một chữ số. */
const soLaTen = (w: string[]) => (w[1] === "tháng" || (w[1] === "thang" && /^\d/.test(w[2] ?? ""))) ? /^\d{1,2}$/.test(w[0]) : /^(?:nối|mở)$/.test(w[1]) ? !w[0].includes("/") : /^(?:tầng|lầu|mặt)$/.test(w[1]) && /^\d$/.test(w[0]);
/** Lý do một chuỗi còn lộ: «nha» số nhà, «ngo» số ngõ. */
function doLo(v: string | null): Set<"nha" | "ngo"> {
  const ra = new Set<"nha" | "ngo">();
  if (!v) return ra;
  // Ngoặc chỉ có số, không phải ngày.
  for (const m of v.matchAll(/\(\s*(\d[\d\s/a-zđ-]*)\)/giu)) if (!NGAY.has(m[1].trim())) ra.add("nha");
  // «hẻm45», «số45», «Ng. 45», «No.45», «#45»: đưa về dạng có khoảng trắng để không lọt vì cách gõ.
  const cacDoan = tach(v.replace(/(?<![\p{L}\d])(ngh?)\.\s*(?=\d)/giu, "ngõ ").replace(/(?<![\p{L}\d])(?:no\.|#)\s*(?=\d)/giu, "số ").replace(/(?<![\p{L}\d])(hẻm|hẽm|ngõ|ngách|kiệt|số|sn)[.:]?(?=\d)/giu, "$1 "));
  for (const [thu, doan] of cacDoan.entries()) {
    const hc = laHanhChinh(doan), w = (hc ? sauDonVi(doan) : doan).split(/[\s(]+/).filter(Boolean);
    const sach = w.map((x) => x.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ""));
    const tho = (hc ? sauDonVi(doan) : doan).split(/\s+|(?=\()/).filter(Boolean);
    w.forEach((_, i) => {
      const t = sach[i], ke = sach[i + 1] === "số" ? sach[i + 2] : sach[i + 1];
      if (NGO.has(t) && coSo(ke) && !/^(?:\d{1,2} tháng|2 bà trưng)/.test(sach.slice(i + 1).join(" ")) && !(t.startsWith("ki") && TRUOC_KIET.has(sach[i - 1] ?? ""))) ra.add("ngo");
      // Mã hẻm có chữ: là số của hẻm khi kèm gạch chéo hay còn tên đường phía sau.
      const maSau = sach.slice(i + 1).join(" ");
      if (NGO.has(t) && !(t.startsWith("ki") && TRUOC_KIET.has(sach[i - 1] ?? "")) && /^[a-zđ]{1,2}\d/.test(ke ?? "") && !MA_DUONG.test(ke!)
        && (/\/\d/.test(ke!) || (/ \p{L}{2,}/u.test(maSau) && !laHanhChinh(maSau.slice(maSau.indexOf(ke!) + ke!.length).trim())))) ra.add("ngo");
      // Mã hẻm có chữ đứng cuối đoạn: là số hẻm khi có tên đường ngay trước, hoặc đoạn chỉ có mã hẻm mà đoạn cạnh là tên đường.
      const canh = [cacDoan[thu - 1], cacDoan[thu + 1]].some((x) => x !== undefined && !laHanhChinh(x));
      if (NGO.has(t) && /^[a-zđ]{1,2}\d+[a-zđ]?$/.test(ke ?? "") && !MA_DUONG.test(ke!) && sach.at(-1) === ke && (i > 0 ? /\p{L}{2,}|\d/u.test(sach[i - 1]) && !(t.startsWith("ki") && TRUOC_KIET.has(sach[i - 1])) : canh)) ra.add("ngo");
      if (t === "số" && coMa(sach[i + 1]) && !chiDuong(sach[i - 1]) && !(i === 0 && SAU_SO.has(sach[i + 2] ?? "") && soLaTen(sach.slice(1)))) ra.add("nha");
      if (t === "sn" && coMa(sach[i + 1])) ra.add("nha");
      // Kiệt viết tắt «K664 Trưng Nữ Vương» đầu đoạn; mã trước tên đứng một mình («K20») thì không.
      if (i === 0 && /^k\d{2,}[a-z]?$/.test(t) && /^\p{L}+ \p{L}+/u.test(sach.slice(1).join(" "))) ra.add("ngo");
      if (/^(đất|hộ)$/.test(t) && /^(lô|căn)$/.test(sach[i - 1] ?? "") && /^[a-zđ]{0,3}\d/.test(sach[i + 1] ?? "") && !/^\d+x$/.test(sach[i + 1]) && !(/^\d+$/.test(sach[i + 1]) && LOI_TA.has(sach[i + 2] ?? ""))) ra.add("nha");
      // Số từ hai chữ số trước một tên mà ngay trước nó là chữ mô tả, dấu ngoặc hay gạch ngang; sau chữ hẻm kèm lời tả cũng vậy.
      const sauT = sach.slice(i + 1).join(" ").replace(/^(?:đường|phố) /, "");
      const mocTruoc = (i > 0 && /\p{L}/u.test(sach[i - 1]) && !/\d/.test(sach[i - 1]) && !TRUOC_SO_LA_TEN.has(sach[i - 1]) && !chiDuong(sach[i - 1]) && !DIA_DANH_DANH_SO.test(sach.slice(0, i).join(" "))) || /^\(/.test(tho[i] ?? "") || /^[–-]$/.test(tho[i - 1] ?? "") || (i > 0 && sach[i - 1] === "cư" && sach[i - 2] === "chung") || (i > 1 && NGO.has(sach[0]) && /^(?:nhánh|thông|oto|cụt)$/.test(sach[i - 1]));
      if (/^\d{2,}[a-zđ]{0,3}(?:-\d+)?$/.test(t) && mocTruoc && (/^\p{L}{2,} \p{L}/u.test(sauT) || (/^(?:tiền|diện)$/.test(sach[i - 1]) && /^[\p{L}\d]/u.test(sauT) && !/^\d+[a-zđ]?(?: (?!tháng|bà trưng)|$)/.test(sach.slice(i + 1).join(" ")) && !/^bà trưng/.test(sauT))) && !laHanhChinh(sach.slice(i + 1).join(" ")) && !LOI_TA.has(sach[i + 1]) && !SAU_SO.has(sach[i + 1]) && sach[i + 1] !== "căn") ra.add("nha");
      // Lô, căn, block kèm mã ở bất kỳ chỗ nào; «quốc lô 50», «đường lô 2» là tên đường.
      if (/^(lô|căn|block)$/.test(t) && !/^(quốc|hương|tỉnh|đường|đại)$/.test(sach[i - 1] ?? "") && /^[a-zđ]{0,3}\d+[a-zđ]?(?:[-/.][a-zđ]?\d+[a-zđ]?)*$/.test(ke ?? "") && !MA_DUONG.test(ke!) && !LOI_TA.has(sach[i + (sach[i + 1] === "số" ? 3 : 2)] ?? "")) ra.add("nha");
      if (t === "nhà" && /^\d{2,}/.test(sach[i + 1] ?? "") && !LOI_TA.has(sach[i + 2] ?? "")) ra.add("nha");
      if (/^[a-zđ]{1,2}\d+[a-zđ]?\/\d/.test(t) && !MA_DUONG.test(t)) ra.add("nha");
      if ((t === "nhà" && sach[i + 1] === "số" && coMa(sach[i + 2])) || (t === "số" && sach[i + 1] === "nhà" && coMa(sach[i + 2]))) ra.add("nha");
      if (/\d[a-zđ]?\/[\da-zđ]*\d/.test(t)) {
        const truoc = sach.slice(0, i), sau = sach.slice(i + 1).join(" ").trim();
        const ngay = NGAY.has(t) && (truoc.length === 0 || CHI_NGAY.has(truoc.at(-1)!)) && (sau === "" || /^(?:kdc|kcn|khu|và|giao)(?!\p{L})/u.test(sau) || /^nối dài/.test(sau) || laHanhChinh(sau));
        const lien = /^(khu|ấp|tỉnh)$/.test(truoc.at(-1) ?? "") && truoc.at(-2) === "liên";
        if (!ngay && !lien) ra.add("nha");
      }
    });
    if (hc) {
      // Số trần sau đơn vị («Tổ 5 45 Lê Lợi», «Thôn Đoài 45 Lê Lợi») mà theo sau còn một tên, không phải đơn vị khác.
      const coSoDonVi = /^(?:khu phố|phường|quận|tổ|ấp|thôn|kp|p|q|f)[. ]*\d/.test(doan);
      sach.forEach((x, i) => {
        const sauDay = sach.slice(i + 1).join(" ");
        if (!/^\d+[a-zđ]{0,3}(?:-\d+)?$/.test(x) || !/^(?:\p{L}{2,}|[dn]\d|\d+ (?:tháng|bà trưng))/u.test(sauDay) || /^bà trưng/.test(sauDay) || laHanhChinh(sauDay) || SAU_SO.has(sach[i + 1])) return;
        if (coSoDonVi ? i === 0 : i > 0 && /^\d{2,}/.test(x) && !CHI_DUONG.has(sach[i - 1]) && !/^(?:số|phố|tháng|ấp|tổ)$/.test(sach[i - 1]) && !LOI_TA.has(sach[i + 1])) ra.add("nha");
      });
      continue;
    }
    if (coSo(sach[0]) && !/^\d{1,3}[ -]*(?:cl|tml)$/.test(doan) && !/^(?:22\/12|30\/4|3\/2|19\/5) kdc /.test(doan) && !(SAU_SO.has(sach[1] ?? "") && soLaTen(sach)) && !NGAY.has(sach[0]) && !/^2 bà trưng/.test(doan)) ra.add("nha");
    if (sach[0] === "số" && coSo(sach[1])) ra.add("nha");
    // «A45 Cầu Giấy», «A1-45 Đống Đa»: mã nhà đứng đầu trước một tên; mã đường đã biết và mã trước tên khu thì không.
    if (/^[a-zđ]{1,2}(?:\d{2,}[a-zđ]?|\d+-\d+[a-zđ]?)$/.test(sach[0] ?? "") && !MA_DUONG.test(sach[0]) && !/^(?:đ|ta|dc|dn|dd)\d/.test(sach[0]) && /^\p{L}{2,} \p{L}/u.test(sach.slice(1).join(" ")) && !/^(?:khu|kdc|kđt|kcn|nối|mở|cư|phú|tòa|toà)(?!\p{L})/u.test(sach[1]) && !laHanhChinh(sach.slice(1).join(" "))) ra.add("nha");
    if (/^(lô|căn|block|nhà)$/.test(sach[0]) && /\d/.test(sach[1] ?? "") && !(SAU_SO.has(sach[2] ?? "") && soLaTen(sach.slice(1)))) ra.add("nha");
    if (sach[0] === "đường" && /^[1-9]\d{2,}[a-zđ]?$/.test(sach[1] ?? "") && !/^(?:khu|kdc)$/.test(sach[2] ?? "") && !/^đường 100 b[iì]nh th[oớ]i/.test(doan) && /^\p{L}{2,}$/u.test(sach[2] ?? "") && !SAU_SO.has(sach[2]) && !laHanhChinh(sach.slice(2).join(" "))) ra.add("ngo");
  }
  return ra;
}

// ── Bất biến trên mọi tin ───────────────────────────────────────────────────────────────────────────────────────────
const HO = /(?:đường số|(?<!dân )phố số|(?<!\p{L})(?:cây|cầu|kênh|đê|tuyến) số|quốc lộ|tỉnh lộ|đường tỉnh|hương lộ|đường huyện|vành đai|tháng)\s+\d+[a-zđ]?(?![\p{L}\d])|liên (?:khu|ấp)\s+\d+(?:\s?[-/]\s?\d+)*(?![\p{L}\d])/giu;
const NGUYEN_DOAN = [/^(?:đường\s+)?(?!(?:sn|so|số|hẻm|ngõ|hem|ngo|lo|lô|kp|nha|nhà|pn|căn)\d)[a-zđ]{2,4}\d+(?:-\d+)?$/iu, /^(?:đường\s+)?\d{1,3}\s?-?\s?(?:cl|tml)$/iu, /^(?:đường\s+)?(?:đt|dt|ql|tl|đh|dh|dx|đx|hl)\s?\d+[a-z]?$/iu, /^(?:đường\s+)?(?!sn\d)[a-z]{1,2}\d+[a-z]?$/iu, /^đường \d+[a-z]?$/iu, /^(?:đường\s+)?\d+ tháng \d+$/iu, /^(?:đường\s+)?(?:30\/4|3\/2|2\/9|19\/5|1\/5|8\/3|26\/3|27\/7|23\/9|22\/12)$/u, /^đường 100 bình thới$/u];
const gon = (s: string) => s.normalize("NFC").replace(/\u00D0/g, "Đ").toLowerCase().replace(/\s+/g, " ");
/** Địa danh kèm số («Thạnh Lộc 29»): cả đoạn là chữ rồi một số, không có chữ chỉ nhà, lô, hẻm. */
const DIA_DANH_SO = (d: string) => /^(?:\p{L}+ ){2,}\d{1,3}[a-zđ]?$/u.test(d) && !d.split(" ").some((x) => (BO.has(x) && x !== "đường") || /^(?:tiền|diện|đất|hộ|kios|kiot|tầng|tòa|toà)$/.test(x));
/** Bỏ số nhà, cụm ngõ kèm số ở đầu đoạn: «Hẻm 45 Lái Thiêu 107» còn «lái thiêu 107», để tên phía sau cũng được xét. */
const boDauO = (d: string) => {
  let t = d;
  for (let i = 0; i < 4 && !NGUYEN_DOAN.some((x) => x.test(t)); i++) t = t.replace(/^(?:(?:(?:số nhà|nhà số|sn|số|hẻm|hẽm|ngõ|ngách|kiệt)\s+)+(?:số\s+)?[a-zđ]{0,2}\d\S*|\d\S*)[\s-]+(?!(?:tháng|bà trưng|nối dài)(?!\p{L}))/u, "");
  return t;
};
/** Phần phường, quận có số ở đầu vào phải còn ở đầu ra. */
const matPhuong = (vao: string, ra: string) => { const lay = (s: string) => (gon(s).replace(/(?:lô|căn hộ|căn|nhà|phòng) p\d\S*/gu, " ").match(/(?<![\p{L}\d])(?:phường|quận|p|q)\.?\s?\d{1,2}(?![\p{L}\d/])/gu) ?? []).map((x) => x.replace(/[.\s]/g, "")); const co = new Set(lay(ra)); return lay(vao).some((x) => !co.has(x)); };
/** Phần tên mang số có ở đầu vào mà mất ở đầu ra. */
function matTen(vao: string, ra: string): string[] {
  const r = gon(ra), mat = [...gon(vao).matchAll(HO)].map((m) => m[0]);
  // «LK12, đường Lê Lợi»: mã đứng ngay trước một đoạn mở đầu bằng «đường» là mã nhà, không phải tên.
  for (const [i, d0] of tach(vao).entries()) { const d = boDauO(d0); if (/^[a-zđ]{1,4}\d+(?:-\d+)?$/u.test(d) && /^(?:đường|phố)(?!\p{L})/u.test(tach(vao)[i + 1] ?? "")) continue; if (!laHanhChinh(d) && (NGUYEN_DOAN.some((x) => x.test(d)) || DIA_DANH_SO(d))) mat.push(d); }
  return mat.filter((x) => !r.includes(x));
}
const BO = new Set("số nhà sn lô căn block địa chỉ đc ngõ ngo ngách ngach hẻm hem hẽm hèm hẻn hém hêm nghách kiệt kiet kiêt trong đường phố bis".split(" "));
const tu = (s: string) => gon(s).match(/(?<![\p{L}\d])\p{L}{2,}(?![\p{L}\d])/gu) ?? [];
const kiet = (s: string) => (gon(s).match(/(?:thường|văn|tuấn|anh) kiệt/gu) ?? []).length;
/** Ngoặc ghi số nhà hay số hẻm cũ, mới («(số mới 1242)») là số nhà, không phải tên đường. */
const SO_CU_MOI = /\((?:hẻm|ngõ|ngách|kiệt|số nhà|số)\s[^()\p{L}]*(?:(?:cũ|mới)\s*)?\d*\s*(?:cũ|mới)?\s*\)/giu;
const matChu = (goc: string, ra: string) => {
  const vao = goc.replace(SO_CU_MOI, " ").replace(/(?:lô đất|căn hộ)\s+[a-z]{1,3}\d\S*(?:\s*&\s*[a-z]*\d+)?/giu, " ");
  const co = new Set(tu(ra));
  return tu(vao).some((x) => !co.has(x) && !BO.has(x) && !/^x+$/.test(x)) || kiet(vao) > kiet(ra);
};
/**
 * Bất biến không dựa vào danh sách tên nào: đầu ra là đầu vào bỏ bớt, không thêm chữ, không đảo chỗ. Trả lỗi đầu tiên, hay null.
 * Chỉ chữ của cụm được đổi chỗ, và phải đúng loại đã có ở đầu vào; tiếng bị bỏ phải là từ báo số nhà hoặc dính với số.
 */
const LOAI: readonly [string, RegExp][] = [["ngõ", /^(?:ngõ|ngỏ|ngo|ng)$/], ["ngách", /^(?:ngách|ngach|nghách|ngạch|ngh)$/], ["hẻm", /^(?:hẻm|hẽm|hèm|hẻn|hém|hêm|hem)$/], ["kiệt", /^(?:kiệt|kiêt|kiet)$/]];
const loaiCua = (x: string) => LOAI.find(([, m]) => m.test(x))?.[0];
const BO_THEM = new Set("no so sô nha thửa đất tờ bản đồ phòng cũ mới hộ và đến mét ter cư".split(" "));
function batBien(vao: string, ra: string): string | null {
  const cat = (s: string) => gon(s).match(/\p{L}+|\d+/gu) ?? [];
  const v = cat(vao), r = cat(ra), v1 = v.filter((x) => !loaiCua(x)), r1 = r.filter((x) => !loaiCua(x));
  let i = 0;
  const bo: number[] = [];
  for (const x of r1) { while (i < v1.length && v1[i] !== x) bo.push(i++); if (i >= v1.length) return "thêm hay đảo chữ"; i++; }
  for (; i < v1.length; i++) bo.push(i);
  for (const k of bo) {
    const x = v1[k];
    if (/^\d/.test(x) || BO.has(x) || BO_THEM.has(x)) continue;
    // Tiếng một, hai, ba chữ cái dính với số («12A», «K45», «bis»): thuộc mã số nhà. Tiếng dài hơn, hay đứng xa số, là chữ của tên.
    if (x.length <= 3 && (/^\d/.test(v1[k + 1] ?? "") || /^\d/.test(v1[k - 1] ?? "")) && !(k === v1.length - 1 && new RegExp(` ${x}$`, "u").test(gon(vao).trim()) && !/\d ?\p{L}+$/u.test(gon(vao).trim()))) continue;
    return "mất chữ";
  }
  // «33A Nguyễn …» ra «A Nguyễn …»: chữ của số nhà còn sót.
  if (/^[\s/,.;-]/.test(ra) || [...gon(vao).matchAll(/(?<![\p{L}\d])\d+([a-zđ])(?![\p{L}\d])/gu)].some((m) => new RegExp(`^(?:(?:ngõ|ngách|hẻm|kiệt|đường) )?${m[1]} `, "u").test(gon(ra)) && !new RegExp(`(?<![\\p{L}\\d])${m[1]}(?![\\p{L}\\d])`, "u").test(gon(vao)))) return "sót mẩu của số nhà";
  // Mã mất số («CMT8» ra «CMT», «ĐHT19» ra «ĐHT»): phần chữ còn đứng một mình mà đầu vào không có.
  const tuV = gon(vao).split(/[\s,()]+/), tuR = new Set(gon(ra).split(/[\s,()]+/));
  if (tuV.some((x) => { const m = /^(\p{L}{2,})\d+[a-zđ]?$/u.exec(x); return m && !loaiCua(m[1]) && !BO.has(m[1]) && !tuR.has(x) && tuR.has(m[1]) && !tuV.includes(m[1]); })) return "mất số của mã";
  // «Đường D5/Lê Lai»: mã đứng ngay sau «đường» là tên, không được mất.
  if ([...gon(vao).matchAll(/đường ([a-zđ]{1,3}\d+)(?![\d])(?!\/\d)/gu)].some((m) => !gon(ra).includes(m[1]))) return "mất mã đường";
  const lv = v.map(loaiCua).filter(Boolean), lr = r.map(loaiCua).filter(Boolean);
  if (lr.some((x) => !lv.includes(x)) && !/(?<!\p{L})k\.?\d/iu.test(vao)) return "đổi loại ngõ, hẻm";
  if (lv.length && !lr.length && !/kiệt|kiet/iu.test(vao)) return "mất chữ ngõ, hẻm";
  return null;
}
/** Một hay hai chữ số bị bỏ mà đứng ngay sau một tiếng của tên, không gạch chéo, không có chữ báo số nhà: có thể là số của tên đường. */
function boSoCuaTen(vao: string, ra: string): boolean {
  const con = gon(ra).match(/\d+/gu) ?? [];
  return tach(vao).some((d) => [...d.matchAll(/(\p{L}+)[ .,-]*(\d+)(?![\d/])(?! ?\/)/gu)].some((m) => !BO.has(m[1]) && !BO_THEM.has(m[1]) && !loaiCua(m[1]) && m[1].length > 1 && m[2].length < 3 && !/\/ ?$/.test(d.slice(0, m.index + m[0].length - m[2].length)) && !con.includes(m[2])));
}
/** Phần của một đoạn sau số nhà, chữ cụm và dấu đứng đầu. */
const sauSo = (d: string) => { const w = d.split(/[\s-]+/); while (w.length && (BO.has(w[0]) || /\d/.test(w[0]) || !/\p{L}/u.test(w[0]))) w.shift(); return w.join(" "); };
/** Ô thành null chỉ khi không có tên đường. Xét TỪNG đoạn, kể cả sau phường, tổ, ấp: đoạn có số nhà hay cụm ngõ kèm chữ, đoạn có chữ
 *  «đường», và đoạn đứng trước mọi đơn vị hành chính đều là tên đường. Chỉ còn tên quận, tỉnh viết trống sau phường thì không phải. */
/** Phép bất biến không có báo nhầm đáng kể (24/12: 2 tin trên 218.463), nên trần thấp hơn trần 30 của AC-7. */
const TRAN_BAT_BIEN = 10;
const nullDung = (vao: string) => {
  let thayHC = false;
  for (const d of tach(vao)) {
    // Số thửa, số tờ bản đồ, «so 4» gõ không dấu: không phải tên đường.
    if (/^\d\S* tổ \d+$/u.test(d)) continue;
    if (/^(?:(?:thửa|tờ)(?: đất| bản đồ)?|so)(?: số)? \d+$/u.test(d)) continue;
    if (!laHanhChinh(boDauO(d)) && NGUYEN_DOAN.some((x) => x.test(boDauO(d)))) return false;
    const hc = laHanhChinh(d), than = hc ? sauDonVi(d) : d, con = sauSo(than);
    const coTen = tu(con).some((x) => !BO.has(x)) && !laHanhChinh(con);
    const sauSoNha = hc ? /(?:^| )(?:số nhà|ngõ|ngách|hẻm|kiệt|\d+[a-zđ]?\/\d+)/u.test(than) && /\d[^ ]* +(?:đường |phố )?\p{L}{2,}/u.test(than) && !laHanhChinh(than.replace(/^.*\d[^ ]* +/u, "")) : con !== than;
    if (coTen && ((!hc && !thayHC) || sauSoNha || /(?:^| )(?:đường|đại lộ) \p{L}{2,}/u.test(than))) return false;
    if (hc || laHanhChinh(con)) thayHC = true;
  }
  return true;
};

function do_(ten: string, ds: Tin[], truoc: Ham, f: Ham) {
  const r = { tin: ds.length, truoc: 0, truocNha: 0, truocNgo: 0, sau: 0, sauNha: 0, sauNgo: 0, matPhuong: 0, batBien: 0, boSo: 0, duongSo: 0, matTen: 0, matChu: 0, trong: 0, trongLa: 0, soTran: 0, doi: 0 };
  const vd: Record<string, string[]> = { sot: [], matPhuong: [], batBien: [], boSo: [], matTen: [], matChu: [], trongLa: [] };
  for (const t of ds) {
    if (!t.d?.trim()) continue;
    const a = truoc(t.d), b = f(t.d), lo = doLo(a);
    if (lo.size) r.truoc++;
    if (lo.has("nha")) r.truocNha++;
    if (lo.has("ngo")) r.truocNgo++;
    const con = doLo(b);
    if (con.has("nha")) r.sauNha++;
    if (con.has("ngo")) r.sauNgo++;
    if (con.size) { r.sau++; vd.sot.push(che(b)); }
    if (b !== null && matPhuong(t.d, b)) { r.matPhuong++; vd.matPhuong.push(`${che(t.d)} → ${che(b)}`); }
    if (matTen(t.d, b ?? "").length) { r.matTen++; vd.matTen.push(`${che(t.d)} → ${che(b)}`); }
    if (b === null) {
      if (a !== null) r.trong++;
      if (!nullDung(t.d)) { r.trongLa++; vd.trongLa.push(che(t.d)); }
      continue;
    }
    if (gon(a ?? "") !== gon(b)) {
      r.doi++;
      const loi = batBien(t.d, b);
      if (loi) { r.batBien++; vd.batBien.push(`${loi}: ${che(t.d)} → ${che(b)}`); }
      if (boSoCuaTen(t.d, b)) { r.boSo++; vd.boSo.push(`${che(t.d)} → ${che(b)}`); }
    }
    if (/^đường \d{1,2}[a-zđ]? \p{L}{2,} \p{L}{2,}/u.test(tach(b)[0])) r.duongSo++;
    if (matChu(t.d, b)) { r.matChu++; vd.matChu.push(`${che(t.d)} → ${che(b)}`); }
    if (/\p{L}{2,} \d+[a-zđ]?$/u.test(tach(b)[0]) && !gon(b).match(HO) && !NGUYEN_DOAN.some((x) => x.test(tach(b)[0]))) r.soTran++;
  }
  console.log(`\n== ${ten}: ${r.tin} tin`);
  console.log(`lộ số nhà hay số ngõ: ${r.truoc} → ${r.sau} (trần ${TRAN}) · số nhà ${r.truocNha} → ${r.sauNha}, số ngõ ${r.truocNgo} → ${r.sauNgo}`);
  console.log(`phần tên mang số bị mất: ${r.matTen} · mất chữ của tên đường: ${r.matChu} · ô thành trống: ${r.trong}, sai dạng: ${r.trongLa} · mất phường, quận: ${r.matPhuong}`);
  console.log(`đổi chữ (không kể trống): ${r.doi} · số trần cuối tên, giữ theo phạm vi: ${r.soTran}`);
  console.log(`trái bất biến (thêm, đảo, mất chữ, đổi loại ngõ): ${r.batBien} · số sau tên bị bỏ, cần đọc: ${r.boSo} · «Đường NN <tên>», không phân được số nhà với tên: ${r.duongSo}`);
  const dem = (x: string[]) => [...x.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>())].sort((p, q) => q[1] - p[1]).slice(0, 40).map(([k, n]) => `    ${n}× ${k}`).join("\n");
  for (const [k, x] of Object.entries(vd)) if (x.length) console.log(`  [${k}]\n${dem(x)}`);
  const loi: string[] = [];
  if (r.sau > TRAN) loi.push(`PB43 còn lộ: ${ten} ${r.sau} tin`);
  if (r.matTen) loi.push(`PB43 mất phần tên mang số: ${ten} ${r.matTen} tin`);
  if (r.matPhuong) loi.push(`PB43 mất phường, quận: ${ten} ${r.matPhuong} tin`);
  if (r.batBien > TRAN_BAT_BIEN) loi.push(`PB43 trái bất biến: ${ten} ${r.batBien} tin`);
  if (r.boSo > TRAN) loi.push(`PB43 bỏ số của tên: ${ten} ${r.boSo} tin`);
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
// Bộ sinh dùng chung với test thuần: bộ dò phải thấy TỪNG ô khi cấy, hàm phải làm sạch từng ô mà còn tên đường.
const O_SINH = [...sinhO(true)];
const CA_RIENG = ["30/4 Cầu Giấy", "3/2 Đống Đa", "A45 Cầu Giấy", "B12 Hải Phòng", "A1-45 Đống Đa", "Quán 45 Cầu Giấy", "Homestay 45 Đống Đa", "Hẻm C7D Phạm Hùng", "Hẻm C7, Lê Lợi", "Hẻm KC32/90 Trần Xuân Soạn", "123 mặt tiền Lê Lợi", "Số 45 cũ Lê Lợi", "K664 Lê Lợi", "Chung cư 282 Lê Lợi", "Trần Phú (hoặc 584 Lê Lợi)", "Trần Phú (50 Lê Lợi)", "Garden Hills - 99 Lê Lợi", "Hẻm nhánh 141 Lê Lợi", "Hẻn 45 Lê Lợi", "Lô đất S6-1, Lê Lợi", "Căn hộ P5-0607, Lê Lợi"];
const CAY = [...O_SINH.map((o) => o.vao), ...CA_RIENG];
// Đầu ra của ô sinh xét bằng đáp án dựng sẵn (loiCuaO), không bằng bộ dò: «Hẻm 30/4» là đúng khi đầu vào là «hẻm 871 30/4».
const cayMu = CAY.filter((x) => !doLo(x).size), cayLo = [...O_SINH.filter((o) => loiCuaO(o, cuaApi(o.vao))).map((o) => o.vao), ...CA_RIENG.filter((x) => { const y = cuaApi(x); return !y || doLo(y).size > 0; })];
// Mười hai họ tên mang số ở AC-2: mất số ở họ nào thì phép «mất phần tên mang số» cũng phải thấy.
const HO_MAU = ["Đường số 7", "Quốc lộ 13", "Tỉnh lộ 10", "ĐT743", "Hương lộ 2", "Liên khu 4-5", "Liên Ấp 2-6", "Đường huyện 95", "ĐH 95", "DX 026", "Vành đai 3", "D2", "Thạnh Lộc 15", "An Thượng 2", "3 Tháng 2", "Đường 379A", ...[...NGAY].flatMap((x) => [x, `Đường ${x}`])];
const hoMu = HO_MAU.filter((x) => !matTen(x, x.replace(/[-/]?\d+[A-Z]?/g, "")).length || matTen(x, x).length || !matTen("Liên khu 4-5", "Liên khu 4").length);
const cayTrong = ["Phường 5, 45 Lê Lợi", "Khu phố 3, hẻm 45/6 Lê Lợi"].filter((x) => nullDung(x));
console.log = im;
const dungDo = !cayMu.length && !cayLo.length && !hoMu.length && !cayTrong.length && doTrong.loi.some((x) => x.startsWith("PB43 trống sai dạng")) && doSo.loi.some((x) => x.startsWith("PB43 mất phần tên mang số")) && doCu.r.sau >= 2000 && doCu.loi.some((x) => x.startsWith("PB43 còn lộ")) && doKiet.loi.some((x) => x.startsWith("PB43 mất chữ"));
console.log(`\nCHIEU DO: ${doCu.loi[0]} · ${doKiet.loi.find((x) => x.includes("mất chữ"))} · ${doTrong.loi.find((x) => x.includes("sai dạng"))} · ${doSo.loi.find((x) => x.includes("mang số"))} · ô cấy bộ dò thấy ${CAY.length - cayMu.length}/${CAY.length} · họ tên mang số thấy ${HO_MAU.length - hoMu.length}/${HO_MAU.length}`);
if (cayMu.length || cayLo.length || cayTrong.length || hoMu.length) console.log("Ô CẤY SAI", { cayMu: cayMu.slice(0, 40), cayLo: cayLo.slice(0, 40), cayTrong, hoMu });
const loi = [...api.loi, ...trang.loi, ...(dungDo ? [] : ["chiều đỏ không đỏ: bộ dò mù"])];
console.log(loi.length ? `SO THAT FAIL\n  ${loi.join("\n  ")}` : "SO THAT PASS");
process.exit(loi.length ? 1 : 0);
