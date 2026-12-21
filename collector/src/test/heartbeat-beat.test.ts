// ZC7 (mở lại claudedp-1712-6) — ca beat «kiểm mà không có tin mới» từ script
// nhịp tim S03 (zalo-heartbeat.sh): mọi tài khoản nối → có beat lô rỗng tới
// collector; mất nối → không beat; collector tắt → beat hỏng im lặng, nhịp tim
// vẫn thoát như cũ. Đỏ-trước-xanh-sau của ca đã chụp khi thi công (script
// chưa có beat_lan_thu → đếm beat 0).
import { strict as assert } from "node:assert";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { chmodSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const thisDir = fileURLToPath(new URL(".", import.meta.url));
const script = join(thisDir, "..", "..", "scripts", "zalo-heartbeat.sh");

type Beat = { agent_id: string; group: string; messages: unknown[] };

interface Truong {
  root: string;
  home: string;
  state: string;
  alerts: string;
  linhMuc: string;
  stubDir: string;
}
const lapTruong = (hao: string): Truong => {
  const root = join(tmpdir(), `hb-${hao}-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const home = join(root, "home");
  mkdirSync(join(home, ".openclaw", "credentials"), { recursive: true });
  mkdirSync(join(home, ".openclaw", "logs"), { recursive: true });
  writeFileSync(join(home, ".openclaw", "credentials", "oneinvest-agent.key"), "k-heart");
  mkdirSync(join(root, "stub"), { recursive: true });
  return {
    root,
    home,
    state: join(root, "hb-down"),
    alerts: join(root, "watchdog-alerts.log"),
    linhMuc: join(root, "nhom-moc"),
    stubDir: join(root, "stub"),
  };
};

const stubTapTin = (truong: Truong, ten: string, noiDung: string) => {
  const tep = join(truong.stubDir, ten);
  writeFileSync(tep, noiDung);
  chmodSync(tep, 0o755);
  return tep;
};
const stubOpenclaw = (truong: Truong, trangThai: string) =>
  stubTapTin(truong, "openclaw", `#!/bin/bash\n[ "$1" = "channels" ] || exit 0\necho "Zalo Personal - A ${trangThai}"\n`);
const stubDrift = (truong: Truong) => stubTapTin(truong, "drift", "#!/bin/bash\nexit 0\n");

const logNhịp = (t: Truong) => readFileSync(join(t.home, ".openclaw", "logs", "oneinvest-zalo-pipe.log"), "utf8");

// spawn BẤT ĐỒNG BỘ — spawnSync chặn event loop làm server stub không kịp
// trả 202 (curl chờ hết max-time 8s, ca UP đỏ oan).
const chayNhịp = (t: Truong, cli: string, api?: string) =>
  new Promise<{ status: number | null; stderr: string }>((dau) => {
    const con = spawn("bash", [script], {
      env: {
        HOME: t.home,
        PATH: process.env.PATH ?? "/usr/bin:/bin:/usr/sbin:/sbin",
        ZALO_OPENCLAW_CLI: cli,
        ZALO_DRIFT_SH: stubDrift(t),
        ZALO_HEARTBEAT_STATE: t.state,
        ZALO_HEARTBEAT_ALERTS: t.alerts,
        ZALO_HEARTBEAT_LINH_MUC: t.linhMuc,
        ZALO_HEARTBEAT_ROOT: t.root,
        ...(api ? { ONEINVEST_API_URL: api } : {}),
      },
      stdio: ["ignore", "ignore", "pipe"],
    });
    let loi = "";
    con.stderr?.on("data", (c: Buffer) => { loi += c.toString(); });
    const canh = setTimeout(() => con.kill("SIGKILL"), 60_000);
    con.on("exit", (code) => {
      clearTimeout(canh);
      dau({ status: code, stderr: loi });
    });
  });

const serverDemBeat = async () => {
  const beats: Beat[] = [];
  const srv = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      beats.push(JSON.parse(Buffer.concat(chunks).toString()) as Beat);
      res.writeHead(202, { "content-type": "application/json" });
      res.end(JSON.stringify({ accepted: 0, duplicates: 0 }));
    });
  });
  await new Promise<void>((d) => srv.listen(0, "127.0.0.1", d));
  return { beats, url: `http://127.0.0.1:${(srv.address() as AddressInfo).port}`, srv };
};

