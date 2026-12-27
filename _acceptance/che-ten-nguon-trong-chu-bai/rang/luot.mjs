// luot.mjs: bảng ô chữ của HT95, viết trước khi đo. Mỗi ô một tên nguồn BỊA và một mã; nap.mjs chèn đúng các tên này, luat-do.mjs kết luận theo bảng.
// `ky` là câu phải đọc được, {} là chỗ của tên: cây không che phải hiện tên, cây đang chấm phải hiện mã. `thuong`: giá trị đã chuẩn hoá chữ thường.
// `duLieu`: trang gửi xuống trình duyệt mà không in ra màn. `trong`: ô nháp, phải để trống chứ không hiện mã.

export const O = [
  { o: "Dòng chảy dữ liệu: chữ bài", luot: "dong-chay", buoc: "ho-so", ma: "S71", ten: "Zorvabai", ky: "Bán căn góc xem ở {} giá tốt" },
  { o: "Dòng chảy dữ liệu: tên nhóm ở hồ sơ tin", luot: "dong-chay", buoc: "ho-so", ma: "S72", ten: "Quixonhom", ky: "Nhóm Hội {} Một" },
  { o: "Dòng chảy dữ liệu: bảng theo nhóm thu", luot: "dong-chay", buoc: "bang-nhom", ma: "S73", ten: "Plimtabang", ky: "Hội {} Hai" },
  { o: "Gắn nhãn: chữ bài", luot: "gan-nhan", buoc: "the", ma: "S74", ten: "Vexorigan", ky: "Cho thuê căn đăng lại từ {} hôm qua" },
  { o: "Gắn nhãn: tên nhóm", luot: "gan-nhan", buoc: "the", ma: "S75", ten: "Drovanhom", ky: "Hội {} Ba" },
  { o: "Gắn nhãn: nháp máy", luot: "nhap", buoc: "bieu-mau", ma: "S76", ten: "Kelumnhap", ky: "project=Khu {}", trong: true },
  { o: "Gắn nhãn: chọn nhóm", luot: "gan-nhan", buoc: "chon-nhom", ma: "S77", ten: "Morbichon", ky: "Hội {} Bốn" },
  { o: "Gắn nhãn: bảng trường hợp", luot: "gan-nhan", buoc: "truong-hop", ma: "S78", ten: "Fendabang", ky: "Hội {} Năm" },
  { o: "Lượt hai: chữ bài", luot: "luot-hai", buoc: "bai", ma: "S79", ten: "Gorvihai", ky: "Căn góc đăng trên {} tuần này" },
  { o: "Lượt hai: tên nhóm", luot: "luot-hai", buoc: "bai", ma: "S80", ten: "Hulpahai", ky: "Hội {} Sáu" },
  { o: "Lượt hai: thẻ nhóm", luot: "luot-hai", buoc: "the-nhom", ma: "S81", ten: "Jibronthe", ky: "Nhóm của {} phía đông" },
  { o: "Lượt hai: toà máy đọc", luot: "luot-hai", buoc: "building", ma: "S82", ten: "Naxotoa", ky: "toà {}", thuong: true },
  { o: "Lượt hai: tầng máy đọc", luot: "luot-hai", buoc: "floor", ma: "S83", ten: "Pravotang", ky: "tầng {} 5", thuong: true },
  { o: "Lượt hai: người bán máy đọc", luot: "luot-hai", buoc: "seller_name", ma: "S84", ten: "Rukadnguoi", ky: "anh {}", thuong: true },
  { o: "Lượt hai: nhãn đã lưu", luot: "luot-hai", buoc: "project", ma: "S85", ten: "Sibedluu", ky: "khu {}", thuong: true },
  { o: "Lượt hai: lý do", luot: "luot-hai", buoc: "", ma: "S86", ten: "Tolmlydo", ky: "Thấy ở {} hai lần", duLieu: true },
  { o: "Lượt hai: ghi chép", luot: "luot-hai", buoc: "", ma: "S87", ten: "Uvardghi", ky: "Hỏi {} cho rõ", duLieu: true },
  { o: "Căn giá tốt: toà ở thẻ căn", luot: "can-gia-tot", buoc: "the-can", ma: "S88", ten: "Yelkatoa", ky: "Toà {} Đông" },
  { o: "Căn giá tốt: tầng ở thẻ căn", luot: "can-gia-tot", buoc: "the-can", ma: "S89", ten: "Bruvotang", ky: "Tầng {} 9" },
  { o: "Căn giá tốt: đường ở thẻ căn", luot: "can-gia-tot", buoc: "the-can", ma: "S90", ten: "Cindoduong", ky: "Đường {} Nam" },
  { o: "Căn giá tốt: khu vực ở thẻ căn", luot: "can-gia-tot", buoc: "the-can", ma: "S91", ten: "Eskarikhu", ky: "Khu {} Tây" },
  { o: "Căn giá tốt: toà ở danh sách", luot: "can-gia-tot", buoc: "danh-sach", ma: "S92", ten: "Ilvendach", ky: "Toà {} Bắc" },
  { o: "Căn giá tốt: toà ở căn cùng tiêu chí", luot: "can-gia-tot", buoc: "cung", ma: "S93", ten: "Oprizcung", ky: "Toà {} Giữa" },
  { o: "Thu thập: tên nhóm", luot: "thu-thap", buoc: "bang-nhom", ma: "S94", ten: "Wuldathu", ky: "Hội {} Bảy" },
];
export const cauKy = (o, che) => { const c = o.ky.replace("{}", o.ten); return (o.thuong ? c.toLowerCase() : c).replace(o.thuong ? o.ten.toLowerCase() : o.ten, che ? o.ma : o.thuong ? o.ten.toLowerCase() : o.ten); };

