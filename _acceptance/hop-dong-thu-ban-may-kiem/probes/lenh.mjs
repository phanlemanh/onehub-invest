#!/usr/bin/env node
// lenh.mjs — BT3-AC-1 (một lệnh kiểm một snapshot, chỉ đọc) và BT3-AC-8 (máy không có kho, không có DB). DB trỏ cổng chết.
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const AC = process.argv[2];
if (!["BT3-AC-1", "BT3-AC-8"].includes(AC)) { console.error("dùng: lenh.mjs <BT3-AC-1|BT3-AC-8>"); process.exit(2); }
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const goc = mkdtempSync(join(tmpdir(), "bt3-lenh-"));
const bam = (b) => createHash("sha256").update(b).digest("hex");
const env = { PATH: process.env.PATH, HOME: goc, DATABASE_URL: "postgres://127.0.0.1:1/x", ZK_SNAPSHOT_ROOT: join(goc, "collector", "snapshots") };
const loi = []; const doi = (b, t) => { console.log(`${b ? "đạt" : "ĐỎ"}: ${t}`); if (!b) loi.push(t); };

function dung(ten, sua, ngay = "2026-12-22", lap = 1) {
  const id = `vn__${ten}__2026-12-22T000000000`; const d = join(goc, `b${readdirSync(goc).length}`, id); mkdirSync(d, { recursive: true });
  const items = [{ source: ten, sourceId: "ma-1", kind: "stock_table", fetchedAt: "2026-12-22T00:00:00.000Z", payload: { html: "<tr>", order_by: null, total_record: 1, html_options_TCBG: "" }, meta: { endpoint: "e", request: {}, rows: 1 } }];
  sua?.(items[0]); while (items.length < lap) items.push(items[0]);
  const z = gzipSync(JSON.stringify(items)); writeFileSync(join(d, "items-0001.json.gz"), z);
  writeFileSync(join(d, "manifest.json"), JSON.stringify({ snapshotId: id, city: "vn", source: ten, startedAt: "2026-12-22T00:00:00.000Z",
    finishedAt: `${ngay}T00:01:00.000Z`, schemaVersion: 8, counts: { items: items.length }, coverage: {}, files: [{ name: "items-0001.json.gz", sha256: bam(z), bytes: z.length }] }));
  return d;
}
const anh = (d) => readdirSync(d).sort().map((t) => `${t} ${bam(readFileSync(join(d, t)))} ${statSync(join(d, t)).mtimeMs}`).join("\n");
const chay = (...a) => spawnSync(process.execPath, [join(ROOT, "collector/contract/kiem.mjs"), ...a], { env, encoding: "utf8", timeout: 30000, maxBuffer: 1 << 28 });

