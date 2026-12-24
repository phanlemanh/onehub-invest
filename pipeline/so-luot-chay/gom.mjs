// gom.mjs — gán mỗi dòng bước vào một lượt chạy (BT5 so-luot-chay-s06). Hàm thuần; log không ghi mã lượt nên suy từ thứ tự bước và giờ.
// Mỗi lời gọi là một (lịch, tác vụ): hai lịch in cùng tên, hay tác vụ con lồng trong tác vụ cha, được gom riêng (BT6).

// Hai lượt cụt liền nhau có thể ghép ra đủ bước; khoảng cách này giữ chúng tách. Dòng cũ không có giờ thì chỉ còn luật số bước.
const NGHI_TOI_DA_MS = 2 * 60 * 60 * 1000;

const trung = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/**
 * `moi`: dòng của docLog chưa có trong sổ, theo thứ tự trong log. `cuoi`: lượt của dòng mới nhất trong sổ, `stepNo` là số bước lớn nhất
 * lượt ấy đã có, `steps` là dãy bước của nó. `daCo`: mọi khoá lượt đã có trong sổ. Bước không có trong `steps` nhận `stepNo` trống.
 * `endsRun`: tới dòng này dãy bước của lượt đúng bằng `steps`, một dạng của `shortForms`, hoặc `oldSteps` khi chưa bước mới nào từng xuất hiện
 * (`daCoBuocMoi`: sổ đã có bước mà `oldSteps` không có).
 */
export function ganLuot(moi, { cuoi, steps, daCo, oldSteps = null, shortForms = [], daCoBuocMoi = false }) {
  const khoaDaDung = new Set(daCo);
  const buocMoi = new Set(oldSteps ? steps.filter((s) => !oldSteps.includes(s)) : []);
  let conChuoiCu = oldSteps !== null && !daCoBuocMoi;
  let luot = cuoi ? { ...cuoi, day: [...(cuoi.steps ?? [])] } : null;
  return moi.map((r) => {
    const stepNo = steps.indexOf(r.step) + 1 || null;
    const quayLai = luot !== null && stepNo !== null && luot.stepNo !== null && stepNo <= luot.stepNo;
    const nghiLau = Boolean(luot?.endedAt && r.startedAt) && r.startedAt - luot.endedAt > NGHI_TOI_DA_MS;
    if (luot === null || quayLai || nghiLau) {
      const goc = r.startedAt ? r.startedAt.toISOString() : `log:${r.offset}`;
      let runKey = goc;
      for (let n = 2; khoaDaDung.has(runKey); n += 1) runKey = `${goc}#${n}`;
      khoaDaDung.add(runKey);
      luot = { runKey, stepNo: null, endedAt: null, day: [] };
    }
    luot.stepNo = stepNo ?? luot.stepNo;
    luot.endedAt = r.endedAt;
    luot.day.push(r.step);
    if (buocMoi.has(r.step)) conChuoiCu = false;
    const endsRun = trung(luot.day, steps) || shortForms.some((d) => trung(luot.day, d)) || (conChuoiCu && trung(luot.day, oldSteps));
    return { ...r, runKey: luot.runKey, stepNo, stepsExpected: steps.length, endsRun };
  });
}
