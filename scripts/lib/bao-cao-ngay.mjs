/**
 * bao-cao-ngay.mjs (lib) — phần thuần của báo cáo số liệu ngày: chấm số theo bảng mục tiêu, so với hôm qua,
 * gợi ý hành động theo luật, dựng markdown. Không chạm DB, không đọc tệp — CLI `scripts/bao-cao-ngay.mjs` lo phần đó.
 *
 * Trạng thái một chỉ số:
 *   dat   — đã tới đích
 *   vang  — chưa tới đích, chưa vượt ngưỡng đỏ
 *   do    — vượt ngưỡng đỏ (`do` trong muc-tieu.json)
 *   theo  — không có đích (chỉ theo dõi)
 *   thieu — không đo được hôm nay (giá trị null)
 */
import { VOCAB } from "../../pipeline/lib/vocab.generated.mjs";

/** Chấm một giá trị theo khai báo mục tiêu. */
export function danhGia(giaTri, mt) {
  if (giaTri === null || giaTri === undefined || Number.isNaN(giaTri)) return "thieu";
  const tang = mt.huong !== "giam";
  const vuotDo = mt.do !== null && mt.do !== undefined && (tang ? giaTri < mt.do : giaTri > mt.do);
  if (vuotDo) return "do";
  if (mt.dich === null || mt.dich === undefined) return "theo";
  return (tang ? giaTri >= mt.dich : giaTri <= mt.dich) ? "dat" : "vang";
}

/**
 * Biến động so với hôm qua. `xau` = đi ngược hướng tốt quá `canhPct` phần trăm (hoặc từ 0 lên khi hướng giảm).
 * Trả null khi thiếu một trong hai số.
 */
export function bienDong(homNay, homQua, mt, canhPct = 5) {
  if (homNay === null || homNay === undefined || homQua === null || homQua === undefined) return null;
  const delta = homNay - homQua;
  const pct = homQua === 0 ? (delta === 0 ? 0 : null) : (100 * delta) / Math.abs(homQua);
  const tang = mt.huong !== "giam";
  const nguoc = tang ? delta < 0 : delta > 0;
  const xau = nguoc && (pct === null || Math.abs(pct) > canhPct);
  return { delta, pct, xau };
}

/** Chấm cả bảng: so = { id: số }, homQua = { id: số } | null. */
export function chamBang(so, homQua, mucTieu) {
  const canh = mucTieu.bien_dong_canh_pct ?? 5;
  return Object.entries(mucTieu.chi_so).map(([id, mt]) => {
    const v = so[id] ?? null;
    const q = homQua ? (homQua[id] ?? null) : null;
    return { id, ...mt, gia_tri: v, hom_qua: q, trang_thai: danhGia(v, mt), bien_dong: bienDong(v, q, mt, canh) };
  });
}

/** Dấu của migration 194 trong thân hai hàm bậc: có ở cả hai là căn đã nối vào thang bậc (DO5). */
export const DAU_NOI_CAN = "194 (DO5)";

/** Cách đếm của số có thể đổi định nghĩa; hôm trước ghi cách khác, hay không ghi, thì không so (`soHomQua`). */
export const CACH_DEM = Object.freeze({ NS1: "khung-0811", NS2: "offer_unit" });

/** Từng loại của khung 08/11 (FRAMING §3.4), theo thứ tự in. Chỉ loại có `tu` được cộng vào «đạt bậc đích». */
export const LOAI_BAC_DICH = Object.freeze({
  "can-ho-dung-can": { ten: "căn hộ gắn đúng căn", tu: 5 },
  "can-ho-toi-truc": { ten: "căn hộ gắn tới trục", tu: 2 },
  "can-ho-chua-toi-truc": { ten: "căn hộ chưa tới trục" },
  "nha-dat-co-so-nha": { ten: "nhà phố, đất có số nhà", tu: 4 },
  "nha-dat-khong-so": { ten: "nhà phố, đất không có số nhà", tu: 2 },
  "can-chua-tinh": { ten: "tin đã gắn căn nhưng căn chưa được tính" },
  "loai-khac": { ten: "loại nhà khung không đặt bậc", ngoai: true },
  s05: { ten: "S05", ngoai: true },
  s06: { ten: "S06", ngoai: true },
});

/** Một đơn vị của data_level_units() thuộc loại nào của khung 08/11 và đã đạt bậc đích chưa.
 * `muc`, `status` là nơi gắn của tin (view offer_unit), `co_so_nha` là tin có số nhà thật; đơn vị căn không cần hai thứ ấy. */
