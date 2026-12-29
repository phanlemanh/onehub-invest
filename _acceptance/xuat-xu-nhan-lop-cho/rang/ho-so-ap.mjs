// ho-so-ap.mjs — NB2 E11 (AC-9), khuôn của BT33. Gọi từ ho-so-ap.sh. Lệnh trong hồ sơ gọi `docker exec … one-invest-db … oneinvest`: một `docker` thay đứng đầu PATH đổi
// đúng tên container sang cụm dùng một lần, trong cụm ấy có DB tên `oneinvest`. HOME là thư mục tạm. Bản DB máy thu chỉ được đọc bằng COPY … TO STDOUT.
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url)), KHO = path.resolve(DAY, "../../..");
const CT = process.env.DB_THU_CONTAINER, NGUON = process.env.NB2_NGUON;
const KHOI = ["SAO-LUU", "AP", "SO", "LUI", "KIEM"];
const doi = (dung, cau) => { if (!dung) throw new Error(cau); };
doi(/^one-invest-db-thu-[a-z0-9-]*\d+$/.test(CT ?? ""), "chỉ chạy dưới db/db-thu.sh --chay-trong");

/** Rút năm khối giữa hai mốc. Thiếu khối nào thì đỏ gọi tên khối ấy. */
function rut(chu) {
  return Object.fromEntries(KHOI.map((k) => {
    const m = new RegExp(`<!-- <<<${k} -->\\n([\\s\\S]*?)\\n<!-- ${k}>>> -->`).exec(chu);
    doi(m, `NB2-AC-9 hồ sơ áp thiếu khối ${k}`);
    if (k === "SO") return [k, m[1]];
    const l = /^```bash\n([^\n]+)\n```$/.exec(m[1]);
    doi(l, `khối ${k} phải là đúng một dòng lệnh`);
    doi(!/DATABASE_URL|5433/.test(l[1]), `khối ${k} tự đặt địa chỉ DB: không chạy thử được`);
    doi(!l[1].includes("#"), `khối ${k} có chú thích «#»: dán vào zsh tương tác sẽ hỏng`);
    return [k, l[1]];
  }));
}

const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const TMP = mkdtempSync(path.join(tmpdir(), "nb2-ap-"));
const url = new URL(process.env.DATABASE_URL), MAU = url.pathname.slice(1);
url.pathname = "/postgres";
const quanTri = new Client({ connectionString: url.href });
url.pathname = "/oneinvest";
const c = new Client({ connectionString: url.href });

function moiTruong() {
  const bin = path.join(TMP, "bin");
  mkdirSync(bin);
  mkdirSync(path.join(TMP, ".local/share/onehub/nb2"), { recursive: true });
  copyFileSync(process.env.NB2_TEP_RUT_GON, path.join(TMP, ".local/share/onehub/nb2/xuat-xu-rut-gon.csv"));
  const that = execFileSync("bash", ["-c", "command -v docker"], { encoding: "utf8" }).trim();
  writeFileSync(path.join(bin, "docker"), `#!/usr/bin/env bash
co=0; a=()
for x in "$@"; do if [ "$x" = one-invest-db ]; then a+=("${CT}"); co=1; else a+=("$x"); fi; done
[ "$1" = exec ] && [ "$co" = 1 ] || { echo "docker thay: lệnh ngoài khuôn"; exit 90; }
exec "${that}" "\${a[@]}"
`);
  chmodSync(path.join(bin, "docker"), 0o755);
  const env = { PATH: `${bin}:${process.env.PATH}`, HOME: TMP, DATABASE_URL: url.href, DOCKER_CONFIG: process.env.DOCKER_CONFIG ?? path.join(process.env.HOME, ".docker") };
  if (process.env.DOCKER_HOST) env.DOCKER_HOST = process.env.DOCKER_HOST;
  doi(execFileSync("bash", ["--noprofile", "--norc", "-c", "command -v docker"], { encoding: "utf8", env }).trim() === path.join(bin, "docker"), "docker thay không đứng đầu PATH: dừng trước khi chạy lệnh nào");
  return env;
}
function chay(ten, lenh, env) {
  const kq = spawnSync("bash", ["--noprofile", "--norc", "-c", lenh], { cwd: KHO, env, encoding: "utf8" });
  if (kq.status !== 0) throw new Error(`NB2-AC-9 khối ${ten} thoát ${kq.status}: ${(kq.stdout + kq.stderr).slice(-800)}`);
  return kq.stdout;
}
const psql = (ct, db, cau, input) => {
  const r = spawnSync("docker", ["exec", "-i", "-e", "PGPASSWORD=oneinvest", ...(ct === CT ? [] : ["-e", "PGOPTIONS=-c default_transaction_read_only=on"]), ct, "psql", "-U", "oneinvest", "-h", "localhost", "-q", "-v", "ON_ERROR_STOP=1", "-d", db, "-c", cau], { input, maxBuffer: 1 << 30 });
  doi(r.status === 0, `psql ${ct === CT ? "cụm thử" : "nguồn"} thoát ${r.status}: ${String(r.stderr).slice(-300)}`);
  return r.stdout;
};
const BANG = ["eval_label_items", "eval_labels", "eval_label_reasons", "eval_label_cases"];
const cot = async () => JSON.stringify((await c.query("SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name LIKE 'eval_label%' ORDER BY 1, 2")).rows);

