// ap.mjs — lệnh của hồ sơ áp HT47 (README cùng thư mục). Chạy từ checkout chính SAU khi PR gộp và `pull --ff-only`.
//   node _acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs moc       chỉ đọc: mốc trước áp (max(swapped_at), role sync_swap có chưa)
//   node …/ap.mjs ap-139    DDL (lời áp của Mạnh): gửi migration 139 qua mgmt, rồi đọc lại quyền của role (chỉ đọc)
//   node …/ap.mjs thu-noi   chỉ đọc: nối pooler bằng khoá trong cloud.env, kiểm TLS + current_user + BYPASSRLS, trong giao dịch READ ONLY
//   node …/ap.mjs kiem-sau  E9: lượt «sync xong … leak gate PASS» sau mốc có dòng «tráo qua pooler: N s»; max(swapped_at) > mốc (chỉ đọc)
// Mọi lời gọi cloud chỉ chạy trong cửa sổ: lượt sync cuối đã có dòng kết thúc VÀ dòng ấy cách bây giờ ≤ 7′ (lượt kế bắt đầu ~19′ sau dòng
// kết thúc — đo 29/11 — nên còn ≥ 12′). Ngoài cửa sổ: thoát 3, nói lý do, không gọi cloud.
import { readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../..");
const LOG = path.join(ROOT, "pipeline/logs/cloud-sync.log");
const MOC = path.join(ROOT, "pipeline/logs/ht47-moc-truoc-ap.txt");
const CUA_SO_PHUT = 7;

/** Cửa sổ gọi cloud từ chữ nhật ký: { mo, lyDo, ketThuc? }. Thuần. */
export function cuaSo(logText, bayGio = Date.now()) {
  const dong = logText.split("\n").filter((l) => /^sync bắt đầu|^sync xong|^SYNC FAIL/.test(l));
  const iBd = dong.findLastIndex((l) => l.startsWith("sync bắt đầu"));
  if (iBd < 0) return { mo: false, lyDo: "nhật ký không có dòng «sync bắt đầu» — không xét được cửa sổ" };
  const kt = dong.slice(iBd + 1).find((l) => /^sync xong|^SYNC FAIL/.test(l));
  if (!kt) return { mo: false, lyDo: "lượt sync đang chạy (chưa có dòng kết thúc)" };
  const luc = Date.parse(kt.match(/\d{4}-\d\d-\d\dT[\d:.]+Z/)?.[0] ?? "");
  if (!Number.isFinite(luc)) return { mo: false, lyDo: "dòng kết thúc không có giờ" };
  const phut = (bayGio - luc) / 60000;
  if (phut > CUA_SO_PHUT) return { mo: false, lyDo: `dòng kết thúc cách ${phut.toFixed(1)}′ (> ${CUA_SO_PHUT}′) — có thể còn < 12′ tới lượt kế`, ketThuc: luc };
  return { mo: true, lyDo: `lượt cuối kết thúc cách ${phut.toFixed(1)}′`, ketThuc: luc };
}

/** Dòng «sync xong» đầu tiên sau mốc, và dòng «tráo qua …» đi trước nó trong cùng lượt. Thuần. */
export function luotSauMoc(logText, mocMs) {
  const dong = logText.split("\n");
  let tráo = null;
  for (const l of dong) {
    if (l.startsWith("sync bắt đầu")) tráo = null;
    const m = l.match(/^\s*tráo qua (pooler|mgmt): ([\d.]+) s/);
    if (m) tráo = { duong: m[1], giay: Number(m[2]) };
    const x = l.match(/^sync xong (\S+) .*leak gate PASS/);
    if (x && Date.parse(x[1]) > mocMs) return { xong: l, tráo };
  }
  return null;
}

async function cloudEnv() {
  return readFile(path.join(homedir(), ".oneinvest/cloud.env"), "utf8");
}

async function main(lenh) {
  const sc = await import(path.join(ROOT, "pipeline/sync-cloud.mjs"));
  const cs = cuaSo(await readFile(LOG, "utf8"));
  console.log(`cửa sổ: ${cs.lyDo}`);
  if (!cs.mo) return 3;
  const env = await cloudEnv();
  const token = env.match(/^SUPABASE_MGMT_TOKEN=(\S+)/m)?.[1];
  if (!token) throw new Error("thiếu SUPABASE_MGMT_TOKEN");
  const exec = sc.mgmtExec(token, { retries: 0 });
  const doc = (sql) => exec(`BEGIN READ ONLY; SET LOCAL statement_timeout = '20s'; ${sql}; COMMIT;`);
  if (lenh === "moc") {
    const [r] = await doc(`SELECT max(swapped_at)::text AS m, (SELECT count(*)::int FROM pg_roles WHERE rolname = 'sync_swap') AS role FROM sync_stage.swaps`);
    const o = `moc ${new Date().toISOString()} max_swapped_at=${r.m} role_sync_swap=${r.role}\n`;
    await writeFile(MOC, o);
    process.stdout.write(o);
    return 0;
  }
  if (lenh === "ap-139") {
    const mig = await readFile(path.join(ROOT, "db/migrations/139_sync_swap_role.sql"), "utf8");
    await exec(mig, { retry: false });
    const q = await doc(`SELECT table_schema || '.' || table_name || ':' || privilege_type AS p FROM information_schema.role_table_grants
      WHERE grantee = 'sync_swap' ORDER BY 1`);
    const [r] = await doc(`SELECT rolbypassrls AS b, rolcanlogin AS l, rolsuper AS s FROM pg_roles WHERE rolname = 'sync_swap'`);
    console.log(`ap-139: role sync_swap ${JSON.stringify(r)}; ${q.length} quyền bảng`);
    for (const x of q) console.log(`  ${x.p}`);
    return r?.b && r?.l && !r?.s && q.length === 22 * 3 + 1 + 2 + 3 ? 0 : 1;
  }
  if (lenh === "thu-noi") {
    const k = sc.swapKhoa(env, process.env);
    if (k.vang) {
      console.log(`thu-noi: ${k.vang}`);
      return 1;
    }
    const c = await sc.swapPgConn(k).connect();
    try {
      const r = await c.query("BEGIN READ ONLY; SELECT current_user AS u, (SELECT rolbypassrls FROM pg_roles WHERE rolname = current_user) AS b; COMMIT;");
      const row = (Array.isArray(r) ? r.find((x) => x.rows?.length) : r).rows[0];
      console.log(`thu-noi: TLS kiểm chứng chỉ OK · current_user=${row.u} · bypassrls=${row.b}`);
      return row.u === "sync_swap" && row.b === true ? 0 : 1;
    } finally {
      await c.dong();
    }
  }
  if (lenh === "kiem-sau") {
    const moc = await readFile(MOC, "utf8");
    const mocLuc = Date.parse(moc.split(" ")[1]);
    const mocSwap = moc.match(/max_swapped_at=(.+?) role/)?.[1];
    const l = luotSauMoc(await readFile(LOG, "utf8"), mocLuc);
    console.log(`kiem-sau: lượt xong sau mốc: ${l ? l.xong.slice(0, 120) : "chưa có"}`);
    console.log(`kiem-sau: tráo của lượt ấy: ${l?.tráo ? `${l.tráo.duong} ${l.tráo.giay} s` : "không thấy"}`);
    const [r] = await doc(`SELECT max(swapped_at)::text AS m, max(swapped_at) > ${mocSwap === "null" ? "'-infinity'" : `'${mocSwap}'`}::timestamptz AS moi FROM sync_stage.swaps`);
    console.log(`kiem-sau: max(swapped_at) ${r.m} (mốc ${mocSwap}) → ${r.moi ? "mới hơn" : "KHÔNG mới hơn"}`);
    return l && l.tráo?.duong === "pooler" && r.moi ? 0 : 1;
  }
  console.error(`ap: lệnh không biết: ${lenh}`);
  return 2;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main(process.argv[2]).then((c) => process.exit(c), (e) => {
    console.error(`ap: ${String(e.message).slice(0, 300)}`);
    process.exit(2);
  });
}
