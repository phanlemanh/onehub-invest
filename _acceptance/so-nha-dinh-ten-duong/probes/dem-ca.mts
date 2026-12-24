// dem-ca.mts — PB45 bước thiết kế: đếm bảng phủ ca trên bản chép DB máy thu ở M5 (`oneinvest_may_thu`), chỉ đọc, bằng hàm thật đang chạy.
// Mỗi ô in hai số: tin ở API · tin ở cổng Invest. Chữ số trong ví dụ in ra đã che. Không import mẫu nào của ten-duong.ts.
// Chạy từ gốc kho: node --import ./data-api/node_modules/tsx/dist/esm/index.mjs _acceptance/so-nha-dinh-ten-duong/probes/dem-ca.mts
// Bước kiểm ngay trước khi đẩy bản API 0.3.2 (giám sát chốt 25/12): chạy trên bản chép MỚI, đọc dòng KẾT LUẬN cuối cùng.
// Thoát 0 = không tin nào dính · 2 = có tin dính, dừng việc đẩy và mở lại PB45 · 1 = phép đếm mù. `--chi-cay` chỉ chạy đối chứng, không đọc DB.
import { tenDuong } from "../../../data-api/src/lib/ten-duong.ts";
import { docTin, hoi, mocDb } from "../../so-nha-khong-ra-ngoai/probes/doc-ban-chep.mjs";

type Tin = { id: string; s: string; d: string | null; hien: boolean };
type Dem = { api: number; trang: number; o: Set<string>; vd: Map<string, number> };
const che = (s: string | null) => (s === null ? "(trống)" : s.replace(/\d/g, "•"));
const bang = new Map<string, Dem>();
const ghi = (o: string, t: Tin, vao: string, ra: string | null) => {
  const d = bang.get(o) ?? { api: 0, trang: 0, o: new Set<string>(), vd: new Map<string, number>() };
  d.api++; if (t.hien) d.trang++; d.o.add(vao);
  const k = `${che(vao)} → ${che(ra)}`; d.vd.set(k, (d.vd.get(k) ?? 0) + 1); bang.set(o, d);
};
const gon = (s: string) => s.normalize("NFC").replace(/\u00D0/g, "Đ").replace(/\s+/g, " ").trim();
const coNguyenAm = (x: string) => /[aeiouy]/i.test(x.normalize("NFD"));
const kieuChu = (x: string) => (x === x.toLowerCase() ? "thường" : x === x.toUpperCase() ? "HOA" : "Hoa đầu");
const NGAY = new Set(["3/2", "8/3", "26/3", "30/4", "1/5", "19/5", "27/7", "2/9", "23/9", "22/12"]);
const CUM = "ngõ|ngỏ|ngo|ngách|ngach|nghách|hẻm|hẽm|hèm|hẻn|hém|hem|kiệt|kiêt|kiet";

