#!/usr/bin/env node
// do-truoc.mjs — s01-bat-gia-khoi-dat-phong AC-10 (đỏ trước, xanh sau): tệp test mới chạy trên MÃ CŨ của bộ thu (điểm
// chung với origin/main) phải đỏ đúng 30 ca của hành vi mới và xanh đúng 5 ca giữ hành vi cũ; trên mã mới 35/35 xanh.
// Mỗi ca đỏ được in kèm lý do (dòng lỗi đầu tiên của báo cáo). Mười ca gọi thẳng hàm readPrice, priceOf đỏ trên mã cũ vì mã
// cũ chưa có hàm ấy: chúng không chứng minh hành vi mới bằng chiều đỏ này, chiều đỏ của chúng nằm ở dot-bien.mjs.
// Chạy trên bản chép trong thư mục tạm — không sửa cây làm việc, không DB, không nạp trang nguồn.
//
//   node _acceptance/s01-bat-gia-khoi-dat-phong/probes/do-truoc.mjs      (khoảng 30–60 giây: hai lần biên dịch)
import { execFileSync } from "node:child_process";
import { banChep, bienDichVaChay, docGit, don, BO_THU, repo, SO_CA } from "./cay-tam.mjs";

const base = execFileSync("git", ["-C", repo, "merge-base", "HEAD", "origin/main"], { encoding: "utf8" }).trim();
console.log(`mã cũ lấy tại điểm chung ${base.slice(0, 9)}`);

// Ba mươi ca của hành vi mới — đỏ trên mã cũ (23 ca về chỗ bắt giá, 7 ca về khoá payload và schemaVersion 17).
const DO = [
  "readPrice: có phản hồi khối đặt phòng mang giá",
  "readPrice: chỉ có phản hồi cũ",
  "readPrice: phản hồi mới không có giá",
  "readPrice: cả hai phản hồi đều có giá",
  "readPrice: ca 4 — không có giá nào, danh sách căn tương tự",
  "readPrice: nhánh căn tương tự đứng trước khối giá",
  "readPrice: căn tương tự mang khối giá có cấu trúc",
  "readPrice: trang giả cũ",
  "readPrice: giá không hợp lệ",
  "priceOf: trả chuỗi giá hoặc null",
  "collectBatch: ca 1 —",
  "collectBatch: ca 2 — số đo nguồn",
  "collectBatch: ba căn ba nguồn giá",
  "collectBatch: ca 4 — không có giá nào, lịch không có cửa sổ",
  "collectBatch: ca 4 — danh sách căn tương tự có giá",
  "collectBatch: ca 4 — không có giá, lịch có cửa sổ",
  "collectBatch: ca 4 — nạp lại vẫn không có giá",
  "collectBatch (tệp ID): trang chỉ có phản hồi khối đặt phòng",
  "collectBatch (tệp ID): trang trống lần đầu",
  "collect (trang giả): ca 3",
  "collect (trang giả): phản hồi khối đặt phòng không tới",
  "collect (trang giả): thời gian chờ",
  "pdpBookIt: hàng đợi bản danh sách",
  "pdpBookIt: phản hồi không tới",
  "pdpBookIt: lối tệp ID",
  "pdpBookIt: lối nạp lại trang trống",
  "pdpBookIt: lối nạp lại theo cửa sổ",
  "thân lỗi (tệp ID)",
  "chiều ngược: khối đặt phòng có hình căn",
  "manifest: bộ lập lịch thật ghi schemaVersion 17",
];
// Năm ca giữ hành vi cũ — xanh trên cả hai bản (ca canh hồi quy).
const GIU = [
  "collectBatch: ca 2 — chỉ phản hồi cũ mang giá",
  "collectBatch: ca 4 — không có giá nào → item vẫn được ghi",
  "collect (trang giả): địa chỉ trang mang cửa sổ ngày",
  "thân lỗi (hàng đợi)",
  "manifest: bộ thu không khai schemaVersion vẫn ghi 4",
];
if (DO.length + GIU.length !== SO_CA) {
  console.log(`DO-TRUOC ĐỎ (khai báo ${DO.length + GIU.length} ca khác số ca của tệp test ${SO_CA})`);
  process.exit(1);
}