/** Hai cách viết của cùng một nguồn: hai nhóm khác nhau che ra cùng một tên. */
export const KEP = { ma: "S95", ten: ["Kepaloxa", "Kepabixo"], nhom: (t) => `Hội ${t} Kép` };
/** Bài dài, tên 16 ký tự bắt đầu ở vị trí 590, vắt qua mốc cắt 600. */
export const DAI = { ma: "S96", ten: "Nhà Rồng Aspiduz" };
const dem = (n) => "can ho dep ".repeat(Math.ceil(n / 11)).slice(0, n);
DAI.bai = `${dem(589)}${DAI.ten}${dem(260)}`;
/** Tên cấy vào mọi cột chữ khác của tin và bài: mỗi cột một tên, `cot(n)` là tên của cột thứ n. */
export const KHAC = { ma: "S97", cot: (n) => `Wexlo${String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26))}qiz` };
/** Hai cột được giữ nguyên chữ (ngoài phạm vi của hợp đồng). */
export const COT_GIU = ["sale_offer_records.street_number", "sale_offer_records.unit_number"];

export const TIN = { a: "offer_ht95_a", b: "offer_ht95_b", c: "offer_ht95_c", dai: "offer_ht95_dai", kep: ["offer_ht95_k1", "offer_ht95_k2"] };
export const LAT = "s03-theo-nhom", LAT_NHAP = "s03-cuon-chieu";
/** Lát nháp chia theo ngày rút: một ngày để nhìn, mỗi cây một ngày riêng để bấm Lưu. */
export const NGAY = { nhin: "2026-12-23", khongChe: "2026-12-24", che: "2026-12-25" };
/** Giá trị nháp máy ngoài ô mang tên, phải còn nguyên sau khi lưu. */
export const NHAP_KHAC = { building: "S5.03", floor: "18" };

export const GIA = { a: 2_340_000_000, b: 3_450_000_000, c: 2_360_000_000, dai: 4_560_000_000 };
/** Diện tích riêng của từng tin: tiêu đề dòng ở bảng tin mới nhất có số m², nên tìm được đúng dòng. */
export const M2 = { [TIN.a]: 51, [TIN.b]: 120, [TIN.c]: 52, [TIN.dai]: 53 };

