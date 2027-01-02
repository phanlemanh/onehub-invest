// ho-so-ap.mjs: NB6 E10 (AC-10). Luật 7 của AGENTS.md theo câu trả lời Hỏi-1 trong sổ quyết định, mục Token máy của CONTEXT.md, rồi chạy nguyên văn từng lệnh rút từ
// ap-may-thu.md trên DB dùng một lần, HOME là thư mục tạm, mã giao đi và danh sách ô nấc 2 rỗng. Gọi từ do.sh AC-10.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DAY = path.dirname(fileURLToPath(import.meta.url)), KHO = path.resolve(DAY, "../../..");
const HOI_1 = "d-20261229T122905Z-16", CAU = "Trợ lý không bấm Lưu, Chấp thuận, Trả hay Rút nhãn trong phiên Ops của người; nhãn do trợ lý lưu chỉ đi qua lớp chờ bằng danh tính riêng.";
const THU_TU = ["SAO-LUU", "AP-CAP", "AP-LO", "AP-NOP", "AP-THU-HOI", "AP-NOP-LAI", "AP-DON", "KIEM"];
const doi = (dung, cau) => { if (!dung) throw new Error(`NB6-AC-10 ${cau}`); };
/** Câu lỗi của `viec`, rỗng khi không lỗi. */
const loiCua = (viec) => { try { viec(); return ""; } catch (e) { return e.message; } };
doi(/^one-invest-db-thu-[a-z0-9-]*\d+$/.test(process.env.DB_THU_CONTAINER ?? ""), "chỉ chạy dưới db/db-thu.sh --chay-trong");

function kiemLuat(agents, so) {
  const tra = so.split("\n").filter(Boolean).map((d) => JSON.parse(d)).filter((d) => d.ve === HOI_1 && d.decided_by).at(-1)?.decision ?? "";
  const can = tra.startsWith("Hỏi-1: đặt luật") ? 1 : tra.startsWith("Hỏi-1: không đặt luật") ? 0 : null;
  doi(can !== null, "sổ quyết định chưa có câu trả lời Hỏi-1");
  const luat7 = agents.slice(agents.indexOf("\n7. **LLM-off-data-path**"), agents.indexOf("<!-- <<<LUAT7-GT9 -->"));
  const dem = (s) => s.replace(/\s+/g, " ").split(CAU).length - 1;
  doi(dem(agents) === can && dem(luat7) === can, `câu luật có ${dem(agents)} lần ở AGENTS.md, ${dem(luat7)} lần trong luật 7; sổ quyết định đòi ${can}`);
}