/** Ba dạng lỗi tính vào kết luận. Mã nhà («45AB»), số đo («12,5ha»), chữ loại đường và ngày có thật thì không tính. */
const LOAI_DUONG = /^(?:đường|phố|ngõ|ngỏ|ngách|hẻm|hẽm|hèm|hẻn|hém|kiệt|số|nhà|lô|căn|tổ|ấp|xóm|tầng|lầu|mét|bis|ter)$/iu;
const TIENG_KHONG_DAU = /^(?:le|ly|vo|ho|ha|vu|do|to|ba|au|an)$/iu;
function tinhLoi(vao: string, ra: string): "mất tiếng của tên đường" | "số từ 32 trở lên trước «Tháng»" | "hẻm kèm số trước «Tháng»" | null {
  const con = (x: string) => new RegExp(`(?<!\\p{L})${x}(?!\\p{L})`, "iu").test(ra);
  const laTen = (x: string) => coNguyenAm(x) && !LOAI_DUONG.test(x) && (/[^a-z]/i.test(x) || TIENG_KHONG_DAU.test(x));
  for (const m of vao.matchAll(/(\d)(\p{L}{2,})(?=\s+\p{L})/gu)) if (laTen(m[2]) && !con(m[2]) && !(/^ha$/iu.test(m[2]) && /\d[.,]\d*$/.test(vao.slice(0, m.index)))) return "mất tiếng của tên đường";
  for (const m of vao.matchAll(/(?<![\p{L}\d])(\p{L}{2,})\d/gu)) if (/[^a-z]/i.test(m[1]) && laTen(m[1]) && !con(m[1]) && !new RegExp(`${m[1]}\\d`, "iu").test(ra)) return "mất tiếng của tên đường";
  for (const m of ra.matchAll(/(?<![\p{L}\d/])(\d+)[a-zđ]?[\s.–-]*(?:tháng|thang)(?!\p{L})\s*(\d{1,2})?/giu)) {
    if (Number(m[1]) > 31) return "số từ 32 trở lên trước «Tháng»";
    if (new RegExp(`(?:${CUM})[.:]?\\s*(?:số\\s*)?$`, "iu").test(ra.slice(0, m.index)) && !NGAY.has(`${Number(m[1])}/${Number(m[2] ?? 0)}`)) return "hẻm kèm số trước «Tháng»";
  }
  return null;
}
/** Đối chứng của dòng kết luận: ô giả có lỗi phải bị tính, ô giả lành phải không. */
const CO_LOI = ["45Lê Lợi", "45/6Võ Văn Tần", "Hẻm 45Hồ Tùng Mậu", "45LÊ LỢI", "45lê lợi", "Số 45Hà Huy Tập", "Phường 5, 45Lý Thường Kiệt", "45Le Loi", "Lê Lợi45/6", "45 Tháng 8", "Số 45 Tháng 8", "Hẻm 86 Tháng Tám", "Hẻm 12 Tháng 8", "45 Tháng 3, Phường 5"];
const LANH = ["45AB Thanh Đa", "45ab thanh đa", "12.5ha dịch vụ An Thượng", "45Đường Hẻm Số 7", "45BIS NGUYỄN THỊ HUỲNH", "Khu 20ha Vân Canh", "Số12", "Ngõ123", "45Thành Thái", "Đường 29 Tháng 3", "27 Tháng 4 Bà Rịa", "Hẻm 3 Tháng 2", "Hẻm 254 Đường 3 Tháng 2", "Cách Mạng Tháng 8", "Trần Phú 45/6", "Đường số 7"];
const loiCua = (d: string) => tinhLoi(gon(d), tenDuong(d) ?? "");
const cayHong = [...CO_LOI.filter((d) => !loiCua(d)).map((d) => `không thấy «${d}»`), ...LANH.filter((d) => loiCua(d)).map((d) => `báo nhầm «${d}»: ${loiCua(d)}`)];
console.log(`đối chứng kết luận: ${CO_LOI.length + LANH.length - cayHong.length}/${CO_LOI.length + LANH.length}${cayHong.length ? ` — ${cayHong.join(" · ")}` : ""}`);
if (process.argv.includes("--chi-cay")) process.exit(cayHong.length ? 1 : 0);

const tin = (docTin() as Tin[]).filter((t) => t.d?.trim());
console.log("mốc bản chép:", mocDb(), "· giờ dựng DB:", hoi("SELECT (pg_stat_file('base/'||oid||'/PG_VERSION')).modification FROM pg_database WHERE datname=current_database();")[0]);
console.log(`tin có ô đường: API ${tin.length} · cổng Invest ${tin.filter((t) => t.hien).length}`);
const tiengSau = new Map<string, [number, number]>(), tiengTruoc = new Map<string, [number, number]>(), ngay = new Map<string, [number, number]>();
const tiengConSo = new Map<string, [number, number]>();
const them = (m: Map<string, [number, number]>, k: string, t: Tin) => { const x = m.get(k) ?? [0, 0]; x[0]++; if (t.hien) x[1]++; m.set(k, x); };

