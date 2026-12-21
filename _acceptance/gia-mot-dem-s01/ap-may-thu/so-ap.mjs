// so-ap.mjs — HT76: đọc số chạy thử ở mục 2 của ap.md (ADR, RevPAR sau áp của ba thị trường) để thước so từng đồng.
import { readFileSync } from "node:fs";

/** Cột của bảng mục 2 theo thứ tự trong ap.md. */
export const THI_TRUONG = ["vn-hanoi", "vn-hcmc", "vn-hai-phong"];

/**
 * @param {string} tep đường tới ap.md
 * @returns {{ adr: Record<string, number>, revpar: Record<string, number> }}
 */
export function soChayThu(tep) {
  const kq = { adr: {}, revpar: {} };
  for (const dong of readFileSync(tep, "utf8").split("\n")) {
    const m = dong.match(/^\|\s*(ADR|RevPAR) trước → sau\s*\|(.*)\|\s*$/);
    if (!m) continue;
    const o = m[2].split("|").map((x) => x.trim());
    if (o.length !== THI_TRUONG.length) throw new Error(`ap.md mục 2: dòng ${m[1]} có ${o.length} ô, cần ${THI_TRUONG.length}`);
    o.forEach((x, i) => {
      const sau = x.split("→")[1];
      if (!sau) throw new Error(`ap.md mục 2: ô «${x}» thiếu «→ sau»`);
      kq[m[1].toLowerCase()][THI_TRUONG[i]] = Number(sau.replace(/[^\d]/g, ""));
    });
  }
  for (const k of ["adr", "revpar"]) {
    if (Object.keys(kq[k]).length !== THI_TRUONG.length) throw new Error(`ap.md mục 2: không đọc được dòng ${k}`);
  }
  return kq;
}