export function loaiBacDich({ unit, source, property_type, data_level, muc = null, status = null, co_so_nha = false }) {
  const loai = (() => {
    if (source === "S06") return "s06";
    if (source === "S05") return "s05";
    const can = unit === "can";
    if (!can && muc === "can") return "can-chua-tinh";
    if (property_type === "apartment") return can ? "can-ho-dung-can" : muc === "truc" && status === "gan" ? "can-ho-toi-truc" : "can-ho-chua-toi-truc";
    if (property_type === "house" || property_type === "land") return can || co_so_nha ? "nha-dat-co-so-nha" : "nha-dat-khong-so";
    return "loai-khac";
  })();
  const { tu } = LOAI_BAC_DICH[loai];
  return { loai, dat: tu !== undefined && Number(String(data_level).slice(1)) >= tu };
}

/** Gom các dòng {…loaiBacDich, n} thành { <loại>: { dat, tong } } đủ mọi loại. */
export function demBacDich(rows) {
  const ra = Object.fromEntries(Object.keys(LOAI_BAC_DICH).map((k) => [k, { dat: 0, tong: 0 }]));
  for (const r of rows) {
    const { loai, dat } = loaiBacDich(r);
    ra[loai].tong += Number(r.n);
    if (dat) ra[loai].dat += Number(r.n);
  }
  return ra;
}
export const tongDat = (bacDich) => Object.values(bacDich).reduce((s, x) => s + x.dat, 0);

/** Ngày `ngay` có nằm trong bảy ngày kể từ ngày nối (ngày nối là ngày thứ nhất) không. Cả hai dạng YYYY-MM-DD. */
export function trongBayNgay(ngayNoi, ngay) {
  if (!ngayNoi) return false;
  const d = (Date.parse(ngay) - Date.parse(ngayNoi)) / 864e5;
  return d >= 0 && d < 7;
}

/** Số của hôm trước còn so được: bỏ số đếm theo cách khác hôm nay. `homQua` = tệp trạng thái { so, ngu } hoặc null. */
export function soHomQua(homQua, cachDem = CACH_DEM) {
  if (!homQua) return null;
  const so = { ...homQua.so };
  for (const [id, cach] of Object.entries(cachDem)) if (homQua.ngu?.cachDem?.[id] !== cach) delete so[id];
  return so;
}

/** NS1, NS1b trên các dòng đơn vị: NS1 theo khung 08/11 (`loaiBacDich`, DO5); NS1b mọi đơn vị từ B3. Chỉ đếm dòng thang
 * 08/11 (cột `scale`; vắng = `thang-2310`): ảnh chụp thang cũ — máy thu chưa áp 087 nên ảnh mới nhất còn là của 23/10 —
 * không cộng vào (thang-bac-moi-b0-b5 AC-6). Thang 08/11: B3 trở lên là căn của danh bạ có tin gắn (từ 194).
 * Ảnh chụp không có nguồn và nơi gắn, nên NS1 của báo cáo đọc thẳng data_level_units(); ảnh chụp chỉ cho NS1b. */
export function demNs1(sau) {
  const capB = (lv) => Number(String(lv).slice(1));
  const moi = sau.filter((r) => (r.scale ?? "thang-2310") === "thang-0811");
  return {
    NS1: tongDat(demBacDich(moi)),
    NS1b: moi.filter((r) => capB(r.data_level) >= 3).reduce((s, r) => s + Number(r.n), 0),
  };
}

/**
 * Ô nghi tụt bậc giữa hai ảnh chụp `data_level_snapshot` (hàng {market_id, property_type, unit, data_level, n}).
 *
 * Ảnh chụp chỉ có số đếm, không có dòng chuyển từng đơn vị (đó là DO1), nên một ô co lại có thể vì tụt bậc, vì tin
 * rời ô (gắn vào căn, nghỉ) hay vì gộp cụm. Luật: trong cùng (thị trường × loại × đơn vị), số đơn vị ở bậc ≥ L co
 * hơn `nguongPct` phần trăm VÀ số ở dưới L tăng ít nhất bằng phần co → «nghi tụt». Co mà bậc dưới không tăng tương
 * ứng → «rời ô», chỉ để tham khảo. Chỉ xét ô có ≥ `toiThieu` đơn vị ở bậc ≥ L hôm trước và co ≥ `giamToiThieu` đơn vị
 * (dưới mức đó là nhiễu của tin vào, tin nghỉ trong ngày).
 * Hai ảnh chụp khác thang (cột `scale` của 087; vắng = `thang-2310`) không so: ngày đổi thang 08/11 là lần hạ một lần,
 * không phải tụt bậc (thang-bac-moi-b0-b5 AC-6) — trả `doiThang` và không ô nào.
 */
