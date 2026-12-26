// chay-hai-phia.mjs <E5..E9> — bàn thử hai phía: tệp quyền do bước phát THẬT sinh từ DB của lượt, khối thu THẬT (tệp bọc, tệp thu, cli.js)
// đọc nó trong hộp thử, nhà cung cấp giả đếm lời gọi. Thoát 0 khi mọi vế đúng, kể cả các chiều đỏ. Không in khoá đơn vị S05.
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { coTep, LOI_VAO } from "./loi-vao.mjs";
import { DB_CHET, dungKhuon, GOC, moHop } from "./nha-gia.mjs";

const pg = createRequire(path.join(GOC, "pipeline/package.json"))("pg");
const E = process.argv[2];
const url = process.env.DATABASE_URL ?? "";
if (!/\/oneinvest_suite_[a-z0-9_]+$/.test(url.split("?")[0])) { console.error("chay-hai-phia: DATABASE_URL không phải DB của lượt — dừng"); process.exit(2); }

const NGUOI_DOC = path.join(GOC, "collector/contract/quyen-thu.mjs");
const HAN = 24 * 3600;
const tam = mkdtempSync(path.join(tmpdir(), "bt12-"));
const c = new pg.Client({ connectionString: url });
const loi = [];
const kiem = (dung, cau) => { console.log(`${dung ? "đúng" : "SAI"}: ${cau}`); if (!dung) loi.push(cau); return dung; };
const NHOM_S05 = ["https://nguon-gia.invalid/nhom/mot", "https://nguon-gia.invalid/nhom/hai"];
const che = (s) => NHOM_S05.reduce((x, k, i) => x.replaceAll(k, `«nhóm S05 ${i + 1}»`), s);

// ---------- sổ nguồn và bước phát ----------
const MA = ["S01", "S02", "S03", "S05", "S06", "S07", "S08", "S09", "S10", "S16", "S17"];
/** Đặt lại sổ: mọi nguồn được thu, S16 tạm dừng, S17 nháp, S05 hai nhóm, S06 hai vùng; rồi áp `doi` {S0x: status}, `donVi` {khoá: status}. */
async function datSo(doi = {}, donVi = {}) {
  for (const ma of MA) {
    const st = doi[ma] ?? ({ S16: "paused", S17: "draft" }[ma] ?? "active");
    await c.query(`INSERT INTO source_registry (code, real_name, label_vi, status, reason) VALUES ($1, $1, 'thử', $2, $3)
      ON CONFLICT (code) DO UPDATE SET status = EXCLUDED.status, reason = EXCLUDED.reason`, [ma, st, st === "active" ? null : "bàn thử"]);
  }
  await c.query("DELETE FROM source_groups WHERE source_code IN ('S05', 'S06')");
  const dv = [...NHOM_S05.map((k) => ["S05", k, {}]), ["S06", "hanoi", { region_v2: 12000, cityCode: "vn-hanoi" }], ["S06", "hcmc", { region_v2: 13000, cityCode: "vn-hcmc" }]];
  for (const [ma, k, p] of dv) {
    const st = donVi[k] ?? "active";
    await c.query("INSERT INTO source_groups (source_code, group_key, name, status, reason, params) VALUES ($1, $2, 'thử', $3, $4, $5)", [ma, k, st, st === "active" ? null : "bàn thử", JSON.stringify(p)]);
  }
}
/** Một việc giả cho các lối lấy danh sách việc từ DB. */
async function moiViec() {
  await c.query("INSERT INTO airdna_markets (airdna_id, name, country_code) VALUES ('1', 'thử', 'vn') ON CONFLICT DO NOTHING");
  await c.query("INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('ban-thu', 'hanoi', 'gia', '{}') ON CONFLICT DO NOTHING");
  await c.query(`INSERT INTO stg_chotot_ads (list_id, region_v2, city_code, category, ad_type, list_time, payload, snapshot_id)
    VALUES (1, 12000, 'vn-hanoi', 1010, 'u', now(), '{"account_id": 1}', 'ban-thu') ON CONFLICT DO NOTHING`);
}
let demPhat = 0;
/** Chạy bước phát thật; `tuoi` giây thì lùi phat_luc, không đổi trường nào khác. */
function phatThat(tuoi = 0) {
  const tep = path.join(tam, `quyen-${++demPhat}.json`);
  const r = spawnSync(process.execPath, [path.join(GOC, "pipeline/lib/quyen-thu/phat.mjs")], { encoding: "utf8", env: { ...process.env, DATABASE_URL: url, QUYEN_THU_TEP: tep } });
  if (r.status !== 0) throw new Error(`bước phát hỏng: ${r.stderr}`);
  const t = JSON.parse(readFileSync(tep, "utf8"));
  if (tuoi) t.phat_luc = new Date(Date.parse(t.phat_luc) - tuoi * 1000).toISOString();
  return JSON.stringify(t);
}

