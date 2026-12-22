// gom.mjs — gán mỗi dòng bước vào một lượt chạy (BT5 so-luot-chay-s06). Hàm thuần; log không ghi mã lượt nên suy từ thứ tự bước và giờ.

// Hai lượt cụt liền nhau có thể ghép ra đủ bước; khoảng cách này giữ chúng tách. Dòng cũ không có giờ thì chỉ còn luật số bước.
const NGHI_TOI_DA_MS = 2 * 60 * 60 * 1000;

/**
 * `moi`: dòng của docLog chưa có trong sổ, theo thứ tự trong log. `cuoi`: lượt của dòng mới nhất trong sổ, `stepNo` là số bước lớn nhất
 * lượt ấy đã có. `daCo`: mọi khoá lượt của job đã có trong sổ. Bước không có trong `steps` nhận `stepNo` trống.
 */
export function ganLuot(moi, { cuoi, steps, daCo }) {
  const khoaDaDung = new Set(daCo);
  let luot = cuoi ? { ...cuoi } : null;
  return moi.map((r) => {
    const stepNo = steps.indexOf(r.step) + 1 || null;
    const quayLai = luot !== null && stepNo !== null && luot.stepNo !== null && stepNo <= luot.stepNo;
    const nghiLau = Boolean(luot?.endedAt && r.startedAt) && r.startedAt - luot.endedAt > NGHI_TOI_DA_MS;
    if (luot === null || quayLai || nghiLau) {
      const goc = r.startedAt ? r.startedAt.toISOString() : `log:${r.offset}`;
      let runKey = goc;
      for (let n = 2; khoaDaDung.has(runKey); n += 1) runKey = `${goc}#${n}`;
      khoaDaDung.add(runKey);
      luot = { runKey, stepNo: null, endedAt: null };
    }
    luot.stepNo = stepNo ?? luot.stepNo;
    luot.endedAt = r.endedAt;
    return { ...r, runKey: luot.runKey, stepNo, stepsExpected: steps.length };
  });
}
