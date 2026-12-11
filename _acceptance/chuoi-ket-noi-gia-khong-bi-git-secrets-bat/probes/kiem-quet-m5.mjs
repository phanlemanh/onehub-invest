#!/usr/bin/env node
// E6 (AC-6): đọc sổ lượt quét git secrets do phiên M5 trả (evidence/quet-m5.json).
// Khuôn sổ (chỉ tệp:dòng, không giá trị; không có ký tự @ nào):
//   { "luot": [
//     { "vai": "goc",   "sha": "<40 hex, đầu 798a7c734>", "gio": "<ISO UTC>", "phien": "<tên phiên M5>", "lenh": "git secrets --scan", "ma_thoat": <số>, "dong": ["tệp:dòng", …] },
//     { "vai": "nhanh", "sha": "<40 hex, sha nhánh>",     "gio": "…",         "phien": "…",            "lenh": "git secrets --scan", "ma_thoat": <số>, "dong": ["tệp:dòng", …] } ] }
// Lượt nhánh ghi MỌI dòng git secrets báo, kể cả dòng trong phạm vi miễn. Probe lọc bằng chính hàm duocMien của luật (sổ
// d-20261211T043006Z-11: vật máy ghi + ba probe đích danh); danh sách cho phép của M5 không đổi.
// Đạt khi: hai lượt cùng lệnh; lượt gốc ra đúng 13 cặp của muoi-ba-dong.json; lượt nhánh 0 dòng ngoài phạm vi miễn, mã thoát 0
// khi không còn dòng nào, mã thoát 1 chỉ chấp nhận khi mọi dòng thuộc phạm vi miễn; sha nhánh là tổ tiên
// của HEAD và git diff từ đó tới HEAD chỉ chạm tệp của hồ sơ này (sổ, bằng chứng, báo cáo) hay bản đồ máy sinh; luật ở đây vẫn ra 0
// trên HEAD. Sổ vắng, thiếu trường, có @, hay cây đổi sau lượt quét → thoát 1.
// Chạy: node _acceptance/chuoi-ket-noi-gia-khong-bi-git-secrets-bat/probes/kiem-quet-m5.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../../..");
const SLUG = "chuoi-ket-noi-gia-khong-bi-git-secrets-bat";
const SO = path.join(ROOT, "_acceptance", SLUG, "evidence/quet-m5.json");
const DS = JSON.parse(readFileSync(path.join(HERE, "muoi-ba-dong.json"), "utf8"));
const DUOC_DOI = [new RegExp(`^_acceptance/${SLUG}/`), /^PRODUCT-MAP\.md$/, /^LO-TRINH\.html$/];

const loi = [];
const can = (dk, msg) => { if (!dk) loi.push(msg); return dk; };

