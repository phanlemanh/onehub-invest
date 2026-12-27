// check-db-autostart.sh live (HT7 `script-kiem-dung-tren-mac-mini` AC-1, AC-2, AC-3): chạy script thật với HOME, launchctl, docker, ps, plutil
// giả trong một thư mục tạm riêng của từng ca. Không DB, không Docker, không đọc LaunchAgent của máy; chạy được cả trên Linux (cần bash, jq).
// Mẫu launchctl chép khuôn `launchctl list sh.brew.colima` trên Mac mini. Lệnh giả từ chối và ghi lại mọi lời gọi ngoài các câu chỉ đọc đã khai.
// `plutil` và `ps` thật do chế độ live-selftest đo trên Mac mini.
// Chạy: node --test scripts/check-db-autostart.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCRIPT = path.join(ROOT, "scripts/check-db-autostart.sh");
const RANG = path.join(ROOT, "_acceptance/script-kiem-dung-tren-mac-mini/rang");
const PR528 = path.join(RANG, "check-db-autostart-pr528.sh");
const TRUOC_VONG = path.join(RANG, "check-db-autostart-truoc-vong.sh");
const MOI = "sh.brew.colima";
const CU = "homebrew.mxcl.colima";
const SONG_LAU = "02-08:17:52";

const plist = (nhan, runAtLoad) => `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
	<key>KeepAlive</key>
	<dict>
		<key>SuccessfulExit</key>
		<true/>
	</dict>
	<key>Label</key>
	<string>${nhan}</string>
	<key>RunAtLoad</key>
	<${runAtLoad}/>
</dict>
</plist>
`;

const launchctlList = (nhan, { pid, last = 0 }) => `{
	"StandardOutPath" = "/opt/homebrew/var/log/colima.log";
	"LimitLoadToSessionType" = "Aqua";
	"StandardErrorPath" = "/opt/homebrew/var/log/colima.log";
	"Label" = "${nhan}";
	"OnDemand" = true;
	"LastExitStatus" = ${last};
${pid ? `	"PID" = ${pid};\n` : ""}	"Program" = "/opt/homebrew/opt/colima/bin/colima";
	"ProgramArguments" = (
		"/opt/homebrew/opt/colima/bin/colima";
		"start";
		"-f";
	);
};
`;

// Mỗi lệnh giả chỉ trả lời đúng câu chỉ đọc mà script được phép hỏi; câu khác ghi vào tệp `la` và thoát 64.
const GIA = {
  launchctl: `if [ $# = 2 ] && [ "$1" = list ]; then
  [ -f "$HT7/launchctl/$2" ] && { cat "$HT7/launchctl/$2"; exit 0; }
  echo "Could not find service \\"$2\\" in domain for port" >&2; exit 113
fi`,
  docker: `if [ "$*" = "inspect one-invest-db" ]; then
  [ -f "$HT7/inspect.json" ] && { cat "$HT7/inspect.json"; exit 0; }
  echo "[]"; echo "Error: No such object: one-invest-db" >&2; exit 1
fi`,
  ps: `if [ $# = 4 ] && [ "$1 $2 $3" = "-o etime= -p" ]; then
  [ -f "$HT7/ps/$4" ] && { cat "$HT7/ps/$4"; exit 0; }
  exit 1
fi`,
  plutil: `if [ "$1 $2 $3 $4 $5" = "-extract RunAtLoad raw -o -" ] && [ $# = 6 ]; then
  [ -f "$6" ] || { echo "$6: file does not exist or is not readable or is not a regular file" >&2; exit 1; }
  tr -d '\\n\\t' < "$6" | sed -n 's/.*<key>RunAtLoad<.key><\\([a-z]*\\)\\/>.*/\\1/p'; exit 0
fi`,
};

/**
 * Chạy `live` trên một máy giả. `nhan`: { <nhãn>: { plist?, runAtLoad?, nap?, pid?, etime?, last? } } — mặc định có plist, RunAtLoad true,
 * đang nạp, không PID. `policy`, `status` là của container; `container: false` thì docker không thấy container.
 */
