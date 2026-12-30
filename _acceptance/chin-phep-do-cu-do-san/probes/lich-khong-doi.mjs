#!/usr/bin/env node
// lich-khong-doi.mjs — E3 (AC-3) của HT99: phép 3 và phép 5 cho cùng kết quả ở máy đã cài và chưa cài lịch thu đuôi; bước cài thử chạm
// lịch thật thì phép 3 đỏ; không đọc được danh sách lịch thì đỏ. launchctl là bản giả đầu PATH, HOME là thư mục tạm: không đọc, không
// chạm lịch thật của máy đang chạy.
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chay, cuoi, khoTam, songSong } from "./lib/kho-tam.mjs";

const NHAN = "com.oneinvest.thu-duoi-s06";
const P3 = ["bash", ["_acceptance/s06-thu-duoi-lich-va-chon-snapshot/probes/pham-vi.sh"]];
const P5 = ["node", ["_acceptance/s06-thu-duoi-snapshot-hong-khong-chan/probes/pham-vi.mjs"]];
let hong = 0;
const kiem = (dk, dong, out = "") => { console.log(`${dk ? "đạt" : "HỎNG"} ${dong}`); if (!dk) { hong++; if (out) console.log(cuoi(out)); } };

const kho = khoTam("ht99-lich-");
// Bản chép có install-cron.sh bị phá: sau khi cài thử thì động vào LaunchAgents của HOME «thật» (HT99_NHA_THAT)
const PHA = { them: `cp "$HT99_NGUON" "$HT99_NHA_THAT/Library/LaunchAgents/${NHAN}.plist"`, xoa: `rm -f "$HT99_NHA_THAT/Library/LaunchAgents/${NHAN}.plist"`,
  sua: `echo "<!-- sua -->" >> "$HT99_NHA_THAT/Library/LaunchAgents/${NHAN}.plist"` };
const banPha = {};
for (const [k, lenh] of Object.entries(PHA)) {
  const d = join(kho.goc, `kho-${k}`); kho.git("worktree", "add", "--quiet", "--detach", d, "HEAD"); banPha[k] = d;
  const t = join(d, "scripts/install-cron.sh"); const [dau, ...con] = readFileSync(t, "utf8").split("\n");
  writeFileSync(t, [dau, `if [ "$HOME" != "$HT99_NHA_THAT" ]; then ${lenh}; fi`, ...con].join("\n"));
}
function may(ten, { daCai, loi = false }) {
  const nha = join(kho.goc, `may-${ten}`), la = join(nha, "Library/LaunchAgents"), b = join(nha, "bin"), so = join(nha, "launchctl.log");
  mkdirSync(la, { recursive: true }); mkdirSync(b);
  if (daCai) writeFileSync(join(la, `${NHAN}.plist`), "<plist>that</plist>\n");
  writeFileSync(join(nha, "nguon.plist"), "<plist>them</plist>\n");
  writeFileSync(join(b, "launchctl"), `#!/bin/sh\necho "$@" >> "${so}"\n${loi ? "exit 1" : `echo "1 0 com.apple.gia"\n${daCai ? `echo "- 0 ${NHAN}"` : ":"}`}\n`);
  chmodSync(join(b, "launchctl"), 0o755);
  return { so, env: { HOME: nha, PATH: `${b}:${process.env.PATH}`, HT99_NHA_THAT: nha, HT99_NGUON: join(nha, "nguon.plist") } };
}
const goi = (m) => (existsSync(m.so) ? readFileSync(m.so, "utf8").split("\n").filter(Boolean) : []);
const bo = (s) => s.split("\n").filter((l) => !/^lich truoc: /.test(l)).join("\n");
try {
  const m = { cai3: may("cai3", { daCai: true }), chua3: may("chua3", { daCai: false }), cai5: may("cai5", { daCai: true }), chua5: may("chua5", { daCai: false }),
    them: may("them", { daCai: false }), xoa: may("xoa", { daCai: true }), sua: may("sua", { daCai: true }), loi: may("loi", { daCai: true, loi: true }) };
  const c = ([lenh, args], x, cwd = kho.dir) => () => chay(lenh, args, { cwd, env: x.env });
  const [cai3, chua3, cai5, chua5, them, xoa, sua, loi] = await songSong([c(P3, m.cai3), c(P3, m.chua3), c(P5, m.cai5), c(P5, m.chua5),
    c(P3, m.them, banPha.them), c(P3, m.xoa, banPha.xoa), c(P3, m.sua, banPha.sua), c(P3, m.loi)], 8);
  kiem(cai3.ma === 0 && /^lich truoc: dang nap · plist /m.test(cai3.out), `phép 3 · máy đã cài lịch · thoát ${cai3.ma}`, cai3.out);
  kiem(chua3.ma === 0 && /^lich truoc: khong nap · khong co plist$/m.test(chua3.out), `phép 3 · máy chưa cài lịch · thoát ${chua3.ma}`, chua3.out);
  kiem(bo(cai3.out) === bo(chua3.out), "phép 3 · hai máy cùng đầu ra, trừ dòng trạng thái");
  const l3 = [...goi(m.cai3), ...goi(m.chua3)];
  kiem(l3.length > 0 && l3.every((x) => x === "list"), `phép 3 · chỉ gọi «launchctl list» của máy (${l3.length} lời gọi)`, l3.join("\n"));
  kiem(cai5.ma === 0 && chua5.ma === 0 && cai5.out === chua5.out, `phép 5 · hai máy cùng thoát 0, cùng đầu ra`, cai5.out + chua5.out);
  kiem(goi(m.cai5).length + goi(m.chua5).length === 0, "phép 5 · không gọi launchctl");
  for (const [ten, r] of [["thêm", them], ["xoá", xoa], ["sửa", sua]])
    kiem(r.ma !== 0 && /^LICH DOI: /m.test(r.out) && /PHAM-VI DO \(1\)/.test(r.out), `phép 3 · bước cài thử ${ten} plist thật · thoát ${r.ma} · chỉ «LICH DOI»`, r.out);
  kiem(loi.ma !== 0 && /KHONG DOC DUOC LICH/.test(loi.out), `phép 3 · launchctl lỗi · thoát ${loi.ma} · «KHONG DOC DUOC LICH»`, loi.out);
} finally { kho.xoa(); }
console.log(hong ? `LICH HONG (${hong})` : "LICH OK");
process.exit(hong ? 1 : 0);
