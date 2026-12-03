// chia-manh.mjs — E6 (CG22) đo bằng nhiều tiến trình: chia danh sách căn, chạy tiến trình con, cộng số. Tách khỏi DB để test thuần
// (chia-manh.test.mjs). Luật: mỗi căn (theo vị trí trong danh sách) ở đúng một phần, mỗi căn đủ hai chế độ; thiếu, thừa, trùng → ném.
import { spawn } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const CHE_DO = ["tieuChi", "phuong"];
export const SO_TIEN_TRINH = 4;

/** Chia xen kẽ theo vị trí: phần i giữ các vị trí i, i+K, i+2K… — căn nặng đầu danh sách trải đều. @returns {number[][]} */
export function chiaViTri(n, K) {
  if (!Number.isInteger(K) || K < 1 || K > 8) throw new Error(`số tiến trình phải từ 1 tới 8, có ${K}`);
  const phan = Array.from({ length: K }, () => []);
  for (let i = 0; i < n; i++) phan[i % K].push(i);
  return phan;
}

/**
 * Cộng kết quả các phần thành một danh sách theo vị trí. Ném khi sót, trùng, lạ, sai mã căn hay thiếu chế độ.
 * @param {{ id: string }[]} dong danh sách gốc
 * @param {{ idx: number, id: string, kq: { cheDo: string }[] }[][]} cacPhan
 */
export function gopPhan(dong, cacPhan) {
  const theo = new Map();
  const loi = [];
  for (const [i, phan] of cacPhan.entries()) {
    for (const r of phan) {
      if (!Number.isInteger(r.idx) || r.idx < 0 || r.idx >= dong.length) loi.push(`phần ${i}: vị trí lạ ${r.idx}`);
      else if (theo.has(r.idx)) loi.push(`trùng vị trí ${r.idx}`);
      else if (r.id !== dong[r.idx].id) loi.push(`vị trí ${r.idx}: sai mã căn`);
      else if (r.kq.length !== CHE_DO.length || r.kq.some((k, j) => k.cheDo !== CHE_DO[j])) loi.push(`vị trí ${r.idx}: thiếu chế độ`);
      else theo.set(r.idx, r);
    }
  }
  const sot = dong.length - theo.size;
  if (loi.length || sot) {
    throw new Error(`cộng số không khớp: danh sách ${dong.length} căn, cộng được ${theo.size}${sot ? `, sót ${sot}` : ""}${loi.length ? ` — ${loi.slice(0, 5).join("; ")}` : ""}`);
  }
  return dong.map((_, i) => theo.get(i));
}

/** Bảng số của một pha từ kết quả từng căn — cùng các ô với bản một tiến trình. */
export function bangSo(ketQua) {
  const lech = { truoc: { tieuChi: 0, phuong: 0 }, sau: { tieuChi: 0, phuong: 0 } };
  const viDu = [];
  const doiTap = [];
  let tren20 = 0;
  for (const r of ketQua) {
    for (const k of r.kq) {
      const ten = k.cheDo === "phuong" ? "chỉ phường" : "cùng tiêu chí";
      if (k.so > 20) tren20++;
      if (k.truoc === "lech") lech.truoc[k.cheDo]++;
      if (k.sau === "lech") { lech.sau[k.cheDo]++; if (viDu.length < 10) viDu.push(`${r.id} ${ten}: ${k.chi}`); }
      if (k.sau === "doi-tap" || k.sau === "roi-tap") doiTap.push(`${r.id} ${ten}: ${k.sau} (${k.chi})`);
    }
  }
  return { lech, viDu, doiTap, tren20 };
}

/**
 * Lý do một pha hỏng (rỗng = đạt). Danh sách đi trang phải trọn: không căn trùng, đủ đúng số căn trang ghi, mọi trang ghi cùng một số;
 * mốc giờ đã cố định nên căn nào đổi hay rời tập giữa lượt cũng là hỏng (S4 vòng 4: trước đây chỉ in ra rồi vẫn báo đạt).
 */
