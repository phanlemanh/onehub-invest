// gom.mjs — gán mỗi dòng bước vào một lượt chạy (BT5 so-luot-chay-s06). Hàm thuần; log không ghi mã lượt nên suy từ thứ tự bước và giờ.
// Mỗi lời gọi là một (lịch, tác vụ): hai lịch in cùng tên, hay tác vụ con lồng trong tác vụ cha, được gom riêng (BT6).
// Luật kết lượt và luật bước chưa khai: BT33, docs/superpowers/specs/2026-12-25-luot-ngan-hien-xong-ngay-design.md §3, §4. Lượt trọn chuỗi cũ sau
// khi khai thêm bước cuối: BT35, docs/superpowers/specs/2026-12-27-them-buoc-cuoi-khong-hong-luot-cu-design.md §3.

// Hai lượt cụt liền nhau có thể ghép ra đủ bước; khoảng cách này giữ chúng tách. Dòng cũ không có giờ thì chỉ còn luật số bước.
const NGHI_TOI_DA_MS = 2 * 60 * 60 * 1000;
// Đo 25/12: hai bước liền nhau trong một lượt cách nhau tối đa 15 giây ở chỗ in đủ giờ; 566 trên 568 khoảng nghỉ giữa hai lượt dài hơn mức này.
const NGHI_CUNG_LUOT_MS = 60 * 1000;
// Lượt trọn chuỗi cũ chờ bước mới chừng này rồi mới tính là đã kết. View job_runs đổi «đang chạy» thành «dở» ở hai giờ và sổ nạp 15 phút một lần:
// 100 cộng 15 còn dưới 120 nên lượt không có lúc nào hiện dở.
export const CHO_BUOC_MOI_MS = 100 * 60 * 1000;

const trung = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const laDauCua = (a, b) => b.length > a.length && trung(b.slice(0, a.length), a);
const cach = (truoc, sau) => (truoc && sau ? sau - truoc : null);
/** Đã quá mức chờ bước mới chưa, tính từ giờ kết của dòng cuối; thiếu một trong hai giờ thì chưa. */
export const quaCho = (endedAt, luc) => (cach(endedAt, luc) ?? -1) >= CHO_BUOC_MOI_MS;

/** Dạng ngắn trước khi có bước mới, suy từ khai báo đang có: bỏ các bước mà `oldSteps` không có. */
const nganCu = ({ steps, oldSteps, shortForms = [] }) =>
  shortForms.map((d) => d.filter((s) => !steps.includes(s) || oldSteps.includes(s))).filter((d) => d.length > 0);

/** Dòng bước có dòng tệp bọc in lúc bỏ phần còn lại của chuỗi đứng sau nó không. Lịch không khai `dauKet` thì không dòng nào là dấu. */
export const coDauKet = (r, dauKet) => Boolean(dauKet) && (r.boQua ?? []).some((d) => d.startsWith(dauKet));

/**
 * Lượt đã kết chưa. `luot.day`: các bước ĐÃ KHAI của lượt, theo thứ tự. Phải đúng bằng `steps`, một dạng của `shortForms`, hoặc `oldSteps` hay
 * dạng ngắn cũ khi `conChuoiCu`. Dãy ấy còn là đoạn đầu của một dạng dài hơn thì lượt có thể đang chạy tiếp: chỉ kết khi `coDau`.
 * `luot.daKet`: sổ đã ghi lượt là kết; lượt `choBuocMoi` thì giữ nguyên lời ấy.
 */
export function hetDay(luot, { steps, oldSteps = null, shortForms = [], conChuoiCu = false }, coDau) {
  if (luot.daKet && choBuocMoi(luot, { steps, oldSteps, shortForms, conChuoiCu })) return true;
  const ngan = conChuoiCu ? [...shortForms, ...nganCu({ steps, oldSteps, shortForms })] : shortForms;
  if (!(trung(luot.day, steps) || ngan.some((d) => trung(luot.day, d)) || (conChuoiCu && trung(luot.day, oldSteps)))) return false;
  const conDai = [steps, ...ngan, ...(conChuoiCu ? [oldSteps] : [])].some((d) => laDauCua(luot.day, d));
  return !conDai || coDau;
}

/**
 * Lượt đúng bằng một dạng cũ mà dạng ấy nay là đoạn đầu của dạng mới: chưa biết đã xong hay đang chạy bước mới. Nó kết khi lượt sau mở, hoặc khi
 * `quaCho`. Dạng cũ là đoạn đầu của một dạng cũ khác thì không vào đây: từ trước nó đã cần dòng dấu.
 */
export function choBuocMoi({ day }, dang) {
  if (!dang.conChuoiCu || hetDay({ day }, dang, false)) return false;
  const cu = [dang.oldSteps, ...nganCu(dang)];
  return cu.some((d) => trung(day, d)) && !cu.some((d) => laDauCua(day, d));
}