async function main() {
  const { duocMien, quetCay } = await import(pathToFileURL(path.join(ROOT, "scripts/lib/chuoi-ket-noi-gia.mjs")).href);
  if (!existsSync(SO)) { console.log(`sổ vắng: _acceptance/${SLUG}/evidence/quet-m5.json`); console.log("E6 FAIL"); process.exitCode = 1; return; }
  const tho = readFileSync(SO, "utf8");
  can(!tho.includes("@"), "sổ có ký tự @ — không được chép giá trị");
  let so;
  try { so = JSON.parse(tho); } catch { can(false, "sổ không phải JSON"); }
  const luot = Array.isArray(so?.luot) ? so.luot : [];
  const goc = luot.find((x) => x?.vai === "goc");
  const nhanh = luot.find((x) => x?.vai === "nhanh");
  for (const [ten, l] of [["gốc", goc], ["nhánh", nhanh]]) {
    if (!can(l, `thiếu lượt ${ten}`)) continue;
    can(/^[0-9a-f]{40}$/.test(l.sha ?? ""), `lượt ${ten}: sha không đủ 40 ký tự hex`);
    can(!Number.isNaN(Date.parse(l.gio ?? "")) && /T.*Z$/.test(l.gio ?? ""), `lượt ${ten}: thiếu giờ ISO UTC`);
    can(typeof l.phien === "string" && l.phien.trim() !== "", `lượt ${ten}: thiếu tên phiên`);
    can(typeof l.lenh === "string" && l.lenh.includes("git secrets"), `lượt ${ten}: thiếu lệnh git secrets`);
    can(Number.isInteger(l.ma_thoat), `lượt ${ten}: thiếu mã thoát`);
    can(Array.isArray(l.dong) && l.dong.every((d) => /^[^:\s]+:\d+$/.test(d)), `lượt ${ten}: dòng phải là danh sách tệp:dòng`);
  }
  if (goc && nhanh) {
    can(goc.lenh === nhanh.lenh, "hai lượt không cùng lệnh");
    can((goc.sha ?? "").startsWith(DS.goc), `lượt gốc không chạy trên ${DS.goc}`);
    const ra = [...new Set(goc.dong ?? [])].sort();
    const mong = [...DS.dong].sort();
    const thua = ra.filter((x) => !mong.includes(x));
    const thieu = mong.filter((x) => !ra.includes(x));
    can(!thua.length && !thieu.length, `lượt gốc lệch 13 dòng: thừa ${thua.join(", ") || "—"}; thiếu ${thieu.join(", ") || "—"}`);
    const dongNhanh = nhanh.dong ?? [];
    const ngoaiMien = dongNhanh.filter((d) => !duocMien(d.replace(/:\d+$/, "")));
    can(ngoaiMien.length === 0, `lượt nhánh còn ${ngoaiMien.length} dòng ngoài phạm vi miễn: ${ngoaiMien.join(", ")}`);
    can(nhanh.ma_thoat === (dongNhanh.length ? 1 : 0), `lượt nhánh thoát ${nhanh.ma_thoat}, mong ${dongNhanh.length ? 1 : 0} với ${dongNhanh.length} dòng`);
    const toTien = spawnSync("git", ["-C", ROOT, "merge-base", "--is-ancestor", nhanh.sha, "HEAD"]).status === 0;
    if (can(toTien, "sha nhánh không phải tổ tiên của HEAD")) {
      const doi = execFileSync("git", ["-C", ROOT, "diff", "--name-only", nhanh.sha, "HEAD"], { encoding: "utf8" }).split("\n").filter(Boolean);
      const ngoai = doi.filter((t) => !DUOC_DOI.some((re) => re.test(t)));
      can(!ngoai.length, `cây đổi sau lượt quét: ${ngoai.join(", ")}`);
      console.log(`tệp đổi từ sha nhánh tới HEAD: ${doi.length} (ngoài hồ sơ và bản đồ máy sinh: ${ngoai.length})`);
    }
    console.log(`lượt gốc ${goc.sha?.slice(0, 12)} — ${goc.gio} — ${goc.phien}: ${(goc.dong ?? []).length} dòng, thoát ${goc.ma_thoat}`);
    const nMien = (nhanh.dong ?? []).filter((d) => duocMien(d.replace(/:\d+$/, ""))).length;
    console.log(`lượt nhánh ${nhanh.sha?.slice(0, 12)} — ${nhanh.gio} — ${nhanh.phien}: ${(nhanh.dong ?? []).length} dòng (${nMien} trong phạm vi miễn), thoát ${nhanh.ma_thoat}`);
  }
  const conLai = quetCay({ root: ROOT, rev: "HEAD" });
  can(conLai.length === 0, `luật ở đây ra ${conLai.length} dòng ngoài phạm vi miễn trên HEAD`);
  for (const l of loi) console.log(`LỖI ${l}`);
  console.log(loi.length ? "E6 FAIL" : "E6 OK");
  process.exitCode = loi.length ? 1 : 0;
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.log(`E6 FAIL — ${e?.message ?? e}`); process.exitCode = 1; });
}
