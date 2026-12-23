// thu-duoi-nhuong-luot.test.mjs — HT46 (thu-duoi-nhuong-luot-khong-dung-may-that) AC-2, AC-3.
// Nhánh «nhường lượt quét đủ» của scripts/thu-duoi-s06.sh với pgrep THẬT trên một tiến trình THẬT do chính ca dựng:
// dòng lệnh `bash <thư mục tạm riêng>/scripts/chotot-daily.sh` (sleep). Wrapper chép vào một cây tạm, HOME và
// THU_DUOI_S06_GOC tạm, `node` là shim đếm lời gọi (thoát 3 = cổng vòng đời từ chối, wrapper dừng ở đó nếu đi quá bước 2).
// Có lượt nạp ngày thật chạy song song thì wrapper vẫn nhường — kết quả không phụ thuộc máy.
// THU_DUOI_NHUONG_WRAPPER: đường bản wrapper khác để chạy thay (probe đột biến của hồ sơ); vắng → bản trong cây.
// Không DB, không mạng; không ghi gì ra ngoài thư mục tạm của ca.
import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync, rmSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";

const WORKTREE = new URL("../../", import.meta.url).pathname.replace(/\/$/, "");
const WRAPPER = process.env.THU_DUOI_NHUONG_WRAPPER || join(WORKTREE, "scripts", "thu-duoi-s06.sh");

test("tiến trình thật khớp scripts/chotot-daily.sh + pgrep thật → nhường lượt, thoát 0, 0 lời gọi node", { timeout: 60_000 }, async () => {
  const T = mkdtempSync(join(tmpdir(), "ht46-nhuong-"));
  let gia = null;
  try {
    // tiến trình giả: đường chứa thư mục tạm riêng của ca → không lẫn với lượt nạp ngày thật của máy
    mkdirSync(join(T, "quet-du", "scripts"), { recursive: true });
    const tepGia = join(T, "quet-du", "scripts", "chotot-daily.sh");
    writeFileSync(tepGia, "sleep 120\n");
    gia = spawn("bash", [tepGia], { stdio: "ignore" });
    await new Promise((r) => setTimeout(r, 300));
    const thay = spawnSync("pgrep", ["-f", tepGia], { encoding: "utf8" });
    assert.ok(thay.stdout.split("\n").includes(String(gia.pid)), `PGREP KHONG THAY tiến trình giả ${gia.pid}`);

    // cây tạm: wrapper + shim node đếm lời gọi
    const root = join(T, "root");
    mkdirSync(join(root, "scripts"), { recursive: true });
    mkdirSync(join(root, "pipeline"), { recursive: true });
    copyFileSync(WRAPPER, join(root, "scripts", "thu-duoi-s06.sh"));
    // ZC36 (claudedp-2312-4): wrapper nạp scripts/lib/job-step.sh (dòng ghim giờ từng bước) → chép bản thật
    mkdirSync(join(root, "scripts", "lib"), { recursive: true });
    copyFileSync(join(WORKTREE, "scripts", "lib", "job-step.sh"), join(root, "scripts", "lib", "job-step.sh"));
    const bin = join(T, "bin"); mkdirSync(bin);
    const log = join(T, "node-calls.log");
    writeFileSync(join(bin, "node"), `#!/bin/sh\necho "$*" >> "${log}"\nexit 3\n`, { mode: 0o755 });
    // pgrep vẫn là pgrep THẬT; lớp bọc chỉ ghi lại khoá của wrapper đang ở đâu đúng lúc nó hỏi (khi đó wrapper đang giữ khoá)
    const nhatKhoa = join(T, "khoa-luc-hoi.log");
    const goc = join(T, "goc");
    writeFileSync(join(bin, "pgrep"), `#!/bin/sh\nif [ -f "${goc}.lock/pid" ]; then echo "goc-tam $(cat "${goc}.lock/pid")" >> "${nhatKhoa}"; else echo "khong-o-goc-tam" >> "${nhatKhoa}"; fi\nexec /usr/bin/pgrep "$@"\n`, { mode: 0o755 });
    const home = join(T, "home"); mkdirSync(home);
    const r = spawnSync("bash", [join(root, "scripts", "thu-duoi-s06.sh")], {
      encoding: "utf8", timeout: 30_000,
      env: { PATH: `${bin}:/usr/bin:/bin`, HOME: home, THU_DUOI_S06_GOC: goc, DATABASE_URL: "postgres://127.0.0.1:1/khong-co" },
    });
    const goiNode = existsSync(log) ? readFileSync(log, "utf8").split("\n").filter(Boolean) : [];
    console.log(`so loi goi node: ${goiNode.length}`);
    assert.match(r.stdout, /nhường lượt — script nạp ngày đang chạy/, `THIEU DONG NHUONG LUOT — stdout=${r.stdout.slice(0, 300)}`);
    assert.equal(r.status, 0, `nhường lượt phải thoát 0 — stderr=${r.stderr.slice(0, 300)}`);
    assert.deepEqual(goiNode, [], "CO LOI GOI NODE: nhường lượt phải đứng trước mọi lời gọi node");
    // khoá của CHÍNH wrapper đang test: lúc nó hỏi pgrep thì khoá phải nằm ở gốc tạm (THU_DUOI_S06_GOC), xong thì nhả
    const luc = existsSync(nhatKhoa) ? readFileSync(nhatKhoa, "utf8").trim().split("\n") : [];
    assert.ok(luc.length >= 1 && luc.every((l) => /^goc-tam \d+$/.test(l)), `KHOA KHONG O GOC TAM khi wrapper hỏi pgrep: ${JSON.stringify(luc)}`);
    assert.equal(existsSync(`${goc}.lock`), false, "KHOA KHONG NHA: wrapper thoát mà khoá ở gốc tạm còn");
    console.log(`khoa chi o goc tam (giữ lúc hỏi pgrep: ${luc[0]} · đã nhả khi thoát)`);
  } finally {
    if (gia) gia.kill("SIGKILL");
    rmSync(T, { recursive: true, force: true });
  }
});