const xet = (t: Tin, ham: (v: string | null) => string | null = tenDuong) => {
  const vao = gon(t.d!), raTho = ham(t.d), ra = raTho ?? "";
  const con = (x: string) => new RegExp(`(?<!\\p{L})${x}(?!\\p{L})`, "iu").test(ra);
  // A. Chữ dính ngay sau số mà còn chữ phía sau: tiếng ấy còn hay mất ở đầu ra.
  for (const m of vao.matchAll(/(?<![\p{L}\d])((?:[a-zđ]?\d+[a-zđ]?\s?[/-]\s?)*[a-zđ]?\d+)(\p{L}+)(?=\s+\p{L})/giu)) {
    const x = m[2], dai = [...x].length, truoc = vao.slice(0, m.index).toLowerCase();
    const cho = new RegExp(`(?:${CUM})[.:]?\\s*(?:số\\s*)?$`, "u").test(truoc) ? "sau hẻm" : /(?:số nhà|nhà số|số|sn)\s*:?\s*$/u.test(truoc) ? "sau «Số»" : truoc.trim() === "" ? "đầu ô" : /,\s*$/.test(truoc) ? "đầu đoạn sau" : "giữa đoạn";
    const cheo = /[/-]/.test(m[1]) ? "có gạch" : "số trần";
    const nhom = !coNguyenAm(x) || dai === 1 ? "chữ không thành tiếng" : dai === 2 ? "tiếng 2 chữ" : "tiếng ≥3 chữ";
    const kq = con(x) ? "còn" : "MẤT";
    ghi(`A | ${nhom} | ${kieuChu(x)} | ${cho} | ${cheo} | ${kq}`, t, vao, raTho);
    if (kq === "MẤT" && dai > 1) them(tiengSau, `${x}`, t);
  }
  // B. Số dính ngay sau chữ («Lợi45»): tiếng ấy còn hay mất.
  for (const m of vao.matchAll(/(?<![\p{L}\d])(\p{L}{2,})(\d[\d/]*[a-zđ]?)(?![\p{L}\d])/giu)) {
    const x = m[1];
    if (!coNguyenAm(x) || con(x)) continue;
    if (new RegExp(m[0].replace(/[/]/g, "\\/"), "iu").test(ra)) continue;
    ghi(`B | chữ rồi số dính | ${/[/]/.test(m[2]) ? "có gạch" : "số trần"} | MẤT`, t, vao, raTho);
    them(tiengTruoc, x, t);
  }
  // C. Số đứng ngay trước «tháng» ở đầu ra.
  for (const m of ra.matchAll(/(?<![\p{L}\d/])(\d+[a-zđ]?)[\s.–-]*(?:tháng|thang)(?!\p{L})\s*(\d{1,2}(?!\d)|\p{L}+)?/giu)) {
    const n = Number.parseInt(m[1], 10), thangChu = (m[2] ?? "").toLowerCase();
    const th = /^\d/.test(thangChu) ? Number(thangChu) : ({ hai: 2, ba: 3, tư: 4, năm: 5, bảy: 7, tám: 8, chín: 9, mười: 10 } as Record<string, number>)[thangChu] ?? 0;
    const truoc = ra.slice(0, m.index).toLowerCase();
    const cho = new RegExp(`(?:${CUM})[.:]?\\s*(?:số\\s*)?$`, "u").test(truoc) ? "sau hẻm" : /(?:số nhà|nhà số|số|sn)\s*:?\s*$/u.test(truoc) ? "sau «Số»" : truoc.trim() === "" ? "đầu ô" : /(?:đường|phố|đ\.)\s*$/u.test(truoc) ? "sau «Đường»" : "chỗ khác";
    const loai = NGAY.has(`${n}/${th}`) ? "ngày trong danh sách" : th === 0 ? "tháng không rõ" : n > 31 ? "số > 31" : n === 0 || th > 12 ? "không phải ngày" : "ngày có thật ngoài danh sách";
    ghi(`C | ${loai} | ${/^\d/.test(thangChu) ? "tháng số" : "tháng chữ"} | ${cho}`, t, vao, raTho);
    if (loai !== "ngày trong danh sách") them(ngay, `${n > 31 ? "••" : n} tháng ${thangChu}`, t);
  }
  // E. Số dính ngay sau một tiếng mà CÒN ở đầu ra («Trần Phú45»). Mã đường, đơn vị, mã toà («CMT8», «P14», «KP3») cũng rơi vào đây: đọc bảng tiếng.
  for (const m of ra.matchAll(/(?<![\p{L}\d])(\p{L}{2,})(\d+)([a-zđ]?(?:[/-]\d+)*)(?![\p{L}\d])/giu)) {
    const x = m[1], coDau = /[^a-z]/i.test(x) || /^[A-ZĐ]?[a-zđ]{2,}$/.test(x);
    if (!coNguyenAm(x) || !coDau) continue;
    const DON_VI = /^(?:phường|phuong|quận|quan|khu|tổ|to|ấp|ap|xóm|thôn|khóm|block|lô|lo|tòa|toà|toa|đường|duong|đuong|số|so|tầng|căn|lầu|km|tháng|thang|ngã|nga|villa|cụm|cum|zone|gate|giai|kp|shophouse|dự|vành|lộ|hẻm|hem|ngõ|ngo|ngách|kiệt|nhà|nha)$/iu.test(x);
    const nhieu = m[2].length >= 2 || m[3] !== "";
    ghi(`E | ${DON_VI ? "đơn vị, loại đường" : "tiếng khác"} | ${nhieu ? "từ hai chữ số hay có gạch" : "một chữ số"} | CÒN ở đầu ra`, t, vao, raTho);
    if (!DON_VI) them(tiengConSo, `${x}${nhieu ? "••" : "•"}`, t);
  }
  // D. «Tháng N» ở đầu vào mà số đứng trước đã bị bỏ: để biết phía đang đúng.
  for (const m of vao.matchAll(/(?<![\p{L}\d/])(\d+[a-zđ]?(?:\/\d+[a-zđ]?)*)[\s.–-]*(?:tháng|thang)(?!\p{L})/giu)) if (!ra.toLowerCase().includes(m[0].toLowerCase())) ghi("D | số trước «tháng» đã bỏ đúng", t, vao, raTho);
};
tin.forEach((t) => xet(t));
for (const [k, d] of [...bang].sort((a, b) => a[0].localeCompare(b[0], "vi"))) {
  console.log(`${k} | API ${d.api} | Invest ${d.trang} | ${d.o.size} ô khác nhau`);
  if (/MẤT|^C|^D|^E/.test(k)) for (const [v, n] of [...d.vd].sort((a, b) => b[1] - a[1]).slice(0, /^E/.test(k) ? 40 : 14)) console.log(`      ${n}× ${v}`);
}
const in_ = (ten: string, m: Map<string, [number, number]>) => console.log(`${ten}: ${[...m].sort((a, b) => b[1][0] - a[1][0]).slice(0, 80).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(" · ")}`);
in_("tiếng mất sau số", tiengSau); in_("tiếng mất trước số", tiengTruoc); in_("số trước tháng, ngoài danh sách", ngay); in_("số dính sau tiếng, còn ở đầu ra", tiengConSo);