export function oBacGiam(truoc, sau, { nguongPct = 2, toiThieu = 50, giamToiThieu = 20 } = {}) {
  const thangCua = (rows) => [...new Set(rows.map((r) => r.scale ?? "thang-2310"))].sort().join(",");
  if (truoc.length && sau.length && thangCua(truoc) !== thangCua(sau)) {
    return { nghi: [], roi: [], doiThang: { truoc: thangCua(truoc), sau: thangCua(sau) } };
  }
  const BAC = VOCAB.data_level;
  const gom = (rows) => {
    const m = new Map();
    for (const r of rows) {
      const k = `${r.market_id}|${r.property_type}|${r.unit}`;
      if (!m.has(k)) m.set(k, new Array(6).fill(0));
      m.get(k)[BAC.indexOf(r.data_level)] += Number(r.n);
    }
    return m;
  };
  const m0 = gom(truoc);
  const m1 = gom(sau);
  const nghi = [];
  const roi = [];
  for (const [k, a0] of m0) {
    const a1 = m1.get(k) ?? new Array(6).fill(0);
    for (let L = 1; L < 6; L++) {
      const tren0 = a0.slice(L).reduce((s, x) => s + x, 0);
      if (tren0 < toiThieu) continue;
      const tren1 = a1.slice(L).reduce((s, x) => s + x, 0);
      const pct = (100 * (tren1 - tren0)) / tren0;
      if (pct >= -nguongPct || tren0 - tren1 < giamToiThieu) continue;
      const duoiTang = a1.slice(0, L).reduce((s, x) => s + x, 0) - a0.slice(0, L).reduce((s, x) => s + x, 0);
      const o = { o: `${k}|≥${BAC[L]}`, truoc: tren0, sau: tren1, pct: Math.round(pct * 10) / 10, duoiTang };
      (duoiTang >= tren0 - tren1 ? nghi : roi).push(o);
    }
  }
  const xep = (x) => x.sort((a, b) => a.pct - b.pct);
  return { nghi: xep(nghi), roi: xep(roi) };
}

/**
 * Kiểm có màn riêng, không tính vào Q1 «Dòng kiểm DQ đỏ»: `kho-luot-thu` (NK2) là thẻ nguồn kho ở /ops/collections — một nguồn
 * co rút giữ đỏ tới lần thu kế (nhịp tuần), nên đếm ở đây là báo cáo đỏ mỗi ngày vì một việc đã có chỗ xem.
 */
export const KIEM_NGOAI_Q1 = new Set(["kho-luot-thu"]);

/** Kiểm của C2 (scripts/chuan-dau-ra/dong-ngay.mjs). */
export const KIEM_CHUAN_DAU_RA = "scorecard:chuan-dau-ra";

/**
 * Dòng chuẩn đầu ra đếm theo sổ nguồn chứ không theo dòng đã ghi: nguồn đang thu mà không có dòng nào trong 26 giờ là đỏ, vì không có số là không biết
 * chứ không phải đạt; dòng của nguồn đã tạm dừng thì bỏ. `chuan`: mỗi nguồn đang thu một dòng { code, status }, `status` null khi chưa có dòng.
 */
export const theoNguonDangThu = (dq, chuan) => [...dq.filter((r) => r.check_name !== KIEM_CHUAN_DAU_RA),
  ...chuan.map((r) => ({ check_name: KIEM_CHUAN_DAU_RA, entity: r.status === null ? `${r.code} (không có số)` : r.code, status: r.status ?? "fail" }))];

/** Dòng kiểm đỏ tính vào Q1, từ trạng thái mới nhất của mỗi (kiểm, đối tượng). */
export const dongDoQ1 = (rows) =>
  rows.filter((r) => r.status === "fail" && !KIEM_NGOAI_Q1.has(r.check_name)).map((r) => ({ nhan: `${r.check_name}:${r.entity}` }));