/** Rút các khối lệnh theo mốc. Khối vắng thì bỏ qua: thiếu bước nào phải lộ ra ở kết quả chạy. */
const khoi = (chu, ten) => {
  const m = new RegExp(`<!-- <<<${ten} thoat=(\\d) -->\\n\`\`\`bash\\n([^\\n]+)\\n\`\`\`\\n<!-- ${ten}>>> -->`).exec(chu);
  if (m) doi(!/DATABASE_URL|5433|#/.test(m[2]), `khối ${ten} tự đặt địa chỉ DB hay có «#»`);
  return m && { thoat: Number(m[1]), lenh: m[2] };
};
const { Client } = createRequire(path.join(KHO, "pipeline/package.json"))("pg");
const c = new Client({ connectionString: process.env.DATABASE_URL });
const TMP = [];
function lenh(home, ten, k) {
  const env = { PATH: process.env.PATH, HOME: home, DATABASE_URL: process.env.DATABASE_URL };
  const r = spawnSync("bash", ["--noprofile", "--norc", "-c", k.lenh], { cwd: KHO, env, encoding: "utf8" });
  const ra = r.stdout + r.stderr;
  doi(!/om_[0-9a-f]{64}/.test(ra), `khối ${ten} in khoá ra màn`);
  doi(r.status === k.thoat, `khối ${ten} thoát ${r.status}, tờ áp khai ${k.thoat}: ${ra.slice(-600)}`);
  return ra;
}
async function chayTo(chu) {
  await c.query("DELETE FROM machine_tokens");
  const home = mkdtempSync(path.join(tmpdir(), "nb6-ap-"));
  TMP.push(home);
  const ra = {};
  for (const ten of THU_TU) {
    const k = khoi(chu, ten);
    if (k) ra[ten] = lenh(home, ten, k);
    if (ten === "AP-NOP") doi(/\(400\)/.test(ra[ten]) && /ô chưa được ký nấc 2 ở lát hai-khu-truc: building, stack/.test(ra[ten]), `lô thử phải bị từ chối vì ô chưa ký: ${ra[ten]}`);
    if (ten === "AP-NOP-LAI") doi(/\(401\)/.test(ra[ten]), `sau thu hồi phải là 401: ${ra[ten]}`);
  }
  const so = /<!-- <<<SO -->\n([^\n]+)\n<!-- SO>>> -->/.exec(chu)?.[1];
  doi(so && ra.KIEM.startsWith(`${so}\n`) && /\nkhớp: /.test(ra.KIEM), `số đo khác mục 3 của tờ áp: ${ra.KIEM}`);
  doi(!existsSync(path.join(home, ".oneinvest/tro-ly-gan-nhan-thu.token")), "tệp khoá thử còn trên đĩa");
  return so;
}

try {
  const agents = readFileSync(path.join(KHO, "AGENTS.md"), "utf8"), soQd = readFileSync(path.join(DAY, "../decisions.jsonl"), "utf8"), chu = readFileSync(path.join(DAY, "../ap-may-thu.md"), "utf8");
  kiemLuat(agents, soQd);
  doi(loiCua(() => kiemLuat(agents.replace("Trợ lý không bấm", "Trợ lý bấm"), soQd)).includes("câu luật có 0 lần"), "chiều đỏ lọt: câu luật sai chữ");
  doi(loiCua(() => kiemLuat(agents, "")).includes("chưa có câu trả lời"), "chiều đỏ lọt: sổ không có câu trả lời Hỏi-1");
  const muc = /\n\*\*Token máy\*\*:[\s\S]*?\n_Avoid_/.exec(readFileSync(path.join(KHO, "CONTEXT.md"), "utf8"))?.[0] ?? "";
  doi(muc.includes("`labels:submit`") && muc.includes("`ops:pull`"), "mục Token máy của CONTEXT.md chưa nêu đủ hai phạm vi");
  for (const ten of [...THU_TU, "LUI"]) doi(khoi(chu, ten), `tờ áp thiếu khối ${ten}`);

  await c.connect();
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb6-snap', 'vn', 'nb6-thu', '{}')");
  await c.query("INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at) VALUES ('nb6-ap', 'nb6-snap', 'Nhóm thử', 'Bán căn 05 toà QA1', now(), now())");
  await c.query("INSERT INTO eval_label_items (lat, source_code, ref_id, text_hash, split, seed, stratum) VALUES ('hai-khu-truc', 'S03', 'nb6-ap', 'nb6-ap', 'test', 'nb6', 'g1')");
  const so = await chayTo(chu);

  // Chiều đỏ: tờ áp bỏ bước thu hồi.
  const bo = chu.replace(/<!-- <<<AP-THU-HOI [\s\S]*?AP-THU-HOI>>> -->/, "");
  doi(bo !== chu, "không cắt được khối thu hồi");
  const loi = await chayTo(bo).then(() => "", (e) => e.message);
  doi(loi.includes("sau thu hồi phải là 401"), `chiều đỏ lọt: bỏ bước thu hồi mà không đỏ đúng chỗ: ${loi}`);

  // Lùi giữa chừng: khoá vừa cấp chưa thu hồi thì khối LUI phải giết nó và dọn tệp.
  await c.query("DELETE FROM machine_tokens");
  const home = mkdtempSync(path.join(tmpdir(), "nb6-ap-"));
  TMP.push(home);
  for (const ten of ["SAO-LUU", "AP-CAP", "LUI"]) lenh(home, ten, khoi(chu, ten));
  const { rows: [k] } = await c.query("SELECT count(*) FILTER (WHERE revoked_at IS NULL)::int AS song, count(*)::int AS tong FROM machine_tokens");
  doi(k.song === 0 && k.tong === 1 && !existsSync(path.join(home, ".oneinvest/tro-ly-gan-nhan-thu.token")), "khối LUI không giết khoá thử hay còn để tệp khoá");
  console.log(`NB6-AC-10 đạt: ${so}; bỏ bước thu hồi thì đỏ; lùi giữa chừng thì khoá chết, tệp khoá mất`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await c.end().catch(() => {});
  for (const t of TMP) rmSync(t, { recursive: true, force: true });
}