/**
 * `moi`: dòng của docLog chưa có trong sổ, theo thứ tự trong log. `cuoi`: lượt của dòng mới nhất trong sổ, `stepNo` là số bước lớn nhất
 * lượt ấy đã có, `steps` là dãy bước của nó, `ket` là nó đã kết hay chưa. `daCo`: mọi khoá lượt đã có trong sổ. Bước không có trong `steps`
 * nhận `stepNo` trống. `endsRun`: tới dòng này lượt đã kết (`hetDay`); `oldSteps` chỉ tính khi chưa bước mới nào từng xuất hiện
 * (`daCoBuocMoi`: sổ đã có bước mà `oldSteps` không có). `luc`: giờ nạp, để lượt cuối đang `choBuocMoi` kết khi `quaCho`. Lượt được cho kết mà đã nằm
 * trong sổ thì `cuoi.ket` được bật tại chỗ, bên gọi ghi lại ô của nó.
 */
export function ganLuot(moi, { cuoi, steps, daCo, oldSteps = null, shortForms = [], daCoBuocMoi = false, dauKet = null, luc = null }) {
  const khoaDaDung = new Set(daCo);
  const buocMoi = new Set(oldSteps ? steps.filter((s) => !oldSteps.includes(s)) : []);
  const dang = { steps, oldSteps, shortForms, conChuoiCu: oldSteps !== null && !daCoBuocMoi };
  const so = moi.map((r) => steps.indexOf(r.step) + 1 || null);
  // soSau[i]: số của bước đã khai gần nhất đứng SAU dòng i trong lần nạp này.
  const soSau = Array(moi.length).fill(null);
  for (let i = moi.length - 2; i >= 0; i -= 1) soSau[i] = so[i + 1] ?? soSau[i + 1];

  /** Bước chưa khai ở lượt đang có hay mở lượt mới. Không đo được khoảng nghỉ thì ở lại. */
  const buocLaMoLuot = (luot, i, nghi) => {
    if (nghi === null) return false;
    const sauQuayDau = soSau[i] !== null && soSau[i] <= luot.stepNo;
    if (nghi > NGHI_CUNG_LUOT_MS) return luot.ket || sauQuayDau;
    const nghiSau = sauQuayDau ? cach(moi[i].endedAt, moi[i + 1].startedAt) : null;
    return nghiSau !== null && nghiSau < nghi;
  };
  const moLuot = (luot, i) => {
    if (luot === null) return true;
    const nghi = cach(luot.endedAt, moi[i].startedAt);
    if (nghi !== null && nghi > NGHI_TOI_DA_MS) return true;
    // Lượt mới có toàn bước chưa khai: bước đã khai tới sau cũng chỉ nối vào khi liền kề.
    if (luot.stepNo === null) return luot.buoc.includes(moi[i].step) || (nghi !== null && nghi > NGHI_CUNG_LUOT_MS);
    return so[i] === null ? buocLaMoLuot(luot, i, nghi) : so[i] <= luot.stepNo;
  };

  let luot = cuoi && { ...cuoi, buoc: [...(cuoi.steps ?? [])], day: (cuoi.steps ?? []).filter((s) => steps.includes(s)), ket: Boolean(cuoi.ket) };
  let cho = luot !== null && choBuocMoi(luot, dang);
  const ra = [];
  const choKet = () => {
    if (ra.length > 0) ra.at(-1).endsRun = true;
    else cuoi.ket = true;
  };
  moi.forEach((r, i) => {
    // Lượt đang chờ thì chưa kết với bước chưa khai đứng sau nó trong mức chờ, dù lần nạp trước đã cho kết: nạp gộp và nạp từng nhịp gán như nhau.
    if (cho) luot.ket = quaCho(luot.endedAt, r.startedAt);
    if (moLuot(luot, i)) {
      if (cho) choKet();
      const goc = r.startedAt ? r.startedAt.toISOString() : `log:${r.offset}`;
      let runKey = goc;
      for (let n = 2; khoaDaDung.has(runKey); n += 1) runKey = `${goc}#${n}`;
      khoaDaDung.add(runKey);
      luot = { runKey, stepNo: null, endedAt: null, buoc: [], day: [], ket: false };
    }
    luot.stepNo = so[i] ?? luot.stepNo;
    luot.endedAt = r.endedAt;
    luot.buoc.push(r.step);
    if (so[i] !== null) luot.day.push(r.step);
    if (buocMoi.has(r.step)) dang.conChuoiCu = false;
    // Bước chưa khai dính vào đuôi một lượt đã kết không làm nó hết kết.
    luot.ket = (so[i] === null && luot.ket) || hetDay(luot, dang, coDauKet(r, dauKet));
    cho = !luot.ket && choBuocMoi(luot, dang);
    ra.push({ ...r, runKey: luot.runKey, stepNo: so[i], stepsExpected: steps.length, endsRun: luot.ket });
  });
  if (cho && quaCho(luot.endedAt, luc)) choKet();
  return ra;
}