export function lyDoHong({ ma, tongTrang, bang, lechDem, phaiCo, coSuy }) {
  const ly = [];
  const { lech, doiTap } = bang;
  if (new Set(ma).size !== ma.length) ly.push(`danh sách có ${ma.length - new Set(ma).size} căn trùng`);
  if (new Set(tongTrang).size !== 1 || tongTrang[0] !== ma.length) ly.push(`đi trang được ${ma.length} căn, các trang ghi ${[...new Set(tongTrang)].join(", ")}`);
  if (doiTap.length) ly.push(`tập căn đổi giữa chừng: ${doiTap.length} căn × chế độ`);
  if (lech.sau.tieuChi + lech.sau.phuong > 0) ly.push(`căn lệch sau hàng ${lech.sau.tieuChi}/${lech.sau.phuong}`);
  if (lechDem > 0) ly.push(`đếm độc lập lệch ${lechDem} mã`);
  if (phaiCo && (coSuy === 0 || lech.truoc.tieuChi + lech.truoc.phuong === 0)) {
    ly.push(`đo mù: ${coSuy} căn suy ra, ${lech.truoc.tieuChi + lech.truoc.phuong} căn lệch trước hàng (cần > 0)`);
  }
  return ly;
}

/** Căn có kết quả khác nhau giữa hai lượt đo trên cùng danh sách (số trên dòng, kết quả trước, kết quả sau, từng chế độ). */
export function khacNhau(a, b) {
  const dau = (r) => r.kq.map((k) => `${k.cheDo}:${k.so}:${k.truoc}:${k.sau}`).join("|");
  return a.filter((r, i) => r.id !== b[i].id || dau(r) !== dau(b[i])).map((r) => r.id);
}

/**
 * Chạy K tiến trình con, mỗi tiến trình đo một phần, rồi cộng. Tiến trình con hỏng hay không ghi kết quả → ném, gọi tên phần.
 * @param {(tep: string) => [string, string[]]} lenh lệnh của tiến trình con; `tep` là JSON { dong: [{ idx, … }], ra } nó đọc
 */
export async function chayManh(dong, K, thuMuc, lenh, themDau = {}) {
  const phan = chiaViTri(dong.length, K).filter((p) => p.length);
  const con = [];
  const don = () => { for (const p of con) p.kill("SIGKILL"); };
  process.on("exit", don);
  try {
    const cacPhan = await Promise.all(phan.map((vt, i) => new Promise((ok, hong) => {
      const ra = join(thuMuc, `ra-${i}.json`);
      const vao = join(thuMuc, `vao-${i}.json`);
      writeFileSync(ra, "");
      writeFileSync(vao, JSON.stringify({ ...themDau, ra, dong: vt.map((idx) => ({ ...dong[idx], idx })) }));
      const [cmd, args] = lenh(vao);
      const p = spawn(cmd, args, { stdio: ["ignore", "inherit", "inherit"] });
      con.push(p);
      p.on("error", hong);
      p.on("exit", (ma, tinHieu) => {
        if (ma !== 0) return hong(new Error(`tiến trình ${i + 1}/${phan.length} hỏng (mã ${ma ?? tinHieu})`));
        try { ok(JSON.parse(readFileSync(ra, "utf8"))); } catch (e) { hong(new Error(`tiến trình ${i + 1}/${phan.length} không ghi kết quả: ${e.message}`)); }
      });
    })));
    return { cacPhan, ketQua: gopPhan(dong, cacPhan), soCan: cacPhan.map((p) => p.length) };
  } finally {
    process.off("exit", don);
    don();
  }
}

/** Gọi trong tiến trình con: cha chết (bị ngắt giữa chừng) thì tự thoát, không để lại tiến trình mồ côi đọc DB. */
export function theoCha() {
  const cha = process.ppid;
  setInterval(() => { if (process.ppid !== cha) process.exit(4); }, 1000).unref();
}
