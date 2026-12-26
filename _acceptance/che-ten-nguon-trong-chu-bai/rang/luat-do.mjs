// luat-do.mjs: luật kết luận của bốn phép đo HT95, tách khỏi phần mở trình duyệt để kiểm cả hai chiều (luat-do.test.mjs).
// Một bản gom của một lượt: { mo, vi, buoc: { tên bước: chữ trên màn }, duLieu: [thân lời đáp], loi: [lỗi console] }.
import { cauKy, COT_GIU, DAI, KEP, O } from "./luot.mjs";

const co = (chu, tim) => chu.normalize("NFC").toLowerCase().includes(tim.toLowerCase());
/** Lời đáp của React viết chữ trong chuỗi JSON: bỏ dấu thoát để so được câu có dấu nháy, dấu gạch. */
const moi = (g) => [...Object.values(g.buoc), ...g.duLieu];
export const MOI_TEN = (cot) => [...O.map((x) => [x.o, x.ten]), [`nhóm kép`, KEP.ten[0]], ["nhóm kép", KEP.ten[1]], ["mốc cắt bài dài", DAI.ten], ...Object.entries(cot).filter(([c]) => !COT_GIU.includes(c)).map(([c, t]) => [`cột ${c}`, t])];

/** Số cột chữ ngoài 24 ô mà bước nạp cấy được trên lược đồ hôm nay. Cấy ít hơn là phép soát ngoài 24 ô hụt, không phải trang sạch. */
export const SO_COT_CAY = 14;

/** Tên → mã trong chữ của cây không che, để so phần còn lại; bỏ mốc giờ vì nó đổi theo lúc mở. */
function doiTen(chu, cot) {
  let c = chu.normalize("NFC");
  const doi = (ten, ma) => { c = c.replace(new RegExp(ten.normalize("NFC"), "gi"), ma); };
  for (const o of O) doi(o.ten, o.ma);
  for (const t of KEP.ten) doi(t, KEP.ma);
  doi(DAI.ten, DAI.ma);
  for (const [k, t] of Object.entries(cot)) if (!COT_GIU.includes(k)) doi(t, "S97");
  return c;
}
const boGio = (c) => c.replace(/\d+([.,]\d+)?\s*(giây|phút|giờ|ngày|ms)( trước)?|\d{1,2}:\d{2}(:\d{2})?|vừa xong/gi, "⏱").replace(/[ \t]+/g, " ");
/** Ô nháp bỏ trống làm bộ đếm «Đã điền» và ô nhập của trường ấy khác đi: đó là thay đổi đã hứa. */
const boNhap = (c) => c.split("\n").filter((d) => !/^project=|^\s*(Đã điền )?\d+\/\d+\.?/.test(d)).join("\n");

