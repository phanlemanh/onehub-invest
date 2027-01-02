// gian-nap-lai-raw.mjs — giàn thử chung của ZC25 (nap-lai-raw-s03.itest.mjs và probes của hồ sơ nap-lai-raw-s03-chiu-ngat): viết bản thu
// S03 ra đĩa, chạy BỘ NẠP THẬT như tiến trình con, dựng ROOT tạm để chạy CHÍNH tệp bọc và finalize-hanoi.sh, đếm số đúng thẳng từ tệp.
// Chỉ dùng trên DB thử (chốt lib/db-thu-chot.mjs ở nơi gọi). Không mạng, không raw thật, không ~/.openclaw.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync, gzipSync } from "node:zlib";
import { ghiSnapshotBuu } from "../backfill-s03-media-2511.mjs";

export const KHO = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const MOC_0 = "00000000T000000";
const bam = (b) => createHash("sha256").update(b).digest("hex");
export const moc = (ten) => ten.split("__").pop();
export const tam = (ten) => mkdtempSync(join(tmpdir(), `${ten}-`));

// ─── bản thu ───
/** Một phần tử mediaFiles đúng khuôn collector/src/core/media-fetch.ts. kq: ok · ok-khong-bam (ảnh trùng trong lượt) · mã lỗi. */
function phanTu(url, kq, ghi) {
  if (!kq.startsWith("ok")) return { url, error: kq };
  const ten = `media/${bam(url).slice(0, 16)}.jpg`;
  const bytes = Buffer.from(`anh ${url}`);
  ghi(ten, bytes);
  return kq === "ok" ? { url, file: ten, sha256: bam(bytes), bytes: bytes.length } : { url, file: ten };
}

/**
 * Viết một bản thu zalo-agent. bai: [{ id, media, anh, chu }] — media là danh sách link (undefined = payload không có khoá media,
 * null = JSON null), anh là { link: kq } (undefined = không có meta.mediaFiles). Trả tên bản thu.
 */
export function vietBanThu(goc, ts, bai, { city = "hanoi", thuLuc, coverage = { discovered: 1 }, manifest = true } = {}) {
  const ten = `${city}__zalo-agent__${ts}`;
  const dir = join(goc, city, ten);
  mkdirSync(join(dir, "media"), { recursive: true });
  const files = new Map();
  const ghi = (name, bytes) => {
    writeFileSync(join(dir, name), bytes);
    files.set(name, { name, sha256: bam(bytes), bytes: bytes.length });
  };
  const items = bai.map((b) => ({
    source: "zalo-agent", sourceId: b.id, kind: "post", fetchedAt: b.dang ?? "2026-11-20T03:00:00.000Z",
    payload: {
      text: b.chu ?? `bài ${b.id}`, group: b.nhom ?? "Nhóm thử", agent_id: "thu", senderName: b.nguoi ?? null, senderId: null, conversationId: "1",
      ...(b.media === undefined ? {} : { media: b.media === null ? null : b.media.map((url) => ({ url })) }),
    },
    meta: { city, agent: "thu", group: "Nhóm thử", ...(b.anh ? { mediaFiles: (b.media ?? Object.keys(b.anh)).filter((u) => u in b.anh).map((u) => phanTu(u, b.anh[u], ghi)) } : {}) },
  }));
  ghi("items-0001.json.gz", gzipSync(Buffer.from(JSON.stringify(items))));
  const luc = thuLuc ?? `${ts.slice(0, 13)}:${ts.slice(13, 15)}:${ts.slice(15, 17)}.${ts.slice(17, 20) || "000"}Z`;
  if (manifest) {
    writeFileSync(join(dir, "manifest.json"), JSON.stringify({
      schemaVersion: 6, snapshotId: ten, city, source: "zalo-agent", startedAt: luc, finishedAt: luc,
      counts: { items: items.length, failed: 0 }, coverage, files: [...files.values()],
    }));
  }
  return ten;
}

