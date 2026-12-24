// luat-do.mjs: luật kết luận của phép đo HT94, tách khỏi phần mở trình duyệt để kiểm được cả hai chiều (luat-do.test.mjs).
// Một bản gom là { mo: bool, man: chữ hiện trên màn, html, dap: [], tinh: [], khung: [], console: [], loi: [] }.

/** Gốc của ba tên nguồn GIẢ. Chuỗi bịa, không là từ có nghĩa hay tên biến nào, nên khớp ở đâu cũng là tên lọt. */
export const GOC_TEN_GIA = ["zorvane", "quixobel", "plimtara"];
const TEN = new RegExp(GOC_TEN_GIA.join("|"), "i");

/** Các nơi trình duyệt nhận dữ liệu. */
export const NOI = { HTML: (g) => [g.html], "lời đáp": (g) => g.dap, "gói mã": (g) => g.tinh, "khung WebSocket": (g) => g.khung, console: (g) => g.console };

export const noiLot = (g) => Object.entries(NOI).filter(([, lay]) => lay(g).some((c) => TEN.test(c))).map(([ten]) => ten);

const MIEN_TOI_DA = 3;

/** Bản phát triển. luot: [{ten, dau, mien?: lý do}] · truoc, sau: {tên lượt → bản gom} · chan: số dòng nhật ký báo đã chặn ở mã sau vòng. */
export function ketLuanPhatTrien({ luot, truoc, sau, chan }) {
  const dong = [], vo = [], rong = [], lot = [];
  let nTruoc = 0;
  const mien = luot.filter((l) => l.mien);
  for (const l of luot) {
    const [t, s] = [truoc[l.ten], sau[l.ten]];
    if (!t?.mo || !s?.mo) { vo.push(l.ten); dong.push(`${l.ten}: KHÔNG MỞ ĐƯỢC (${[!t?.mo && "trước vòng", !s?.mo && "sau vòng"].filter(Boolean).join(", ")})`); continue; }
    const [lotT, lotS] = [noiLot(t), noiLot(s)];
    const thieu = [];
    if (!t.khung.length || !s.khung.length) thieu.push("không nhận khung WebSocket");
    if (!t.man.includes(l.dau) || !s.man.includes(l.dau)) thieu.push("dấu riêng không hiện trên màn");
    if (!lotT.length && !l.mien) thieu.push("mã trước vòng không lọt mà không khai lý do");
    if (lotT.length && l.mien) thieu.push("khai không lọt được mà mã trước vòng lại lọt");
    if (thieu.length) rong.push(l.ten);
    if (lotT.length) nTruoc += 1;
    if (lotS.length) lot.push(l.ten);
    dong.push(`${l.ten}: khung ${t.khung.length}/${s.khung.length} · trước vòng ${lotT.length ? `lọt ở ${lotT.join(", ")}` : `không lọt (${l.mien ?? "chưa rõ lý do"})`}`
      + ` · sau vòng ${lotS.length ? `LỌT ở ${lotS.join(", ")}` : "sạch"}${thieu.length ? ` · RỖNG: ${thieu.join("; ")}` : ""}`);
  }
  const n = luot.length;
  const so = `sau vòng ${lot.length}/${n} lượt lọt, trước vòng ${nTruoc}/${n} lượt lọt, ${mien.length} lượt khai không lọt được, chỗ chặn chạy ${chan} lần`;
  if (vo.length) return { ma: 2, dong, cuoi: `luong: KHÔNG ĐO ĐƯỢC — không mở được ${vo.join(", ")}` };
  if (mien.length > MIEN_TOI_DA) return { ma: 3, dong, cuoi: `luong: PHÉP ĐO RỖNG — khai ${mien.length} lượt không lọt được, tối đa ${MIEN_TOI_DA}` };
  if (rong.length) return { ma: 3, dong, cuoi: `luong: PHÉP ĐO RỖNG ở ${rong.join(", ")} — ${so}` };
  if (lot.length || chan !== 1) return { ma: 1, dong, cuoi: `luong: TRƯỢT${lot.length ? ` ở ${lot.join(", ")}` : ""} — ${so}` };
  return { ma: 0, dong, cuoi: `luong: ĐẠT — ${so}` };
}

