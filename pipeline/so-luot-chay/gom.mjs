// gom.mjs — gán mỗi dòng bước vào một lượt chạy (BT5 so-luot-chay-s06). Hàm thuần; log không ghi mã lượt nên suy từ thứ tự bước và giờ.
// Mỗi lời gọi là một (lịch, tác vụ): hai lịch in cùng tên, hay tác vụ con lồng trong tác vụ cha, được gom riêng (BT6).
// Luật kết lượt và luật bước chưa khai: BT33, docs/superpowers/specs/2026-12-25-luot-ngan-hien-xong-ngay-design.md §3, §4.

// Hai lượt cụt liền nhau có thể ghép ra đủ bước; khoảng cách này giữ chúng tách. Dòng cũ không có giờ thì chỉ còn luật số bước.
const NGHI_TOI_DA_MS = 2 * 60 * 60 * 1000;
// Đo 25/12: hai bước liền nhau trong một lượt cách nhau tối đa 15 giây ở chỗ in đủ giờ; 566 trên 568 khoảng nghỉ giữa hai lượt dài hơn mức này.
const NGHI_CUNG_LUOT_MS = 60 * 1000;

const trung = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const cach = (truoc, sau) => (truoc && sau ? sau - truoc : null);

/** Dòng bước có dòng tệp bọc in lúc bỏ phần còn lại của chuỗi đứng sau nó không. Lịch không khai `dauKet` thì không dòng nào là dấu. */
export const coDauKet = (r, dauKet) => Boolean(dauKet) && (r.boQua ?? []).some((d) => d.startsWith(dauKet));

/**
 * Lượt đã kết chưa. `luot.day`: các bước ĐÃ KHAI của lượt, theo thứ tự. Phải đúng bằng `steps`, một dạng của `shortForms`, hoặc `oldSteps` khi
 * `conChuoiCu`. Dãy ấy còn là đoạn đầu của một dạng dài hơn thì lượt có thể đang chạy tiếp: chỉ kết khi `coDau`.
 */
export function hetDay(luot, { steps, oldSteps = null, shortForms = [], conChuoiCu = false }, coDau) {
  if (!(trung(luot.day, steps) || shortForms.some((d) => trung(luot.day, d)) || (conChuoiCu && trung(luot.day, oldSteps)))) return false;
  const conDai = [steps, ...shortForms, ...(conChuoiCu ? [oldSteps] : [])].some((d) => d.length > luot.day.length && trung(d.slice(0, luot.day.length), luot.day));
  return !conDai || coDau;
}

/**
 * `moi`: dòng của docLog chưa có trong sổ, theo thứ tự trong log. `cuoi`: lượt của dòng mới nhất trong sổ, `stepNo` là số bước lớn nhất
 * lượt ấy đã có, `steps` là dãy bước của nó, `ket` là nó đã kết hay chưa. `daCo`: mọi khoá lượt đã có trong sổ. Bước không có trong `steps`
 * nhận `stepNo` trống. `endsRun`: tới dòng này lượt đã kết (`hetDay`); `oldSteps` chỉ tính khi chưa bước mới nào từng xuất hiện
 * (`daCoBuocMoi`: sổ đã có bước mà `oldSteps` không có).
 */
export function ganLuot(moi, { cuoi, steps, daCo, oldSteps = null, shortForms = [], daCoBuocMoi = false, dauKet = null }) {
  const khoaDaDung = new Set(daCo);
  const buocMoi = new Set(oldSteps ? steps.filter((s) => !oldSteps.includes(s)) : []);
  let conChuoiCu = oldSteps !== null && !daCoBuocMoi;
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
  return moi.map((r, i) => {
    if (moLuot(luot, i)) {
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
    if (buocMoi.has(r.step)) conChuoiCu = false;
    // Bước chưa khai dính vào đuôi một lượt đã kết không làm nó hết kết.
    luot.ket = (so[i] === null && luot.ket) || hetDay(luot, { steps, oldSteps, shortForms, conChuoiCu }, coDauKet(r, dauKet));
    return { ...r, runKey: luot.runKey, stepNo: so[i], stepsExpected: steps.length, endsRun: luot.ket };
  });
}