export const docBanThu = (dir) => JSON.parse(gunzipSync(readFileSync(join(dir, "items-0001.json.gz"))).toString());

/**
 * Viết một bản bù bằng CHÍNH ghiSnapshotBuu của lệnh tải bù; chỉ module tải ảnh là giả (trả theo ketQua[link]).
 * tuBan: các bản thu đã có, theo thứ tự nạp — danh sách ảnh hiện có của bài lấy từ bản cuối có bài ấy, như lệnh thật lấy từ stg.
 */
export async function vietBanBu(goc, ts, idBai, ketQua, tuBan) {
  const baiHomNgay = idBai.map((id) => {
    let it;
    let files = [];
    for (const t of tuBan) {
      const co = docBanThu(join(goc, t.split("__")[0], t)).find((x) => x.sourceId === id);
      if (co) { it = co; if (co.meta.mediaFiles) files = co.meta.mediaFiles.map((e) => ({ ...e, snapshotId: t })); }
    }
    return { postId: id, postedAt: it.fetchedAt, payload: it.payload, mediaFiles: files };
  });
  const ten = `hanoi__zalo-agent__${ts}`;
  const r = await ghiSnapshotBuu({
    baiHomNgay, rootSnapshots: goc, dirMoi: join(goc, "hanoi", ten), suffixes: [], tocDo: 10_000, ghiLog: () => {},
    fetchModule: {
      async fetchMessageMedia({ items: [it], putFile }) {
        const url = it.payload.media[0].url;
        const cho = [];
        const e = phanTu(url, ketQua[url] ?? "http-404", (ten2, b) => cho.push([ten2, b]));
        for (const [ten2, b] of cho) await putFile(ten2, b);
        it.meta = { mediaFiles: [e] };
      },
    },
  });
  if (r.snapshotId !== ten) throw new Error(`bản bù ${ten} không được ghi: ${JSON.stringify(r)}`);
  return ten;
}

/** Số đúng, đếm thẳng từ tệp, không qua luật gộp: { bai, coAnh } trên các bản thu có manifest. */
export function demTuTep(goc) {
  const bai = new Set();
  const coAnh = new Set();
  for (const d of dsBanThu(goc)) {
    for (const it of docBanThu(d)) {
      bai.add(it.sourceId);
      if ((it.meta?.mediaFiles ?? []).some((e) => e.file && !e.error)) coAnh.add(it.sourceId);
    }
  }
  return { bai: bai.size, coAnh: coAnh.size, dsCoAnh: [...coAnh].sort() };
}
/** Mọi thư mục bản thu S03 đã xong (có manifest, không phải bản đang ghi dở), theo mốc giờ. */
export function dsBanThu(goc) {
  return readdirSync(goc).flatMap((c) => readdirSync(join(goc, c)).filter((t) => !t.startsWith(".") && t.includes("__zalo-agent__")).map((t) => join(goc, c, t)))
    .filter((d) => existsSync(join(d, "manifest.json"))).sort((a, b) => (moc(a) < moc(b) ? -1 : 1));
}

