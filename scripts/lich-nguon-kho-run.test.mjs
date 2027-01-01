// lich-nguon-kho-run.test.mjs — test wrapper lịch S09/S10 sau ZC37 (claudedp-2512-7).
// Không DB, không mạng, không gọi nguồn: `node` là SHIM ghi lời gọi rồi đáp theo kịch bản;
// snapshot "bản mới" do shim tạo trong kho đè bằng env. KHÔNG kế thừa env của máy.
// Ca phủ (GIAO 2512-7 «Kiểm»): mọi bước lành · thu hỏng không nạp · nạp hỏng thoát khác 0 ·
// lượt bỏ sớm không in dòng ghim · thư viện in giờ vắng vẫn chạy đủ bước cùng mã thoát ·
// băm env lệch không gọi gì. Chạy được trên macOS lẫn Linux: tệp bọc không ghim mã thoát
// của `ls` (ls trống thoát 2 trên Linux, 1 trên macOS — ZC36 đã đỏ CI vì ghim cứng).
import test from "node:test";
import { createServer } from "node:http";
import { registerHooks } from "node:module";
import assert from "node:assert/strict";
import { spawnSync, execSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, existsSync, statSync, symlinkSync, readdirSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { findSourceNames, sourceRegistrySeeds } from "./lib/tier-a-source-names.mjs";

const WRAPPER_S09 = fileURLToPath(new URL("./s09-danh-ba-run.sh", import.meta.url));
// BT12 nấc 2 (claudedp-2912-11): tệp quyền tạm cho NGƯỜI ĐỌC THẬT qua node-shim —
// bật S09/S10 mặc định cho mọi ca cũ; ca riêng (nguồn dừng/vắng/quá hạn) đè QUYEN_THU_TEP bằng env của chính nó.
const TEP_QUYEN = join(tmpdir(), `bt12-nac2-quyen-${process.pid}.json`);
writeFileSync(TEP_QUYEN, JSON.stringify({ schemaVersion: 1, phat_luc: new Date().toISOString(), nguon: {
  S09: { chay: true, ly_do: "", don_vi: [] }, S10: { chay: true, ly_do: "", don_vi: [] },
} }));
process.env.QUYEN_THU_TEP = TEP_QUYEN;
const WRAPPER_S10 = fileURLToPath(new URL("./s10-bang-hang-run.sh", import.meta.url));
const BASH = "/bin/bash";
const b16 = (tep) => execSync(`/usr/bin/shasum -a 256 '${tep}' | cut -c1-16`, { encoding: "utf8" }).trim();

// Mọi lệnh node giả đều để phép kiểm bản rỗng chạy thật; phép ấy đọc bản thu nên bản giả phải đúng khuôn bộ thu ghi.
const KIEM_THAT = `case "$*" in *kiem-ban-kho.mjs*) exec "${process.execPath}" "$@" ;; esac`;
// BT12 nấc 2: người đọc quyền chạy THẬT qua node giả, trước dòng ghi lời gọi (lời cổng không đếm là lời gọi nguồn)
const QUYEN_THAT = `case "$*" in *quyen-thu.mjs*) exec "${process.execPath}" "$@" ;; esac`;
const TEP_KIEM = fileURLToPath(new URL("../pipeline/kiem-ban-kho.mjs", import.meta.url));
const o = (s) => `<td> ${s} </td>`;
/** Một hàng bảng 177: 29 ô, mã căn và tham số mã ở ô đầu. */
const hangS10 = (soO = 29, ma = "stock_id=71") => `<tr class="p_row"> <td><a data-url="/x?act=y&${ma}&stock_type=177">A-01</a></td> ${o("Khu").repeat(soO - 1)}</tr>`;
const CAN = { id: "a", property_code: "A-01", min_selling_price: 1 };
const BAN_S09 = JSON.stringify([{ kind: "quy-can", meta: { duAnId: "gia", trang: 0, tongNguon: 1 }, payload: { code: 200, data: [CAN], meta: { total: 1 } } }]);
const BAN_S10 = JSON.stringify([{ kind: "stock_table", payload: { html: hangS10() },
  meta: { request: { project_id: "9", block_type: "177", block_id: "0", block_is_project: "", price_min: "0", price_max: "999.000.000.000", area_min: "0", area_max: "100000" } } }]);

// dựng môi trường test: node-shim + cli-gia + kho snapshot + tệp env + bộ nạp giả + mark
function dungMoiTruong(nguon, envDong) {
  const goc = mkdtempSync(join(tmpdir(), `lich-nguon-kho-${nguon}-`));
  const kho = join(goc, "kho", "vn");
  mkdirSync(kho, { recursive: true });
  mkdirSync(join(goc, "mark"), { recursive: true });
  writeFileSync(join(goc, "du-an.tsv"), "du_an\n");
  mkdirSync(join(goc, "collector", "contract"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("../collector/contract/quyen-thu.mjs", import.meta.url)), join(goc, "collector/contract/quyen-thu.mjs")); // S09_QUY_CAN_DU_AN phải là tệp thật (kiểm -f)
  // shim node: argv[1] là CLI (thu) hoặc NAP_SCRIPT (nạp) — đáp theo biến SHIM_*
  writeFileSync(join(goc, "node-shim"), `#!/bin/bash
argv="$*"
${QUYEN_THAT}
${KIEM_THAT}
echo "$argv" >> "${goc}/loi-goi.argv"
case "$argv" in
  *collect*--city*)
    echo "SHIM_THU_CODE=\${SHIM_THU_CODE:-0}" >> "${goc}/loi-goi.code"
    if [ -n "\${SHIM_TEN_BAN_MOI:-}" ]; then
      mkdir -p "${kho}/\${SHIM_TEN_BAN_MOI}"
      printf '%s' '{"snapshotId":"\${SHIM_TEN_BAN_MOI}","city":"vn","finishedAt":"2026-12-26T02:10:00Z","counts":{"items":42},"schemaVersion":16}' > "${kho}/\${SHIM_TEN_BAN_MOI}/manifest.json"
      echo '${BAN_S09}' | gzip > "${kho}/\${SHIM_TEN_BAN_MOI}/items-0001.json.gz"
    fi
    exit "\${SHIM_THU_CODE:-0}"
    ;;
  *)
    echo "SHIM_NAP_CODE=\${SHIM_NAP_CODE:-0}" >> "${goc}/loi-goi.code"
    exit "\${SHIM_NAP_CODE:-0}"
    ;;
esac
exit 0`, { mode: 0o755 });
  writeFileSync(join(goc, "cli-gia"), "#!/bin/bash\nexit 0", { mode: 0o755 });
  writeFileSync(join(goc, "bo-nap-gia"), "#!/bin/bash\nexit 0", { mode: 0o755 });
  const tepEnv = join(goc, "nguon.env");
  writeFileSync(tepEnv, envDong);
  const doc = () => {
    try { return readFileSync(join(goc, "loi-goi.argv"), "utf8"); } catch { return ""; }
  };
  return { goc, kho, tepEnv, doc };
}

function chay(wrapper, env) {
  const r = spawnSync(BASH, [wrapper], { env: { ...process.env, ...env }, encoding: "utf8" });
  return { thoat: r.status ?? -1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

const ENV_S09 = "S09_CHANNEL_BASE=x\nS09_EP_INVENTORIES=y\nS09_EP_BODY_MAU=z\nS09_QUY_CAN_DU_AN=${MT_DU_AN}\n";
const TEN_MOI_S09 = "vn__s09-danh-ba__2026-12-26T021000000";

// ---- S09 ----

test("S09: mọi bước lành — thu ra bản mới → nạp đúng bộ nạp + cờ máy-thu, hai dòng ghim, thoát 0", () => {
  const mt = dungMoiTruong("s09", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_THU_CODE: "0",
    SHIM_NAP_CODE: "0",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 0, `phải thoát 0:\n${r.stderr}`);
  const goi = mt.doc();
  assert.ok(goi.includes("collect --city vn --source s09-danh-ba"), `phải gọi bộ thu: ${goi}`);
  assert.ok(goi.includes("bo-nap-gia"), `phải gọi bộ nạp sau thu: ${goi}`);
  assert.equal(goi.trimEnd().split("\n").at(-1), `${join(mt.goc, "bo-nap-gia")} --may-thu ${join(mt.kho, TEN_MOI_S09)}`, "thiếu cờ --may-thu thì bộ nạp từ chối DB máy thu");
  assert.ok(goi.indexOf("-danh-ba") < goi.indexOf("bo-nap-gia"), "thứ tự: thu trước, nạp sau");
  assert.match(r.stderr, /JOB STEP \[s09-danh-ba\] bước thu mã 0/);
  assert.match(r.stderr, /JOB STEP \[s09-danh-ba\] bước nap mã 0/);
  rmSync(mt.goc, { recursive: true, force: true });
});

// Bộ thu ném lỗi giữa chừng vẫn chốt một bản có dữ liệu rồi mới thoát khác 0.
test("S09: thu hỏng mà có bản mới → KHÔNG nạp, wrapper truyền mã thu", () => {
  const mt = dungMoiTruong("s09-hong", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_THU_CODE: "1",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 1, "phải truyền mã thu hỏng");
  assert.ok(!mt.doc().includes("bo-nap-gia"), "thu hỏng không được gọi nạp");
  rmSync(mt.goc, { recursive: true, force: true });
});

test("S09: nạp hỏng → wrapper thoát khác 0 kèm dòng ghim bước nap hỏng", () => {
  const mt = dungMoiTruong("s09-nap-hong", ENV_S09);
  const envDong = ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv"));
    writeFileSync(mt.tepEnv, envDong);
    const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
    SHIM_TEN_BAN_MOI: TEN_MOI_S09,
    SHIM_NAP_CODE: "3",
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 3, "nạp hỏng phải thoát mã nạp (khác 0)");
  assert.match(r.stderr, /JOB FAIL \[s09-danh-ba\] bước nap mã 3/);
  rmSync(mt.goc, { recursive: true, force: true });
});

test("S09: lượt bỏ sớm (dừng-theo-ngày) → thoát 0, KHÔNG in dòng ghim nào", () => {
  const mt = dungMoiTruong("s09-bo-som", ENV_S09);
  const ngay = execSync("date +%F", { encoding: "utf8" }).trim(); // cùng cách tệp bọc tính ngày, đúng ở mọi múi giờ
  writeFileSync(join(mt.goc, "mark", `s09-dung-ngay-${ngay}`), ngay);
  const env = {
    S09_NODE: join(mt.goc, "node-shim"),
    S09_CLI: join(mt.goc, "cli-gia"),
    S09_KHO_SNAP: mt.kho,
    S09_ENV_TEP: mt.tepEnv,
    S09_MARK_DIR: join(mt.goc, "mark"),
    S09_LOG: join(mt.goc, "wrapper.log"),
  };
  const r = chay(WRAPPER_S09, env);
  assert.equal(r.thoat, 0, "bỏ sớm thoát 0");
  assert.ok(!r.stderr.includes("JOB STEP"), `bỏ sớm không in ghim:\n${r.stderr}`);
  rmSync(mt.goc, { recursive: true, force: true });
});

// ---- Bản rỗng do chính bộ thu ghi ----
// Bộ thu S09 và SnapshotWriter thật (TypeScript, node 24 chạy thẳng) hỏi một máy chủ giả rồi chốt bản; tệp bọc đọc đúng bản ấy.
test("S09 bản rỗng: 400, 404, chữ không phải JSON, 5xx, trả lời không căn, vỏ đổi (mất tổng, mất mã 200), căn mất id hay giá → không nạp, thoát 65; có căn ở một dự án → nạp", async () => {
  const { s09QuyCan } = await import("../collector/src/collectors/s09-quy-can.ts");
  const { SnapshotWriter } = await import("../collector/src/core/storage.ts");
  const can = JSON.stringify({ code: 200, data: [CAN], meta: { total: 1 } });
  const CA = [["400", 400, '{"code":400}', 0], ["404", 404, "<html>khong co</html>", 0], ["200 không phải JSON", 200, "<html>bao tri</html>", 0], ["503", 503, "loi", 2],
    ["200 không căn", 200, '{"code":200,"data":[],"meta":{"total":0}}', 0], ["vỏ đổi, mất tổng", 200, JSON.stringify({ code: 200, data: [CAN], meta: { tong_moi: 1 } }), 0],
    ["vỏ đổi, mất mã 200", 200, JSON.stringify({ data: [CAN], meta: { total: 1 } }), 0], ["căn mất id", 200, JSON.stringify({ code: 200, data: [{ ...CAN, id: undefined }], meta: { total: 1 } }), 0],
    ["căn mất giá", 200, JSON.stringify({ code: 200, data: [{ ...CAN, min_selling_price: undefined }], meta: { total: 1 } }), 0], ["một dự án có căn", 200, can, 0]];
  const ENV = ["S09_CHANNEL_BASE", "S09_QUY_CAN_DU_AN", "S09_EP_INVENTORIES", "S09_EP_BODY_MAU"], cu = ENV.map((k) => process.env[k]);
  for (const [ten, status, than, hong] of CA) {
    const mt = dungMoiTruong("s09-rong", ENV_S09);
    const tsv = join(mt.goc, "du-an.tsv");
    writeFileSync(tsv, "id\tten\nda-1\tMot\nda-2\tHai\n");
    writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", tsv));
    let lan = 0;
    const may = createServer((_, tl) => { lan += 1; tl.statusCode = status; tl.end(than === can && lan > 1 ? '{"code":404}' : than); });
    await new Promise((x) => may.listen(0, "127.0.0.1", x));
    try {
      [`http://127.0.0.1:${may.address().port}`, tsv, "/ep", '{"id":<id>}'].forEach((v, i) => { process.env[ENV[i]] = v; });
      const { items, coverage } = await s09QuyCan.collect({ paths: { stateDir: mt.goc }, log() {}, rateLimit: { take: async () => {} } });
      const ghi = new SnapshotWriter(join(mt.goc, "kho-thu"), "vn", s09QuyCan.id, { schemaVersion: s09QuyCan.schemaVersion });
      await ghi.write(items);
      const ke = await ghi.finalize(coverage);
      assert.deepEqual([ke.counts, lan], [{ items: 2, failed: hong }, 2], `${ten}: bộ thu ghi bản`);
      // Lệnh thu giả chỉ chuyển bản đã chốt vào kho rồi thoát 0, như bộ thu thật.
      writeFileSync(join(mt.goc, "node-that"), `#!/bin/bash\n${QUYEN_THAT}\n${KIEM_THAT}\ncase "$*" in *collect*) cp -R "${join(mt.goc, "kho-thu", "vn")}/." "${mt.kho}/" ;; *) echo "$*" >> "${join(mt.goc, "nap")}" ;; esac\n`, { mode: 0o755 });
      const r = chay(WRAPPER_S09, { S09_NODE: join(mt.goc, "node-that"), S09_CLI: "cli-gia", S09_KHO_SNAP: mt.kho, S09_NAP_SCRIPT: "bo-nap-gia", S09_ENV_TEP: mt.tepEnv,
        S09_MARK_DIR: join(mt.goc, "mark"), S09_LOG: join(mt.goc, "wrapper.log") });
      const coCan = than === can;
      assert.deepEqual([r.thoat, existsSync(join(mt.goc, "nap"))], [coCan ? 0 : 65, coCan], `${ten}: ${r.stderr}`);
    } finally {
      may.close();
      ENV.forEach((k, i) => { if (cu[i] === undefined) delete process.env[k]; else process.env[k] = cu[i]; });
      rmSync(mt.goc, { recursive: true, force: true });
    }
  }
});

// Từng vế của luật, trên bản dựng tay; hai ca trên đã chứng khuôn bản và đường từ bộ thu qua tệp bọc.
test("luật bản rỗng: từng vế của S09 và S10, cả chiều từ chối lẫn chiều không từ chối oan", async () => {
  const { lyDoRong } = await import("../pipeline/kiem-ban-kho.mjs");
  const trang = (duAnId, data, tong, soTrang = 0) => ({ kind: "quy-can", meta: { duAnId, trang: soTrang, tongNguon: tong }, payload: { code: 200, data, meta: {} } });
  const n = (so, sua = {}) => Array.from({ length: so }, (_, i) => ({ ...CAN, id: `c${i}`, ...sua }));
  const bang = (bt, html, sua = {}, tong) => ({ kind: "stock_table", payload: { html, total_record: tong }, meta: { request: { ...JSON.parse(BAN_S10)[0].meta.request, block_type: bt, ...sua } } });
  const H177 = hangS10(), H178 = hangS10(16), LECH = hangS10(30);
  const CA = [
    ["s09", "hai trang, trang sau không có tổng", [trang("1", n(1), 2), trang("1", [{ ...CAN, id: "b" }], 0, 1)], null],
    ["s09", "một dự án đủ, một dự án hụt", [trang("1", n(2), 2), trang("2", n(1), 9)], null],
    ["s09", "một trên mười căn không giá", [trang("1", [...n(9), { ...CAN, id: "b", min_selling_price: null }], 10)], null],
    ["s09", "giá là chuỗi số", [trang("1", n(1, { min_selling_price: "1500000000" }), 1)], null],
    ["s09", "trang trả mã khác 200", [{ ...trang("1", n(1), 1), payload: { code: 500, data: n(1), meta: {} } }], "không dự án nào đủ căn"],
    ["s09", "giá bằng 0", [trang("1", n(1, { min_selling_price: 0 }), 1)], "dưới 90% số căn có giá bán"],
    ["s09", "giá nằm trong mảng", [trang("1", n(1, { min_selling_price: [5] }), 1)], "có giá hay diện tích không phải số"],
    ["s09", "tổng của một dự án là chữ", [trang("1", n(2), 2), trang("2", n(1), "một")], "có tổng số căn không phải số"],
    ["s09", "hụt căn", [trang("1", n(4), 5)], "không dự án nào đủ căn"],
    ["s09", "đủ số dòng nhờ căn trùng", [trang("1", [CAN, CAN], 2)], "không dự án nào đủ căn"],
    ["s09", "chỉ trang sau có tổng", [trang("1", n(1), 0), trang("1", [], 1, 1)], "không dự án nào đủ căn"],
    ["s09", "giá là chữ", [trang("1", n(3), 3), trang("2", n(1, { max_unit_price: "1,5 tỷ" }), 1)], "có giá hay diện tích không phải số"],
    ["s09", "diện tích là chuỗi rỗng", [trang("1", n(1, { min_area: "" }), 1)], "có giá hay diện tích không phải số"],
    ["s09", "hai trên mười mất mã căn", [trang("1", [...n(8), { ...CAN, id: "b", property_code: null }, { ...CAN, id: "c", property_code: undefined }], 10)], "dưới 90% số căn có mã căn"],
    ["s09", "hai trên mười mất giá", [trang("1", [...n(8), { ...CAN, id: "b", min_selling_price: null }, { ...CAN, id: "c", min_selling_price: undefined }], 10)], "dưới 90% số căn có giá bán"],
    ["s10", "hai loại bảng đều lành", [bang("177", H177), bang("178", H178)], null],
    ["s10", "chỉ một loại bảng có hàng", [bang("177", H177), bang("178", "")], null],
    ["s10", "một trên mười hàng lệch", [bang("177", H177.repeat(9) + LECH)], null],
    ["s10", "một loại bảng đổi khuôn", [bang("177", LECH), bang("178", H178.repeat(50))], "dưới 90% số hàng của bảng 177 bóc ra mã căn"],
    ["s10", "một loại bảng đổi lớp của hàng", [bang("177", H177), bang("178", H178.replaceAll("p_row", "hang_moi"), {}, 1)], "dưới 90% số hàng của bảng 178 bóc ra mã căn"],
    ["s10", "nguồn khai đúng số hàng", [bang("177", H177, {}, 1), bang("178", "", {}, 0)], null],
    ["s10", "hai trên mười hàng lệch", [bang("177", H177.repeat(8) + LECH.repeat(2))], "dưới 90% số hàng của bảng 177 bóc ra mã căn"],
    ["s10", "lời gọi thiếu bộ lọc", [bang("177", H177, { area_max: undefined })], "không lời gọi nào ra hàng"],
    ["s10", "không item nào", [], "không có dữ liệu"],
  ];
  for (const [nguon, ten, items, doi] of CA) {
    const tam = mkdtempSync(join(tmpdir(), "luat-rong-"));
    writeFileSync(join(tam, "items-0001.json.gz"), gzipSync(JSON.stringify(items)));
    assert.equal(lyDoRong(nguon, tam), doi, `${nguon} ${ten}`);
    rmSync(tam, { recursive: true, force: true });
  }
});

// ---- S10 ----

const TEN_MOI_S10 = "vn__s10-bang-hang__2026-12-26T021000000";

function dungS10() {
  const goc = mkdtempSync(join(tmpdir(), "lich-nguon-kho-s10-"));
  const kho = join(goc, "kho", "vn");
  mkdirSync(kho, { recursive: true });
  mkdirSync(join(goc, "mark"), { recursive: true });
  mkdirSync(join(goc, "collector", "contract"), { recursive: true });
  copyFileSync(fileURLToPath(new URL("../collector/contract/quyen-thu.mjs", import.meta.url)), join(goc, "collector/contract/quyen-thu.mjs"));
  writeFileSync(join(goc, "node-shim"), `#!/bin/bash
argv="$*"
${QUYEN_THAT}
${KIEM_THAT}
echo "$argv" >> "${goc}/loi-goi.argv"
case "$argv" in
  *collect*--city*)
    echo "SHIM_THU_CODE=\${SHIM_THU_CODE:-0}" >> "${goc}/loi-goi.code"
    if [ -n "\${SHIM_TEN_BAN_MOI:-}" ]; then
      mkdir -p "${kho}/\${SHIM_TEN_BAN_MOI}"
      printf '%s' '{"snapshotId":"\${SHIM_TEN_BAN_MOI}","city":"vn","finishedAt":"2026-12-26T02:10:00Z","counts":{"items":243},"schemaVersion":8}' > "${kho}/\${SHIM_TEN_BAN_MOI}/manifest.json"
      echo '${BAN_S10}' | gzip > "${kho}/\${SHIM_TEN_BAN_MOI}/items-0001.json.gz"
    fi
    exit "\${SHIM_THU_CODE:-0}"
    ;;
  *)
    echo "SHIM_NAP_CODE=\${SHIM_NAP_CODE:-0}" >> "${goc}/loi-goi.code"
    exit "\${SHIM_NAP_CODE:-0}"
    ;;
esac
exit 0`, { mode: 0o755 });
  const tepEnv = join(goc, "nguon.env");
  writeFileSync(tepEnv, "S10_BASE=gia");
  const doc = () => {
    try { return readFileSync(join(goc, "loi-goi.argv"), "utf8"); } catch { return ""; }
  };
  return { goc, kho, tepEnv, doc, bam: b16(tepEnv) };
}

test("S10: mọi bước lành — nạp đúng bộ nạp chung (không cờ máy-thu), hai dòng ghim, thoát 0", () => {
  const mt = dungS10();
  const env = {
    S10_NODE: join(mt.goc, "node-shim"),
    S10_CLI: join(mt.goc, "cli-gia"),
    S10_KHO_SNAP: mt.kho,
    S10_NAP_SCRIPT: join(mt.goc, "bo-nap-gia"),
    S10_ENV_TEP: mt.tepEnv,
    S10_MARK_DIR: join(mt.goc, "mark"),
    S10_LOG: join(mt.goc, "wrapper.log"),
    S10_HASH_DB: mt.bam, // đè băm bằng băm thật của fixture (khuôn biến đè; mặc định vẫn băm đã duyệt)
    SHIM_TEN_BAN_MOI: TEN_MOI_S10,
  };
  const r = chay(WRAPPER_S10, env);
  assert.equal(r.thoat, 0, `phải thoát 0:\n${r.stderr}`);
  const goi = mt.doc();
  assert.ok(goi.includes("collect --city vn --source s10-bang-hang"), `phải gọi bộ thu: ${goi}`);
  assert.ok(goi.includes("bo-nap-gia"), `phải gọi bộ nạp sau thu: ${goi}`);
  assert.equal(goi.trimEnd().split("\n").at(-1), `${join(mt.goc, "bo-nap-gia")} ${join(mt.kho, TEN_MOI_S10)}`);
  assert.match(r.stderr, /JOB STEP \[s10-bang-hang\] bước thu mã 0/);
  assert.match(r.stderr, /JOB STEP \[s10-bang-hang\] bước nap mã 0/);
  rmSync(mt.goc, { recursive: true, force: true });
});

// Bộ thu S10 và SnapshotWriter thật; lệnh trình duyệt giả chạy chính script mà bộ thu gửi vào, chỉ thay trang và bỏ nhịp nghỉ.
test("S10 bản rỗng: 404, JSON lỗi, html trống, bảng đổi khuôn ngoài hay trong hàng, chữ không phải JSON, không dự án nào → không nạp, thoát 65; một khối có hàng → nạp", async () => {
  // Bộ thu nhập «../core/auth-fail.js» theo lối TypeScript; node chạy thẳng .ts không tự đổi đuôi.
  const moc = registerHooks({ resolve: (ten, nc, tiep) => tiep(nc.parentURL?.includes("/collector/src/") && /^\.{1,2}\/.*\.js$/.test(ten) ? ten.replace(/\.js$/, ".ts") : ten, nc) });
  const { s10BangHang } = await import("../collector/src/collectors/s10-bang-hang.ts");
  const { SnapshotWriter } = await import("../collector/src/core/storage.ts");
  moc.deregister();
  const LOI = { status: 200, body: '{"code":500}' }, bang = (html) => ({ status: 200, body: JSON.stringify({ html }) }), HANG = bang(hangS10());
  const CA = [["JSON lỗi", [LOI], 2, 4, 0], ["500 kèm JSON", [{ status: 500, body: '{"code":500}' }], 2, 4, 0], ["html trống", [{ status: 200, body: '{"html":""}' }], 2, 4, 0],
    ["bảng đổi lớp của hàng", [bang(hangS10().replace("p_row", "hang"))], 2, 4, 0],
    ["hàng mất tham số mã căn", [bang(hangS10(29, "ma=71"))], 2, 4, 0], ["hàng thêm một cột", [bang(hangS10(30))], 2, 4, 0], ["404 kèm JSON", [{ status: 404, body: '{"code":404}' }], 2, 4, 0],
    ["404 trang HTML", [{ status: 404, body: "<html>khong co</html>" }], 2, 0, 2], ["không phải JSON", [{ status: 200, body: "<html>bao tri</html>" }], 2, 0, 2],
    ["không dự án nào", [LOI], 0, 0, 0], ["một khối có hàng", [HANG, LOI, LOI, LOI], 2, 4, 0]];
  const ENV = ["S10_BANG_HANG_BASE", "S10_EGO_CMD", "S10_GIOI_HAN", "TRA_GIA", "SO_DU_AN"], cu = ENV.map((k) => process.env[k]);
  for (const [ten, tra, soDuAn, item, hong] of CA) {
    const mt = dungS10();
    const ego = join(mt.goc, "ego-gia.mjs");
    writeFileSync(ego, `#!${process.execPath}
import { readFileSync, writeFileSync } from "node:fs";
const tra = JSON.parse(process.env.TRA_GIA), hen = globalThis.setTimeout; let lan = 0;
globalThis.setTimeout = (f) => hen(f, 0);
const trang = { goto: async () => {}, waitForLoadState: async () => {}, fetch: async () => tra[lan++ % tra.length],
  evaluate: async (f) => String(f).includes("Đăng xuất") || Array.from({ length: Number(process.env.SO_DU_AN) }, (_, i) => ({ id: String(i + 1), t: "Du an" })) };
globalThis.taskSpace = async () => ({ page: () => trang, finish: async () => {} });
writeFileSync("${mt.goc}/trong.mjs", readFileSync(0, "utf8"));
await import("file://${mt.goc}/trong.mjs");
`, { mode: 0o755 });
    try {
      ["http://goc.invalid", ego, "", JSON.stringify(tra), String(soDuAn)].forEach((v, i) => { process.env[ENV[i]] = v; });
      const { items, coverage } = await s10BangHang.collect({ paths: { stateDir: mt.goc }, log() {} });
      const ghi = new SnapshotWriter(join(mt.goc, "kho-thu"), "vn", s10BangHang.id, { schemaVersion: s10BangHang.schemaVersion });
      await ghi.write(items);
      assert.deepEqual((await ghi.finalize(coverage)).counts, { items: item, failed: hong }, `${ten}: bộ thu ghi bản`);
      writeFileSync(join(mt.goc, "node-that"), `#!/bin/bash\n${QUYEN_THAT}\n${KIEM_THAT}\ncase "$*" in *collect*) cp -R "${join(mt.goc, "kho-thu", "vn")}/." "${mt.kho}/" ;; *) echo "$*" >> "${join(mt.goc, "nap")}" ;; esac\n`, { mode: 0o755 });
      const r = chay(WRAPPER_S10, { S10_NODE: join(mt.goc, "node-that"), S10_CLI: "cli-gia", S10_KHO_SNAP: mt.kho, S10_NAP_SCRIPT: "bo-nap-gia", S10_ENV_TEP: mt.tepEnv,
        S10_HASH_DB: mt.bam, S10_MARK_DIR: join(mt.goc, "mark"), S10_LOG: join(mt.goc, "wrapper.log") });
      const coHang = tra.includes(HANG);
      assert.deepEqual([r.thoat, existsSync(join(mt.goc, "nap"))], [coHang ? 0 : 65, coHang], `${ten}: ${r.stderr}`);
    } finally {
      ENV.forEach((k, i) => { if (cu[i] === undefined) delete process.env[k]; else process.env[k] = cu[i]; });
      rmSync(mt.goc, { recursive: true, force: true });
    }
  }
});

test("S10: băm env lệch → thoát 1, không gọi gì", () => {
  const mt = dungS10();
  const env = {
    S10_NODE: join(mt.goc, "node-shim"),
    S10_CLI: join(mt.goc, "cli-gia"),
    S10_KHO_SNAP: mt.kho,
    S10_ENV_TEP: mt.tepEnv,
    S10_MARK_DIR: join(mt.goc, "mark"),
    S10_LOG: join(mt.goc, "wrapper.log"),
    S10_HASH_DB: "0000000000000000",
  };
  const r = chay(WRAPPER_S10, env);
  assert.equal(r.thoat, 1, "băm lệch thoát 1");
  assert.equal(mt.doc(), "", "băm lệch không gọi gì");
  rmSync(mt.goc, { recursive: true, force: true });
});

// ---- Vắng thư viện in giờ ----
// S06 đo ở probes/truoc-sau.mjs của hồ sơ lich-thu-ngoai-kho-vao-kho-va-so, cùng mọi cảnh của ba lịch.
test("vắng thư viện in giờ: S09, S10 vẫn đủ bước, cùng mã thoát ở lượt lành, thu hỏng, nạp hỏng; không in dòng ghim", () => {
  for (const [ten, wrapper, moi] of [["S09", WRAPPER_S09, TEN_MOI_S09], ["S10", WRAPPER_S10, TEN_MOI_S10]]) {
    for (const [canh, shim, thoat, coNap] of [["lành", {}, 0, true], ["thu hỏng mà có bản mới", { SHIM_THU_CODE: "1" }, 1, false], ["nạp hỏng", { SHIM_NAP_CODE: "3" }, 3, true]]) {
      const mt = ten === "S09" ? dungMoiTruong("s09-vang-lib", ENV_S09) : dungS10();
      if (ten === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
      // Cây giả có phép kiểm bản rỗng mà không có scripts/lib/job-step.sh.
      const boc = join(mt.goc, "scripts/wrapper-ko-lib.sh");
      for (const d of ["scripts", "pipeline", join("collector", "contract")]) mkdirSync(join(mt.goc, d), { recursive: true });
      symlinkSync(TEP_KIEM, join(mt.goc, "pipeline/kiem-ban-kho.mjs"));
      copyFileSync(fileURLToPath(new URL("../collector/contract/quyen-thu.mjs", import.meta.url)), join(mt.goc, "collector/contract/quyen-thu.mjs"));
      writeFileSync(boc, readFileSync(wrapper, "utf8"));
      const r = chay(boc, {
        [`${ten}_NODE`]: join(mt.goc, "node-shim"), [`${ten}_CLI`]: "cli-gia", [`${ten}_KHO_SNAP`]: mt.kho, [`${ten}_NAP_SCRIPT`]: "bo-nap-gia",
        [`${ten}_ENV_TEP`]: mt.tepEnv, [`${ten}_MARK_DIR`]: join(mt.goc, "mark"), [`${ten}_LOG`]: join(mt.goc, "wrapper.log"),
        ...(ten === "S10" && { S10_HASH_DB: mt.bam }), SHIM_TEN_BAN_MOI: moi, ...shim,
      });
      assert.equal(r.thoat, thoat, `${ten} ${canh}: ${r.stderr}`);
      assert.equal(mt.doc().includes("bo-nap-gia"), coNap, `${ten} ${canh}: bước nạp`);
      assert.ok(!r.stderr.includes("JOB "), `${ten} ${canh}: không in dòng ghim`);
      rmSync(mt.goc, { recursive: true, force: true });
    }
  }
});

// 2512-7 mở lại: hai tệp bọc lịch trong kho phải quyền 100755 (tệp hai dòng ở
// ~/.config/onehub gọi bằng exec — 100644 sẽ hỏng)
test("quyền chạy: hai tệp bọc lịch trong kho là 100755", () => {
  for (const t of ["scripts/s09-danh-ba-run.sh", "scripts/s10-bang-hang-run.sh"]) {
    const tep = fileURLToPath(new URL(`./${t.split("/").pop()}`, import.meta.url));
    const che = (statSync(tep).mode & 0o777).toString(8);
    assert.equal(che, "755", `${t} phải 100755 (hiện ${che})`);
  }
});

// ---- Biến DB của bước nạp ----
// Lịch S09, S10 không đặt DATABASE_URL (plist chỉ có PATH, CONDUCT_WINDOW; tệp env chỉ có biến nguồn). Bộ nạp S09 thiếu biến thì thoát 2, nên
// tệp bọc phải tự có mặc định như s08-weekly.sh; người gọi đặt sẵn thì giữ.
test("bước nạp nhận DATABASE_URL: lịch không đặt thì dùng DB máy thu, đặt sẵn thì giữ nguyên", () => {
  const MAC_DINH = "postgres://oneinvest:oneinvest@localhost:5433/oneinvest";
  for (const [ten, wrapper] of [["S09", WRAPPER_S09], ["S10", WRAPPER_S10]]) {
    const mt = ten === "S09" ? dungMoiTruong("s09-db", ENV_S09) : dungS10();
    if (ten === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const ghi = join(mt.goc, "db-nap");
    writeFileSync(join(mt.goc, "node-db"), `#!/bin/bash\ncase "$*" in *collect*) ;; *kiem-ban-kho*) ;; *quyen-thu*) ;; *) echo "\${DATABASE_URL:-}" >> "${ghi}" ;; esac\nexec "${join(mt.goc, "node-shim")}" "$@"\n`, { mode: 0o755 });
    const env = {
      [`${ten}_NODE`]: join(mt.goc, "node-db"), [`${ten}_CLI`]: "cli-gia", [`${ten}_KHO_SNAP`]: mt.kho, [`${ten}_NAP_SCRIPT`]: "bo-nap-gia",
      [`${ten}_ENV_TEP`]: mt.tepEnv, [`${ten}_MARK_DIR`]: join(mt.goc, "mark"), [`${ten}_LOG`]: join(mt.goc, "wrapper.log"),
      PATH: process.env.PATH, HOME: mt.goc, QUYEN_THU_TEP: TEP_QUYEN, ...(ten === "S10" && { S10_HASH_DB: mt.bam }),
    };
    for (const [i, them] of [{}, { DATABASE_URL: "postgres://x/oneinvest_suite_gia" }].entries()) {
      const r = spawnSync(BASH, [wrapper], { env: { ...env, SHIM_TEN_BAN_MOI: `${ten === "S09" ? TEN_MOI_S09 : TEN_MOI_S10}${i}`, ...them }, encoding: "utf8" });
      assert.equal(r.status, 0, `${ten}: ${r.stderr}`);
    }
    assert.deepEqual(readFileSync(ghi, "utf8").trimEnd().split("\n"), [MAC_DINH, "postgres://x/oneinvest_suite_gia"], `${ten}: DATABASE_URL của bước nạp`);
    rmSync(mt.goc, { recursive: true, force: true });
  }
});

// Kho chỉ có tên thật của S01–S06; tên của S09, S10 cố ý nằm ngoài kho nên lượt quét ấy chạy tay ở máy thu (Notes của hợp đồng).
test("ba tệp bọc không mang tên nguồn nào mà kho biết (S01–S06), ở mã lẫn chú thích", () => {
  const ds = sourceRegistrySeeds();
  // Tên tệp có sẵn của bộ nạp chung (pipeline/import-<nguồn>.mjs) là chỗ duy nhất được phép.
  const soat = (chu) => [...new Set(findSourceNames(chu.replace(/pipeline\/import-[a-z0-9-]+\.mjs/g, ""), ds).map((x) => x.code))];
  for (const w of ["s09-danh-ba-run.sh", "s10-bang-hang-run.sh", "thu-so-s06-run.sh"]) {
    const chu = readFileSync(fileURLToPath(new URL(`./${w}`, import.meta.url)), "utf8");
    assert.deepEqual(soat(chu), [], `${w}: gọi nguồn bằng mã S0x`);
    for (const d of ds) assert.ok(soat(`${chu}\n# ghi chú ${d.realName}`).length > 0, `${w}: chiều đỏ, cấy tên ${d.code} phải bị bắt`);
  }
});

// ---- BT12 nấc 2 (claudedp-2912-11): cổng quyền ở đầu lượt S09, S10 ----
// Người đọc THẬT qua node-shim; tệp quyền tạm qua QUYEN_THU_TEP. Chiều đỏ của phép
// đo: bỏ dòng gọi người đọc khỏi bản chép thì ca «nguồn tạm dừng» đỏ (lượt vẫn thu).

function tepQuyenZk(thu, nguon, { chay = true, lyDo = "", phatLuc } = {}) {
  const tep = join(thu, "quyen.json");
  writeFileSync(tep, JSON.stringify({ schemaVersion: 1, phat_luc: phatLuc instanceof Date ? phatLuc.toISOString() : (phatLuc ?? new Date().toISOString()), nguon: { [nguon]: { chay, ly_do: lyDo, don_vi: [] } } }));
  return tep;
}

function dongBoQuaQuyen(r, nguon, lyDo) {
  const cacDong = (r.stdout ?? "").split("\n").filter((d) => d.includes(nguon) && d.includes(lyDo) && d.includes("bỏ qua lượt thu"));
  assert.equal(cacDong.length, 1, `đúng một dòng bỏ qua lượt kèm lý do — thấy ${cacDong.length}: ${JSON.stringify(cacDong)}`);
}

for (const [nguon, wrapper, envCua, tenBan] of [
  ["S09", WRAPPER_S09, "S09", TEN_MOI_S09],
  ["S10", WRAPPER_S10, "S10", TEN_MOI_S10],
]) {

  test(`BT12 cổng ${nguon} ca 1: được thu → bộ thu gọi đúng một lần, thoát 0`, () => {
    const mt = nguon === "S09" ? dungMoiTruong("s09-q1", ENV_S09) : dungS10();
    if (nguon === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const env = {
      [`${envCua}_NODE`]: join(mt.goc, "node-shim"), [`${envCua}_CLI`]: "cli-gia", [`${envCua}_KHO_SNAP`]: mt.kho,
      [`${envCua}_NAP_SCRIPT`]: "bo-nap-gia", [`${envCua}_ENV_TEP`]: mt.tepEnv, [`${envCua}_MARK_DIR`]: join(mt.goc, "mark"),
      [`${envCua}_LOG`]: join(mt.goc, "wrapper.log"), ...(nguon === "S09" ? { SHIM_TEN_BAN_MOI: tenBan } : { S10_HASH_DB: mt.bam }),
    };
    const r = chay(wrapper, env);
    assert.equal(r.thoat, 0, `thoát 0 (được ${r.thoat}): ${r.stderr}`);
    const soThu = mt.doc().split("\n").filter((d) => d.includes("collect --city")).length;
    assert.equal(soThu, 1, `bộ thu gọi đúng một lần (thấy ${soThu}): ${mt.doc()}`);
    rmSync(mt.goc, { recursive: true, force: true });
  });

  test(`BT12 cổng ${nguon} ca 2: nguồn tạm dừng → 0 lời gọi, thoát 0, một dòng mã nguồn + lý do, không dấu dừng, không ghim`, () => {
    const mt = nguon === "S09" ? dungMoiTruong("s09-q2", ENV_S09) : dungS10();
    if (nguon === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const tep = tepQuyenZk(mt.goc, nguon, { chay: false, lyDo: "nguon-paused" });
    const env = {
      [`${envCua}_NODE`]: join(mt.goc, "node-shim"), [`${envCua}_CLI`]: "cli-gia", [`${envCua}_KHO_SNAP`]: mt.kho,
      [`${envCua}_NAP_SCRIPT`]: "bo-nap-gia", [`${envCua}_ENV_TEP`]: mt.tepEnv, [`${envCua}_MARK_DIR`]: join(mt.goc, "mark"),
      [`${envCua}_LOG`]: join(mt.goc, "wrapper.log"), ...(nguon === "S10" && { S10_HASH_DB: mt.bam }),
      QUYEN_THU_TEP: tep,
    };
    const r = chay(wrapper, env);
    assert.equal(r.thoat, 0, `bỏ lượt thoát 0 (được ${r.thoat}): ${r.stderr}`);
    assert.equal(mt.doc(), "", `0 lời gọi nguồn — có: ${mt.doc()}`);
    dongBoQuaQuyen(r, nguon, "nguon-paused");
    assert.ok(!existsSync(join(mt.goc, "mark", `${nguon.toLowerCase()}-dung-ngay-` + execSync("date +%F", { encoding: "utf8" }).trim())) || readdirSync(join(mt.goc, "mark")).length === 0, "không ghi dấu dừng ngày mới");
    assert.ok(!r.stderr.includes("JOB "), `không in dòng ghim: ${r.stderr}`);
    rmSync(mt.goc, { recursive: true, force: true });
  });

  test(`BT12 cổng ${nguon} ca 3: tệp quyền vắng → 0 lời gọi, thoát 1, một dòng lý do, không dấu dừng, không ghim`, () => {
    const mt = nguon === "S09" ? dungMoiTruong("s09-q3", ENV_S09) : dungS10();
    if (nguon === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const env = {
      [`${envCua}_NODE`]: join(mt.goc, "node-shim"), [`${envCua}_CLI`]: "cli-gia", [`${envCua}_KHO_SNAP`]: mt.kho,
      [`${envCua}_NAP_SCRIPT`]: "bo-nap-gia", [`${envCua}_ENV_TEP`]: mt.tepEnv, [`${envCua}_MARK_DIR`]: join(mt.goc, "mark"),
      [`${envCua}_LOG`]: join(mt.goc, "wrapper.log"), ...(nguon === "S10" && { S10_HASH_DB: mt.bam }),
      QUYEN_THU_TEP: join(mt.goc, "khong-ton-tai.json"),
    };
    const r = chay(wrapper, env);
    assert.equal(r.thoat, 1, `thoát 1 fail-closed (được ${r.thoat}): ${r.stderr}`);
    assert.equal(mt.doc(), "", `0 lời gọi nguồn — có: ${mt.doc()}`);
    const dongLoi = ((r.stdout ?? "") + (r.stderr ?? "")).split("\n").filter((d) => d.includes(`quyen-thu ${nguon} lỗi`) && d.includes("quyen-vang"));
    assert.equal(dongLoi.length, 1, `một dòng lý do — thấy ${dongLoi.length}`);
    assert.ok(readdirSync(join(mt.goc, "mark")).length === 0, "không ghi dấu dừng ngày mới");
    assert.ok(!r.stderr.includes("JOB "), `không in dòng ghim: ${r.stderr}`);
    rmSync(mt.goc, { recursive: true, force: true });
  });

  test(`BT12 cổng ${nguon} ca 4: tệp quyền quá 24 giờ → như tệp vắng, thoát 1`, () => {
    const mt = nguon === "S09" ? dungMoiTruong("s09-q4", ENV_S09) : dungS10();
    if (nguon === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const tep = tepQuyenZk(mt.goc, nguon, { phatLuc: new Date(Date.now() - 25 * 3600 * 1000) });
    const env = {
      [`${envCua}_NODE`]: join(mt.goc, "node-shim"), [`${envCua}_CLI`]: "cli-gia", [`${envCua}_KHO_SNAP`]: mt.kho,
      [`${envCua}_NAP_SCRIPT`]: "bo-nap-gia", [`${envCua}_ENV_TEP`]: mt.tepEnv, [`${envCua}_MARK_DIR`]: join(mt.goc, "mark"),
      [`${envCua}_LOG`]: join(mt.goc, "wrapper.log"), ...(nguon === "S10" && { S10_HASH_DB: mt.bam }),
      QUYEN_THU_TEP: tep,
    };
    const r = chay(wrapper, env);
    assert.equal(r.thoat, 1, `thoát 1 (được ${r.thoat}): ${r.stderr}`);
    assert.equal(mt.doc(), "", "0 lời gọi nguồn");
    const dongLoi = ((r.stdout ?? "") + (r.stderr ?? "")).split("\n").filter((d) => d.includes(`quyen-thu ${nguon} lỗi`) && d.includes("quyen-qua-han"));
    assert.equal(dongLoi.length, 1, `một dòng lý do — thấy ${dongLoi.length}`);
    assert.ok(readdirSync(join(mt.goc, "mark")).length === 0, "không ghi dấu dừng ngày mới");
    rmSync(mt.goc, { recursive: true, force: true });
  });

  test(`BT12 cổng ${nguon} ca chung: có dấu dừng ngày mà tệp quyền vắng → vẫn thoát 0 như nay`, () => {
    const mt = nguon === "S09" ? dungMoiTruong("s09-q5", ENV_S09) : dungS10();
    if (nguon === "S09") writeFileSync(mt.tepEnv, ENV_S09.replaceAll("${MT_DU_AN}", join(mt.goc, "du-an.tsv")));
    const ngay = execSync("date +%F", { encoding: "utf8" }).trim();
    writeFileSync(join(mt.goc, "mark", `${nguon.toLowerCase()}-dung-ngay-${ngay}`), ngay);
    const env = {
      [`${envCua}_NODE`]: join(mt.goc, "node-shim"), [`${envCua}_CLI`]: "cli-gia", [`${envCua}_KHO_SNAP`]: mt.kho,
      [`${envCua}_NAP_SCRIPT`]: "bo-nap-gia", [`${envCua}_ENV_TEP`]: mt.tepEnv, [`${envCua}_MARK_DIR`]: join(mt.goc, "mark"),
      [`${envCua}_LOG`]: join(mt.goc, "wrapper.log"), ...(nguon === "S10" && { S10_HASH_DB: mt.bam }),
      QUYEN_THU_TEP: join(mt.goc, "khong-ton-tai.json"),
    };
    const r = chay(wrapper, env);
    assert.equal(r.thoat, 0, `dấu dừng thắng cổng — thoát 0 (được ${r.thoat}): ${r.stderr}`);
    assert.equal(mt.doc(), "", "không gọi nguồn");
    rmSync(mt.goc, { recursive: true, force: true });
  });
}
