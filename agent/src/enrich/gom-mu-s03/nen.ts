// nen.ts — GT4 kiem-dinh-gop-trung AC-1: thước nền đọc 120 nhãn audit 09–10/11 ở KHO RIÊNG (research-local/ của checkout
// chính máy thu, gitignored). Mạnh 02/12: kho chỉ giữ băm sha256 và số đếm (agent/tests/fixtures/gt4-nhan-nen-bam.json).
// Mã: 0 khớp · 1 băm hay đếm lệch · 2 thiếu tệp riêng (BLOCKED có lý do, không phải đỏ).
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { demNhan, NHAN, type Nhan, tiLeNen } from "./thuan.js";

export type TepBam = { sha256: string; n: number; dem: Partial<Record<Nhan, number>> };
export type BamNen = { tep: { "nhan-gop-80.csv": TepBam; "nhan-tach-40.csv": TepBam } };
export const THU_MUC_RIENG = "research-local/s03-gom-tin-audit-20261109";
export const TEP_BAM = join(import.meta.dirname, "../../../tests/fixtures/gt4-nhan-nen-bam.json");

/** Thư mục nhãn riêng: GT4_NHAN_DIR, không thì gốc checkout chính (mục đầu của git worktree list) + THU_MUC_RIENG. */
export function thuMucNhanRieng(cwd: string, env: NodeJS.ProcessEnv = process.env): string {
  if (env.GT4_NHAN_DIR) return env.GT4_NHAN_DIR;
  const ra = execFileSync("git", ["-C", cwd, "worktree", "list", "--porcelain"], { encoding: "utf8" });
  const goc = /^worktree (.+)$/m.exec(ra)?.[1];
  if (!goc) throw new Error("không tìm được checkout chính");
  return join(goc, THU_MUC_RIENG);
}

/** Cột `nhan` của một tệp CSV nhãn (cột tra theo tên ở dòng đầu; cột lý do đứng sau nên dấu phẩy trong nó không làm lệch). */
export function docCsvNhan(noiDung: string): Nhan[] {
  const dong = noiDung.split(/\r?\n/).filter((d) => d.trim() !== "");
  const cot = dong[0].split(",").indexOf("nhan");
  if (cot < 0) throw new Error("tệp nhãn thiếu cột nhan");
  return dong.slice(1).map((d) => {
    const x = d.split(",")[cot] as Nhan;
    if (!(NHAN as readonly string[]).includes(x)) throw new Error(`nhãn lạ: ${x}`);
    return x;
  });
}

const pct = (x: number) => Math.round(x * 100);

export function kiemNen(dir: string, bam: BamNen): { ma: 0 | 1 | 2; dong: string[] } {
  const dong: string[] = [];
  const nhan: Partial<Record<keyof BamNen["tep"], Nhan[]>> = {};
  for (const [ten, k] of Object.entries(bam.tep) as [keyof BamNen["tep"], TepBam][]) {
    const p = join(dir, ten);
    if (!existsSync(p)) return { ma: 2, dong: [`BLOCKED thiếu nhãn riêng ${p}`] };
    const buf = readFileSync(p);
    if (createHash("sha256").update(buf).digest("hex") !== k.sha256) return { ma: 1, dong: [`BAM LECH ${ten}`] };
    const ds = docCsvNhan(buf.toString("utf8"));
    const d = demNhan(ds);
    for (const x of NHAN) {
      if ((d[x] ?? 0) !== (k.dem[x] ?? 0)) dong.push(`DEM LECH ${ten}: ${x} ${d[x]} ≠ ${k.dem[x] ?? 0}`);
    }
    if (ds.length !== k.n) dong.push(`DEM LECH ${ten}: tổng ${ds.length} ≠ ${k.n}`);
    nhan[ten] = ds;
  }
  if (dong.length) return { ma: 1, dong };
  const r = tiLeNen(nhan["nhan-gop-80.csv"]!, nhan["nhan-tach-40.csv"]!);
  const o = (x: typeof r.gopNham) => `${x.k}/${x.n} ${pct(x.k / x.n)}% [${pct(x.thap)}–${pct(x.cao)}]`;
  return { ma: 0, dong: [`gop-nham ${o(r.gopNham)} · tach-nham ${o(r.tachNham)}`] };
}
