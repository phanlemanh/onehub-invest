#!/usr/bin/env node
// dot-bien-chon-nap.mjs — E6 (AC-5) của HT99: phép 4 (chọn-nạp) và phép 6 (bỏ-qua-hỏng) phải đỏ ở đúng dòng kiểm khi script thu bị phá.
// Mỗi ca một bản chép của kho và một DB riêng trong cụm dùng một lần. Đối chứng: script hôm nay xanh cùng lượt.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { moCum } from "./lib/db-luot.mjs";
import { chay, cuoi, khoTam, ROOT, songSong } from "./lib/kho-tam.mjs";

const P4 = "_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/chon-nap.mjs", P6 = "_acceptance/s06-thu-duoi-snapshot-hong-khong-chan/probes/bo-qua-hong.mjs";
const WR = "scripts/thu-duoi-s06.sh", nay = readFileSync(join(ROOT, WR), "utf8");
const pha = (tim, thay) => { if (nay.split(tim).length !== 2) throw new Error(`KHONG TIM THAY CHO PHA: ${tim.slice(0, 60)}`); return nay.replace(tim, () => thay); };
const cum = await moCum(), kho = khoTam("ht99-dot-bien-");
let hong = 0;
try {
  const boGoi = pha('if ! node "$ROOT/pipeline/transform-chotot.mjs" --phan-moi; then', "if false; then");
  const CA = [
    ["đối chứng phép 4: script hôm nay", P4, nay, null],
    ["đối chứng phép 6: script hôm nay", P6, nay, null],
    ["(a) chọn theo bảng tin thay vì sổ nạp", P4, pha("SELECT snapshot_id FROM airbnb_snapshots WHERE", "SELECT DISTINCT snapshot_id FROM stg_chotot_ads WHERE"),
      "NAP LAI: snapshot đã nạp bị nạp lại sau khi lượt quét đủ đè"],
    ["(b) chọn bản cũ nhất", P4, pha("__chotot-ads__`)).sort().reverse(); }", "__chotot-ads__`)).sort(); }"), "CHON-NAP DO vong 1"],
    ["(c) script trước ZC26", P6, execFileSync("git", ["-C", ROOT, "show", `d564f8e24:${WR}`], { encoding: "utf8" }), "CHAN HANG DOI"],
    ["(d) phép 4: bỏ lời gọi bước chuyển đổi", P4, boGoi, "CHUYEN DOI SAI", true],
    ["(d) phép 6: bỏ lời gọi bước chuyển đổi", P6, boGoi, "CHUYEN DOI SAI", true],
  ];
  const viec = [];
  for (const [i, [ten, phep, wr, muon, duyNhat]] of CA.entries()) {
    const d = join(kho.goc, `ca-${i}`), url = await cum.taoDb();
    kho.git("worktree", "add", "--quiet", "--detach", d, "HEAD");
    if (!existsSync(join(d, "pipeline/node_modules"))) symlinkSync(join(ROOT, "pipeline/node_modules"), join(d, "pipeline/node_modules"));
    writeFileSync(join(d, WR), wr);
    viec.push(async () => ({ ten, muon, duyNhat, ...(await chay("node", [phep], { cwd: d, env: { DATABASE_URL: url, S06_DUOI_DO: "" } })) }));
  }
  for (const r of await songSong(viec, 4)) {
    const dongDo = r.muon ? r.out.split("\n").find((l) => l.startsWith(r.muon)) : null;
    const dung = r.muon === null ? r.ma === 0 && / OK\s*$/.test(r.out) : r.ma === 1 && !!dongDo && (!r.duyNhat || / DO \(1 ca\)/.test(r.out));
    if (!dung) hong++;
    console.log(`${dung ? "đạt" : "HỎNG"} ${r.ten} · thoát ${r.ma}${r.muon ? ` · ${dongDo ? `đỏ ở «${dongDo.slice(0, 140)}»` : `THIẾU «${r.muon}»`}` : ""}`);
    if (!dung) console.log(cuoi(r.out, 1500));
  }
} catch (e) { hong++; console.log(`PROBE HONG: ${e.message}`); }
finally { await cum.dong(); kho.xoa(); }
console.log(hong ? `DOT BIEN CHON NAP HONG (${hong})` : "DOT BIEN CHON NAP OK");
process.exit(hong ? 1 : 0);
