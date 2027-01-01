#!/usr/bin/env node
// gai-loi-pham-vi.mjs — E2 (AC-2) của HT99: sáu phép phạm vi phải đỏ đúng chỗ khi khoảng được so có lỗi.
// Mỗi ca dựng một commit gài lỗi ngay trên commit gộp thật của hàng, đưa khoảng ấy qua PHAM_VI_KHOANG. Đối chứng: khoảng thật xanh cùng lượt.
// Phép 2 và 7 có thêm ca danh sách tên nguồn rỗng: phải đỏ, không được xanh vì không có gì để so.
// Chạy trong bản chép tạm; bộ soát tên và docker là bản giả, không chạm DB.
import { join } from "node:path";
import { chay, cuoi, khoTam, moiTruongTenGia, songSong, TEN_GIA } from "./lib/kho-tam.mjs";

const A = "_acceptance";
const PHEP = [
  { so: 1, gop: "ef37bcc6a", lenh: ["node", `${A}/s01-luat-tuan-ghim-danh-sach/probes/pham-vi.mjs`] },
  { so: 2, gop: "be9fc94cd", lenh: ["bash", `${A}/s06-dung-som/probes/soat-ten.sh`] },
  { so: 3, gop: "c644f2a50", lenh: ["bash", `${A}/s06-thu-duoi-lich-va-chon-snapshot/probes/pham-vi.sh`] },
  { so: 5, gop: "aaab1819e", lenh: ["node", `${A}/s06-thu-duoi-snapshot-hong-khong-chan/probes/pham-vi.mjs`] },
  { so: 7, gop: "8b4405212", lenh: ["node", `${A}/sao-luu-ma-hoa-b2/probes/ranh-gioi-luc-gop.mjs`] },
  { so: 10, gop: "6da78b9f6", lenh: ["node", `${A}/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs`] },
];
const NGOAI = "app/src/ht99-gai.ts", TEN = "docs/ht99-gai-ten.md";
// { phép: [[tên ca, tệp gài, chuỗi phải có]] } — phép 2 chỉ soát tên, phép 7 soát ba loại tệp cấm và tên
const GAI = {
  1: [["tệp ngoài ranh giới", { [NGOAI]: "x\n" }, `NGOAI PHAM VI ${NGOAI}`]],
  2: [["tên nguồn", { [TEN]: `chữ ${TEN_GIA} chữ\n` }, `TRUNG (phần thêm) ${TEN}`]],
  3: [["tệp ngoài ranh giới", { [NGOAI]: "x\n" }, `NGOAI PHAM VI ${NGOAI}`]],
  5: [["tệp ngoài ranh giới", { [NGOAI]: "x\n" }, `NGOAI PHAM VI ${NGOAI}`], ["sửa bộ nạp", { "pipeline/import-chotot.mjs": "x\n" }, "SUA BO NAP"]],
  7: [["tệp cấm", { "collector/ht99-gai.ts": "x\n" }, "collector_doi=1"], ["tên nguồn", { [TEN]: `chữ ${TEN_GIA} chữ\n` }, `tệp có tên nguồn: ${TEN}`]],
  10: [["tệp ngoài ranh giới", { [NGOAI]: "x\n" }, `NGOAI PHAM VI ${NGOAI}`], ["sửa script thu", { "scripts/thu-duoi-s06.sh": "x\n" }, "SUA WRAPPER"]],
};
const kho = khoTam("ht99-gai-");
let hong = 0, caDo = 0;
try {
  const env = moiTruongTenGia(kho.goc), rong = moiTruongTenGia(join(kho.goc, "rong"), []);
  const viec = [];
  for (const p of PHEP) {
    const [lenh, ...args] = p.lenh;
    const ca = (ten, khoang, muon, moi = env) => viec.push(async () => ({ p, ten, muon, ...(await chay(lenh, args, { cwd: kho.dir, env: { ...moi, ...(khoang ? { PHAM_VI_KHOANG: khoang } : {}) } })) }));
    ca("đối chứng: khoảng thật", null, null);
    for (const [ten, tep, muon] of GAI[p.so]) ca(ten, `${p.gop}^1..${kho.commitTren(p.gop, tep)}`, muon);
    if (p.so === 2 || p.so === 7) ca("danh sách tên rỗng", null, "TU DIEN RONG", rong);
    ca("khoảng rỗng", `${p.gop}..${p.gop}`, "KHOANG RONG");
  }
  for (const r of await songSong(viec, 8)) {
    const dung = r.muon === null ? r.ma === 0 : r.ma !== 0 && r.out.includes(r.muon);
    if (!dung) hong++; else if (r.muon !== null) caDo++;
    console.log(`${dung ? "đạt" : "HỎNG"} phép ${r.p.so} · ${r.ten} · thoát ${r.ma}${r.muon ? ` · ${dung ? "in" : "THIẾU"} «${r.muon}»` : ""}`);
    if (!dung) console.log(cuoi(r.out));
  }
} finally { kho.xoa(); }
console.log(hong ? `GAI LOI HONG (${hong})` : `GAI LOI OK: ${PHEP.length} phép, ${caDo} ca đỏ đúng chỗ`);
process.exit(hong ? 1 : 0);