const dongTin = (m2) => `tr:has-text("· ${m2} m²") button >> nth=0`;
const KHAY = '[role="dialog"]';
const BANG_NHOM = ['[role="combobox"]:has-text("Theo nguồn")', '[role="option"]:has-text("Theo nhóm thu")'];
/** Các lượt mở của E1. Bước: bấm lần lượt `bam` (phím viết `phim:<tên>`), chờ chữ `cho` hiện trong `vung`, rồi đọc chữ của `vung`. `nhin`: chỗ phải cuộn tới khi chụp ảnh, khi `vung` cao hơn màn. */
export const LUOT = (xem, nhom) => [
  { ten: "dong-chay", duong: "/ops/data-flow", buoc: [
    { ten: "trang", vung: "main", cho: "m²" }, { ten: "ho-so", bam: [dongTin(51)], vung: KHAY, cho: "Bài gốc" },
    { ten: "bang-nhom", bam: ["phim:Escape", ...BANG_NHOM], vung: 'table:has-text("Nguồn / nhóm")', cho: "Hội" }] },
  { ten: "bai-dai", duong: "/ops/data-flow", buoc: [{ ten: "ho-so", bam: [dongTin(53)], vung: KHAY, cho: "can ho dep" }] },
  { ten: "gan-nhan", duong: `/ops/labels?lat=${LAT}&nhom=${nhom}`, goi: `/api/v1/ops/labels?lat=${LAT}`, buoc: [
    { ten: "the", vung: "[data-labels-form]", cho: "đăng lại từ" }, { ten: "chon-nhom", vung: "[data-labels-nhom]", cho: "Hội" }, { ten: "truong-hop", vung: "[data-labels-cases]", cho: "Hội" },
    { ten: "chon-nhom-mo", bam: ['[aria-label="Chọn nhóm"]'], vung: '[role="listbox"]', cho: "Hội" }] },
  { ten: "nhap", duong: `/ops/labels?lat=${LAT_NHAP}&nhom=${NGAY.nhin}`, goi: `/api/v1/ops/labels?lat=${LAT_NHAP}`, buoc: [{ ten: "bieu-mau", vung: "[data-labels-form]", cho: "Nháp máy", oNhap: true }] },
  { ten: "luot-hai", duong: `/ops/labels?lat=${LAT}&nhom=${nhom}&xem=${xem}`, buoc: [
    { ten: "bai", vung: "[data-labels-luot-hai]", cho: "So với máy" }, { ten: "the-nhom", vung: "[data-labels-the]", cho: "Nhóm của" },
    ...["building", "floor", "seller_name", "project"].map((f) => ({ ten: f, vung: `[data-labels-luot-hai] tr[data-field="${f}"]`, cho: "" }))] },
  CAN, THU_THAP,
];
export const CAN = { ten: "can-gia-tot", duong: `/ops/deals?can=${TIN.a}`, buoc: [
  { ten: "the-can", vung: KHAY, cho: "Khu vực theo tin" }, { ten: "cung", bam: ['[role="tab"]:has-text("Căn cùng tiêu chí")'], vung: KHAY, cho: "Căn này" },
  { ten: "danh-sach", bam: ["phim:Escape"], vung: "main", cho: "120 m²" }] };
export const THU_THAP = { ten: "thu-thap", duong: "/ops/collections", buoc: [{ ten: "bang-nhom", vung: "main", cho: "Hội", nhin: 'table:has-text("Vào bảng thô")' }] };
/** Cloud không có chữ bài nên chỉ đọc trang và bảng nhóm. */
export const LUOT_CLOUD = [{ ten: "dong-chay", duong: "/ops/data-flow", buoc: [{ ten: "trang", vung: "main", cho: "m²" }, { ten: "bang-nhom", bam: BANG_NHOM, vung: 'table:has-text("Nguồn / nhóm")', cho: "Hội" }] }, CAN, THU_THAP];
/** Bốn trang đo tốc độ. */
export const TRANG = ["/ops/data-flow", "/ops/labels", "/ops/deals", "/ops/collections"];
/** Ảnh chứng: tên tệp → lượt và bước. E14 mở khi sổ tên rỗng. */
export const ANH = { "dong-chay/ho-so": "E10-step1", "dong-chay/bang-nhom": "E10-step2", "can-gia-tot/the-can": "E10-step3", "thu-thap/bang-nhom": "E10-step4", "nhap/bieu-mau": "E13-step1", "gan-nhan/truong-hop": "E13-step2", "luot-hai/building": "E13-step3" };
export const LUOT_SO_RONG = [["E14-step1", "/ops/data-flow"], ["E14-step2", `/ops/labels?lat=${LAT}`]].map(([anh, duong]) => ({ ten: anh, duong, buoc: [{ ten: "loi", vung: "main", cho: "Thử lại" }] }));
