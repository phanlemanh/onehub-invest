// dem.mjs (VHZ3) — đọc kết quả vitest của bản trước vòng, bản đã vá và các bản phá, rồi phán. Bản phá phải đỏ ĐÚNG câu ở ĐÚNG ca.
import { existsSync, readFileSync } from "node:fs";
const [, , cheDo, tam, va] = process.argv;
const loi = [];
const dau = (s) => s.split("\n")[0].slice(0, 200);
/** vitest thoát khác 0 mà không ca nào đỏ: có lỗi không ai bắt. Gateway thật có thể thoát vì lỗi loại ấy. */
const thoat = (ban, coDo) => {
  const ma = readFileSync(`${tam}/${ban}.json.ma`, "utf8").trim();
  if (ma !== "0" && !coDo) loi.push(`VHZ3 bản ${ban}: vitest thoát ${ma} mà không ca nào đỏ, có lỗi không ai bắt: ${/(Unhandled[^\n]*[\s\S]{0,300})/.exec(readFileSync(`${tam}/${ban}.json.log`, "utf8"))?.[1] ?? readFileSync(`${tam}/${ban}.json.log`, "utf8").trim().slice(-300)}`);
};
const doc = (ban) => {
  const r = JSON.parse(readFileSync(`${tam}/${ban}.json`, "utf8"));
  const ca = r.testResults
    .flatMap((t) => t.assertionResults)
    .map((a) => ({ nhom: a.ancestorTitles[0], ten: a.title, dat: a.status === "passed", loi: (a.failureMessages ?? []).join("\n") }));
  if (!ca.length) throw new Error(`bản ${ban}: 0 ca\n${readFileSync(`${tam}/${ban}.json.log`, "utf8").slice(-1500)}`);
  thoat(ban, ca.some((c) => !c.dat));
  const so = existsSync(`${tam}/${ban}.jsonl`) ? readFileSync(`${tam}/${ban}.jsonl`, "utf8").trim().split("\n").map((d) => JSON.parse(d)) : [];
  return { ban, ca, so: new Map(so.map((d) => [d.ten, d])) };
};
const nhom = (b, n, so) => {
  const c = b.ca.filter((x) => x.nhom === n);
  if (c.length !== so) loi.push(`VHZ3 khung: bản ${b.ban}, nhóm ${n} có ${c.length} ca, cần ${so}`);
  return c;
};
const phaiXanh = (b, ds) => { for (const [n, so] of ds) for (const c of nhom(b, n, so)) if (!c.dat) loi.push(`«${c.ten}»: ${dau(c.loi)}`); };
/** Đúng các ca `chon` phải đỏ và mang `cau`; ca khác phải xanh, trừ khi `conLai` là "tuy-y" hay là phép chọn các ca đã ghim ở lời gọi khác. */
const phaiDo = (b, cau, chon, so, conLai = "xanh") => {
  const can = b.ca.filter(chon);
  const dung = can.filter((c) => !c.dat && c.loi.includes(cau));
  if (can.length !== so) loi.push(`VHZ3 khung: bản ${b.ban} chọn được ${can.length} ca, cần ${so}`);
  for (const c of can) if (!dung.includes(c)) loi.push(`bản ${b.ban} không đỏ đúng câu ở «${c.ten}»: ${c.dat ? "xanh" : dau(c.loi)}`);
  if (conLai !== "tuy-y") for (const c of b.ca) if (!chon(c) && !c.dat && !(typeof conLai === "function" && conLai(c))) loi.push(`bản ${b.ban} đỏ thừa ở «${c.ten}»: ${dau(c.loi)}`);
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
  const NHOM = [["doi-chung", 2], ["ca33", 33], ["hong-giua", 12], ["song-them", 4], ["ca-that", 7]];
  const truoc = doc("truoc");
  // Kho phiên bận một nhịp khi kết nối đang sống: bản trước vòng giữ được kết nối nhưng im lặng, nên đỏ ở câu của nhật ký chứ không ở câu kênh chết.
  const khoSong = (c) => c.nhom === "song-them" && c.ten.startsWith("kho-loi");
  phaiDo(truoc, `${CAU} (60 phút vẫn chưa lên)`, (c) => c.nhom !== "doi-chung" && !khoSong(c), 55, khoSong);
  phaiDo(truoc, "VHZ3-AC-3 số dòng nhật ký khác số lượt hỏi hỏng", khoSong, 1, "tuy-y");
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
    const [ghi, ghiTruoc] = [sau, truoc].map((b) => b.so.get("khoe")?.soGhiKho);
    console.log(`kênh khoẻ 60 phút: ghi kho phiên ${ghi} lần (trước vòng ${ghiTruoc})`);
    if (!(ghi <= ghiTruoc)) loi.push(`VHZ3 bản vá ghi kho phiên nhiều hơn bản trước vòng lúc kênh khoẻ: ${ghi} lần mỗi giờ, trước vòng ${ghiTruoc}`);
    phaiDo(doc("pha-nuot-kho"), CAU, (c) => c.nhom === "ca33" && c.ten.startsWith("kho-loi"), 4, khoSong);
    phaiDo(doc("pha-nuot-kho"), "VHZ3-AC-1 lỗi tạm mà kết luận mất phiên", khoSong, 1, "tuy-y");
  }
  ket(CAU, "hỏng giữa chừng đạt: 12 ca\nlỗi khác lúc kết nối đang sống đạt: 4 ca\nhai ca thật 29/12 đạt: 7 dạng\nVHZ3-AC-1 đạt: 33 ca");
} else if (cheDo === "mat-phien") {
  // Ca 5 có hai dạng (5a, 5b) nên bảy ca là tám phép thử.
  const KHONG_LEN = "VHZ3-AC-2 phiên còn dùng được mà kênh không chạy";
  const TU_MO = "VHZ3-AC-2 mất phiên mà kênh vẫn tự mở lại";
  const truoc = doc("truoc");
  phaiDo(truoc, KHONG_LEN, (c) => c.ten.startsWith("4 "), 1, "tuy-y");
  if (va !== "khong") {
    const sau = doc("sau");
    phaiXanh(sau, [["ca7", 8], ["chong", 18], ["bang", 221]]);
    for (const [ten, s] of sau.so) {
      if (s.o) continue;
      const t = truoc.so.get(ten);
      console.log(`  ca ${ten}: đăng nhập ${s.soDangNhap}${t ? ` (trước vòng ${t.soDangNhap})` : ""}`);
      if (/^[1236]/.test(ten) && !(t && s.soDangNhap <= t.soDangNhap)) loi.push(`VHZ3-AC-2 đăng nhập nhiều hơn bản trước vòng ở ca ${ten}: ${s.soDangNhap}, trước vòng ${t?.soDangNhap ?? "không có số"}`);
    }
    if ([...sau.so.keys()].filter((t) => /^[1236]/.test(t)).length !== 4) loi.push("VHZ3 khung: thiếu số đăng nhập của ca 1, 2, 3 hoặc 6");
    phaiDo(doc("pha-moi-loi-chua-ro"), TU_MO, (c) => /^[123] /.test(c.ten), 3, "tuy-y");
    phaiDo(doc("pha-khong-dang-nhap-lai"), KHONG_LEN, (c) => c.ten.startsWith("4 "), 1, "tuy-y");
    // Bảng quét hết: ô nào cũng phải đỏ được, bằng bản lúc nào cũng nói «mất phiên» hoặc bản không bao giờ nói. Đỏ vì khung hỏng thì không tính.
    const phaBang = ["pha-luon-mat", "pha-moi-loi-chua-ro"].map((b) => new Map(doc(b).ca.filter((c) => c.nhom === "bang").map((c) => [c.ten, c])));
    const mu = sau.ca.filter((c) => c.nhom === "bang" && !phaBang.some((b) => b.get(c.ten)?.loi.includes("VHZ3-AC-2 ")));
    if (mu.length) loi.push(`phép đo mù ở ${mu.length} ô của bảng, vd «${mu[0].ten}»`);
    const NGAN = { linked: "còn phiên", unknown: "chưa hỏi được", "not-linked": "MẤT PHIÊN" };
    const hang = new Map();
    for (const { o, kq } of sau.so.values()) if (o) hang.set(`${o.moc} × ${o.viec}`, [...(hang.get(`${o.moc} × ${o.viec}`) ?? []), `${o.traLoi}/${o.con ? "còn" : "chết"} → ${NGAN[kq] ?? kq}`]);
    console.log("bảng kết luận: mốc của lượt hỏi × việc xen vào: câu trả lời/phiên lưu còn hay chết → kết luận");
    for (const [h, ds] of hang) console.log(`  ${h}: ${ds.join("; ")}`);
  }
  ket(KHONG_LEN, "chín tình huống chồng nhau đạt: 18 phép thử\nbảng mốc × việc xen vào đạt: 221 ô, ô nào việc xen vào cũng xảy ra thật, ô nào cũng đỏ được\nVHZ3-AC-2 đạt: 7 ca");
} else if (cheDo === "nhat-ky") {
  const IM = "VHZ3-AC-3 bỏ qua kênh mà im lặng";
  phaiDo(doc("truoc"), IM, () => true, 10);
  if (va !== "khong") {
    phaiXanh(doc("sau"), [["muoi-dang", 10]]);
    phaiDo(doc("pha-im-lang"), IM, () => true, 10);
    // Bảy dạng có câu lỗi mang dữ liệu gài. Ba dạng còn lại không có gì để lộ: thư viện thay câu từ chối bằng câu chung, kho trống không có lỗi.
    phaiDo(doc("pha-lo-cau-loi"), "VHZ3-AC-3 lộ dữ liệu phiên", (c) => !/^(tu-choi|kho-trong)/.test(c.ten), 7, "tuy-y");
  }
  ket(IM, "mười dạng đạt");
} else if (cheDo === "cho-khac") {
  const DI_GUI = "VHZ3-AC-4 chưa hỏi được mà vẫn đi gửi";
  const LUU_CON = "nhan-nguoi-da-ghep · phiên trong bộ nhớ bị từ chối, phiên lưu còn dùng được";
  const truoc = doc("truoc");
  phaiXanh(truoc, [["ca20", 20]]); // bản trước vòng đã an toàn; chiều đỏ của chế độ này là hai bản phá
  const plugin = (ban) => {
    const r = JSON.parse(readFileSync(`${tam}/plugin-${ban}.json`, "utf8"));
    thoat(`plugin-${ban}`, r.numFailedTests > 0);
    const daDat = new Set(r.testResults.flatMap((t) => t.assertionResults.filter((a) => a.status === "passed").map((a) => `${t.name.slice(t.name.indexOf("/extensions/zalouser/"))} › ${a.fullName}`)));
    return { daDat, dat: r.numPassedTests, hong: r.numFailedTests, tepHong: r.testResults.filter((t) => !t.assertionResults.length).length };
  };
  const pt = plugin("truoc");
  console.log(`bộ test có sẵn của plugin, bản trước vòng: ${pt.dat} đạt, ${pt.hong} đỏ, ${pt.tepHong} tệp không nạp được`);
  if (!pt.dat || pt.hong || pt.tepHong) loi.push("VHZ3 khung: bộ test của plugin không xanh ở bản trước vòng");
  if (va !== "khong") {
    const sau = doc("sau");
    phaiXanh(sau, [["ca20", 20]]);
    if (truoc.so.size !== 20 || sau.so.size !== 20) loi.push(`VHZ3 khung: thiếu giá trị để so (${truoc.so.size} và ${sau.so.size}, cần 20)`);
    for (const [ten, t] of truoc.so) {
      const [a, b] = [t, sau.so.get(ten)].map((x) => JSON.stringify(x));
      if (a !== b) loi.push(`VHZ3-AC-4 trả lời khác bản trước vòng ở «${ten}»: ${b?.slice(0, 160)}; trước vòng ${a.slice(0, 160)}`);
    }
    const ps = plugin("sau");
    console.log(`bộ test có sẵn của plugin, bản đã vá: ${ps.dat} đạt, ${ps.hong} đỏ, ${ps.tepHong} tệp không nạp được`);
    // So từng ca theo tên, không so tổng: ca mới của bản vá không được bù cho một ca cũ thôi chạy.
    const mat = [...pt.daDat].filter((c) => !ps.daDat.has(c));
    console.log(`ca có sẵn vẫn đạt: ${pt.daDat.size - mat.length}/${pt.daDat.size}`);
    if (mat.length || ps.hong || ps.tepHong) loi.push(`VHZ3-AC-4 bộ test có sẵn của plugin kém bản trước vòng: ${mat.slice(0, 3).join("; ")}`);
    phaiDo(doc("pha-chua-ro-la-con"), DI_GUI, (c) => c.ten === "nhan-nguoi-da-ghep · chưa hỏi được", 1, "tuy-y");
    phaiDo(doc("pha-ham-cu-goi-ham-moi"), "phiên lưu còn dùng được mà vẫn đi gửi", (c) => c.ten === LUU_CON, 1);
  }
  // Bản trước vòng xanh ở đây, nên chạy riêng nó không phải là chiều đỏ.
  ket("VHZ3-AC-4 chưa có bản vá để so", "VHZ3-AC-4 đạt: 20 ca");
} else {
  throw new Error(`chưa có cách đếm cho ${cheDo}`);
}