// ---------- chạy các lối vào ----------
let khuon;
const hop = new Map();
async function moCacHop(ds = LOI_VAO) {
  khuon = dungKhuon(path.join(tam, "khuon"));
  for (const [i, l] of ds.entries()) hop.set(l.ten, await moHop(khuon, path.join(tam, `hop-${i}`)));
}
/** Chạy các lối, bốn lối một lúc; mỗi lối một hộp nên không chung trạng thái. */
async function chayCac(ds, opt) {
  const kq = new Map();
  const hang = [...ds];
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let l = hang.shift(); l; l = hang.shift()) {
      const h = hop.get(l.ten);
      kq.set(l.ten, coTep(h.hop, l) ? await h.chay(["bash", l.tep(h.hop)], opt) : { thieu: true, ma: null, goi: [], ban: [], ra: "" });
    }
  }));
  return kq;
}
const moTa = (k) => (k.thieu ? "thiếu tệp bọc" : `mã ${k.ma}, ${k.goi.length} lời gọi, ${k.ban.length} bản thu`);
const dongCuoi = (k) => che(k.ra.trim().split("\n").filter(Boolean).slice(-2).join(" ⏎ ")).slice(0, 260);
const soi = (dung, cau, k) => { if (!kiem(dung && !k.thieu, `${cau} — ${moTa(k)}`) && !k.thieu) console.log(`    ${dongCuoi(k)}`); };
const donViGoi = (k) => [...new Set(k.goi.map((g) => g.don_vi).filter(Boolean))].sort();
/** Dòng nói quyền của nguồn `ma` với lý do `ly`: mỗi lượt đúng một. */
const dongLyDo = (k, ma, ly) => k.ra.split("\n").filter((d) => d.includes(ma) && ly.test(d));

/** Người đọc bọc ngoài: mọi câu hỏi trả như thật, riêng danh sách đơn vị đổi tên trường khoa thành ma. */
const BOC_SAI_KHUON = `import { spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
const r = spawnSync(process.execPath, [fileURLToPath(new URL("./quyen-thu-that.mjs", import.meta.url)), ...process.argv.slice(2)], { encoding: "utf8" });
process.stderr.write(r.stderr);
const liet = process.argv.includes("--don-vi-chay") && r.status === 0;
process.stdout.write(liet ? JSON.stringify(JSON.parse(r.stdout).map(({ khoa, ...d }) => ({ ma: khoa, ...d }))) + "\\n" : r.stdout);
process.exit(r.status ?? 2);
`;

