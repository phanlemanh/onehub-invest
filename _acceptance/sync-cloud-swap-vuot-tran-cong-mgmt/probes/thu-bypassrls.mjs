// thu-bypassrls.mjs — HT47 Task 0b (AC-11): thử trên cloud `CREATE ROLE ht47_thu NOLOGIN BYPASSRLS` trong MỘT giao dịch rồi ROLLBACK,
// để biết vai `postgres` của Supabase tạo được role BYPASSRLS hay không. Lời Mạnh Hỏi-1 «Có, cho tạo» (29/11 00:28Z) phủ bước này.
// Sau đó một SELECT chỉ đọc xác nhận pg_roles không còn ht47_thu. Chỉ chạy trong cửa sổ sync. In kết quả; ghi thu-bypassrls.txt.
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mgmtExec } from "../../../pipeline/sync-cloud.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const env = await readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
const token = process.env.SUPABASE_MGMT_TOKEN ?? env.match(/SUPABASE_MGMT_TOKEN=(\S+)/)?.[1];
const exec = mgmtExec(token, { retries: 0 });
const dong = [`lúc ${new Date().toISOString()}`];
const THU = "BEGIN; SET LOCAL statement_timeout = '10s'; CREATE ROLE ht47_thu NOLOGIN BYPASSRLS; " +
  "SELECT rolname, rolbypassrls, rolcanlogin FROM pg_roles WHERE rolname = 'ht47_thu'; ROLLBACK;";
dong.push(`câu thử: ${THU}`);
try {
  const r = await exec(THU, { retry: false });
  dong.push(`kết quả thử: OK — ${JSON.stringify(r)}`);
} catch (e) {
  dong.push(`kết quả thử: LỖI — ${e.message.slice(0, 300)}`);
}
const sau = await exec("BEGIN READ ONLY; SET LOCAL statement_timeout = '10s'; SELECT count(*)::int AS n FROM pg_roles WHERE rolname = 'ht47_thu'; COMMIT;");
dong.push(`sau ROLLBACK, pg_roles có ht47_thu: ${sau[0]?.n} dòng`);
const txt = dong.join("\n") + "\n";
await writeFile(path.join(HERE, "thu-bypassrls.txt"), txt);
process.stdout.write(txt);
process.exit(sau[0]?.n === 0 ? 0 : 1);