// Đếm lại bằng SQL, không qua tenDuong: có ô nào mang dạng gây lỗi không. Họ và tiếng hai chữ cái hay mở đầu tên đường ở Việt Nam.
const NGUON = "FROM sale_offers WHERE kind IN ('sale','rent_lt') AND source NOT IN ('S02','S08') AND street_raw IS NOT NULL";
const sql = (dk: string) => hoi(`SELECT count(*) ${NGUON} AND normalize(street_raw, NFC) ~* '${dk}';`)[0];
console.log(`SQL | số dính tiếng hai chữ cái rồi tới một tiếng khác: ${sql("[0-9](lê|le|lý|ly|võ|vo|hồ|ho|hà|ha|vũ|vu|đỗ|do|tô|to|bà|ba|âu|au|an|ỷ|bế|cù|cổ|đê|hạ|hố|kỳ|mê|mỹ|ny|gò|cộ|sư|tạ|từ|tú|tứ|bờ|cô|cư|đa|đề|dã|dạ|gỗ)[[:space:]]+[^0-9[:space:]]")}`);
for (const r of hoi(`SELECT json_build_object('d', street_raw, 'n', count(*)) ${NGUON} AND normalize(street_raw, NFC) ~* '[0-9](lê|le|lý|ly|võ|vo|hồ|ho|hà|ha|vũ|vu|đỗ|do|tô|to|bà|ba|âu|au|an|ỷ|bế|cù|cổ|đê|hạ|hố|kỳ|mê|mỹ|ny|gò|cộ|sư|tạ|từ|tú|tứ|bờ|cô|cư|đa|đề|dã|dạ|gỗ)[[:space:]]+[^0-9[:space:]]' GROUP BY street_raw;`).map((x: string) => JSON.parse(x) as { d: string; n: number })) console.log(`      ${r.n}× ${che(r.d)} → ${che(tenDuong(r.d))}`);
console.log(`SQL | số từ 32 trở lên ngay trước «tháng»: ${sql("(^|[^0-9/])(3[2-9]|[4-9][0-9]|[0-9]{3,})[a-zđ]?[[:space:].-]*(tháng|thang)([^[:alpha:]]|$)")} · trong đó còn ở đầu ra: xem ô C «số > 31»`);
console.log(`SQL | cụm hẻm, ngõ kèm số ngay trước «tháng»: ${sql("(hẻm|hẽm|ngõ|ngách|kiệt|hem|ngo)[[:space:].:]*[0-9]+[a-zđ]?[[:space:].-]*(tháng|thang)")}`);
console.log(`SQL | mọi số ngay trước «tháng»: ${hoi(`SELECT coalesce(string_agg(x || ' ' || n, ' · ' ORDER BY n DESC), '0') FROM (SELECT lower(m[1] || ' tháng ' || m[2]) AS x, count(*) AS n FROM (SELECT regexp_match(normalize(street_raw, NFC), '(?:^|[^0-9/])([0-9]+)[[:space:].-]*(?:tháng|thang)[[:space:]]*([0-9]{1,2}|[[:alpha:]]*)', 'i') AS m ${NGUON}) a WHERE m IS NOT NULL GROUP BY 1) b;`)[0]}`);