try {
  const chu = readFileSync(path.join(DAY, "../ap-may-thu.md"), "utf8");
  const khoi = rut(chu);
  await quanTri.connect();
  // Cụm dùng một lần còn phiên lạ nối vào DB mẫu ngay sau lúc dựng: cắt rồi thử lại, tối đa 10 lần.
  for (let lan = 1; ; lan++) {
    await quanTri.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1", [MAU]);
    try { await quanTri.query(`CREATE DATABASE oneinvest TEMPLATE "${MAU}"`); break; } catch (e) {
      if (e.code !== "55006" || lan === 10) throw e;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  await c.connect();
  await c.query(readFileSync(path.join(KHO, "db/migrations/lui/lui-188.sql"), "utf8"));
  const cot0 = await cot();
  await c.query(`TRUNCATE ${BANG.join(", ")}`);
  for (const b of BANG) {
    const ten = (await c.query("SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position) AS t FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1", [b])).rows[0].t;
    psql(CT, "oneinvest", `COPY ${b} (${ten}) FROM STDIN`, psql("one-invest-db", NGUON, `COPY (SELECT ${ten} FROM ${b}) TO STDOUT`));
  }
  const env = moiTruong();

  const luu = chay("SAO-LUU", khoi["SAO-LUU"], env);
  const kho = path.join(TMP, "onehub-backups/db");
  const tep = readdirSync(kho).find((f) => /^truoc-nb2-.*\.sql$/.test(f));
  doi(tep && readFileSync(path.join(kho, tep), "utf8").includes("COPY public.eval_labels"), "tệp sao lưu trống hoặc thiếu dòng của eval_labels");
  const [, the, dong] = /trước khi áp: (\d+) thẻ có nhãn, (\d+) dòng nhãn/.exec(luu) ?? [];
  const khongRo = Number(the) - 698;
  const SO = `máy lưu 564 thẻ · người lưu 134 thẻ · không rõ ${khongRo} thẻ`;
  // 564 và 134 phải đúng; tổng thẻ và dòng chỉ tăng khi người gắn lưu thêm, nên số đã ghi được nhỏ hơn số lượt này.
  const ghi = [/(\d+) thẻ có nhãn, (\d+) dòng nhãn/, /máy lưu 564 thẻ · người lưu 134 thẻ · không rõ (\d+) thẻ/].flatMap((m) => m.exec(khoi.SO)?.slice(1).map(Number) ?? [NaN]);
  doi(ghi.length === 3 && ghi[0] <= Number(the) && ghi[1] <= Number(dong) && ghi[2] === ghi[0] - 698, `mục «Số chạy thử» khác lượt này: ${the} thẻ có nhãn, ${dong} dòng nhãn; ${SO}`);

  const ap = chay("AP", khoi.AP, env).split("\n").filter((x) => x.startsWith("ghi xuất xứ"));
  doi(ap.length === 2 && ap.every((x) => x.includes(SO)) && / dòng đổi \(chạy thử, đã hoàn tác\)$/.test(ap[0]) && / [1-9]\d* dòng đổi$/.test(ap[1]), `khối AP in: ${ap.join(" | ")}`);
  const kiem = chay("KIEM", khoi.KIEM, env);
  doi(kiem.includes(`${SO} · 0 lô`) && /\nkhớp: /.test(kiem), `khối KIEM in: ${kiem}`);

  // Chiều đỏ: một ô nhãn cũ đổi thì khối KIEM phải đỏ.
  const { rows: [d] } = await c.query("SELECT id, basis FROM eval_labels WHERE NOT not_stated ORDER BY id LIMIT 1");
  const dat = (b) => c.query("UPDATE eval_labels SET basis = $2 WHERE id = $1", [d.id, b]);
  await dat(d.basis === "anh" ? "chu_bai" : "anh");
  let loi = "";
  try { chay("KIEM", khoi.KIEM, env); } catch (e) { loi = e.message; }
  await dat(d.basis);
  doi(loi.includes("nhãn cũ đổi"), "chiều đỏ lọt: đổi một nhãn cũ mà khối KIEM không đỏ");

  doi(!khoi.LUI.includes("db/migrations"), "khối LUI đọc tệp trong kho, mà lùi mã sẽ gỡ tệp ấy");
  chay("LUI", khoi.LUI, env);
  doi((await cot()) === cot0, "sau khối LUI lược đồ không về như trước khi áp");
  const { rows: [n] } = await c.query("SELECT count(*)::int AS n FROM eval_labels");
  doi(n.n === Number(dong), "sau khối LUI mất dòng nhãn");

  for (const k of KHOI) {
    let cau = "";
    try { rut(chu.replace(`<!-- <<<${k} -->`, "")); } catch (e) { cau = e.message; }
    doi(cau === `NB2-AC-9 hồ sơ áp thiếu khối ${k}`, `chiều đỏ lọt: bỏ khối ${k} mà không bị gọi tên`);
  }
  const ngu = readFileSync(path.join(KHO, "CONTEXT.md"), "utf8");
  for (const x of ["autonomy_level", "eval_label_batches", "eval_label_pending"]) doi(ngu.includes(x), `CONTEXT.md chưa có tên code ${x}`);
  console.log(`NB2-AC-9 hồ sơ áp đạt: năm khối chạy nguyên văn · ${SO} · ${dong} dòng nhãn còn đủ sau khi lùi · bỏ khối nào cũng bị gọi tên`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await c.end().catch(() => {});
  await quanTri.end().catch(() => {});
  rmSync(TMP, { recursive: true, force: true });
}