/**
 * Tách ô «đã biết» khỏi số tính đỏ: liên lạc hay giám sát đã nhận và đang xử lý thì báo cáo không đánh đỏ lại mỗi
 * sáng. `daBietCfg` = [{ id, o, ly_do, den }] trong muc-tieu.json; `o` khớp nguyên văn trường `nhan` của mục; hết hạn
 * (`den` < ngày báo cáo) thì tính lại.
 */
export function tachDaBiet(items, id, daBietCfg, ngay) {
  const tinh = [];
  const daBiet = [];
  for (const it of items) {
    const k = daBietCfg.find((d) => d.id === id && d.o === it.nhan && (!d.den || d.den >= ngay));
    if (k) daBiet.push({ ...it, ly_do: k.ly_do, den: k.den ?? "—" });
    else tinh.push(it);
  }
  return { tinh, daBiet };
}

/**
 * Gợi ý hành động theo luật — ứng viên cho phần «Kiến nghị»; phiên chạy lịch chọn lọc, viết lại thành câu tự đủ
 * nghĩa. Không tự làm hành động nào. `cho`: "manh" (chỉ cổng, tiền, quyết định chưa chốt) | "dieu-phoi".
 */
export function goiY(bang, ngu) {
  const by = Object.fromEntries(bang.map((r) => [r.id, r]));
  const ra = [];
  const add = (cho, id, cau) => ra.push({ cho, id, cau });
  if (ngu.mucTieuTrangThai !== "da-duyet") {
    add("manh", "MT", "Bảng mục tiêu số liệu còn ở trạng thái đề xuất — báo cáo so đích chưa được duyệt.");
  }
  if (by.C1 && by.C1.dich === null) {
    add("manh", "C1", "Chưa có trần tiền ngày cho đọc tin; khi bật đọc gộp chạy hằng ngày cần đặt trần cùng lúc.");
  }
  if (by.C1 && by.C1.trang_thai === "do") add("manh", "C1", `Chi phí đọc tin ngày qua ${by.C1.gia_tri} USD vượt trần.`);
  if (by.P1 && by.P1.gia_tri > 0) {
    add("dieu-phoi", "P1", `Độ tươi: ${by.P1.gia_tri} ô quá SLO (${(ngu.freshnessBad ?? []).join(", ")}) — việc của liên lạc/ZCode.`);
  }
  if (by.P3 && ["do", "vang"].includes(by.P3.trang_thai)) {
    add("dieu-phoi", "P3", `S06 nhận ngày gần nhất chỉ ${by.P3.gia_tri}% trung bình 7 ngày — hỏi liên lạc trước khi coi là thị trường.`);
  }
  if (by.F1 && by.F1.trang_thai === "do") add("dieu-phoi", "F1", `S03 bài nhận ${by.F1.gia_tri} — dưới ngưỡng đỏ, kiểm hook/nhóm.`);
  if (by.NS3 && by.NS3.gia_tri > 0) add("dieu-phoi", "NS3", `${by.NS3.gia_tri} ô nghi tụt bậc (bậc ≥L co > 2%, bậc dưới tăng tương ứng) — cần lý do (đổi luật đọc, nạp lại, từ vựng).`);
  if (by.D3a && by.D3a.trang_thai === "do") add("dieu-phoi", "D3a", `Đọc tin JSON hỏng ${by.D3a.gia_tri}% — soi model/prompt đổi gần đây.`);
  if (by.D3b && by.D3b.trang_thai === "do") add("dieu-phoi", "D3b", `Đọc tin trích sai ${by.D3b.gia_tri}% — soi model/prompt đổi gần đây.`);
  if (by.H1 && by.H1b && by.H1.gia_tri > (by.H1.dich ?? Infinity) && (by.H1b.gia_tri ?? 0) === 0) {
    add("dieu-phoi", "H1", `${by.H1.gia_tri} thẻ chờ, 0 thẻ được quyết trong 24 giờ — xếp lượt duyệt hoặc gom thẻ cùng loại.`);
  }
  if (by.C4 && by.C4.gia_tri > 0) add("dieu-phoi", "C4", `${by.C4.gia_tri} model trong ai_calls thiếu giá — chi phí theo ai_calls đang tính 0 (PL31).`);
  if (by.Q1 && by.Q1.gia_tri > 0) add("dieu-phoi", "Q1", `${by.Q1.gia_tri} dòng kiểm DQ đỏ: ${(ngu.dqDo ?? []).slice(0, 6).join(", ")}.`);
  if (by.H3 && by.H3.bien_dong && by.H3.bien_dong.delta === 0) {
    add("dieu-phoi", "H3", `Mốc GCM1 không thêm hàng ký từ hôm qua (${by.H3.gia_tri}/${by.H3.dich}) — soi dãy kẹt trên đường tới hạn.`);
  }
  return ra;
}

