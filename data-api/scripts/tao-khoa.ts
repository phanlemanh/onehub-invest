/**
 * npm run khoa:tao -- --org "<tên tổ chức>" --kind internal|partner --by <người tạo> [--layers L0,L1,L2,L3]
 *                     [--quota-goi <n>] [--quota-lien-he <n>] [--het-han <ISO>] [--thu]
 *
 * Tạo một khách API, thoả thuận và một khoá trên DB của DATABASE_URL (PB14). Khoá in ra stdout ĐÚNG MỘT LẦN — DB chỉ giữ
 * băm, không lấy lại được. Mọi dòng khác ra stderr. `--thu` (PB31): khoá thử `vnre_test_…`, chỉ gọi được bản chạy
 * `DATA_API_ENVIRONMENT=test` trên dữ liệu mẫu. Dùng cho bản tự dựng từ kho công khai (không có trang Ops) và cho test.
 */
import pg from "pg";

import { taoKhachVaKhoa } from "../src/lib/khoa-khach.js";

const a = process.argv.slice(2);
const opt = (k: string) => {
  const i = a.indexOf(k);
  return i >= 0 ? a[i + 1] : undefined;
};
const dung = (m: string): never => {
  console.error(`khoa:tao: ${m}`);
  process.exit(2);
};

const orgName = opt("--org") ?? dung("thiếu --org");
const kind = opt("--kind") ?? dung("thiếu --kind (internal|partner)");
if (kind !== "internal" && kind !== "partner") dung("--kind phải là internal hoặc partner");
const createdBy = opt("--by") ?? dung("thiếu --by");
const so = (k: string) => {
  const v = opt(k);
  if (v === undefined) return undefined;
  if (!/^\d+$/.test(v)) dung(`${k} phải là số nguyên không âm`);
  return Number(v);
};
const hetHan = opt("--het-han");
const thu = a.includes("--thu");
if (!process.env.DATABASE_URL) dung("thiếu DATABASE_URL");

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  const r = await taoKhachVaKhoa(client, {
    orgName,
    kind: kind as "internal" | "partner",
    createdBy,
    layers: opt("--layers")?.split(",").map((x) => x.trim()).filter(Boolean),
    dailyCallQuota: so("--quota-goi"),
    dailyContactQuota: so("--quota-lien-he"),
    expiresAt: hetHan ? new Date(hetHan) : null,
    thu,
  });
  console.error(`khoa:tao: khách ${r.clientId} · thoả thuận ${r.agreementId} · ${thu ? "khoá thử" : "khoá"} ${r.keyId} — khoá in dưới đây một lần, không lấy lại được`);
  process.stdout.write(`${r.khoa}\n`);
} catch (e) {
  dung(`ghi DB lỗi (${(e as { code?: string }).code ?? "?"})`);
} finally {
  await client.end();
}