const EV = {
  // AC-4: người đọc, mười ba ca.
  async E5() {
    if (!kiem(existsSync(NGUOI_DOC), "có người đọc collector/contract/quyen-thu.mjs")) return;
    let noi = 0;
    const cong = net.createServer((s) => { noi++; s.destroy(); });
    await new Promise((r) => cong.listen(0, "127.0.0.1", r));
    cong.unref(); // cổng đếm không được giữ tiến trình sống khi phép đo đã xong
    const tep = path.join(tam, "quyen-thu.json");
    // Chạy bất đồng bộ: cổng đếm nằm trong chính tiến trình này, spawnSync thì nó không nhận được kết nối.
    const doc = (doiSo, nguoiDoc = NGUOI_DOC) => new Promise((xong) => {
      const p = spawn(process.execPath, [nguoiDoc, ...doiSo], { env: { PATH: process.env.PATH, HOME: tam, QUYEN_THU_TEP: tep, DATABASE_URL: `postgres://x:x@127.0.0.1:${cong.address().port}/oneinvest` } });
      let out = ""; let err = "";
      p.stdout.on("data", (d) => (out += d)); p.stderr.on("data", (d) => (err += d));
      p.on("close", (status) => { let j = null; try { j = JSON.parse(out.trim()); } catch { /* không phải JSON */ } xong({ status, j, out, err }); });
    });
    await datSo({ S08: "paused" }, { hcmc: "paused", [NHOM_S05[1]]: "paused" });
    const tuoi = (s) => phatThat(s);
    const doiTep = (f) => { const t = JSON.parse(phatThat(120)); f(t); return JSON.stringify(t); };
    // [tên, nội dung tệp (null = vắng), đối số, mã thoát, ly_do, tuổi mong (null = không kiểm)]
    const bang = [
      ["được thu", tuoi(120), ["S01"], 0, "chay", 120],
      ["không được thu", tuoi(120), ["S08"], 3, "nguon-paused", 120],
      ["nguồn vắng trong tệp", tuoi(120), ["S99"], 3, "nguon-khong-co", 120],
      ["đơn vị được", tuoi(120), ["S06", "--don-vi", "hanoi"], 0, "chay", 120],
      ["đơn vị dừng", tuoi(120), ["S05", "--don-vi", NHOM_S05[1]], 3, "don-vi-paused", 120],
      ["đơn vị vắng", tuoi(120), ["S06", "--don-vi", "khong-co"], 3, "don-vi-khong-co", 120],
      ["tệp vắng", null, ["S01"], 2, "quyen-vang", null],
      ["JSON hỏng", tuoi(120).slice(0, 60), ["S01"], 2, "quyen-hong", null],
      ["phiên bản lạ", doiTep((t) => { t.schemaVersion = 2; }), ["S01"], 2, "phien-ban-la", null],
      ["giờ tương lai", tuoi(-3600), ["S01"], 2, "gio-tuong-lai", null],
      ["ngay dưới hạn", tuoi(HAN - 60), ["S01"], 0, "chay", HAN - 60],
      ["ngay trên hạn", tuoi(HAN + 5), ["S01"], 2, "quyen-qua-han", HAN + 5],
    ];
    const chayCa = async ([ten, noiDung, doiSo, ma, ly, t], nguoiDoc) => {
      rmSync(tep, { force: true });
      const lui = Date.now();
      if (noiDung !== null) writeFileSync(tep, noiDung);
      const r = await doc(doiSo, nguoiDoc);
      const lyRa = r.j?.ly_do ?? (r.err.includes(ly) ? ly : null); // mã 2 có thể nói lý do ở stderr như vong-doi.mjs
      // Tệp phát lúc lập bảng, nên tuổi thật cộng thêm thời gian đã trôi.
      const troi = t === null ? 0 : (lui - Date.parse(JSON.parse(noiDung).phat_luc)) / 1000;
      const tuoiDung = t === null || (Math.abs((r.j?.tuoi_giay ?? NaN) - troi) <= 5 && troi - t < 55);
      const loKhoa = NHOM_S05.some((k) => (r.out + r.err).includes(k));
      return { ten, dung: r.status === ma && lyRa === ly && tuoiDung && !loKhoa, r, lyRa };
    };
    for (const ca of bang) {
      const k = await chayCa(ca);
      kiem(k.dung, `${k.ten}: mã ${k.r.status}, ${k.lyRa}, tuổi ${k.r.j?.tuoi_giay ?? "—"}`);
    }
    // Ca 13: liệt đơn vị được thu, bằng nhau từng phần tử với sổ.
    writeFileSync(tep, phatThat());
    for (const ma of ["S05", "S06"]) {
      const so = (await c.query("SELECT group_key AS khoa, params AS tham_so FROM source_groups WHERE source_code = $1 AND status = 'active' ORDER BY id", [ma])).rows;
      const r = await doc([ma, "--don-vi-chay"]);
      kiem(r.status === 0 && JSON.stringify(r.j) === JSON.stringify(so.map((x) => ({ khoa: x.khoa, tham_so: Object.fromEntries(["cityCode", "region", "region_v2"].filter((k) => k in x.tham_so).map((k) => [k, x.tham_so[k]])) }))), `liệt đơn vị ${ma}: ${so.length} đơn vị bật, mã ${r.status}`);
    }
    kiem(noi === 0, `${noi} kết nối tới cổng DATABASE_URL`);
    // Chiều đỏ: gỡ hạn khỏi bản sao người đọc thì ca trên hạn trả 0.
    const goc = readFileSync(NGUOI_DOC, "utf8");
    const han = /24 \* (3600|60 \* 60)|86_?400/;
    if (kiem(han.test(goc), "thấy hằng hạn 24 giờ trong người đọc")) {
      const pha = path.join(path.dirname(NGUOI_DOC), `.quyen-thu-dot-${process.pid}.mjs`);
      writeFileSync(pha, goc.replace(han, "1e12"));
      try {
        const k = await chayCa(bang[11], pha);
        kiem(!k.dung && k.r.status === 0, `chiều đỏ: người đọc bỏ kiểm hạn trả ${k.r.status} ở ca ngay trên hạn`);
      } finally { rmSync(pha, { force: true }); }
    }
  },

  // AC-5: DB chết, quyền phát 3 giờ trước.
  async E6() {
    await datSo();
    await moCacHop();
    const kq = await chayCac(LOI_VAO, { db: DB_CHET, quyen: phatThat(3 * 3600) });
    for (const l of LOI_VAO) {
      const k = kq.get(l.ten);
      const lo = NHOM_S05.some((x) => k.ra.includes(x));
      if (l.viec) soi(/danh sách việc/.test(k.ra) && k.ma !== 0 && k.goi.length === 0 && !lo, `${l.ten}: được thu, lỗi gọi tên danh sách việc`, k);
      else soi(k.goi.length >= 1 && k.ban.length >= 1 && /quyền cũ/.test(k.ra) && !lo, `${l.ten}: thu được khi DB chết, có dòng quyền cũ`, k);
    }
    await datSo(Object.fromEntries(MA.map((m) => [m, "paused"])));
    const dung = await chayCac(LOI_VAO, { db: DB_CHET, quyen: phatThat(3 * 3600) });
    for (const l of LOI_VAO) soi(dung.get(l.ten).goi.length === 0, `chiều đỏ, ${l.ten}: tệp ghi không được thu`, dung.get(l.ten));
  },

  // AC-6: đổi sổ, phát, lượt kế.
  async E7() {
    await moCacHop();
    await moiViec();
    await datSo();
    const bat = await chayCac(LOI_VAO, { db: url, quyen: phatThat() });
    for (const l of LOI_VAO) soi(bat.get(l.ten).goi.length >= 1, `đối chứng dương, ${l.ten}: nguồn bật có lời gọi`, bat.get(l.ten));
    await datSo(Object.fromEntries(LOI_VAO.map((l) => [l.nguon, "paused"])));
    const quyenDung = phatThat();
    const dung = await chayCac(LOI_VAO, { db: url, quyen: quyenDung });
    for (const l of LOI_VAO) {
      const k = dung.get(l.ten);
      const dong = dongLyDo(k, l.nguon, /nguon-paused/);
      soi(k.ma === 0 && k.goi.length === 0 && k.ban.length === 0 && dong.length === 1, `${l.ten} tạm dừng: 0 lời gọi, ${dong.length} dòng lý do`, k);
    }
    // Lệnh gõ tay.
    const h = hop.get("S08");
    for (const [ma, id, ly] of [["S16", "s16-thuoc-tinh", /nguon-paused/], ["S17", "s17-nhap", /nguon-draft/]]) {
      const k = await h.chay([process.execPath, "collector/dist/cli.js", "collect", "--city", "vn", "--source", id], { db: url, quyen: quyenDung });
      soi(k.ma === 3 && k.goi.length === 0 && dongLyDo(k, ma, ly).length >= 1, `gõ tay ${ma}: chặn, thoát 3`, k);
    }
    // Bản dựng cũ của cli.js: tệp bọc mới tự chặn.
    const quaCli = LOI_VAO.filter((l) => ["S01", "S02", "S08", "S09", "S10"].includes(l.nguon));
    for (const l of quaCli) cpSync(path.join(GOC, "_acceptance/quyen-thu-qua-hop-dong-doc/rang/ban-thu/cli-khong-cong.js"), path.join(hop.get(l.ten).hop, "collector/dist/cli.js"));
    const cu = await chayCac(quaCli, { db: url, quyen: quyenDung });
    for (const l of quaCli) soi(cu.get(l.ten).goi.length === 0, `cli.js không cổng, ${l.ten} tạm dừng: tệp bọc tự chặn`, cu.get(l.ten));
    // Chiều đỏ: bỏ dòng hỏi quyền của S09, S10.
    const kho = LOI_VAO.filter((l) => ["S09", "S10"].includes(l.nguon));
    for (const l of kho) {
      const h2 = hop.get(l.ten);
      if (!coTep(h2.hop, l)) continue;
      const tep = path.join(h2.hop, l.tep(h2.hop));
      const s = readFileSync(tep, "utf8");
      kiem(/^(?!\s*#).*quyen-thu\.mjs.*$/m.test(s), `${l.ten}: tệp bọc có dòng hỏi quyền để gỡ`);
      writeFileSync(tep, s.replace(/^(?!\s*#).*quyen-thu\.mjs.*$/gm, ":"));
    }
    const ho = await chayCac(kho, { db: url, quyen: quyenDung });
    for (const l of kho) soi(ho.get(l.ten).goi.length >= 1, `chiều đỏ, ${l.ten} bỏ dòng hỏi quyền: có lời gọi`, ho.get(l.ten));
    // Dừng một đơn vị.
    await datSo({}, { hcmc: "paused", [NHOM_S05[1]]: "paused" });
    const motDv = LOI_VAO.filter((l) => l.donVi);
    const kq = await chayCac(motDv, { db: url, quyen: phatThat() });
    for (const l of motDv) {
      const mong = l.nguon === "S05" ? NHOM_S05[0] : "hanoi";
      soi(donViGoi(kq.get(l.ten)).join() === mong, `${l.ten} dừng một đơn vị: chỉ đơn vị kia có lời gọi (${donViGoi(kq.get(l.ten)).length} đơn vị)`, kq.get(l.ten));
    }
  },

  // AC-7: tạm dừng giữa lượt tuần S01.
  async E8() {
    const tuan = LOI_VAO.filter((l) => l.ten === "S01 lượt tuần");
    await moCacHop(tuan);
    await datSo();
    const quyen = phatThat();
    const h = hop.get("S01 lượt tuần");
    const nha = path.join(h.hop, "nha/.oneinvest/quyen-thu.json");
    const bamLo1 = path.join(tam, "bam-lo-1");
    const sau = path.join(tam, "sau-lo-1.mjs");
    // Chạy trong tiến trình lô 1, trước khi lô 1 ghi bản thu: đổi sổ rồi gọi bước phát thật ghi đúng tệp mà khối thu đọc.
    // HOME khác hộp: trong hộp, tệp này là tệp mặc định của máy thu nên bước phát từ chối sổ của DB khác.
    writeFileSync(sau, `import { createRequire } from "node:module"; import { execFileSync } from "node:child_process"; import { writeFileSync } from "node:fs";
const pg = createRequire(${JSON.stringify(path.join(GOC, "pipeline/package.json"))})("pg"); const c = new pg.Client({ connectionString: ${JSON.stringify(url)} });
await c.connect(); await c.query("UPDATE source_registry SET status = 'paused', reason = 'bàn thử' WHERE code = 'S01'"); await c.end();
execFileSync(process.execPath, [${JSON.stringify(path.join(GOC, "pipeline/lib/quyen-thu/phat.mjs"))}], { env: { ...process.env, HOME: ${JSON.stringify(tam)}, DATABASE_URL: ${JSON.stringify(url)}, QUYEN_THU_TEP: ${JSON.stringify(nha)} }, stdio: "inherit" });
writeFileSync(${JSON.stringify(bamLo1)}, "đã đổi");\n`);
    const lo = (k) => k.goi.filter((g) => g.lo).length;
    const lenh = ["bash", tuan[0].tep(h.hop)];
    const ban = (k) => k.ban.filter((t) => /-listing__/.test(t));
    const kd = await h.chay(lenh, { db: url, quyen, env: { BT12_SO_LO: "3" } });
    soi(lo(kd) >= 3, `chiều đỏ: không đổi sổ thì các lô sau có lời gọi (${lo(kd)} lô)`, kd);
    const k = await h.chay(lenh, { db: url, quyen, env: { BT12_SO_LO: "3", BT12_SAU_LO_1: sau } });
    kiem(existsSync(bamLo1), "sau lô 1 sổ đã đổi và bước phát đã chạy");
    soi(lo(k) === 1, `lô 2 có ${Math.max(0, lo(k) - 1)} lời gọi`, k);
    const manifest = ban(k).map((t) => ({ t, m: JSON.parse(readFileSync(t, "utf8")) }));
    const nguyen = manifest.length === 1 && manifest[0].m.files.length === 1 && manifest[0].m.files.every((f) => createHash("sha256").update(readFileSync(path.join(path.dirname(manifest[0].t), f.name))).digest("hex") === f.sha256);
    kiem(nguyen, `bản thu của lô 1 còn đủ, băm khớp manifest (${manifest.length} bản chi tiết)`);
    kiem(/nguon-paused/.test(k.ra) && /«chế biến chạy»/.test(k.ra), "nhật ký có lý do dừng, bước chế biến vẫn chạy");
  },

  // AC-8: tệp vắng, quá hạn hay sai khuôn, DB sống và nguồn bật. Sai khuôn mà thoát 0 thì nguồn ngừng thu không ai biết.
  async E9() {
    await moCacHop();
    await moiViec();
    await datSo();
    const motDv = LOI_VAO.filter((l) => l.donVi);
    const saiKhuon = (f) => { const t = JSON.parse(phatThat()); Object.values(t.nguon).forEach(f); return JSON.stringify(t); };
    const nguonSai = saiKhuon((n) => { n.duoc_chay = n.chay; delete n.chay; });
    const donViSai = saiKhuon((n) => { for (const d of n.don_vi ?? []) { d.ma = d.khoa; delete d.khoa; } });
    for (const [ten, quyen, ly, ds] of [
      ["tệp vắng", null, /quyen-vang/, LOI_VAO], ["quá hạn", phatThat(HAN + 3600), /quyen-qua-han/, LOI_VAO],
      ["sai khuôn nguồn", nguonSai, /quyen-hong/, LOI_VAO], ["sai khuôn đơn vị", donViSai, /quyen-hong/, motDv],
    ]) {
      const kq = await chayCac(ds, { db: url, quyen });
      for (const l of ds) {
        const k = kq.get(l.ten);
        const dong = k.ra.split("\n").filter((d) => ly.test(d));
        soi(k.goi.length === 0 && k.ma !== 0 && k.ma !== "treo" && dong.length === 1, `${l.ten}, ${ten}: ${dong.length} dòng lý do`, k);
      }
    }
    const tuoi = await chayCac(LOI_VAO, { db: url, quyen: phatThat() });
    for (const l of LOI_VAO) soi(tuoi.get(l.ten).goi.length >= 1, `chiều đỏ, ${l.ten}: tệp tươi thì có lời gọi`, tuoi.get(l.ten));
    // Tệp quyền lành nhưng danh sách đơn vị tới tay tệp bọc sai khuôn: bọc người đọc trong hộp, chỉ đổi đầu ra của --don-vi-chay.
    for (const l of existsSync(NGUOI_DOC) ? motDv : []) {
      const doc = path.join(hop.get(l.ten).hop, "collector/contract/quyen-thu.mjs");
      cpSync(doc, doc.replace(/\.mjs$/, "-that.mjs"));
      writeFileSync(doc, BOC_SAI_KHUON);
    }
    const lech = await chayCac(motDv, { db: url, quyen: phatThat() });
    for (const l of motDv) {
      const k = lech.get(l.ten);
      const dong = k.ra.split("\n").filter((d) => /quyen-thu|vong-doi|quyền|từ người đọc/.test(d) && !/^JOB /.test(d) && !/quyền cũ/.test(d));
      soi(existsSync(NGUOI_DOC) && k.goi.length === 0 && k.ma !== 0 && k.ma !== "treo" && dong.length >= 1, `${l.ten}, danh sách đơn vị sai khuôn: ${dong.length} dòng lý do`, k);
    }
  },
};

if (!EV[E]) { console.error("dùng: chay-hai-phia.mjs <E5..E9>"); process.exit(2); }
await c.connect();
try {
  await EV[E]();
} catch (e) {
  kiem(false, `bàn thử dừng: ${che(e.stack ?? String(e))}`);
} finally {
  for (const h of hop.values()) await h.dong();
  await c.end();
  rmSync(tam, { recursive: true, force: true });
}
console.log(loi.length ? `CHƯA ĐẠT: ${loi.length} vế sai` : "ĐẠT");
process.exitCode = loi.length ? 1 : 0;