const NHAN = { dat: "đạt", vang: "vàng", do: "ĐỎ", theo: "theo dõi", thieu: "thiếu số" };

/** Định dạng số kiểu Việt Nam (dấu chấm nghìn, phẩy thập phân). */
export function fmt(v) {
  if (v === null || v === undefined) return "—";
  if (typeof v !== "number") return String(v);
  if (v !== 0 && Math.abs(v) < 0.01) return v.toLocaleString("vi-VN", { maximumSignificantDigits: 2 });
  const r = Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100;
  return r.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
}

/** «2026-11-30» → «30/11». */
export function fmtNgay(iso) {
  if (!iso) return "—";
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}` : iso;
}

function fmtDelta(b) {
  if (!b) return "—";
  const s = b.delta > 0 ? "+" : "";
  const p = b.pct === null ? "" : ` (${b.pct > 0 ? "+" : ""}${fmt(Math.round(b.pct * 10) / 10)}%)`;
  return `${s}${fmt(b.delta)}${p}${b.xau ? " ↘" : ""}`;
}

/** Phần «đạt bậc đích» từng loại. `ctx.noiCan` = { daNoi, ngayNoi, trongBayNgay }; `ctx.canChuaTinh` = { tong, chua, thieu: {tên: số} }. */
function phanBacDich({ noiCan, bacDich, canChuaTinh }) {
  const L = ["", "### Đạt bậc đích theo khung 08/11 (chỉ S03)", ""];
  if (!noiCan.daNoi) return [...L, "- chưa nối: thang bậc của DB này chưa đọc căn đã gắn (migration 194 chưa áp hoặc đã lùi), nên không in số."];
  if (noiCan.trongBayNgay) {
    L.push(`- Nối căn vào thang bậc ngày ${noiCan.ngayNoi.split("-").reverse().join("/")}: số nhảy vì đổi cách đếm, không phải dữ liệu tốt lên. ` +
      "«Đạt bậc đích» và «Tin S03 đã gắn căn» không so với số đếm theo cách cũ.");
  }
  const loai = Object.entries(LOAI_BAC_DICH);
  for (const [k, { ten, tu }] of loai.filter(([, x]) => !x.ngoai)) {
    L.push(`- ${ten}${tu ? ` (đạt từ B${tu})` : " (không đạt)"}: ${fmt(bacDich[k].dat)} trên ${fmt(bacDich[k].tong)}`);
  }
  L.push(`- Không cộng: ${loai.filter(([, x]) => x.ngoai).map(([k, x]) => `${x.ten} ${fmt(bacDich[k].tong)}`).join(" · ")}`);
  const thieu = Object.entries(canChuaTinh.thieu).filter(([, n]) => n > 0).map(([t, n]) => `${t} ${fmt(n)}`).join(" · ");
  L.push(`- Tin S03 gắn căn chưa được tính: ${fmt(canChuaTinh.chua)} trên ${fmt(canChuaTinh.tong)}${thieu ? ` — ${thieu}` : ""}`);
  return L;
}

/** Dựng markdown báo cáo. `ctx`: { ngay, doLuc, mucTieuTrangThai, homQuaNgay, bang, goiY, lat, oGiam, dqDo, freshnessBad, audit } */
export function dungMarkdown(ctx) {
  const L = [];
  const tt = ctx.mucTieuTrangThai === "da-duyet" ? "đã duyệt" : "ĐỀ XUẤT, chưa duyệt";
  L.push(`# Báo cáo số liệu ngày ${ctx.ngay}`, "");
  L.push(`Đo lúc ${ctx.doLuc} trên DB máy thu, chỉ đọc. Mục tiêu: ${tt}. So với: ${ctx.homQuaNgay ?? "chưa có ngày trước"}.`, "");
  const lech = ctx.bang.filter((r) => r.trang_thai === "do" || r.trang_thai === "vang" || r.bien_dong?.xau);
  L.push("## Lệch đích và tụt", "");
  if (lech.length === 0) L.push("Không có.", "");
  for (const r of lech.sort((a, b) => (a.trang_thai === "do" ? -1 : 0) - (b.trang_thai === "do" ? -1 : 0))) {
    const dich = r.dich === null ? "" : ` · đích ${fmt(r.dich)}${r.han ? ` trước ${fmtNgay(r.han)}` : ""}`;
    L.push(`- **${r.id} ${r.ten}**: ${fmt(r.gia_tri)} — ${NHAN[r.trang_thai]}${dich}${r.bien_dong?.xau ? ` · so hôm qua ${fmtDelta(r.bien_dong)}` : ""}`);
  }
  L.push("", "## Bảng số", "", "| # | Nhóm | Chỉ số | Hôm nay | So hôm qua | Đích | Hạn | Trạng thái |", "|---|---|---|---|---|---|---|---|");
  for (const r of ctx.bang) {
    const dich = r.dich === null ? (r.ghi_chu_dich ? `(${r.ghi_chu_dich})` : "—") : fmt(r.dich);
    const chuaNoi = r.id === "NS1" && ctx.noiCan && !ctx.noiCan.daNoi;
    L.push(`| ${r.id} | ${r.nhom} | ${r.ten} | ${chuaNoi ? "chưa nối" : fmt(r.gia_tri)} | ${fmtDelta(r.bien_dong)} | ${dich} | ${fmtNgay(r.han)} | ${chuaNoi ? "chưa nối" : NHAN[r.trang_thai]} |`);
  }
  if (ctx.noiCan) L.push(...phanBacDich(ctx));
  if (ctx.oGiam?.doiThang) {
    L.push(`- ô bậc: đổi thang (${ctx.oGiam.doiThang.truoc} → ${ctx.oGiam.doiThang.sau}), không so — lần hạ một lần, không phải tụt bậc`);
  }
  if (ctx.oGiam?.nghi?.length || ctx.oGiam?.roi?.length) {
    L.push("", "### Ô bậc co lại > 2% (thị trường | loại | đơn vị | bậc)", "");
    for (const o of ctx.oGiam.nghi.slice(0, 10)) L.push(`- nghi tụt ${o.o}: ${fmt(o.truoc)} → ${fmt(o.sau)} (${fmt(o.pct)}%), bậc dưới +${fmt(o.duoiTang)}`);
    if (ctx.oGiam.roi.length) {
      L.push(`- rời ô (gắn căn, nghỉ hay gộp cụm — bậc dưới không tăng tương ứng): ${ctx.oGiam.roi.length} ô, ` +
        ctx.oGiam.roi.slice(0, 4).map((o) => `${o.o} ${fmt(o.truoc)}→${fmt(o.sau)}`).join("; "));
    }
    L.push("- Ảnh chụp bậc chỉ có số đếm; dòng chuyển từng đơn vị (lên, tụt, vì sao) chờ DO1.");
  }
  if (ctx.lat) {
    L.push("", "## Lát theo phường, dự án, toà", "");
    L.push(`S03 tin sống theo phường (top), «chưa tới phường» = tin chỉ có khu vực cấp thị trường hoặc không có:`, "");
    L.push("| Phường | Tin | Đạt B1 |", "|---|---|---|");
    for (const w of ctx.lat.s03Phuong) L.push(`| ${w.ten} | ${fmt(w.n)} | ${fmt(w.b1)} |`);
    L.push("", `Dự án: ${fmt(ctx.lat.canCoDuAn)} căn gắn dự án / ${fmt(ctx.lat.tongCan)} — còn lại «chưa gắn». ` +
      `Toà: danh mục có ${fmt(ctx.lat.toaDanhMuc)} toà; ${fmt(ctx.lat.s03CoChuToa)} tin S03 có chữ toà thô, chưa nối (chờ DB1/PL20).`);
  }
  if (ctx.daBiet?.length) L.push("", "## Đã biết, đang xử lý (không tính đỏ)", "", ...ctx.daBiet.map((x) => `- ${x}`));
  if (ctx.audit) L.push("", `## audit-all`, "", ctx.audit);
  L.push("", "## Gợi ý của máy (ứng viên cho kiến nghị — không tự làm)", "");
  const m = ctx.goiY.filter((g) => g.cho === "manh");
  const d = ctx.goiY.filter((g) => g.cho === "dieu-phoi");
  L.push("Cho Mạnh:", ...(m.length ? m.map((g) => `- [${g.id}] ${g.cau}`) : ["- (không có)"]), "");
  L.push("Cho phiên điều phối:", ...(d.length ? d.map((g) => `- [${g.id}] ${g.cau}`) : ["- (không có)"]), "");
  return L.join("\n");
}