if (AC === "BT3-AC-1") {
  const lanh = dung("s10-bang-hang"); const truoc = anh(lanh); const a = chay(lanh);
  doi(a.status === 0 && a.stdout.includes("KẾT QUẢ: ĐẠT"), "bản lành: thoát 0, «KẾT QUẢ: ĐẠT»");
  doi(anh(lanh) === truoc, "chỉ đọc: số tệp, băm và giờ sửa của bản thu không đổi");
  const hong = chay(dung("s10-bang-hang", (i) => { delete i.meta.rows; }));
  doi(hong.status === 1 && hong.stdout.includes("KẾT QUẢ: HỎNG") && /LỆCH .*'rows'/.test(hong.stdout), "bản thiếu trường: thoát 1, «KẾT QUẢ: HỎNG», gọi tên 'rows'");
  const so = chay(dung("nguon-chua-biet"));
  doi(so.status === 0 && so.stdout.includes("KẾT QUẢ: BỎ QUA (không nối được sổ nguồn)") && !so.stdout.includes("ĐẠT"), "không nối được sổ nguồn: «BỎ QUA» kèm lý do, không in ĐẠT");
  const cu = chay(dung("s07-danh-muc", null, "2026-12-01"));
  doi(cu.status === 0 && cu.stdout.includes("KẾT QUẢ: BỎ QUA (nằm trong danh sách không thu)"), "nguồn đã ngừng, bản cũ: «BỎ QUA» kèm lý do");
  const lai = chay(dung("s07-danh-muc"));
  doi(lai.status === 1 && /LỆCH nguồn S07/.test(lai.stdout), "nguồn đã ngừng mà có bản mới: thoát 1, gọi tên S07");
  const cham = spawnSync(process.execPath, [join(ROOT, "collector/contract/kiem.mjs"), "."], { cwd: dung("s10-bang-hang", (i) => { delete i.meta.rows; }), env, encoding: "utf8", timeout: 30000 });
  doi(cham.status === 1 && /LỆCH .*'rows'/.test(cham.stdout), "gọi bằng đường «.» trong thư mục bản hỏng: vẫn thoát 1, gọi tên 'rows'");
  const dai = chay(dung("s10-bang-hang", (i) => { delete i.meta.rows; }, undefined, 20000));
  doi(dai.status === 1 && dai.stdout.length > 1 << 20 && dai.stdout.endsWith("KẾT QUẢ: HỎNG — 20000 lệch\n"), "20.000 lệch, đầu ra hơn 1 MB qua ống: còn nguyên dòng «KẾT QUẢ»");
  const nhieu = chay(dung("s10-bang-hang", null, undefined, 200000));
  doi(nhieu.status === 0 && nhieu.stdout.includes("KẾT QUẢ: ĐẠT"), "một tệp 200.000 bản ghi: ra kết luận ĐẠT, không ném lỗi");
  const v = dung("s10-bang-hang"); writeFileSync(join(v, "manifest.json"), "{"); const vo = chay(v);
  doi(vo.status === 1 && vo.stdout.includes("LỆCH manifest") && !vo.stderr.includes("at "), "manifest vỡ: thoát 1, gọi tên manifest, không vết lỗi máy");
  const sai = chay(); doi(sai.status === 1 && sai.stderr.includes("dùng:"), "không đưa thư mục: thoát 1, in cách dùng");
  const vb = readFileSync(join(ROOT, "collector/docs/DATA-CONTRACT.md"), "utf8");
  doi(["contract/hop-dong.mjs", "contract/kiem.mjs", "npm run kiem-kho"].every((x) => vb.includes(x)), "văn bản hợp đồng trỏ tới bản máy kiểm và hai lệnh");
} else {
  const t = (tep) => spawnSync(process.execPath, ["--test", "--test-reporter=tap", join(ROOT, "collector/contract", tep)], { env, encoding: "utf8", timeout: 60000 });
  const so = (r, k) => Number(new RegExp(`^# ${k} (\\d+)`, "m").exec(r.stdout)?.[1] ?? -1);
  const a = t("contract.test.mjs");
  doi(a.status === 0 && so(a, "pass") === 37 && so(a, "fail") === 0 && so(a, "skipped") === 0, `test bản giả: ${so(a, "pass")} xanh, ${so(a, "fail")} đỏ, ${so(a, "skipped")} bỏ qua (chờ 37, 0, 0)`);
  const b = t("contract-kho.test.mjs");
  doi(b.status === 0 && so(b, "fail") === 0 && so(b, "pass") === 0 && so(b, "skipped") === so(b, "tests") && so(b, "tests") >= 38, `test kho khi không có kho: ${so(b, "skipped")} trên ${so(b, "tests")} ca bỏ qua có lý do, ${so(b, "fail")} đỏ, ${so(b, "pass")} xanh`);
  const pk = JSON.parse(readFileSync(join(ROOT, "collector/package.json"), "utf8")).scripts;
  doi(pk.test.includes("contract/contract.test.mjs") && !pk.test.includes("contract-kho"), "npm test của collector gọi test bản giả, không gọi test kho");
  doi(pk["kiem-kho"] === "node --test contract/contract-kho.test.mjs", "lệnh kiem-kho gọi test kho");
}
rmSync(goc, { recursive: true, force: true });
if (loi.length) { console.log(`ĐỎ ${AC}: ${loi.length} điều`); process.exit(1); }
console.log(`${AC} đạt`);
