// dem.mjs (VHZ3) — đọc kết quả vitest của bản trước vòng, bản đã vá và các bản phá, rồi phán. Bản phá phải đỏ ĐÚNG câu ở ĐÚNG ca.
import { existsSync, readFileSync } from "node:fs";
const [, , cheDo, tam, va] = process.argv;
const loi = [];
const dau = (s) => s.split("\n")[0].slice(0, 200);
const doc = (ban) => {
  const r = JSON.parse(readFileSync(`${tam}/${ban}.json`, "utf8"));
  const ca = r.testResults
    .flatMap((t) => t.assertionResults)
    .map((a) => ({ nhom: a.ancestorTitles[0], ten: a.title, dat: a.status === "passed", loi: (a.failureMessages ?? []).join("\n") }));
  if (!ca.length) throw new Error(`bản ${ban}: 0 ca\n${readFileSync(`${tam}/${ban}.json.log`, "utf8").slice(-1500)}`);
  const so = existsSync(`${tam}/${ban}.jsonl`) ? readFileSync(`${tam}/${ban}.jsonl`, "utf8").trim().split("\n").map((d) => JSON.parse(d)) : [];
  return { ban, ca, so: new Map(so.map((d) => [d.ten, d])) };
};
const nhom = (b, n, so) => {
  const c = b.ca.filter((x) => x.nhom === n);
  if (c.length !== so) loi.push(`VHZ3 khung: bản ${b.ban}, nhóm ${n} có ${c.length} ca, cần ${so}`);
  return c;
};
const phaiXanh = (b, ds) => { for (const [n, so] of ds) for (const c of nhom(b, n, so)) if (!c.dat) loi.push(`«${c.ten}»: ${dau(c.loi)}`); };
/** Đúng các ca `chon` phải đỏ và mang `cau`; ca khác phải xanh, trừ khi `conLai` là "tuy-y". */
const phaiDo = (b, cau, chon, so, conLai = "xanh") => {
  const can = b.ca.filter(chon);
  const dung = can.filter((c) => !c.dat && c.loi.includes(cau));
  if (can.length !== so) loi.push(`VHZ3 khung: bản ${b.ban} chọn được ${can.length} ca, cần ${so}`);
  for (const c of can) if (!dung.includes(c)) loi.push(`bản ${b.ban} không đỏ đúng câu ở «${c.ten}»: ${c.dat ? "xanh" : dau(c.loi)}`);
  if (conLai === "xanh") for (const c of b.ca) if (!chon(c) && !c.dat) loi.push(`bản ${b.ban} đỏ thừa ở «${c.ten}»: ${dau(c.loi)}`);
  console.log(`bản ${b.ban}: đỏ đúng câu ${dung.length}/${so} ca, «${cau}»`);
};
const ket = (cauDo, cauDat) => {
  for (const l of loi) console.log(l);
  if (va === "khong") {
    console.log(loi.length ? "khung đo chưa bắt đúng lỗi" : `${cauDo}: bản trước vòng`);
    process.exit(1);
  }
  if (loi.length) process.exit(1);
  console.log(cauDat);
};

if (cheDo === "tu-noi-lai") {
  const CAU = "VHZ3-AC-1 kênh nằm chết sau khi hết lỗi";
  const NHOM = [["doi-chung", 1], ["ca33", 33], ["ca-that", 7]];
  const truoc = doc("truoc");
  phaiDo(truoc, CAU, (c) => c.nhom !== "doi-chung", 40);
  if (va !== "khong") {
    const sau = doc("sau");
    phaiXanh(sau, NHOM);
    for (const [ten, s] of sau.so) {
      const t = truoc.so.get(ten);
      const gio = Number(/(\d+) phút$/.exec(ten)?.[1] ?? 60) / 60 + 1;
      const tran = (t?.soDangNhap ?? 0) + Math.ceil(5 * gio);
      console.log(`  ${ten}: lên lại ${s.lenLaiMs === null ? "không" : `${(s.lenLaiMs / 1000).toFixed(0)} giây`}, đăng nhập ${s.soDangNhap} (trước vòng ${t?.soDangNhap ?? "?"})`);
      if (!t) loi.push(`không có số của bản trước vòng cho «${ten}»`);
      else if (s.soDangNhap > tran) loi.push(`VHZ3-AC-1 đăng nhập quá nhiều ở «${ten}»: ${s.soDangNhap}, trần ${tran}`);
    }
    phaiDo(doc("pha-nuot-kho"), CAU, (c) => c.nhom === "ca33" && c.ten.startsWith("kho-loi"), 4);
  }
  ket(CAU, "hai ca thật 29/12 đạt: 7 dạng\nVHZ3-AC-1 đạt: 33 ca");
} else if (cheDo === "mat-phien") {
  // Ca 5 có hai dạng (5a, 5b) nên bảy ca là tám phép thử.
  const KHONG_LEN = "VHZ3-AC-2 phiên còn dùng được mà kênh không chạy";
  const TU_MO = "VHZ3-AC-2 mất phiên mà kênh vẫn tự mở lại";
  const truoc = doc("truoc");
  phaiDo(truoc, KHONG_LEN, (c) => c.ten.startsWith("4 "), 1, "tuy-y");
  if (va !== "khong") {
    const sau = doc("sau");
    phaiXanh(sau, [["ca7", 8], ["chong", 4]]);
    for (const [ten, s] of sau.so) {
      const t = truoc.so.get(ten);
      console.log(`  ca ${ten}: đăng nhập ${s.soDangNhap}${t ? ` (trước vòng ${t.soDangNhap})` : ""}`);
      if (/^[1236]/.test(ten) && !(t && s.soDangNhap <= t.soDangNhap)) loi.push(`VHZ3-AC-2 đăng nhập nhiều hơn bản trước vòng ở ca ${ten}: ${s.soDangNhap}, trước vòng ${t?.soDangNhap ?? "không có số"}`);
    }
    if ([...sau.so.keys()].filter((t) => /^[1236]/.test(t)).length !== 4) loi.push("VHZ3 khung: thiếu số đăng nhập của ca 1, 2, 3 hoặc 6");
    phaiDo(doc("pha-moi-loi-chua-ro"), TU_MO, (c) => /^[123] /.test(c.ten), 3, "tuy-y");
    phaiDo(doc("pha-khong-dang-nhap-lai"), KHONG_LEN, (c) => c.ten.startsWith("4 "), 1, "tuy-y");
  }
  ket(KHONG_LEN, "ba tình huống chồng nhau đạt: 4 phép thử\nVHZ3-AC-2 đạt: 7 ca");
} else if (cheDo === "nhat-ky") {
  const IM = "VHZ3-AC-3 bỏ qua kênh mà im lặng";
  phaiDo(doc("truoc"), IM, () => true, 10);
  if (va !== "khong") {
    phaiXanh(doc("sau"), [["muoi-dang", 10]]);
    phaiDo(doc("pha-im-lang"), IM, () => true, 10);
    phaiDo(doc("pha-lo-cau-loi"), "VHZ3-AC-3 lộ dữ liệu phiên", () => true, 10);
  }
  ket(IM, "mười dạng đạt; CHƯA đo lệnh trạng thái trên bản gateway đang dùng");
} else {
  throw new Error(`chưa có cách đếm cho ${cheDo}`);
}
