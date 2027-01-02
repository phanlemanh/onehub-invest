// ban-pha.mjs — chiều đỏ của ZC43: mỗi bản phá đổi một chỗ trong mã rồi, trên bản chép, chạy đúng ca nêu tên và đòi nó đỏ.
// Không DB, không mạng ngoài, không ghi vào cây kho. Chạy: node _acceptance/s06-trang-hong-khong-mat-ca-muc/probes/ban-pha.mjs
import { execFile } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const REPO = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const QUET = "pipeline/lib/quet-muc-s06.mjs", THU = "pipeline/collect-chotot.mjs", NGAY = "scripts/chotot-daily.sh";
const TEST = ["pipeline/scripts/quet-muc-s06.test.mjs", "pipeline/scripts/s06-thu-do-ca-luot.test.mjs"];
/** [tên, tệp, chuỗi cũ, chuỗi mới, đầu tên ca phải đỏ] */
const PHA = [
  ["AC-1 gặp trang hỏng thì bỏ mục như bản cũ", QUET, "if (!e.trangHong) { lyDo = e.message; break; }", "{ lyDo = e.message; break; }", "một tin hỏng giữa mục"],
  ["AC-1 bỏ cả đoạn 5 tin thay vì một tin", QUET, "CO_TRANG = [50, 25, 5, 1]", "CO_TRANG = [50, 25, 5]", "một tin hỏng giữa mục"],
  ["AC-1 không nhận ra lời của nguồn", THU, "/entity not found/i", "/khong co loi nay/i", "một tin hỏng ở mục thuê Hà Nội"],
  ["AC-1 không ghi tin đã bỏ vào manifest", THU, "`, boTin, do_]", "`, do_]", "một tin hỏng ở mục thuê Hà Nội"],
  ["AC-2 không nghỉ trước lời gọi thêm", QUET, "      await nghi();\n      let ads;", "      let ads;", "mỗi lời gọi thêm đều nghỉ"],
  ["AC-2 không trừ lời gọi thêm", QUET, "nganSach.con -= 1;", "", "hết ngân sách"],
  ["AC-2 trần thấp hơn mức đã duyệt", THU, "LOI_GOI_THEM_TOI_DA = 120", "LOI_GOI_THEM_TOI_DA = 60", "nhiều tin hỏng một lượt"],
  ["AC-2 không dừng khi nhiều trang liền hỏng", QUET, "if (hongLien >= HONG_LIEN_TOI_DA)", "if (false)", "3 trang liền"],
  ["AC-2 nuốt 429 trong lúc chia nhỏ", QUET, "if (e2.dungLuot) throw e2;", "", "403/429 ném qua"],
  ["AC-1 trang con thiếu tin thì bỏ nốt phần còn lại", QUET, "if (ads.length === 0) return;", "if (ads.length < co) return;", "nguồn trả thiếu"],
  ["AC-2 trang lành không xoá dấu hỏng liền", QUET, "hong && so === truoc ? hongLien + 1 : 0", "hongLien + (hong && so === truoc ? 1 : 0)", "trang hỏng xen"],
  ["AC-3 đếm sai số vị trí chưa đọc", QUET, "chuaDoc += o + CO_TRANG[bac] - v;", "chuaDoc += 1;", "hết ngân sách"],
  ["AC-3 lời lỗi nêu trang con", THU, "fetchPage(region, feed, o, limit, page)", "fetchPage(region, feed, o, limit, o / limit)", "429 giữa lúc"],
  ["AC-3 hết lời gọi thêm mà im", QUET, "if (lyDo === null && chuaDoc > 0)", "if (false)", "hết ngân sách"],
  ["AC-3 mục dở mà thoát 0", THU, "process.exitCode = MA_THU_DO;", "", "404 không kèm lời"],
  ["AC-3 lỗi của Hà Nội ghi vào vùng khác", THU, "failed: failed.length, notes, startedAt });\n      console.log(`✅", "failed: failedCaLuot.length, notes, startedAt });\n      console.log(`✅", "404 không kèm lời"],
  ["AC-3 bị chặn giữa mục mà bản thu không mang failed", THU, "failed.push(`${region.city}/${feed.note}: ${e.message}`);", "", "429 giữa lúc"],
  ["AC-4 mã 4 dừng trước khi nạp", NGAY, 'if [ "$THU_RC" -ne 0 ] && [ "$THU_RC" -ne 4 ]', 'if [ "$THU_RC" -ne 0 ]', "lịch hằng ngày: bộ thu thoát 4"],
  ["AC-4 mọi mã đều nạp tiếp", NGAY, 'if [ "$THU_RC" -ne 0 ] && [ "$THU_RC" -ne 4 ]; then exit 1; fi', "", "lịch hằng ngày: thoát 0 như cũ"],
  ["AC-4 nuốt mã 4 ở cuối lượt", NGAY, '[ "$JOB_RC" -ne 0 ] || JOB_RC=$THU_RC', ":", "lịch hằng ngày: bộ thu thoát 4"],
  ["AC-4 mã 4 đè mã của bước sau", NGAY, '[ "$JOB_RC" -ne 0 ] || JOB_RC=$THU_RC', "JOB_RC=$THU_RC", "lịch hằng ngày: thoát 0 như cũ"],
  ["AC-5 tách ghi chú theo vùng (chạy bóng mất lượt)", THU, "    const failed = [];", "    notes.length = 0;\n    const failed = [];", "không trang nào hỏng"],
  ["AC-5 nối chữ vào dòng xong mục (chạy bóng đếm thiếu)", THU, "${feedCount} ads`);", "${feedCount} ads${boTin ? ` · ${boTin}` : \"\"}`);", "một tin hỏng ở mục thuê Hà Nội"],
  ["AC-5 đổi vị trí bắt đầu", QUET, "goi(page * CO_TRANG[0], CO_TRANG[0], page)", "goi((page - 1) * CO_TRANG[0], CO_TRANG[0])", "không trang nào hỏng"],
];
const chay = (goc, ca) => new Promise((giai) => {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  execFile(process.execPath, ["--test", "--test-reporter=tap", ...(ca ? [`--test-name-pattern=^${ca.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")}`] : []), ...TEST.map((t) => join(goc, t))], { env, maxBuffer: 1 << 26, timeout: 120_000 }, (_, out) => giai(String(out)));
});
const goc = mkdtempSync(join(tmpdir(), "zc43-pha-"));
let hong = 0;
try {
  const dung = (i) => {
    const d = join(goc, String(i));
    for (const t of ["pipeline/hang-viec", "pipeline/so-luot-chay", QUET, THU, NGAY, "pipeline/lib/vong-doi.mjs", "scripts/lib/job-step.sh", "pipeline/package.json", ...TEST]) { mkdirSync(dirname(join(d, t)), { recursive: true }); cpSync(join(REPO, t), join(d, t), { recursive: true }); }
    return d;
  };
  const doCa = (out) => [...out.matchAll(/^\s*not ok \d+ - (.*)$/gm)].map((m) => m[1]);
  const xanh = await chay(dung("goc"));
  const soXanh = [...xanh.matchAll(/^\s*ok \d+ - /gm)].length;
  if (doCa(xanh).length > 0 || soXanh < 20) { hong++; console.log(`HỎNG  bản không phá phải xanh trọn: ${soXanh} xanh, đỏ ${JSON.stringify(doCa(xanh))}`); } else console.log(`ĐẠT   bản không phá: ${soXanh} ca xanh`);
  // Bốn bản một lúc: mỗi bản mở tiến trình con, chạy hết cùng lúc thì ca có hạn giờ chập chờn.
  for (let i = 0; i < PHA.length; i += 4) {
    await Promise.all(PHA.slice(i, i + 4).map(async ([ten, tep, cu, moi, ca], k) => {
      const d = dung(i + k);
      const chu = readFileSync(join(d, tep), "utf8");
      if (chu.split(cu).length !== 2) { hong++; console.log(`HỎNG  ${ten}: chuỗi cần phá có ${chu.split(cu).length - 1} lần trong ${tep}`); return; }
      writeFileSync(join(d, tep), chu.replace(cu, () => moi));
      const out = await chay(d, ca);
      const dung1 = doCa(out).some((c) => c.startsWith(ca)) && /ERR_ASSERTION/.test(out) && !/SyntaxError/.test(out);
      if (!dung1) hong++;
      console.log(`${dung1 ? "ĐẠT  " : "HỎNG "} ${ten} → đỏ: ${doCa(out).map((c) => c.slice(0, 40)).join(" | ") || "không ca nào"}`);
    }));
  }
} finally { rmSync(goc, { recursive: true, force: true }); }
console.log(hong === 0 ? `BẢN PHÁ ĐẠT: ${PHA.length}/${PHA.length}` : `BẢN PHÁ HỎNG: ${hong}`);
process.exit(hong === 0 ? 0 : 1);
