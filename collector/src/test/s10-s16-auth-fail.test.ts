/**
 * Test s10-s16-auth-fail (E3, AC-3 — dong-chuan-auth-fail VHZ4): S10, S16 in
 * ĐÚNG MỘT dòng `AUTH FAIL [S10|S16] <ISO>` ra stderr khi bộ thu trong thoát 4
 * (mất phiên — collect ném lỗi cờ MAT_PHIEN=true); các mã khác (5/6/1/0)
 * KHÔNG in. Ma trận 9 ô viết trước (claudedp-0812-3 Task 3).
 */
import { strict as assert } from "node:assert";
import { test } from "node:test";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const S10 = new URL("../collectors/s10-bang-hang.js", import.meta.url);
const S16 = new URL("../collectors/s16-thuoc-tinh.js", import.meta.url);

type BoGhi = { dong: string[]; bat(): void; tra(): void };
const batStderr = (): BoGhi => {
  const bo: BoGhi = { dong: [], bat: () => {}, tra: () => {} };
  bo.bat = () => {
    (process.stderr as any).write = (s: string | Uint8Array) => { bo.dong.push(String(s)); return true; };
  };
  bo.tra = () => {
    delete (process.stderr as any).write;
  };
  return bo;
};
const demDong = (b: BoGhi, ma: string): number => b.dong.filter((d) => d.includes(`AUTH FAIL [${ma}]`)).length;

const CTX = (thu: string) => ({
  city: { id: "vn", name: "VN", country: "vn", center: [0, 0] },
  checkpoint: { get: () => undefined, set: () => {}, save: async () => {} },
  rateLimit: { take: async () => {} },
  log: () => {},
  paths: { snapshotRoot: thu, stateDir: thu },
});

/** Bộ chạy trình duyệt giả: ghi JSONL tối thiểu rồi thoát mã chỉ định. */
async function boChayGia(thu: string, ma: number, kind: "s10" | "s16"): Promise<string> {
  const gia = join(thu, `ego-gia-${kind}-${ma}.sh`);
  const bien = kind === "s10" ? "S10_OUT_JSONL" : "S16_OUT_JSONL";
  const dongTruoc = kind === "s10"
    ? `printf '%s\\n' '{"project_tree":0}' >> "$${bien}"\n`
    : `printf '%s\\n' '{"hangDoi":0}' >> "$${bien}"\nprintf '%s\\n' '{"hetViec":true}' >> "$${bien}"\n`;
  await writeFile(gia, `#!/bin/sh\n${dongTruoc}exit ${ma}\n`, { mode: 0o755 });
  return gia;
}

for (const kind of ["s10", "s16"] as const) {
  const MA = kind === "s10" ? "S10" : "S16";
  const GOC = kind === "s10" ? S10 : S16;
  const ENV_CMD = kind === "s10" ? "S10_EGO_CMD" : "S16_EGO_CMD";
  const ENV_BASE = kind === "s10" ? "S10_BANG_HANG_BASE" : "S16_BASE";
  const ENV_KHAC = kind === "s10" ? [] : ["S16_COOKIE_NAME", "S16_THU_MUC"];
  const cacMa: number[] = kind === "s10" ? [4, 5, 6, 1, 0] : [4, 5, 1, 0];
  for (const ma of cacMa) {
    test(`E3 ${MA} bộ thu trong thoát ${ma} → ${ma === 4 ? "1 dòng AUTH FAIL + MAT_PHIEN" : "0 dòng"}`, async () => {
      const thu = await mkdtemp(join(tmpdir(), `s10s16-${MA}-${ma}-`));
      process.env[ENV_CMD] = await boChayGia(thu, ma, kind);
      process.env[ENV_BASE] = "https://base-fake";
      for (const e of ENV_KHAC) process.env[e] = e === "S16_THU_MUC" ? thu : "gia";
      process.env.CONDUCT_WINDOW = "off";
      const bo = await import(GOC.href);
      const ten = kind === "s10" ? "s10BangHang" : "s16ThuocTinh";
      const boThu = (bo as Record<string, { collect: (c: unknown) => Promise<unknown> }>)[ten];
      const b = batStderr(); b.bat();
      try {
        const loi = await (boThu.collect(CTX(thu)) as Promise<unknown>).catch((e: any) => e); // thành công → kết quả; ném → Error
        const soDong = demDong(b, MA);
        if (ma === 4) {
          assert.equal(soDong, 1, `${MA} thoát 4 phải in đúng 1 dòng AUTH FAIL — gọi ghiAuthFail ở nhánh ma===5 thì ô này đúng nhưng ô 5 ĐỎ`);
          assert.equal((loi as any)?.MAT_PHIEN === true || /MAT-PHIEN|mat-phien/i.test(String((loi as any)?.message)), true, "thoát 4 phải ném lỗi MAT_PHIEN");
        } else {
          assert.equal(soDong, 0, `${MA} thoát ${ma} KHÔNG được in AUTH FAIL (thực tế ${soDong})`);
          if (ma === 5) assert.match(String((loi as any)?.message), /CHAN-/, "thoát 5 ném CHAN-");
          if (ma === 6 && kind === "s10") assert.match(String((loi as any)?.message), /CAPTCHA/, "thoát 6 ném CAPTCHA");
          if (ma === 1 && kind === "s16") assert.match(String((loi as any)?.message), /LOI:/, "thoát 1 S16 ném LOI:");
          if (ma === 1 && kind === "s10") {
            assert.ok(loi !== null, "thoát 1 S10 TRẢ kết quả (không ném) như trước");
            assert.ok(String((loi as any)?.coverage?.notes.join(" ")).includes("lỗi bộ thu trong"), "coverage notes ghi lỗi bộ thu trong");
          }
          if (ma === 0) assert.ok(!(loi instanceof Error), "thoát 0 không ném");
        }
      } finally {
        b.tra();
        await rm(thu, { recursive: true, force: true });
        delete process.env[ENV_CMD];
        delete process.env[ENV_BASE];
        for (const e of ENV_KHAC) delete process.env[e];
      }
    });
  }
}