// Đối chứng: địa chỉ giả mang đúng ba lỗi phải rơi vào ô MẤT hay ô C; ô nào không rơi thì phép đếm mù và con số 0 ở trên không dùng được.
const CAY: readonly [string, RegExp][] = [
  ["45Lê Lợi", /^A \| tiếng 2 chữ \| Hoa đầu \| đầu ô \| số trần \| MẤT/], ["45/6Võ Văn Tần", /^A \| tiếng 2 chữ \| Hoa đầu \| đầu ô \| có gạch \| MẤT/],
  ["Hẻm 45Hồ Tùng Mậu", /^A \| tiếng 2 chữ \| Hoa đầu \| sau hẻm \| số trần \| MẤT/], ["45LÊ LỢI", /^A \| tiếng 2 chữ \| HOA .* MẤT/], ["45lê lợi", /^A \| tiếng 2 chữ \| thường .* MẤT/],
  ["Số 45Hà Huy Tập", /^A \| tiếng 2 chữ \| Hoa đầu \| sau «Số» .* MẤT/], ["Phường 5, 45Lý Thường Kiệt", /^A \| tiếng 2 chữ \| Hoa đầu \| đầu đoạn sau .* MẤT/],
  ["45 Tháng 8", /^C \| số > 31 \| tháng số \| đầu ô/], ["Số 45 Tháng 8", /^C \| số > 31 \| tháng số \| sau «Số»/], ["Hẻm 86 Tháng Tám", /^C \| số > 31 \| tháng chữ \| sau hẻm/], ["45 Tháng 3, Phường 5", /^C \| số > 31 \| tháng số \| đầu ô/],
  ["12 Tháng 8", /^C \| ngày có thật ngoài danh sách \| tháng số \| đầu ô/], ["Trần Phú45", /^E \| tiếng khác \| từ hai/], ["Lê Lợi45/6", /^[BE] /],
];
let thay = 0;
for (const [d, o] of CAY) {
  bang.clear();
  xet({ id: "giả", s: "S00", d, hien: true });
  const roi = [...bang.keys()];
  const ok = roi.some((k) => o.test(k)); if (ok) thay++;
  console.log(`cấy «${d}» → «${tenDuong(d)}» · ${ok ? "thấy" : `MÙ (rơi: ${roi.join(" ; ") || "không ô nào"})`}`);
}
console.log(`ĐỐI CHỨNG ${thay}/${CAY.length}`);
const dinh = tin.map((t) => ({ t, loi: loiCua(t.d!) })).filter((x) => x.loi);
for (const { t, loi } of dinh) console.log(`  dính | ${loi} | ${che(gon(t.d!))} → ${che(tenDuong(t.d))}`);
const mu = thay !== CAY.length || cayHong.length > 0;
console.log(`KẾT LUẬN: ${mu ? "PHÉP ĐẾM MÙ, không dùng được" : dinh.length ? `CÓ ${dinh.length} tin dính (cổng Invest ${dinh.filter((x) => x.t.hien).length}) — dừng việc đẩy, mở lại PB45` : "0 tin dính — đẩy được"}`);
process.exit(mu ? 1 : dinh.length ? 2 : 0);