// ─── bộ nạp ───
const thay = (s, cap, ten) => {
  for (const [a, b] of cap) {
    if (s.split(a).length !== 2) throw new Error(`bản phá ${ten}: mẫu có ${s.split(a).length - 1} chỗ, cần 1: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  return s;
};
/** Chép bộ nạp của một cây sang thư mục pipeline/ tạm; pha = { nap: [[a, b]], lib: [[a, b]] } là bản phá. */
export function chepBoNap(goc, dich, pha = {}) {
  mkdirSync(dich, { recursive: true });
  for (const f of ["import-airbnb.mjs", "import-s08-row.mjs", "backfill-s03-media-2511.mjs", "package.json"]) cpSync(join(goc, "pipeline", f), join(dich, f));
  cpSync(join(goc, "pipeline", "lib"), join(dich, "lib"), { recursive: true });
  if (!existsSync(join(dich, "node_modules"))) symlinkSync(join(KHO, "pipeline", "node_modules"), join(dich, "node_modules"));
  for (const [tep, cap] of [["import-airbnb.mjs", pha.nap], ["lib/gop-anh-bai.mjs", pha.lib]]) {
    if (cap) writeFileSync(join(dich, tep), thay(readFileSync(join(dich, tep), "utf8"), cap, tep));
  }
  return join(dich, "import-airbnb.mjs");
}
export const BO_NAP = join(KHO, "pipeline", "import-airbnb.mjs");

/** Chạy một tiến trình, trả { ma, tinHieu, chu }; `con` để nơi gọi giết hay theo dõi. */
export function chay(lenh, doi, { env = {}, cwd, tran = 180_000 } = {}) {
  const con = spawn(lenh, doi, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  let chu = "";
  for (const o of [con.stdout, con.stderr]) o.on("data", (d) => { chu += d; });
  const dong = setTimeout(() => con.kill("SIGKILL"), tran);
  const xong = new Promise((r) => con.on("close", (ma, tinHieu) => { clearTimeout(dong); r({ ma, tinHieu, chu }); }));
  return { con, xong };
}
export async function nap(dir, boNap = BO_NAP, env = {}) {
  const r = await chay(process.execPath, [boNap, dir], { env }).xong;
  if (r.ma !== 0) throw new Error(`bộ nạp hỏng ở ${dir}: mã ${r.ma}\n${r.chu}`);
  return r;
}

// ─── ROOT tạm cho tệp bọc ───
/**
 * ROOT tạm chạy chính zalo-import-daily.sh của cây `goc` với bộ nạp thật của cây ấy. `node` trong HOME tạm là tệp chuyển:
 *   bước nạp → node thật, ghi sổ tên bản thu; khối --input-type=module của tệp bọc cũ → node thật; mọi bước khác → thoát 0.
 *   NAP_CHAM=<tên>: nạp xong bản ấy thì chờ NAP_CHAM_GIAY giây (để chạm trần nạp đúng chỗ).
 *   NAP_GIU=<tên>: bản ấy nạp dưới tên ứng dụng zc25-cham, pid ghi ở nap.pid (trigger của nơi gọi giữ giao dịch mở).
 *   NAP_GIET_BOC=<tên>: nạp xong bản ấy thì giết tệp bọc, trước khi nó kịp ghi con trỏ.
 */
export function dungRoot(goc, { snapshots, pha, tepBoc = "zalo-import-daily.sh" } = {}) {
  const nha = tam("zc25-root");
  const root = join(nha, "repo");
  const logs = join(root, "pipeline", "logs");
  const bin = join(nha, ".local", "node-v24.21.0", "bin");
  for (const d of [logs, bin, join(root, "scripts"), join(root, "agent"), join(root, "collector"), join(root, "db")]) mkdirSync(d, { recursive: true });
  cpSync(join(goc, "scripts", "lib"), join(root, "scripts", "lib"), { recursive: true });
  cpSync(join(goc, "scripts", tepBoc), join(root, "scripts", tepBoc));
  chepBoNap(goc, join(root, "pipeline"), pha);
  cpSync(join(goc, "pipeline", "finalize-hanoi.sh"), join(root, "pipeline", "finalize-hanoi.sh"));
  writeFileSync(join(root, "pipeline", "doc-gop-hang-ngay.sh"), "exit 0\n");
  symlinkSync(join(goc, "pipeline", "sql"), join(root, "pipeline", "sql")); // finalize-hanoi.sh mở các tệp này, `docker` giả nuốt nội dung
  const banThu = join(root, "collector", "snapshots");
  // chép thật, giữ mtime: `find` của tệp bọc không đi qua thư mục là liên kết
  if (snapshots) execFileSync("/bin/cp", ["-Rp", snapshots, banThu]);
  const so = join(nha, "so-nap.txt");
  writeFileSync(join(bin, "node"), `#!/bin/bash
THAT=${JSON.stringify(process.execPath)}
case "$1" in
  */import-airbnb.mjs|import-airbnb.mjs)
    ten=$(basename "$2"); echo "$ten" >> "${so}"
    [ "$ten" = "\${NAP_GIU:-}" ] && export PGAPPNAME=zc25-cham
    "$THAT" "$@" & echo $! > "${nha}/nap.pid"; wait $!; rc=$?
    [ "$ten" = "\${NAP_CHAM:-}" ] && sleep "\${NAP_CHAM_GIAY:-7}"
    if [ "$ten" = "\${NAP_GIET_BOC:-}" ] && [ "$rc" = 0 ]; then kill -9 $PPID; fi
    exit "$rc" ;;
  --input-type=module) exec "$THAT" "$@" ;;
  *) exit 0 ;;
