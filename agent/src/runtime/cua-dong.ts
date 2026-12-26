// cua-dong.ts — BT9 mot-cua-goi-model: cửa một lời (cua.ts) mở cho tiến trình ngoài agent/ qua stdin/stdout, mỗi dòng một JSON.
// Đường ống (.mjs) không nhập mã của agent (bảng luật scripts/ranh-gioi/luat.json): nó chạy tiến trình này một lần mỗi lượt,
// cùng lối mau-soat-cuon-chieu chạy bộ đọc gộp.
//   node --import tsx src/runtime/cua-dong.ts <việc> [--tran-usd <USD>] [--max-tokens <n>]      (cwd agent/)
// Dòng đầu ra đầu tiên: {"san":true,"viec","model","tran_usd"} — hoặc {"san":false,"lop":"cau-hinh","loi"} rồi thoát 2.
// Mỗi dòng vào {"id","system","input","max_tokens"?,"trace"?,"kieu_ra"?} → đúng một dòng ra cùng id:
//   {"id","ok":true,"text","finish","model","duong","usage":{"in","out"},"loi_ra"}  ·  {"id","ok":false,"lop","loi"}.
// Lời xử lần lượt theo thứ tự vào. Hết stdin → {"het":true,"da_chi"} rồi thoát 0. Sổ ai_calls ghi vào DATABASE_URL (runAgent).
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { realpathSync } from "node:fs";
import { moCua, ganLop, type Cua, type KieuRa, type MoCuaTuyChon } from "./cua.js";

type Vao = { id?: unknown; system?: unknown; input?: unknown; max_tokens?: unknown; trace?: unknown; kieu_ra?: unknown };

/** Đọc cờ dòng lệnh: <việc> [--tran-usd n] [--max-tokens n]. Sai → ném Error. */
export function docCo(argv: string[]): { viec: string; tranUsd?: number; maxOutputTokens?: number } {
  const [viec, ...rest] = argv;
  if (!viec || viec.startsWith("--")) throw new Error("cua-dong: thiếu tên việc");
  const co: { viec: string; tranUsd?: number; maxOutputTokens?: number } = { viec };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i], v = Number(rest[i + 1]);
    if (a === "--tran-usd") {
      if (!Number.isFinite(v) || v < 0) throw new Error(`cua-dong: --tran-usd phải là số không âm, nhận ${JSON.stringify(rest[i + 1])}`);
      co.tranUsd = v; i++;
    } else if (a === "--max-tokens") {
      if (!Number.isInteger(v) || v <= 0) throw new Error(`cua-dong: --max-tokens phải là số nguyên dương, nhận ${JSON.stringify(rest[i + 1])}`);
      co.maxOutputTokens = v; i++;
    } else throw new Error(`cua-dong: cờ lạ ${JSON.stringify(a)}`);
  }
  return co;
}

const LOP_CUA_NHA = new Set(["cau-hinh", "het-tran", "het-tran-chung", "tran-khong-doc-duoc"]);
/** Thông điệp lỗi gửi về người gọi. Lỗi của chính cửa (`cau-hinh`, `het-tran`, hai lớp của trần chung: thiếu khoá, tệp cấu hình,
 * trần tiền) mang tên lớp + tối đa 200 ký tự đầu. Lỗi nhà cung cấp chỉ mang tên lớp + mã HTTP: thông điệp của chúng chép cả thân trả lời của nhà
 * cung cấp, không được ra khỏi cửa (cùng luật cột `loi` của ai_calls). */
export function thongDiep(e: Error & { lop?: string; status?: unknown; statusCode?: unknown }): string {
  if (LOP_CUA_NHA.has(e.lop ?? "")) return `${e.name}: ${String(e.message ?? "").slice(0, 200)}`;
  const ma = typeof e.status === "number" ? e.status : typeof e.statusCode === "number" ? e.statusCode : null;
  return ma === null ? e.name : `${e.name} ${ma}`;
}

/** Xử một dòng vào trên cửa đã mở → object dòng ra. */
export async function xuDong(cua: Cua, dong: string): Promise<Record<string, unknown>> {
  let v: Vao;
  try {
    v = JSON.parse(dong) as Vao;
  } catch {
    return { id: null, ok: false, lop: "khac", loi: "cua-dong: dòng vào không phải JSON" };
  }
  const id = v.id ?? null;
  if (typeof v.system !== "string" || typeof v.input !== "string") return { id, ok: false, lop: "khac", loi: "cua-dong: thiếu system hay input" };
  const kieu: KieuRa = v.kieu_ra === "json-object" ? "json-object" : "chu";
  try {
    const r = await cua.goi({
      system: v.system, input: v.input, kieuRa: kieu,
      maxOutputTokens: typeof v.max_tokens === "number" ? v.max_tokens : undefined,
      trace: typeof v.trace === "string" ? v.trace : undefined,
    });
    return { id, ok: true, text: r.text, finish: r.finishReason ?? null, model: r.model, duong: r.duong ?? null, usage: { in: r.usage.inputTokens, out: r.usage.outputTokens }, loi_ra: r.loiRa };
  } catch (e) {
    const g = ganLop(e);
    return { id, ok: false, lop: g.lop, loi: thongDiep(g) };
  }
}

export async function chayDong(argv: string[], o: MoCuaTuyChon = {}, vao: NodeJS.ReadableStream = process.stdin, ra: (s: string) => void = (s) => process.stdout.write(s + "\n")): Promise<number> {
  let cua: Cua;
  try {
    const co = docCo(argv);
    cua = moCua(co.viec, { ...o, tranUsd: co.tranUsd ?? o.tranUsd, maxOutputTokens: co.maxOutputTokens ?? o.maxOutputTokens });
  } catch (e) {
    const g = ganLop(e);
    ra(JSON.stringify({ san: false, lop: g.lop === "khac" ? "cau-hinh" : g.lop, loi: thongDiep(g) }));
    return 2;
  }
  ra(JSON.stringify({ san: true, viec: cua.viec, model: cua.model, tran_usd: cua.tranUsd }));
  const rl = createInterface({ input: vao, crlfDelay: Infinity });
  for await (const dong of rl) {
    if (!dong.trim()) continue;
    ra(JSON.stringify(await xuDong(cua, dong)));
  }
  ra(JSON.stringify({ het: true, da_chi: cua.daChi() }));
  return 0;
}

const laMain = process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url);
if (laMain) {
  chayDong(process.argv.slice(2)).then(
    (ma) => { process.exitCode = ma; },
    (e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; },
  );
}
