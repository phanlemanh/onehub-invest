#!/usr/bin/env node
// bo-thu-cu.mjs — BT35 E5: mọi tệp thử có nhập mã sổ lượt chạy, dò bằng chữ rồi so với danh sách viết trước; so từng tệp với mã cũ.
//   (không đối số)     dò, so danh sách, so số ca và dòng bị bớt; chiều đỏ trên bản sao trong bộ nhớ
//   --ds pipeline|app  in danh sách tệp cho chay.sh, đường tính từ gốc kho (pipeline) hay từ app/
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const KHO = path.resolve(import.meta.dirname, "../../..");
const SHA_CU = "9ea91f1cde34ba672dd706a63118e06d6c8e33a9";
const S = "pipeline/scripts/so-luot-chay";
/** Mười hai tệp nhập mã sổ lúc mở vòng. */
const CU = [`${S}.test.mjs`, `${S}-thuan.test.mjs`, `${S}-moi-job.test.mjs`, `${S}-moi-job-thuan.test.mjs`, `${S}-ket-luot.test.mjs`, `${S}-ket-luot-thuan.test.mjs`,
  "pipeline/scripts/lich-nguon-kho-vao-db.test.mjs", "pipeline/scripts/hang-viec-bong.test.mjs", "pipeline/scripts/hang-viec-bong-thuan.test.mjs",
  "scripts/canh-bao-bang-job.test.mjs", "app/tests/luot-chay.test.tsx", "app/tests/luot-chay-thuan.test.tsx"].sort();
const MOI = [`${S}-them-buoc.test.mjs`, `${S}-them-buoc-thuan.test.mjs`];
/** Dòng của mã cũ được phép mất: chỉ câu báo lệch tệp bọc và chiều đỏ ghim nó. */
const CHO_PHEP = {
  [`${S}-thuan.test.mjs`]: [
    '  assert.deepEqual(goi, khai.steps.map((b) => [khai.job, b]), "SLC-AC-7 chuỗi bước lệch tệp bọc");',
    "    assert.throws(() => kiemChuoiBuoc(`${chu}\\n${dong}\\n`, khai), /SLC-AC-7 chuỗi bước lệch tệp bọc/, `lọt: ${cach}`);",
  ],
  [`${S}-moi-job-thuan.test.mjs`]: [
    "  if (lech) throw new Error(`SLM-AC-7 chuỗi bước lệch tệp bọc: ${m.ten ?? m.schedule}`);",
    "    const doi = new RegExp(`SLM-AC-7 chuỗi bước lệch tệp bọc: ${m.ten ?? m.schedule}$`);",
  ],
};
const git = (...a) => execFileSync("git", ["-C", KHO, ...a], { encoding: "utf8", maxBuffer: 1 << 28 });
const doc = (tep) => readFileSync(path.join(KHO, tep), "utf8");

if (process.argv[2] === "--ds") {
  const app = process.argv[3] === "app";
  console.log(CU.filter((t) => t.startsWith("app/") === app).map((t) => (app ? t.slice(4) : t)).join("\n"));
  process.exit(0);
}

const dem = (chu, rx) => (chu.match(rx) ?? []).length;
const demDong = (ds) => ds.reduce((m, d) => m.set(d, (m.get(d) ?? 0) + 1), new Map());
function so(tep, truoc, sau) {
  const [ca, caSau] = [truoc, sau].map((c) => dem(c, /^\s*test\(/gm));
  if (caSau < ca) throw new Error(`BT35 mất ca thử ở ${tep}: ${ca} → ${caSau}`);
  const RX = /\b(?:skip|todo|only)\b/g;
  if (dem(sau, RX) > dem(truoc, RX)) throw new Error(`BT35 có skip, todo hay only mới ở ${tep}`);
  const con = demDong(sau.split("\n"));
  const phep = demDong(CHO_PHEP[tep] ?? []);
  const mat = [...demDong(truoc.split("\n"))].filter(([d, n]) => n - (con.get(d) ?? 0) > (phep.get(d) ?? 0)).map(([d]) => d.trim());
  if (mat.length) throw new Error(`BT35 dòng ngoài danh sách bị bớt ở ${tep}: ${mat.join(" ⏎ ")}`);
  return `${path.basename(tep)}: ca ${ca} → ${caSau}`;
}

try {
  const NHAP = /(?:from\s+|import\(\s*|["'`(/])[^"'`\n]*so-luot-chay\//;
  const thay = git("ls-files", "-co", "--exclude-standard", "pipeline", "scripts", "app/tests").split("\n")
    .filter((t) => /\.test\.(?:mjs|tsx?)$/.test(t) && NHAP.test(doc(t))).sort();
  const mong = [...CU, ...MOI].sort();
  if (JSON.stringify(thay) !== JSON.stringify(mong)) throw new Error(`BT35 danh sách tệp thử lệch: dò thấy ${thay.length}, viết trước ${mong.length}; khác ở ${[...thay, ...mong].filter((t) => thay.includes(t) !== mong.includes(t)).join(", ")}`);
  for (const tep of CU) {
    const truoc = git("show", `${SHA_CU}:${tep}`);
    const sau = doc(tep);
    console.log(so(tep, truoc, sau));
    // Bỏ một dòng khẳng định có từ trước: phải đỏ và gọi đúng dòng ấy.
    const dong = sau.split("\n");
    const goc = new Set(truoc.split("\n"));
    const d = dong.find((x) => /^\s+assert\..*;?$/.test(x) && goc.has(x) && dong.indexOf(x) === dong.lastIndexOf(x));
    let cau = "";
    try {
      so(tep, truoc, dong.filter((x) => x !== d).join("\n"));
    } catch (e) {
      cau = e.message;
    }
    if (!d || !cau.startsWith("BT35 dòng ngoài danh sách bị bớt") || !cau.includes(d.trim())) throw new Error(`chiều đỏ lọt ở ${tep}: «${cau}»`);
  }
  console.log(`BT35-AC-5 phần chữ đạt: dò được ${thay.length} tệp thử nhập mã sổ, ${CU.length} tệp có từ trước không mất ca; dòng bớt chỉ là câu báo lệch tệp bọc`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
