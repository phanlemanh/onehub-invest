#!/usr/bin/env node
// dot-bien.mjs — s01-luat-tuan-ghim-danh-sach AC-9: chín bản phá, mỗi bản phải làm đỏ đúng ca của nó; bản thật 14/14 xanh.
// Chạy trên bản chép trong thư mục tạm — không sửa cây làm việc, không DB, không nạp trang nguồn.
//
//   node _acceptance/s01-luat-tuan-ghim-danh-sach/probes/dot-bien.mjs      (khoảng 2–4 phút: mỗi bản biên dịch một lần)
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { banChep, bienDichVaChay, GIOI_HAN } from "./cay-tam.mjs";

const BO_THU = GIOI_HAN;
const TUAN = "pipeline/scripts/weekly-collect.sh";
const DUNG = '[ -z "$so_item" ] || [ "$so_item" = "0" ]';

const BAN = [
  { ten: "bo-ghim", tep: BO_THU, tu: "  if (!pin) return dirs[dirs.length - 1];\n", sang: "  if (!pin || pin.length > 0) return dirs[dirs.length - 1];\n", ca: "còn 110 căn" },
  { ten: "roi-ve-moi-nhat", tep: BO_THU, tu: "  if (!dirs.includes(pin)) throw new Error(", sang: "  if (!dirs.includes(pin)) return dirs[dirs.length - 1];\n  if (false) throw new Error(", ca: "ném lỗi, không mở trình duyệt" },
  { ten: "tep-id-mat-uu-tien", tep: BO_THU, tu: '    const idFile = process.env.S01_LISTING_ID_FILE ?? "";', sang: '    const idFile = process.env[DISCOVERY_PIN_ENV] ? "" : (process.env.S01_LISTING_ID_FILE ?? "");', ca: "vẫn theo tệp ID" },
  { ten: "khong-dung-o-lo-0", tep: TUAN, tu: DUNG, sang: '[ -z "$so_item" ] || [ "$so_item" = "gia-tri-khong-bao-gio-xay-ra" ]', ca: "lô ra 0 item thì dừng ngay" },
  { ten: "khong-dung-o-lo-khong-dong", tep: TUAN, tu: DUNG, sang: '[ "$so_item" = "0" ]', ca: "lô bị bỏ qua" },
  { ten: "tang-so-lo", tep: TUAN, tu: "for i in $(seq 1 20); do", sang: "for i in $(seq 1 21); do", ca: "vẫn chạy đủ 20 lô" },
  { ten: "khong-xuat-bien-ghim", tep: TUAN, tu: 'export S01_DISCOVERY_SNAPSHOT="$DANH_SACH"', sang: 'DANH_SACH="$DANH_SACH"', ca: "ghim tên bản discovery vừa ghi" },
  { ten: "van-chay-khi-discovery-loi", tep: TUAN, tu: '    echo "$out_discovery"\n    exit 1\n', sang: '    echo "$out_discovery"\n', ca: "discovery lỗi thì dừng" },
  { ten: "bo-dong-bao-khong-lay-ten", tep: TUAN, tu: '    echo "không lấy được tên bản danh sách từ đầu ra discovery — bỏ qua vòng lô chi tiết"', sang: "    :", ca: "discovery không in tên bản" },
];

let doSo = 0;
const don = (t) => rmSync(t, { recursive: true, force: true });

// bản thật: 14/14 xanh trên bản chép không phá
{
  const t = banChep();
  const r = bienDichVaChay(t);
  don(t);
  if (r.bienDich !== 0) {
    console.log(`BẢN THẬT KHÔNG BIÊN DỊCH (${r.out.trim().split("\n")[0]})`);
    doSo++;
  } else if (r.status === 0 && r.xanh.length === 14 && r.do.length === 0) console.log("bản thật: 14/14 xanh");
  else {
    console.log(`BẢN THẬT ĐỎ (mã ${r.status}, ${new Set(r.xanh).size} xanh, ${new Set(r.do).size} đỏ)`);
    doSo++;
  }
}
for (const b of BAN) {
  const t = banChep();
  const f = join(t, b.tep);
  const s = readFileSync(f, "utf8");
  if (!s.includes(b.tu)) {
    console.log(`KHÔNG TÌM THẤY CHỖ PHÁ ${b.ten} trong ${b.tep}`);
    doSo++;
    don(t);
    continue;
  }
  writeFileSync(f, s.replace(b.tu, b.sang));
  const r = bienDichVaChay(t);
  don(t);
  if (r.bienDich !== 0) {
    console.log(`BẢN PHÁ KHÔNG BIÊN DỊCH ${b.ten}: ${r.out.trim().split("\n")[0]}`);
    doSo++;
  } else if (r.status === 0) {
    console.log(`SỐNG ${b.ten}: bản phá vẫn xanh hết`);
    doSo++;
  } else if (!r.do.some((ten) => ten.includes(b.ca))) {
    console.log(`ĐỎ SAI CA ${b.ten}: không thấy ca «${b.ca}» trong các ca đỏ (${new Set(r.do).size} ca đỏ)`);
    doSo++;
  } else console.log(`BẮT ${b.ten}: đỏ đúng ca «${b.ca}» (${new Set(r.do).size} ca đỏ)`);
}
console.log(doSo ? `DOT-BIEN-GHIM ĐỎ (${doSo})` : "DOT-BIEN-GHIM OK");
process.exit(doSo ? 1 : 0);
