#!/usr/bin/env node
// cai-boc.mjs — VH1b: launchd chạy tệp này mỗi 5′. Đọc tệp token (đường ở CANH_BAO_TOKEN_TEP), kiểm quyền 600 và chủ = người chạy,
// đặt GH_TOKEN CHỈ cho tiến trình con `node scripts/canh-bao-day.mjs` (chuyển nguyên đối số), trả đúng mã thoát của con.
// Token vắng / quyền sai / chủ khác / rỗng → thoát 5, không chạy con. Không in, không ghi log giá trị token ở bất kỳ nhánh nào.
import { spawn } from "node:child_process";
import { readFileSync, realpathSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const MA_TOKEN = 5;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export async function chayBoc({ tepToken, conPath, argv = [], env = process.env, ghiLog = (l) => console.error(l), stat = statSync, uid = process.getuid(), node = process.execPath }) {
  const log = (l) => ghiLog(`${new Date().toISOString()} canh-bao-boc: ${l}`);
  if (!tepToken) {
    log("thiếu CANH_BAO_TOKEN_TEP — cài bằng scripts/canh-bao-day/cai.mjs");
    return MA_TOKEN;
  }
  let st;
  try {
    st = stat(tepToken);
  } catch {
    log(`token vắng (${tepToken}) — xem docs/ops/canh-bao-day.md`);
    return MA_TOKEN;
  }
  if ((st.mode & 0o777) !== 0o600) {
    log(`quyền token ${(st.mode & 0o777).toString(8)} khác 600 — không chạy`);
    return MA_TOKEN;
  }
  if (st.uid !== uid) {
    log("chủ tệp token khác người chạy — không chạy");
    return MA_TOKEN;
  }
  let token;
  try {
    token = readFileSync(tepToken, "utf8").trim();
  } catch (e) {
    log(`đọc tệp token lỗi ${e.code ?? "?"} — không chạy`);
    return MA_TOKEN;
  }
  if (!token) {
    log("token rỗng — không chạy");
    return MA_TOKEN;
  }
  const ma = await new Promise((resolve) => {
    const con = spawn(node, [conPath, ...argv], { env: { ...env, GH_TOKEN: token }, stdio: "inherit" });
    con.on("error", (e) => {
      log(`không chạy được bộ đẩy: ${e.code ?? e.message}`);
      resolve(1);
    });
    con.on("exit", (m, tinHieu) => resolve(tinHieu ? 1 : (m ?? 1)));
  });
  // Mỗi lượt một dòng, kể cả lượt xanh không có việc: log là bằng chứng job còn chạy theo nhịp (hồ sơ áp bước 1).
  log(`lượt xong mã ${ma}`);
  return ma;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ma = await chayBoc({
    tepToken: process.env.CANH_BAO_TOKEN_TEP,
    conPath: path.join(ROOT, "scripts/canh-bao-day.mjs"),
    argv: process.argv.slice(2),
  });
  process.exit(ma);
}