esac
`, { mode: 0o755 });
  const state = join(logs, "apify-daily.state");
  return {
    nha, root, bin, state, so, banThu,
    dsNap: () => (existsSync(so) ? readFileSync(so, "utf8").trim().split("\n").filter(Boolean) : []),
    xoaSo: () => rmSync(so, { force: true }),
    conTro: () => (existsSync(state) ? readFileSync(state, "utf8").trim() : null),
    datConTro: (m) => writeFileSync(state, `${m}\n`),
    pidNap: () => Number(readFileSync(join(nha, "nap.pid"), "utf8")),
    // không kế thừa PATH/HOME của nơi gọi: tệp bọc tự đặt thư mục node của HOME tạm lên đầu PATH
    boc: (env = {}, doi = [], tran) => chay("/bin/bash", [join(root, "scripts", tepBoc), ...doi], {
      tran, env: { PATH: `${bin}:/usr/bin:/bin`, HOME: nha, ZALO_IMPORT_NODE_BIN: join(nha, "khong-co-node"), ...env } }),
    don: () => rmSync(nha, { recursive: true, force: true }),
  };
}

/**
 * ROOT tạm chạy chính finalize-hanoi.sh: `docker` là tệp chuyển câu hỏi «bản thu đã nạp chưa» sang DB của lượt, câu khác nuốt; `node` như
 * tệp bọc nên các bước từ 2 trở đi thoát 0.
 */
export function dungFinalize(goc, snapshots) {
  const r = dungRoot(goc, { snapshots });
  writeFileSync(join(r.nha, "hoi.mjs"), `import pg from ${JSON.stringify(join(KHO, "pipeline/node_modules/pg/lib/index.js"))};
const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
console.log(Object.values((await c.query(process.argv[2])).rows[0])[0]); await c.end();\n`);
  writeFileSync(join(r.bin, "docker"), `#!/bin/bash
cau=""; while [ $# -gt 0 ]; do [ "$1" = -c ] && cau="$2"; shift; done
case "$cau" in "SELECT count(*) FROM airbnb_snapshots WHERE snapshot_id="*) exec ${JSON.stringify(process.execPath)} "${r.nha}/hoi.mjs" "$cau" ;; esac
[ -n "$cau" ] || cat > /dev/null
`, { mode: 0o755 });
  return { ...r, finalize: (env = {}) => chay("/bin/bash", [join(r.root, "pipeline", "finalize-hanoi.sh")], { env: { PATH: `${r.bin}:/usr/bin:/bin`, HOME: r.nha, ...env } }).xong };
}

/** Làm một thư mục già hơn 30 phút (bản mồ côi) — utimes qua touch để khỏi phụ thuộc đồng hồ của nơi gọi. */
export async function lamGia(dir) {
  await chay("/usr/bin/touch", ["-t", "202611010000", dir]).xong;
  return statSync(dir).mtimeMs;
}