/** HTML hay lời đáp của bản sản xuất, bỏ mọi thứ đổi theo lần dựng: mã lần dựng, tên gói mã có băm, mã lệnh máy chủ. */
export const boMaDung = (c) => c
  .replace(/\/_next\/static\/[^"'\\\s)]+/g, "/_next/static/#")
  .replace(/"b":"[\w-]+"/g, '"b":"#"').replace(/\\"b\\":\\"[\w-]+\\"/g, '\\"b\\":\\"#\\"')
  .replace(/\$ACTION_ID_[0-9a-f]+/g, "$ACTION_ID_#").replace(/\b[0-9a-f]{40,42}\b/g, "#");

const trungVi = (a) => { const b = [...a].sort((x, y) => x - y); return b.length % 2 ? b[(b.length - 1) / 2] : (b[b.length / 2 - 1] + b[b.length / 2]) / 2; };
export const choPhepCham = (truoc) => Math.max(truoc * 0.1, 50);

/** Bản sản xuất. Bản gom thêm `ms`: các lần tải. `boDongHo` nhận chữ, trả chữ đã bỏ phần đổi theo đồng hồ. */
export function ketLuanSanXuat({ luot, truoc, sau, chan, boDongHo = (c) => c }) {
  const dong = [], vo = [], rong = [], lot = [], khac = [], cham = [];
  for (const l of luot) {
    const [t, s] = [truoc[l.ten], sau[l.ten]];
    if (!t?.mo || !s?.mo) { vo.push(l.ten); dong.push(`${l.ten}: KHÔNG MỞ ĐƯỢC`); continue; }
    const noi = noiLot(s);
    const chuan = (g) => boDongHo(boMaDung([g.html, ...[...g.dap].sort()].join("\n")));
    const [mt, ms] = [trungVi(t.ms), trungVi(s.ms)];
    if (!t.man.includes(l.dau) || !s.man.includes(l.dau)) rong.push(l.ten);
    if (noi.length) lot.push(l.ten);
    if (chuan(t) !== chuan(s)) khac.push(l.ten);
    if (ms - mt > choPhepCham(mt)) cham.push(l.ten);
    dong.push(`${l.ten}: ${noi.length ? `LỌT ở ${noi.join(", ")}` : "sạch"} · ${khac.at(-1) === l.ten ? "KHÁC bản trước vòng" : "giống bản trước vòng"} · tải ${mt.toFixed(0)} → ${ms.toFixed(0)} ms${cham.at(-1) === l.ten ? " CHẬM" : ""}${rong.at(-1) === l.ten ? " · RỖNG: dấu riêng không hiện trên màn" : ""}`);
  }
  const n = luot.length;
  const so = `bản sản xuất ${lot.length}/${n} lượt lọt, ${n - rong.length}/${n} lượt hiện dấu riêng, chỗ chặn chạy ${chan} lần, ${n - khac.length}/${n} lượt giống bản trước vòng, ${cham.length} lượt chậm hơn`;
  if (vo.length) return { ma: 2, dong, cuoi: `luong: KHÔNG ĐO ĐƯỢC — không mở được ${vo.join(", ")}` };
  if (rong.length) return { ma: 3, dong, cuoi: `luong: PHÉP ĐO RỖNG ở ${rong.join(", ")} — ${so}` };
  if (lot.length || khac.length || cham.length || chan !== 0) return { ma: 1, dong, cuoi: `luong: TRƯỢT ở ${[...new Set([...lot, ...khac, ...cham])].join(", ") || "chỗ chặn"} — ${so}` };
  return { ma: 0, dong, cuoi: `luong: ĐẠT — ${so}` };
}

// ---- so chữ trên màn (AC-6) ----

/** Chữ đổi theo đồng hồ. Chỉ được bỏ qua ở chỗ hai bản khác nhau, tối đa CHO_KHAC chỗ mỗi lượt. */
const DONG_HO = /^(\d+([.,]\d+)?\s*(giây|phút|giờ|ngày|ms|s)( trước)?|\d{1,2}:\d{2}(:\d{2})?|vừa xong)$/i;
const CHO_KHAC = 5;

const tach = (man) => man.split(/\n+/).map((d) => d.replace(/\s+/g, " ").trim()).filter(Boolean);
const boGio = (d) => d.replace(/\d+([.,]\d+)?\s*(giây|phút|giờ|ngày|ms)( trước)?|\d{1,2}:\d{2}(:\d{2})?|vừa xong/gi, "⏱");

export function soChu({ luot, truoc, sau }) {
  const dong = [], hong = [];
  let loiMoi = 0;
  for (const l of luot) {
    const [a, b] = [tach(truoc[l.ten]?.man ?? ""), tach(sau[l.ten]?.man ?? "")];
    let khac = a.length === 0 ? "bản gom rỗng" : a.length === b.length ? null : `số dòng ${a.length} khác ${b.length}`;
    let gio = 0;
    if (!khac) for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      if (boGio(a[i]) === boGio(b[i]) && (DONG_HO.test(a[i]) || boGio(a[i]).includes("⏱"))) gio += 1;
      else { khac = `dòng ${i + 1} khác chữ`; break; }
    }
    if (!khac && gio > CHO_KHAC) khac = `${gio} chỗ khác theo đồng hồ, tối đa ${CHO_KHAC}`;
    const moi = (sau[l.ten]?.loi ?? []).length - (truoc[l.ten]?.loi ?? []).length;
    if (moi > 0) loiMoi += moi;
    if (khac || moi > 0) { hong.push(l.ten); dong.push(`so-chu: ${l.ten}: ${[khac, moi > 0 && `${moi} lỗi console mới`].filter(Boolean).join("; ")}`); }
  }
  const n = luot.length;
  return { ma: hong.length ? 1 : 0, dong, cuoi: `so-chu: ${hong.length ? "TRƯỢT" : "ĐẠT"} ${n - hong.length}/${n} lượt giống chữ, ${loiMoi} lỗi console mới` };
}