function chayLive({ nhan = {}, policy = "unless-stopped", status = "running", container = true, script = SCRIPT }) {
  const goc = mkdtempSync(path.join(tmpdir(), "ht7-"));
  try {
    const la = path.join(goc, "home/Library/LaunchAgents");
    for (const d of [la, path.join(goc, "bin"), path.join(goc, "launchctl"), path.join(goc, "ps")]) mkdirSync(d, { recursive: true });
    for (const [ten, than] of Object.entries(GIA))
      writeFileSync(path.join(goc, "bin", ten), `#!/bin/bash\n${than}\necho "${ten} $*" >> "$HT7/la"; exit 64\n`, { mode: 0o755 });
    if (container)
      writeFileSync(path.join(goc, "inspect.json"), JSON.stringify([{ State: { Status: status }, HostConfig: { RestartPolicy: { Name: policy } } }]));
    for (const [ten, n] of Object.entries(nhan)) {
      if (n.plist !== false) writeFileSync(path.join(la, `${ten}.plist`), plist(ten, n.runAtLoad ?? true));
      if (n.nap !== false) writeFileSync(path.join(goc, "launchctl", ten), launchctlList(ten, n));
      // `ps -o etime=` thật đệm khoảng trắng bên trái.
      if (n.pid && n.etime) writeFileSync(path.join(goc, "ps", String(n.pid)), `${n.etime.padStart(11)}\n`);
    }
    const r = spawnSync("bash", [script, "live"], {
      encoding: "utf8",
      env: { ...process.env, HOME: path.join(goc, "home"), HT7: goc, PATH: `${path.join(goc, "bin")}:${process.env.PATH}` },
    });
    const tepLa = path.join(goc, "la");
    assert.equal(existsSync(tepLa) ? readFileSync(tepLa, "utf8") : "", "", "script gọi lệnh ngoài danh sách chỉ đọc");
    const dong = r.stdout.split("\n");
    return { ma: r.status, ra: r.stdout + r.stderr, pass: dong.filter((d) => d.startsWith("PASS")), fail: dong.filter((d) => d.startsWith("FAIL")) };
  } finally {
    rmSync(goc, { recursive: true, force: true });
  }
}

const LANH = { pid: 501, etime: SONG_LAU };

function xanh(kq, nhan) {
  assert.equal(kq.ma, 0, kq.ra);
  assert.deepEqual(kq.fail, [], kq.ra);
  assert.match(kq.ra, /^check-db-autostart live: ĐẠT$/m);
  if (!nhan) return;
  const khac = nhan === MOI ? CU : MOI;
  assert.ok(kq.pass.includes(`PASS ${nhan} đang nạp trong launchctl`), kq.ra);
  assert.ok(!kq.ra.includes(khac), `nêu nhầm nhãn ${khac}:\n${kq.ra}`);
}

/** Đỏ: thoát 1 và đúng một dòng FAIL, chứa đủ các chuỗi viết trước. */
function motDongDo(kq, ...chuoi) {
  assert.equal(kq.ma, 1, kq.ra);
  assert.equal(kq.fail.length, 1, kq.ra);
  for (const c of chuoi) assert.ok(kq.fail[0].includes(c), `thiếu «${c}» trong: ${kq.fail[0]}`);
  assert.match(kq.ra, /^check-db-autostart live: KHÔNG ĐẠT$/m);
}

// ── AC-1: nhận đúng nhãn colima ─────────────────────────────────────────────

test("HT7-AC-1 chỉ có sh.brew.colima", () => xanh(chayLive({ nhan: { [MOI]: LANH } }), MOI));

test("HT7-AC-1 chỉ có homebrew.mxcl.colima", () => xanh(chayLive({ nhan: { [CU]: LANH } }), CU));

test("HT7-AC-1 hai tệp, chọn nhãn đang nạp", () => {
  xanh(chayLive({ nhan: { [MOI]: LANH, [CU]: { nap: false } } }), MOI);
  xanh(chayLive({ nhan: { [MOI]: { nap: false }, [CU]: LANH } }), CU);
});

test("HT7-AC-1 cả hai cùng nạp, chọn nhãn có PID", () => {
  xanh(chayLive({ nhan: { [MOI]: LANH, [CU]: { last: 256 } } }), MOI);
  xanh(chayLive({ nhan: { [MOI]: { last: 256 }, [CU]: LANH } }), CU);
});

test("HT7-AC-1 chiều đỏ: bản trước vòng (sha 69343d2d6) đỏ ở ca sh.brew.colima với «colima RunAtLoad=(vắng)»", () => {
  const kq = chayLive({ nhan: { [MOI]: LANH }, script: TRUOC_VONG });
  assert.equal(kq.ma, 1, kq.ra);
  assert.ok(kq.fail.includes("FAIL colima RunAtLoad=(vắng)"), kq.ra);
});

// ── AC-2: thiếu một mắt xích thì đỏ, đúng một dòng ──────────────────────────

test("HT7-AC-2 đối chứng: mẫu lành chưa gỡ gì thì xanh", () => xanh(chayLive({ nhan: { [MOI]: LANH } }), MOI));