/** E1. truoc: cây không che · sau: cây đang chấm · cot: tên đã cấy theo cột · nguoiXem: lượt của vai Người xem. */
export function ketLuanChe({ truoc, sau, cot, nguoiXem }) {
  const dong = [], vo = [];
  for (const [ban, g] of [["không che", truoc], ["đang chấm", sau], ["Người xem", { "dong-chay": nguoiXem }]]) for (const [l, x] of Object.entries(g)) if (!x?.mo) vo.push(`${l} (${ban}): ${x?.vi ?? "không có"}`);
  if (vo.length) return { ma: 2, dong, cuoi: `che: KHÔNG ĐO ĐƯỢC — ${vo.join("; ")}` };
  const thay = (g, o, che) => { const x = g[o.luot], ky = cauKy(o, che); return o.duLieu ? x.duLieu.some((d) => co(d, ky)) : co(x.buoc[o.buoc] ?? "", ky); };
  const rong = O.filter((o) => !thay(truoc, o, false)).map((o) => o.o);
  const conLot = O.filter((o) => Object.values(sau).some((g) => moi(g).some((c) => co(c, o.ten)))).map((o) => o.o);
  const hien = O.filter((o) => !o.trong), sai = hien.filter((o) => !thay(sau, o, true)).map((o) => o.o);
  const oNhap = O.filter((o) => o.trong), chuaTrong = oNhap.filter((o) => !/^project=$/m.test(sau[o.luot].buoc[o.buoc] ?? "")).map((o) => o.o);
  const loiKhac = MOI_TEN(cot).slice(O.length).filter(([, t]) => Object.values(sau).some((g) => moi(g).some((c) => co(c, t)))).map(([n]) => n);
  // Đối chứng của phép soát ngoài 24 ô: đủ số cột đã cấy; tên ở hai cột giữ nguyên chữ phải tìm thấy trên cả hai cây bằng chính phép tìm ấy; tên
  // của nhóm kép phải lọt ở cây không che. Tên ở mốc cắt bị cắt ngang nên không cây nào hiện trọn: luật 600 ký tự ở dưới đo ô ấy.
  const tim = (g, t) => Object.values(g).some((x) => moi(x).some((c) => co(c, t)));
  const soCot = Object.keys(cot).length, hutSoat = soCot < SO_COT_CAY ? [`chỉ cấy ${soCot}/${SO_COT_CAY} cột`] : [];
  for (const c of COT_GIU) for (const [ban, g] of [["không che", truoc], ["đang chấm", sau]]) if (!cot[c] || !tim(g, cot[c])) hutSoat.push(`cột ${c} không thấy ở cây ${ban}`);
  for (const t of KEP.ten) if (!tim(truoc, t)) hutSoat.push("nhóm kép không lọt ở cây không che");
  const khac = [];
  for (const [l, g] of Object.entries(truoc)) {
    if (l === "bai-dai") continue;
    for (const b of Object.keys(g.buoc)) { const chuan = (c) => boGio(l === "nhap" ? boNhap(c) : c); if (chuan(doiTen(g.buoc[b], cot)) !== chuan(sau[l].buoc[b].normalize("NFC"))) khac.push(`${l}/${b}`); }
  }
  const dai = sau["bai-dai"].buoc["ho-so"], kyDai = [...DAI.bai.replace(DAI.ten, DAI.ma)].slice(0, 600).join("");
  if (!dai.includes(kyDai) || dai.includes([...DAI.bai.replace(DAI.ten, DAI.ma)].slice(0, 601).join(""))) khac.push("bai-dai: không đúng 600 ký tự đầu của bài đã che");
  const dem = (g, l, b) => g[l].buoc[b].split(KEP.nhom(KEP.ma)).length - 1;
  const kep = [["dong-chay", "bang-nhom"], ["gan-nhan", "chon-nhom-mo"], ["gan-nhan", "truong-hop"], ["thu-thap", "bang-nhom"]].filter(([l, b]) => dem(sau, l, b) !== 2).map(([l, b]) => `${l}/${b} có ${dem(sau, l, b)} dòng`);
  const loiMoi = Object.keys(sau).filter((l) => sau[l].loi.length > truoc[l].loi.length);
  const bai = cauKy(O[0], true), nx = moi(nguoiXem);
  const vai = [];
  if (!nguoiXem.buoc["ho-so"].includes("Bài gốc chỉ hiện cho vai Vận hành trở lên")) vai.push("trang của vai Người xem không hiện câu riêng của vai");
  if (nx.some((c) => co(c, "Bán căn góc xem ở"))) vai.push("vai Người xem nhận chữ bài");
  if (!co(sau["dong-chay"].buoc["ho-so"], bai)) vai.push("vai Vận hành không thấy bài ấy");
  const n = O.length;
  const so = `cây không che lọt ${n - rong.length}/${n} ô, cây đang chấm lọt ${conLot.length}/${n}, ${hien.length - sai.length}/${hien.length} ô hiện đúng mã, ${oNhap.length - chuaTrong.length}/${oNhap.length} ô nháp để trống, chữ khác ${khac.length ? `KHÁC ở ${khac.join(", ")}` : "giống hệt"}`;
  for (const [ten, ds] of [["cây không che không lọt", rong], ["còn lọt", conLot], ["không hiện mã", sai], ["nháp chưa trống", chuaTrong], ["lọt ngoài 24 ô", loiKhac], ["hai nhóm trùng tên", kep], ["lỗi console mới", loiMoi], ["vai Người xem", vai]]) if (ds.length) dong.push(`  ${ten}: ${ds.join("; ")}`);
  if (hutSoat.length) dong.push(`  phép soát ngoài 24 ô không có đối chứng: ${hutSoat.join("; ")}`);
  else dong.push(`  ngoài 24 ô: cấy ${soCot} cột, ${Object.values(cot).filter((t) => tim(truoc, t)).length} cột hiện tên ở cây không che, trong đó ${COT_GIU.length} cột giữ nguyên chữ`);
  if (rong.length || hutSoat.length) return { ma: 3, dong, cuoi: `che: PHÉP ĐO RỖNG — ${so}` };
  const truot = [conLot, sai, chuaTrong, loiKhac, khac, kep, loiMoi, vai].some((x) => x.length);
  return { ma: truot ? 1 : 0, dong, cuoi: `che: ${truot ? "TRƯỢT" : "ĐẠT"} — ${so}` };
}

