// sync-swap-mat-khau.mjs — HT47 AC-10: đặt mật khẩu cho role sync_swap trên cloud mà mật khẩu KHÔNG BAO GIỜ rời máy ở dạng chữ rõ.
// Mật khẩu sinh trên máy thu; bộ kiểm SCRAM-SHA-256 (RFC 5802/7677, khuôn Postgres) tính tại máy; câu gửi qua mgmt chỉ mang bộ kiểm:
//   ALTER ROLE sync_swap PASSWORD 'SCRAM-SHA-256$4096:<muối>$<StoredKey>:<ServerKey>'
// Postgres nhận chuỗi đã băm theo khuôn này nguyên trạng (không băm lại), nên log DDL hay log API phía Supabase không có mật khẩu.
// Khoá ghi vào ~/.oneinvest/cloud.env (chmod 600): SYNC_SWAP_HOST, SYNC_SWAP_USER, SYNC_SWAP_PASSWORD, SYNC_SWAP_PORT. Thứ tự an toàn:
// ghi tệp tạm (600) → gửi ALTER ROLE → đổi tên tệp tạm thành cloud.env; gửi hỏng thì xoá tệp tạm, cloud.env cũ giữ nguyên.
// Không in mật khẩu ở đâu. Lời Mạnh Hỏi-1 «Có, cho tạo» (29/11); lệnh chạy theo hồ sơ áp sau gộp, không tự chạy.
//   node scripts/sync-swap-mat-khau.mjs --host aws-0-ap-northeast-1.pooler.supabase.com --user sync_swap.<ref> [--port 5432] [--env <tệp>]
import { createHash, createHmac, pbkdf2Sync, randomBytes } from "node:crypto";
import { realpathSync } from "node:fs";
import { chmod, readFile, rename, rm, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Bộ kiểm SCRAM-SHA-256 theo khuôn pg_authid.rolpassword. Mật khẩu ASCII (hex) nên SASLprep là đồng nhất. */
export function scramVerifier(matKhau, { muoi = randomBytes(16), lap = 4096 } = {}) {
  const salted = pbkdf2Sync(Buffer.from(matKhau, "utf8"), muoi, lap, 32, "sha256");
  const clientKey = createHmac("sha256", salted).update("Client Key").digest();
  const storedKey = createHash("sha256").update(clientKey).digest();
  const serverKey = createHmac("sha256", salted).update("Server Key").digest();
  return `SCRAM-SHA-256$${lap}:${muoi.toString("base64")}$${storedKey.toString("base64")}:${serverKey.toString("base64")}`;
}

/** Thay hay thêm các khoá SYNC_SWAP_* trong nội dung cloud.env, giữ nguyên mọi dòng khác. */
export function ghiKhoa(noiDung, khoa) {
  const dong = noiDung.split("\n").filter((l, i, a) => !(i === a.length - 1 && l === ""));
  const out = dong.filter((l) => !Object.keys(khoa).some((k) => l.startsWith(`${k}=`)));
  for (const [k, v] of Object.entries(khoa)) out.push(`${k}=${v}`);
  return out.join("\n") + "\n";
}

/** Đặt mật khẩu: sinh, băm tại máy, ghi tạm, gửi bộ kiểm, đổi tên. `exec(sql)` là mgmt. Trả { tep } — không trả mật khẩu. */
export async function datMatKhau({ exec, envFile, host, user, port = 5432, role = "sync_swap", sinh = () => randomBytes(24).toString("hex") }) {
  if (!/^[a-z_][a-z0-9_]*$/.test(role)) throw new Error("tên role không hợp lệ");
  if (!host || !user) throw new Error("thiếu --host hoặc --user");
  const matKhau = sinh();
  const boKiem = scramVerifier(matKhau);
  const cu = await readFile(envFile, "utf8").catch((e) => (e.code === "ENOENT" ? "" : Promise.reject(e)));
  const tam = `${envFile}.tam-${process.pid}`;
  await writeFile(tam, ghiKhoa(cu, { SYNC_SWAP_HOST: host, SYNC_SWAP_PORT: String(port), SYNC_SWAP_USER: user, SYNC_SWAP_PASSWORD: matKhau }), { mode: 0o600 });
  await chmod(tam, 0o600);
  try {
    await exec(`ALTER ROLE ${role} PASSWORD '${boKiem}'`, { retry: false });
  } catch (e) {
    await rm(tam, { force: true });
    throw new Error(`đặt mật khẩu hỏng, cloud.env giữ nguyên: ${String(e.message).split(matKhau).join("***")}`);
  }
  await rename(tam, envFile);
  await chmod(envFile, 0o600);
  return { tep: envFile };
}

async function main() {
  const arg = (k) => {
    const i = process.argv.indexOf(k);
    return i > 0 ? process.argv[i + 1] : undefined;
  };
  const envFile = arg("--env") ?? path.join(homedir(), ".oneinvest/cloud.env");
  const env = await readFile(envFile, "utf8");
  const token = env.match(/^SUPABASE_MGMT_TOKEN=(\S+)/m)?.[1];
  if (!token) throw new Error(`thiếu SUPABASE_MGMT_TOKEN trong ${envFile}`);
  const { mgmtExec } = await import("../pipeline/sync-cloud.mjs");
  const r = await datMatKhau({ exec: mgmtExec(token, { retries: 0 }), envFile, host: arg("--host"), user: arg("--user"), port: Number(arg("--port") ?? 5432) });
  console.log(`sync-swap-mat-khau: đã đặt mật khẩu role sync_swap (gửi bộ kiểm SCRAM, không gửi chữ rõ); khoá ghi vào ${r.tep} (600)`);
}

// So bằng realpath: launchd và người gõ có thể đi qua symlink ~/dev/one-invest (pipeline/scripts/entrypoint-symlink.test.mjs).
if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`sync-swap-mat-khau: ${e.message}`);
    process.exit(1);
  });
}