/** Lý do đỏ của từng ca: dòng lỗi đầu tiên (và hai dòng giá trị khi có) ngay sau tên ca trong phần in lại của báo cáo. */
const lyDo = (out) => {
  const l = out.split("\n");
  const m = new Map();
  for (let i = 0; i < l.length; i++) {
    if (!l[i].startsWith("✖ ") || l[i].startsWith("✖ failing tests:")) continue;
    const ten = l[i].replace(/^✖ (?:\d+ - )?/u, "").replace(/ \(\d+(\.\d+)?ms\)$/u, "").trim();
    // Lần đầu tên ca in ở cây kết quả (chưa có lỗi đi kèm); lần in lại dưới «failing tests» mới có dòng lỗi.
    if (m.get(ten)) continue;
    const sau = l.slice(i + 1, i + 12);
    const dongLoi = sau.find((x) => /^\s+(AssertionError|TypeError|ReferenceError|Error) \[/u.test(x) || /^\s+(AssertionError|TypeError|ReferenceError|Error)(:|$)/u.test(x)) ?? "";
    const giaTri = sau
      .filter((x) => /^\s+[+-] /.test(x) && !/^\s+[+-] (actual|expected|- expected)/u.test(x))
      .slice(0, 2)
      .map((x) => x.trim())
      .join(" ");
    m.set(ten, `${dongLoi.trim().slice(0, 150)}${giaTri ? ` ${giaTri.slice(0, 160)}` : ""}`);
  }
  return m;
};

let doSo = 0;
const kiem = (nhan, dk, chiTiet) => {
  if (dk) console.log(`đạt: ${nhan} — ${chiTiet}`);
  else {
    console.log(`ĐỎ: ${nhan} — ${chiTiet}`);
    doSo++;
  }
};

{
  const t = banChep({ [BO_THU]: docGit(base, BO_THU) });
  const r = bienDichVaChay(t);
  don(t);
  const doSet = r.do;
  const xanhSet = r.xanh;
  const dung = doSet.length === DO.length && DO.every((c) => doSet.filter((n) => n.includes(c)).length === 1);
  const giu = xanhSet.length === GIU.length && GIU.every((c) => xanhSet.filter((n) => n.includes(c)).length === 1);
  kiem(
    "mã cũ: đúng 30 ca đỏ, mỗi ca đỏ là một ca của hành vi mới",
    r.status !== 0 && r.bienDich === 0 && dung,
    `${doSet.length} ca đỏ${dung ? "" : ` — lệch: ${doSet.filter((n) => !DO.some((c) => n.includes(c))).join(" | ") || DO.filter((c) => !doSet.some((n) => n.includes(c))).join(" | ")}`}`,
  );
  kiem("mã cũ: đúng 5 ca xanh, đều là ca giữ hành vi cũ", giu, `${xanhSet.length} ca xanh: ${xanhSet.map((n) => n.slice(0, 44)).join(" · ")}`);
  const ld = lyDo(r.out);
  const thieuHam = doSet.filter((n) => /phải xuất hàm (readPrice|priceOf)/u.test(ld.get(n) ?? ""));
  kiem("mã cũ: đúng 10 ca đỏ chỉ vì chưa có hàm đọc giá, 20 ca đỏ vì hành vi", thieuHam.length === 10 && doSet.length - thieuHam.length === 20, `${thieuHam.length} ca thiếu hàm, ${doSet.length - thieuHam.length} ca vì hành vi`);
  for (const c of DO) {
    const ten = doSet.find((n) => n.includes(c));
    console.log(`   ✖ ${ten?.slice(0, 96)} ← ${ld.get(ten ?? "") ?? "(không đọc được lý do)"}`);
  }
}
{
  const t = banChep();
  const r = bienDichVaChay(t);
  don(t);
  kiem(`mã mới: ${SO_CA}/${SO_CA} xanh`, r.status === 0 && r.bienDich === 0 && r.xanh.length === SO_CA && r.do.length === 0, `${r.xanh.length} xanh, ${r.do.length} đỏ`);
}
console.log(doSo ? `DO-TRUOC ĐỎ (${doSo})` : "DO-TRUOC OK");
process.exit(doSo ? 1 : 0);