/** Các ô chữ mà bản cloud hiện được (cloud không có chữ bài, không có Gắn nhãn). */
export const O_CLOUD = O.filter((o) => ["bang-nhom", "the-can", "danh-sach", "cung"].includes(o.buoc) && !o.trong);
const soCloud = (truoc, sau) => Object.keys(truoc).filter((l) => Object.keys(truoc[l].buoc).some((b) => boGio(truoc[l].buoc[b]) !== boGio(sau[l].buoc[b])));
/** E2. do: cây bỏ điều kiện nơi chạy, phải bị bắt. */
export function ketLuanCloud({ truoc, sau, do: dot }) {
  const vo = [["không che", truoc], ["đang chấm", sau], ["bỏ điều kiện", dot]].flatMap(([ban, g]) => Object.entries(g).filter(([, x]) => !x.mo).map(([l, x]) => `${l} (${ban}): ${x.vi}`));
  if (vo.length) return { ma: 2, dong: [], cuoi: `cloud: KHÔNG ĐO ĐƯỢC — ${vo.join("; ")}` };
  const l = Object.keys(truoc), coChu = O_CLOUD.filter((o) => co(sau[o.luot].buoc[o.buoc] ?? "", cauKy(o, false)));
  const khac = soCloud(truoc, sau);
  if (coChu.length === 0 || soCloud(truoc, dot).length === 0) return { ma: 3, dong: [], cuoi: `cloud: PHÉP ĐO RỖNG — ${coChu.length} ô chữ có nội dung, bản bỏ điều kiện nơi chạy ${soCloud(truoc, dot).length ? "bị bắt" : "KHÔNG bị bắt"}` };
  return { ma: khac.length ? 1 : 0, dong: khac.map((x) => `  khác cây không che: ${x}`), cuoi: `cloud: ${khac.length ? "TRƯỢT" : "ĐẠT"} ${l.length - khac.length}/${l.length} trang giống cây không che, ${coChu.length} ô chữ có nội dung` };
}

const trungVi = (a) => { const b = [...a].sort((x, y) => x - y); return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };
const cham = (truoc, sau) => trungVi(sau) - trungVi(truoc) > Math.max(trungVi(truoc) * 0.1, 50);
/** E3. ms: { trang: { truoc: [], sau: [], do: [] } }; do: cây chèn trễ 200 ms, phải bị bắt ở mọi trang. */
export function ketLuanTocDo(ms) {
  const t = Object.keys(ms), dong = t.map((k) => `  ${k}: không che ${trungVi(ms[k].truoc).toFixed(0)} ms, che ${trungVi(ms[k].sau).toFixed(0)} ms, bản chèn trễ ${trungVi(ms[k].do).toFixed(0)} ms`);
  const hut = t.filter((k) => !cham(ms[k].truoc, ms[k].do)), truot = t.filter((k) => cham(ms[k].truoc, ms[k].sau));
  if (hut.length) return { ma: 3, dong, cuoi: `toc-do: PHÉP ĐO RỖNG — không bắt được bản chèn trễ ở ${hut.join(", ")}` };
  return { ma: truot.length ? 1 : 0, dong, cuoi: `toc-do: ${truot.length ? `TRƯỢT ở ${truot.join(", ")} —` : "ĐẠT"} ${t.length - truot.length}/${t.length} trang` };
}

/** E12. Nhãn đọc lại từ DB sau khi bấm Lưu: { trường: giá trị | null }. */
export function ketLuanLuu({ truoc, sau, nhapKhac }) {
  const o = O.find((x) => x.trong);
  if (!truoc || !sau) return { ma: 2, dong: [], cuoi: "luu: KHÔNG ĐO ĐƯỢC — không lưu được nhãn trên trang" };
  if (!co(String(truoc.project ?? ""), o.ten)) return { ma: 3, dong: [], cuoi: "luu: PHÉP ĐO RỖNG — cây không che không ghi tên giả vào nhãn" };
  const sai = [];
  if (sau.project !== null) sai.push("ô nháp đã bỏ vẫn có giá trị");
  if (Object.values(sau).some((v) => /\bS(7|8|9)\d\b/i.test(String(v ?? "")) || MOI_TEN({}).some(([, t]) => co(String(v ?? ""), t)))) sai.push("nhãn mang mã S0x hay tên giả");
  for (const [f, v] of Object.entries(nhapKhac)) if (String(sau[f] ?? "").toLowerCase() !== v.toLowerCase()) sai.push(`ô ${f} khác nháp`);
  return { ma: sai.length ? 1 : 0, dong: sai.map((x) => `  ${x}`), cuoi: `luu: ${sai.length ? "TRƯỢT" : "ĐẠT"} — ${Object.keys(sau).length} trường đã lưu` };
}
