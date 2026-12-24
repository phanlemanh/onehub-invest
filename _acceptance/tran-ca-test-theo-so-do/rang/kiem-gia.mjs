// kiem-gia.mjs — đứng thay scripts/kiem-tin-rao-gan-khu-vuc.mjs trong lượt con: in đúng các dòng ca KDM đòi rồi thoát đúng mã, không nối DB.
// Cảnh (`canh` trong RANG_CFG): nhanh · cham (đợi choMs rồi mới in) · treo (không bao giờ xong) · sai-ma (thoát 7, in như một lỗi thật).
import { appendFileSync, readFileSync } from "node:fs";

const cfg = JSON.parse(readFileSync(process.env.RANG_CFG, "utf8"));
appendFileSync(cfg.ghi, `${JSON.stringify({ k: "song", ca: process.env.RANG_CA, con: process.ppid, chau: process.pid })}\n`);
const h = "0".repeat(32);
const MOI = ["S03", "S03", "S05", "S05", "S06", "S06"].map((s, i) => `mồi ${s} offer_gia${i} → khu`);
const TIN = "FAIL 6 tin trỏ khu vực không hợp lệ hay khu vực mồi: offer_gia0, offer_gia1, offer_gia2, offer_gia3, offer_gia4, offer_gia5";
const THUONG = ["ok   trạng thái trước có 6 tin mồi trỏ khu vực không hợp lệ (+ 3 tin thật)", "kiem-tin-rao-gan: PASS"];
const KHONG_SUA = [...MOI, TIN, ...["S03", "S05", "S06"].map((s) => `FAIL ${s}: 2 tin mồi → 0 về phường cũ`)];
const MO_LOC = [...MOI, TIN];
const khoi = (ten, ma, dong) => [`── chiều ${ten}`, ...dong, `── hết chiều ${ten}: mã ${ma}`];
const RA = {
  // Ba lệnh lẻ của bản test trước HT83: đối chứng «bản gốc» còn gọi chúng.
  "--thu": [0, THUONG],
  "--thu --pha khong-sua": [1, KHONG_SUA],
  "--thu --pha mo-loc": [1, MO_LOC],
  // HT83: KDM-AC-3 gọi một lượt con, ba chiều in thành ba khối, mỗi khối mang mã riêng; mã chung 0.
  "--thu --ba-chieu": [0, [...khoi("thường", 0, THUONG), ...khoi("không sửa", 1, KHONG_SUA), ...khoi("mở lọc", 1, MO_LOC)]],
  "--thu --pha bo-099": [1, ["FAIL lượt nền: 5 tin có phường hợp lệ ở DB thật bị gỡ hay đổi khu vực"]],
  "--phan-xu": [0, [`ok   bộ phân xử sau napPhatBieu bằng bản DB đang chạy (resolve_offer_area_du_an(text[]) ${h} · resolve_offer_fields(text[]) ${h})`,
    "ok   DB chưa có phần chèn 068, 099: napPhatBieu không cấy thêm phần chèn"]],
  "--phan-xu --pha bo-099": [1, ["FAIL bộ phân xử sau napPhatBieu khác bản DB đang chạy: resolve_offer_fields(text[]) (lệch)"]],
  "--phan-xu --pha bo-tra-du-an": [1, ["FAIL bộ phân xử sau napPhatBieu khác bản DB đang chạy: resolve_offer_area_du_an(text[]) (lệch)"]],
};
const lenh = process.argv.slice(2).join(" ");
if (!RA[lenh]) { console.log(`kiem-gia: không biết lệnh «${lenh}»`); process.exit(9); }
const [ma, dong] = RA[lenh];
if (cfg.canh === "treo") { console.log("đang đọc lại kho bài"); setInterval(() => {}, 1000); }
else if (cfg.canh === "sai-ma") { console.log("FAIL lỗi thật của mã"); process.exit(7); }
else { if (cfg.canh === "cham") await new Promise((r) => { setTimeout(r, cfg.choMs); }); console.log(dong.join("\n")); process.exit(ma); }
