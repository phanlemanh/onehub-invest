// toc-do.mjs — phần tính thuần của E4 (AC-3): kết luận từ số đo và đọc số lần chạy bước gom từ EXPLAIN. Không nối DB.

export const NGUONG = Object.freeze({ tiLeNhanh: 0.7, chenhMs: 2000, chenhTiLe: 0.2, loopsCu: 1000 });

export const trungVi = (ds) => {
  if (!ds.length) throw new Error("trungVi: mảng rỗng");
  return [...ds].sort((a, b) => a - b)[Math.floor(ds.length / 2)];
};

/**
 * Kết luận AC-3. Mảng thời gian (ms) xếp theo vòng; du160[i] và nen160[i] cùng vòng i.
 * loops138, loops160: số lần chạy Aggregate dưới gom ở hai câu gan_can_link, truc_link.
 * @returns {{ dat: boolean, dieuKien: [string, boolean, string][] }}
 */
export function ketLuan({ du138, du160, nen160, loops138, loops160 }) {
  if (du160.length !== nen160.length) throw new Error("ketLuan: du160 và nen160 phải cùng số vòng");
  const [t138, t160, n160] = [trungVi(du138), trungVi(du160), trungVi(nen160)];
  const chenh = trungVi(du160.map((x, i) => x - nen160[i]));
  const ms = (x) => `${Math.round(x)} ms`;
  const dieuKien = [
    [`600 đủ với 160 ≤ ${NGUONG.tiLeNhanh * 100}% với 138`, t160 <= NGUONG.tiLeNhanh * t138,
      `${ms(t160)} và ${ms(t138)}, tỉ lệ ${(t160 / t138).toFixed(3)}`],
    [`600 đủ − 600 nền (160) ≤ ${NGUONG.chenhMs} ms`, chenh <= NGUONG.chenhMs, `chênh ${ms(chenh)}`],
    [`600 đủ − 600 nền (160) ≤ ${NGUONG.chenhTiLe * 100}% của 600 nền`, chenh <= NGUONG.chenhTiLe * n160,
      `chênh ${ms(chenh)}, nền ${ms(n160)}, tỉ lệ ${(chenh / n160).toFixed(3)}`],
    ["gom chạy một lần với 160 (loops=1 ở cả hai câu)", loops160.length === 2 && loops160.every((l) => l === 1), `loops ${loops160.join(", ")}`],
    [`gom chạy trên ${NGUONG.loopsCu} lần với 138 (ở cả hai câu)`, loops138.length === 2 && loops138.every((l) => l > NGUONG.loopsCu),
      `loops ${loops138.join(", ")}`],
  ];
  return { dat: dieuKien.every(([, ok]) => ok), dieuKien };
}

/**
 * Số lần chạy (Actual Loops) của nút Aggregate dưới CTE gom trong kết quả EXPLAIN (ANALYZE, FORMAT JSON).
 * Bản 160: gom là CTE riêng («Subplan Name»: «CTE gom»). Bản 138: gom bị gộp vào câu, thành Subquery Scan bí danh g (LEFT JOIN gom g).
 * Không thấy thì ném — không đoán.
 */
export function loopsGom(planJson) {
  const goc = Array.isArray(planJson) ? planJson[0]?.Plan : planJson?.Plan ?? planJson;
  const laGom = (n) => n["Subplan Name"] === "CTE gom" || (n["Node Type"] === "Subquery Scan" && n.Alias === "g");
  const timAgg = (n) => (n["Node Type"] === "Aggregate" ? n : (n.Plans ?? []).map(timAgg).find(Boolean));
  const tim = (n) => {
    if (laGom(n)) return timAgg(n);
    return (n.Plans ?? []).map(tim).find(Boolean);
  };
  const agg = goc && tim(goc);
  if (!agg) throw new Error("loopsGom: không thấy nút Aggregate dưới CTE gom trong kế hoạch");
  return agg["Actual Loops"];
}