test("ZC7 mở lại: beat UP đúng khuôn tới collector, thoát 0", async () => {
  const t = lapTruong("up-beat");
  const { beats, url, srv } = await serverDemBeat();
  try {
    const r = await chayNhịp(t, stubOpenclaw(t, "connected"), url);
    assert.equal(r.status, 0, `nhịp tim phải thoát 0 (stderr: ${r.stderr?.slice(0, 200)})`);
    assert.match(logNhịp(t), /heartbeat zalouser up accs=1\/1/);
    assert.equal(beats.length, 1, "đúng MỘT beat mỗi nhịp");
    const b = beats[0];
    assert.equal(b.agent_id, "openclaw-hook");
    assert.equal(b.group, "lan-thu-beat");
    assert.ok(Array.isArray(b.messages) && b.messages.length === 0, "beat là lô rỗng");
  } finally {
    srv.closeAllConnections?.();
    srv.close();
    rmSync(t.root, { recursive: true, force: true });
  }
});

test("ZC7 mở lại: nhịp tim DOWN (mất nối) → KHÔNG beat, vẫn thoát 0", async () => {
  const t = lapTruong("down");
  const { beats, url, srv } = await serverDemBeat();
  try {
    const r = await chayNhịp(t, stubOpenclaw(t, "disconnected"), url);
    assert.equal(r.status, 0, "nhịp tim DOWN vẫn thoát 0 (không đổi mã thoát)");
    assert.match(logNhịp(t), /heartbeat zalouser DOWN accs=0\/1/);
    assert.equal(beats.length, 0, "mất nối thì KHÔNG gửi beat");
  } finally {
    srv.closeAllConnections?.();
    srv.close();
    rmSync(t.root, { recursive: true, force: true });
  }
});

test("ZC7 mở lại: collector trả 401 → log có MỘT dòng 'beat lan-thu 401' (không in khoá), nhịp tim vẫn thoát 0", async () => {
  const t = lapTruong("beat401");
  const srv = createServer((req, res) => {
    req.resume();
    req.on("end", () => {
      res.writeHead(401, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "unauthorized" }));
    });
  });
  await new Promise<void>((d) => srv.listen(0, "127.0.0.1", d));
  try {
    const r = await chayNhịp(t, stubOpenclaw(t, "connected"), `http://127.0.0.1:${(srv.address() as AddressInfo).port}`);
    assert.equal(r.status, 0, "nhịp tim vẫn thoát 0 dù beat bị 401");
    const log = logNhịp(t);
    assert.match(log, /beat lan-thu 401/, "mã HTTP khác 202 phải được ghi một dòng log nhịp");
    assert.equal((log.match(/beat lan-thu 401/g) ?? []).length, 1, "đúng MỘT dòng");
    assert.doesNotMatch(log, /k-heart/, "không in khoá vào log");
    assert.equal((log.match(/heartbeat zalouser up/g) ?? []).length, 1, "bộ đọc log nhịp không bị dòng mới làm sai (vẫn đúng 1 dòng up)");
  } finally {
    srv.closeAllConnections?.();
    srv.close();
    rmSync(t.root, { recursive: true, force: true });
  }
});

test("ZC7 mở lại: collector tắt → beat hỏng im lặng, nhịp tim vẫn thoát 0 với log nhịp bình thường", async () => {
  const t = lapTruong("colchet");
  try {
    // port 1 chắc chắn không có server — curl báo lỗi tức thì, beat phải im lặng
    const r = await chayNhịp(t, stubOpenclaw(t, "connected"), "http://127.0.0.1:1");
    assert.equal(r.status, 0, "collector tắt — nhịp tim vẫn thoát 0");
    assert.match(logNhịp(t), /heartbeat zalouser up accs=1\/1/, "log nhịp tim bình thường");
    assert.ok(!r.stderr?.includes("curl:"), "curl không nhả lỗi ra stderr của nhịp tim");
  } finally {
    rmSync(t.root, { recursive: true, force: true });
  }
});