test("HT7-AC-2 không có tệp plist của nhãn nào", () => {
  motDongDo(chayLive({}), "không có tệp plist", MOI, CU);
  // Tác vụ còn nạp mà tệp đã mất thì lần đăng nhập sau launchd không biết tới nó nữa: vẫn đỏ ở mắt xích plist.
  motDongDo(chayLive({ nhan: { [MOI]: { ...LANH, plist: false } } }), "không có tệp plist", MOI, CU);
});

test("HT7-AC-2 nhãn không nạp", () => {
  motDongDo(chayLive({ nhan: { [MOI]: { nap: false } } }), `FAIL ${MOI} không nạp trong launchctl`);
  motDongDo(chayLive({ nhan: { [MOI]: { nap: false }, [CU]: { nap: false } } }), "không nạp trong launchctl");
});

test("HT7-AC-2 RunAtLoad false", () => motDongDo(chayLive({ nhan: { [MOI]: { ...LANH, runAtLoad: false } } }), "FAIL colima RunAtLoad=false"));

test("HT7-AC-2 container policy no", () =>
  motDongDo(chayLive({ nhan: { [MOI]: LANH }, policy: "no" }), "FAIL one-invest-db policy=no (cần unless-stopped|always)"));

test("HT7-AC-2 container không chạy", () => motDongDo(chayLive({ nhan: { [MOI]: LANH }, status: "exited" }), "FAIL one-invest-db status=exited"));

// ── AC-3: launchd không giữ colima thì đỏ ───────────────────────────────────

const khongPid = (last) => chayLive({ nhan: { [MOI]: { last } } });

test("HT7-AC-3 không PID, LastExitStatus 256: thoát 1", () => motDongDo(khongPid(256), "launchd không giữ colima", MOI, "thoát 1"));

test("HT7-AC-3 không PID, LastExitStatus 15: tín hiệu 15", () => motDongDo(khongPid(15), "launchd không giữ colima", MOI, "tín hiệu 15"));

test("HT7-AC-3 không PID, LastExitStatus 0: thoát 0 hoặc chưa chạy", () =>
  motDongDo(khongPid(0), "launchd không giữ colima", MOI, "thoát 0 hoặc chưa chạy"));

test("HT7-AC-3 PID sống 59 giây: bảo chờ", () => {
  const kq = chayLive({ nhan: { [MOI]: { pid: 501, etime: "00:59" } } });
  motDongDo(kq, MOI, "59 giây", "chờ một phút rồi chạy lại");
});

test("HT7-AC-3 PID sống 60 giây, và PID sống lâu mà lần trước lỗi: xanh", () => {
  xanh(chayLive({ nhan: { [MOI]: { pid: 501, etime: "01:00" } } }), MOI);
  xanh(chayLive({ nhan: { [MOI]: { ...LANH, last: 256 } } }), MOI);
});

test("HT7-AC-3 etime đủ ba dạng của ps", () => {
  // 08, 09 bắt lỗi đọc số có 0 đứng đầu thành hệ tám.
  for (const [etime, giay] of [["12:34", 754], ["08:09", 489], ["01:02:03", 3723], ["09:00:08", 32408], ["01-00:00:00", 86400], ["08-09:08:09", 724089]]) {
    const kq = chayLive({ nhan: { [MOI]: { pid: 501, etime } } });
    xanh(kq, MOI);
    assert.ok(kq.pass.some((d) => d.includes(`đã sống ${giay} giây`)), `etime ${etime} phải ra ${giay} giây:\n${kq.ra}`);
  }
});

test("HT7-AC-3 chiều đỏ: bản PR 528 ra ĐẠT trên mẫu không PID, thoát 1", () => {
  const mau = { nhan: { [MOI]: { last: 256 } } };
  xanh(chayLive({ ...mau, script: PR528 }));
  assert.equal(chayLive(mau).ma, 1);
});

// ── Ngoài số ca của E1–E3 ───────────────────────────────────────────────────

test("HT7 thêm: không thấy container thì đúng một dòng FAIL", () => motDongDo(chayLive({ nhan: { [MOI]: LANH }, container: false }), "one-invest-db"));

test("HT7 thêm: PID vừa mất giữa hai lần đọc thì đỏ, bảo chạy lại", () =>
  motDongDo(chayLive({ nhan: { [MOI]: { pid: 501 } } }), MOI, "PID 501", "chờ một phút rồi chạy lại"));

test("HT7 thêm: hai tệp, nhãn đang nạp không có PID thì nói về nhãn ấy, không nói nhãn kia không nạp", () => {
  motDongDo(chayLive({ nhan: { [MOI]: { nap: false }, [CU]: { last: 256 } } }), "launchd không giữ colima", CU, "thoát 1");
  motDongDo(chayLive({ nhan: { [MOI]: { last: 256 }, [CU]: { nap: false } } }), "launchd không giữ colima", MOI, "thoát 1");
});
