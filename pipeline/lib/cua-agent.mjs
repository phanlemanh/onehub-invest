// cua-agent.mjs — BT9 mot-cua-goi-model (ADR-0020 điều 1): bên gọi cửa agent cho mã đường ống. Đường ống không nhập mã của
// agent/ (bảng luật scripts/ranh-gioi/luat.json) và không gọi nhà cung cấp model: nó chạy MỘT tiến trình
// agent/src/runtime/cua-dong.ts mỗi lượt và nói chuyện qua stdin/stdout, mỗi dòng một JSON. Model, đường gọi, trần tiền của
// lượt và sổ ai_calls nằm ở cửa (theo tên việc trong agent/config/model-agent.json). Tệp này không biết lĩnh vực.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

/** Tiến trình cửa mặc định: node --import tsx src/runtime/cua-dong.ts (cwd agent/), khoá đọc từ .env của gốc kho nếu có.
 * CUA_NODE đổi tệp chạy node (test). stderr đi thẳng ra stderr của người gọi (dòng `JOB WARN … chuyen-duong`). */
export function chayCuaMacDinh(root, doiSo) {
  const env = path.join(root, ".env");
  const args = [...(existsSync(env) ? [`--env-file=${env}`] : []), "--import", "tsx", "src/runtime/cua-dong.ts", ...doiSo];
  return spawn(process.env.CUA_NODE || "node", args, { cwd: path.join(root, "agent"), stdio: ["pipe", "pipe", "inherit"] });
}

/** Lỗi khi mở cửa (dòng san:false — tệp cấu hình sai, thiếu khoá) hay khi tiến trình cửa chết. `lop`: cau-hinh | chet. */
export class LoiMoCua extends Error {
  constructor(lop, chiTiet) { super(`cua-agent: ${lop} (${chiTiet ?? "-"})`); this.lop = lop; }
}

/** Đối số dòng lệnh của cửa. */
export function doiSoCua({ viec, tranUsd, maxTokens }) {
  if (typeof viec !== "string" || !viec || viec.startsWith("-")) throw new Error("cua-agent: thiếu tên việc");
  return [viec, ...(maxTokens !== undefined ? ["--max-tokens", String(maxTokens)] : []), ...(tranUsd !== undefined ? ["--tran-usd", String(tranUsd)] : [])];
}

/**
 * Mở cửa cho một việc, chờ dòng sẵn sàng. Trả `{ model, tranUsd, goi, dong }`:
 * - `goi({ system, input, max_tokens?, trace?, kieu_ra? })` → dòng trả của cửa nguyên vẹn: `{ ok: true, text, finish, model,
 *   duong, usage: { in, out }, loi_ra }` hay `{ ok: false, lop, loi }` (lop: het-tien | khoa | het-tran | het-tran-chung | tran-khong-doc-duoc | cau-hinh | han-muc |
 *   may-chu | het-gio | mang | khac | chet). Không ném khi lời gọi lỗi — người gọi quyết dừng hay đi tiếp theo `lop`.
 * - `dong()` đóng stdin, chờ tiến trình thoát, trả số USD cửa đã chi (null khi không có dòng kết).
 * @param {{ viec: string, root?: string, tranUsd?: number, maxTokens?: number, chay?: (root: string, doiSo: string[]) => import("node:child_process").ChildProcess }} o
 */
export async function moCuaAgent({ viec, root = ROOT, tranUsd, maxTokens, chay = chayCuaMacDinh }) {
  const tt = chay(root, doiSoCua({ viec, tranUsd, maxTokens }));
  const cho = new Map();
  let san = null, het = null, chet = null;
  let moOk, moNg, xongHet;
  const pSan = new Promise((ok, ng) => { moOk = ok; moNg = ng; });
  const pHet = new Promise((ok) => { xongHet = ok; });
  createInterface({ input: tt.stdout, crlfDelay: Infinity }).on("line", (dong) => {
    let d;
    try { d = JSON.parse(dong); } catch { return; }
    if (san === null && d && "san" in d) { san = d; return d.san ? moOk(d) : moNg(new LoiMoCua(d.lop ?? "cau-hinh", d.loi)); }
    if (d?.het) { het = d; return; }
    const w = cho.get(d?.id);
    if (w) { cho.delete(d.id); w(d); }
  });
  const ketThuc = (lyDo) => {
    if (!chet) chet = new LoiMoCua("chet", lyDo);
    if (san === null) moNg(chet);
    for (const w of cho.values()) w({ ok: false, lop: "chet", loi: chet.message });
    cho.clear();
    xongHet(het);
  };
  tt.on("close", (ma, tin) => ketThuc(`tiến trình cửa thoát ${ma ?? tin}`));
  tt.on("error", (e) => ketThuc(e.message));
  // Cửa chết ngay sau dòng trả của lời trước: lời kế ghi vào ống đã đóng (EPIPE) trước khi sự kiện close tới — không có
  // listener thì Node ném lỗi ngoài và tiến trình gọi sập, bỏ lối lớp chet.
  tt.stdin?.on("error", (e) => ketThuc(e.message));
  await pSan;
  let id = 0;
  const goi = (loi) => {
    if (chet) return Promise.resolve({ ok: false, lop: "chet", loi: chet.message });
    const ma = ++id;
    return new Promise((ok) => {
      cho.set(ma, ok);
      tt.stdin.write(JSON.stringify({ id: ma, ...loi }) + "\n");
    });
  };
  const dong = async () => {
    if (!chet) tt.stdin.end();
    const h = await pHet;
    return h?.da_chi ?? null;
  };
  return { model: san.model, tranUsd: san.tran_usd, goi, dong };
}
