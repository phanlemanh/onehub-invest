// check-cloud-sync-gop.mjs — HT107: một lệnh chạy đủ 23 ca canh đường đẩy cloud, mỗi ca một dòng, thoát 0 chỉ khi mọi ca đạt.
//   node pipeline/scripts/check-cloud-sync-gop.mjs --nhom tat-ca [--mot-luc 1|2|3]     (hoặc --nhom <ca,ca,…>, --nhom ccs = 12 ca của check-cloud-sync)
//   node pipeline/scripts/check-cloud-sync-gop.mjs --rang dung|atomic|ca               chiều đỏ: thước có bắt được lỗi không
// Chạy trên máy phát triển (M5), nguồn là bản chép DB máy thu; trên máy thu thì đòi khoá s4 của chính worktree này. Không gọi cloud.
// Mỗi việc một container, một DB, một thư mục tạm; mở việc khi tải một phút dưới 9 và RAM trống từ 12 GB (giám sát cho tối đa ba ca một lúc, 27/12).
// Thoát: 0 mọi ca đạt · 1 có ca đỏ, hay có lỗi thật đã khai · 2 từ chối chạy · 143 bị ngắt.
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, existsSync, globSync, mkdirSync, mkdtempSync, openSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { homedir, loadavg, tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DOI_CHUNG } from "../lib/check-cloud-sync-khai.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "../..");
const SLUG = "soat-dong-bo-cloud-xanh-lai";
const CCS = path.join(HERE, "check-cloud-sync.mjs");

// ─── danh sách ───
// `do` = giây dài nhất đo trên M5 27–28/12 (ba ca một lúc, có làn khác chạy cùng). Trần chỉ để bắt ca treo: gấp đôi số đo, không dưới 5 phút.
// Trần cũ cộng 25 % cắt ngang ba ca đang chạy đúng (28/12): overlap, so-ghep, SG-AC-6; overlap và so-ghep chạy riêng thì đạt.
const ccs = (ten, giay, ...them) => ({ ten: them.length ? `${ten}-${them.at(-1)}` : ten, lenh: [process.execPath, CCS, ten, ...them], do: giay, docker: true });
const thu = (ten, db, kieu, tep, giay, ...co) => ({ ten, lenh: ["bash", "db/db-thu.sh", `oneinvest_suite_${db}`, kieu, "node", "--test", "--test-reporter=tap", "--test-concurrency=1", ...co, tep], do: giay, docker: true });
export const VIEC = [
  ccs("stage", 15), ccs("atomic", 1175), ccs("fail", 1480), ccs("fidelity", 1260), ccs("keep", 1395), ccs("pii", 640), ccs("overlap", 1378),
  ccs("allow", 618), ccs("anon", 1900, "--nua", "1"), ccs("anon", 2667, "--nua", "2"), ccs("pii-cot", 1089), ccs("sellers-view", 278), ccs("so-ghep", 1041),
  thu("so-ghep-tep", "ht107g", "--chay", "pipeline/scripts/so-ghep-s06-cloud.itest.mjs", 1126),
  { ten: "anh-rieng-tu", lenh: ["bash", "db/db-thu.sh", "oneinvest_suite_ht107p", "--chay", "node", "pipeline/scripts/sync-pii-mutation.mjs", "--rang"], do: 30 },
  thu("trang-du-an", "ht107d", "--chay", "pipeline/sync-cloud-trang-du-an.test.mjs", 72),
  thu("catalog", "ht107e", "--chay-trong", "pipeline/sync-cloud-swap-pg.test.mjs", 60, "--test-name-pattern=^E12 "), // các ca khác của tệp cố ý chờ hàng phút; eval E5b chạy trọn tệp
  thu("so-nhom", "ht107s", "--chay", "pipeline/scripts/so-nhom.itest.mjs", 60),
  thu("che-ten", "ht107t", "--chay", "pipeline/scripts/source-name-entries.itest.mjs", 60),
].map((v) => ({ ...v, tran: Math.max(300, v.do * 2) }));

// `toiThieu` = số phép ghim: bằng số phép ca in ra khi xanh, không thấp hơn bằng chứng đã ký của hồ sơ `hoSo`.
const ca12 = (ten, toiThieu, hoSo, viec = [ten]) => ({ ten, viec, doc: "ccs", toiThieu, hoSo });
const tap = (ten, viec, doc, toiThieu, hoSo) => ({ ten, viec: [viec], doc, toiThieu, hoSo });
export const CA = [
  ca12("stage", 11, "cloud-sync-atomic"),
  ca12("atomic", 7, "cloud-sync-atomic"),
  ca12("fail", 6, "cloud-sync-atomic"),
  ca12("fidelity", 6, "cloud-sync-atomic"),
  ca12("keep", 5, "cloud-sync-atomic"),
  ca12("pii", 8, "cloud-sync-atomic"),
  ca12("overlap", 6, "cloud-sync-atomic"),
  ca12("allow", 21, "soat-tang-a-moi-duong-len-cloud"),
  { ...ca12("anon", 31, "leak-gate-kiem-anon", ["anon-1", "anon-2"]), tong: { mau: /AC-8 ma trận gỡ: (\d+)\//, bang: 9 } },
  ca12("pii-cot", 8, "soat-tang-a-moi-duong-len-cloud"),
  ca12("sellers-view", 12, "check-cloud-sync-sellers-view"),
  ca12("so-ghep", 6, "so-ghep-s06-nhan-danh-ba"),
  tap("SG-AC-6", "so-ghep-tep", /^SG-AC-6 /, 4, "so-ghep-s06-nhan-danh-ba"),
  { ten: "soat-anh-rieng-tu", viec: ["anh-rieng-tu"], doc: "dot-bien", toiThieu: 3, hoSo: "cloud-sync-atomic, stg-zalo-media-files" },
  tap("DA13-E14", "trang-du-an", /^DA13-E14\//, 5, "trang-du-an-invest"),
  tap("ht47-E12", "catalog", /^E12 /, 1, "sync-cloud-swap-vuot-tran-cong-mgmt"),
  tap("SN-AC-1", "so-nhom", /^SN-AC-1 /, 1, "so-nhom-mot-noi"),
  tap("SN-AC-2", "so-nhom", /^SN-AC-2 /, 1, "so-nhom-mot-noi"),
  tap("SN-AC-10", "so-nhom", /^SN-AC-10 /, 1, "so-nhom-mot-noi"),
  tap("che-ten AC-1 áp hai lần", "che-ten", /^AC-1 áp 112 hai lần/, 1, "che-ten-nguon-khong-lay-tu-dau"),
  tap("che-ten AC-3a đã áp", "che-ten", /^AC-3 \(a\) đã áp 112/, 1, "che-ten-nguon-khong-lay-tu-dau"),
  tap("che-ten AC-3b chưa áp", "che-ten", /^AC-3 \(b\) DB chưa áp 112/, 1, "che-ten-nguon-khong-lay-tu-dau"),
  tap("che-ten AC-7 sao lưu", "che-ten", /^AC-7 sao lưu rồi khôi phục/, 1, "che-ten-nguon-khong-lay-tu-dau"),
];

/** Ca đỏ vì lỗi THẬT của đường đẩy đang có hàng sửa: ca → { hang, cau }. Ca vẫn phải chạy tới phép đo và đỏ đúng câu; lệnh vẫn thoát 1.
 * Người thêm mục ở đây phải có mã hàng sửa; đỏ mới mà chưa hiểu thì không khai. */
export const LOI_THAT = {};

// ─── đọc kết quả ───
const catDong = (s, n = 160) => s.replace(/\s+/g, " ").slice(0, n);
function docPhep(chu, doc) {
  if (doc === "ccs") {
    const dong = chu.split("\n");
    return { phep: dong.filter((d) => d.startsWith("PASS ")).length, loi: dong.filter((d) => d.startsWith("FAIL ")) };
  }
  if (doc === "dot-bien") {
    const dong = chu.split("\n");
    const loi = dong.filter((d) => /^SAI |^MUTATION FAIL/.test(d));
    if (!loi.length && !dong.includes("MUTATION PASS")) loi.push("không có dòng MUTATION PASS");
    return { phep: dong.filter((d) => /^ok {3}M\d /.test(d)).length, loi };
  }
  const cua = [...chu.matchAll(/^(not ok|ok) \d+ - (.*)$/gm)].filter((m) => doc.test(m[2]));
  const boQua = cua.filter((m) => /# (SKIP|TODO)/i.test(m[2]));
  return { phep: cua.filter((m) => m[1] === "ok").length - boQua.filter((m) => m[1] === "ok").length,
    loi: [...cua.filter((m) => m[1] === "not ok").map((m) => m[2]), ...boQua.map((m) => `bỏ qua: ${m[2]}`)] };
}

/** Một ca từ kết quả các việc của nó. `kq`: Map tên việc → { ma, giay, chu, hetGio, tran, khongMo }. */
export function ketCa(ca, kq, loiThat = LOI_THAT) {
  const lyDo = [];
  let phep = 0, giay = 0, ma = 0, tong = 0;
  const loi = [];
  for (const v of ca.viec) {
    const k = kq.get(v);
    if (!k) { lyDo.push(`việc ${v} không chạy`); ma ||= 1; continue; }
    giay = Math.max(giay, k.giay);
    if (k.khongMo) { lyDo.push(`không mở được lệnh của việc ${v}: ${k.khongMo}`); ma ||= 1; continue; }
    if (k.hetGio) lyDo.push(`quá trần ${k.tran} s`);
    ma ||= k.ma;
    const d = docPhep(k.chu, ca.doc);
    phep += d.phep;
    loi.push(...d.loi);
    if (ca.tong) for (const m of k.chu.matchAll(new RegExp(ca.tong.mau, "g"))) tong += Number(m[1]);
  }
  if (loi.length) lyDo.push(`${loi.length} phép đỏ: ${catDong(loi[0])}`);
  if (ma && !lyDo.length) lyDo.push(`thoát ${ma}`);
  if (!phep) lyDo.push("0 phép đo");
  const khai = loiThat[ca.ten];
  if (khai) {
    const co = (s) => ({ ten: ca.ten, dat: false, loiThat: false, ma, phep, giay, lyDo: s });
    if (!khai.hang) return co("khai lỗi thật mà thiếu mã hàng sửa");
    if (!lyDo.length) return co("khai lỗi thật mà ca xanh — gỡ mục khai");
    if (!phep) return co(`0 phép đo — lỗi thật phải chạy tới phép đo; ${lyDo.join("; ")}`);
    if (!khai.cau || !loi.some((l) => l.includes(khai.cau))) return co(`đỏ sai câu đã khai; ${lyDo.join("; ")}`);
    return { ten: ca.ten, dat: false, loiThat: true, hang: khai.hang, ma, phep, giay, lyDo: lyDo.join("; ") };
  }
  if (phep && phep < ca.toiThieu) lyDo.push(`${phep} phép, ghim ${ca.toiThieu} (hồ sơ ${ca.hoSo})`);
  if (ca.tong && tong !== ca.tong.bang) lyDo.push(`tổng ${tong}, đòi ${ca.tong.bang}`);
  return { ten: ca.ten, dat: !lyDo.length, loiThat: false, ma, phep, giay, lyDo: lyDo.join("; ") };
}

// ─── chạy ───
const nghi = (ms) => new Promise((r) => setTimeout(r, ms));
const TAI_TRAN = 9;
const TAI_CHUNG = Number(process.env.CCS_TAI_CHUNG ?? TAI_TRAN); // trần tải để mở thêm việc khi đã có việc đang chạy
const RAM_SAN = 12;
/** RAM còn trống của máy chạy container, GB. */
const ramTrong = () => Number(execFileSync("docker", ["run", "--rm", "--entrypoint", "cat", "kartoza/postgis:17-3.5", "/proc/meminfo"], { encoding: "utf8" }).match(/MemAvailable:\s+(\d+)/)[1]) / 1048576;
const donContainer = (nhan) => {
  const ds = execFileSync("docker", ["ps", "-aq", "--filter", `label=ccs-luot=${nhan}`], { encoding: "utf8" }).split("\n").filter(Boolean);
  if (ds.length) execFileSync("docker", ["rm", "-f", ...ds], { stdio: "ignore" });
  return ds.length;
};
const CHAM_CLOUD = /^(SUPABASE_|SYNC_SWAP_|VERCEL_)/;

/** Chạy các việc (tối đa `motLuc` cùng lúc), in một dòng mỗi ca, trả mã thoát 0 hoặc 1. */
export async function chayGop({ viec, ca, motLuc = 3, ghi = console.log, thuMuc, env = {}, loiThat = LOI_THAT, dongBo = { tai: () => loadavg()[0], ram: ramTrong }, nhipCho = 20_000, nhipMo = 20_000, choToiDa = 1800, kqRa = new Map() }) {
  mkdirSync(thuMuc, { recursive: true });
  const luot = `${process.pid}-${Date.now()}`;
  const song = new Map();
  let dung = false;
  // Nhận tín hiệu dừng: ngắt mọi lệnh con, lệnh nào lờ TERM thì 3 giây sau bị KILL (bộ dừng của kit chỉ chờ 10 giây), không mở thêm việc, trả 143.
  const ngat = (th) => { for (const p of song.values()) try { process.kill(-p.pid, th); } catch { /* đã thoát */ } };
  let baoNgat;
  const daNgat = new Promise((r) => { baoNgat = r; });
  const cho = (ms) => Promise.race([nghi(ms), daNgat]);
  const batNgat = () => { if (dung) return; dung = true; baoNgat(); ngat("SIGTERM"); setTimeout(() => ngat("SIGKILL"), 3000); };
  process.on("SIGTERM", batNgat).on("SIGINT", batNgat);
  const chay = (v) => new Promise((xong) => {
    const tep = path.join(thuMuc, `${v.ten}.txt`);
    const nhan = `${luot}-${v.ten}`;
    const tam = mkdtempSync(path.join(tmpdir(), "ccs-viec-"));
    const fd = openSync(tep, "w");
    const sach = Object.fromEntries(Object.entries(process.env).filter(([k]) => !CHAM_CLOUD.test(k)));
    const t0 = Date.now();
    let hetGio = false, khongMo = null;
    const p = spawn(v.lenh[0], v.lenh.slice(1), { cwd: ROOT, detached: true, stdio: ["ignore", fd, fd], env: { ...sach, ...env, ...v.env, TMPDIR: tam, CCS_LUOT: nhan } });
    song.set(v.ten, p);
    const het = setTimeout(() => {
      hetGio = true;
      try { process.kill(-p.pid, "SIGTERM"); } catch { /* đã thoát */ }
      setTimeout(() => { try { process.kill(-p.pid, "SIGKILL"); } catch { /* đã thoát */ } }, 8000).unref();
    }, v.tran * 1000);
    p.on("error", (e) => { khongMo = e.code ?? e.message; ket(1); });
    p.on("close", (ma, th) => ket(ma ?? (th ? 128 : 1)));
    let daKet = false;
    function ket(ma) {
      if (daKet) return;
      daKet = true;
      clearTimeout(het);
      song.delete(v.ten);
      closeSync(fd);
      if (v.docker) { try { const n = donContainer(nhan); if (n) ghi(`don ${n} container sot cua viec ${v.ten}`); } catch (e) { ghi(`khong soat duoc container cua viec ${v.ten}: ${catDong(e.message, 80)}`); } }
      rmSync(tam, { recursive: true, force: true });
      kqRa.set(v.ten, { ma, giay: Math.round((Date.now() - t0) / 1000), chu: readFileSync(tep, "utf8"), hetGio, tran: v.tran, khongMo });
      xong();
    }
  });
  const daIn = new Set();
  const ketQua = [];
  const inCa = (tatCa) => {
    for (const c of ca) {
      if (daIn.has(c.ten) || !(tatCa || c.viec.every((v) => kqRa.has(v)))) continue;
      daIn.add(c.ten);
      const k = ketCa(c, kqRa, loiThat);
      ketQua.push(k);
      ghi(`ca ${k.ten}: ${k.dat ? "dat" : k.loiThat ? `LOI-THAT ${k.hang}` : "DO"} ma=${k.ma} phep=${k.phep} giay=${k.giay}${k.lyDo ? ` — ${k.lyDo}` : ""}`);
    }
  };
  const hang = [...viec].sort((a, b) => b.tran - a.tran);
  const dang = new Set();
  let mo = 0;
  for (const v of hang) {
    while (dang.size >= motLuc) await Promise.race(dang);
    if (mo++ && dang.size) await cho(nhipMo); // tải một phút phản ứng chậm: giãn hai lần mở
    const han = Date.now() + choToiDa * 1000;
    let bao = false, baoRam = false;
    // Docker bận thì phép đọc RAM ném lỗi: coi như chưa đủ RAM, chờ rồi đọc lại. Để lỗi thoát ra thì các việc đang chạy thành mồ côi.
    const thieuRam = () => {
      try { return dongBo.ram() < RAM_SAN; } catch (e) { if (!baoRam) { ghi(`khong doc duoc RAM: ${catDong(e.message, 80)}`); baoRam = true; } return true; }
    };
    while (!dung && (dongBo.tai() >= (dang.size ? TAI_CHUNG : TAI_TRAN) || thieuRam())) {
      if (!bao) { ghi(`cho tai: ${v.ten}, tai ${dongBo.tai().toFixed(1)}`); bao = true; }
      if (Date.now() > han) break;
      await cho(nhipCho);
    }
    if (dung) break;
    if (Date.now() > han) { ghi(`bo ${v.ten}: cho tai qua ${choToiDa} s`); continue; }
    const p = chay(v).then(() => { dang.delete(p); inCa(false); });
    dang.add(p);
  }
  await Promise.all(dang);
  process.off("SIGTERM", batNgat).off("SIGINT", batNgat);
  inCa(true);
  const [doN, that] = [ketQua.filter((k) => !k.dat && !k.loiThat).length, ketQua.filter((k) => k.loiThat).length];
  ghi(`do ${doN} tren ${ca.length}${that ? `, loi that da khai ${that}` : ""}`);
  if (dung) { ghi("da ngat theo tin hieu"); return 143; }
  return doN || that ? 1 : 0;
}

/** Ca nào trong `ten` không in đủ dòng đối chứng đã khai. `ra`: ca → chữ đã in. */
export function soatDoiChung(ten, ra, khai = DOI_CHUNG) {
  return ten.flatMap((t) => {
    if (!khai[t]) return [`${t}: chưa khai đối chứng`];
    const thieu = khai[t].cau.filter((m) => !m.test(ra[t] ?? ""));
    return thieu.length ? [`${t}: không in đối chứng ${thieu.map((m) => m.source).join(" · ")}`] : [];
  });
}

// ─── rào máy, nguồn dữ liệu ───
const docVai = (khoa) => {
  const tep = process.env.HAI_MAY_ENV ?? path.join(homedir(), ".config/onehub/hai-may.env");
  if (!existsSync(tep)) return null;
  return readFileSync(tep, "utf8").split("\n").map((d) => d.match(new RegExp(`^(?:export\\s+)?${khoa}=(.*)$`))?.[1]).filter((x) => x != null).at(-1)?.replace(/["'\r ]/g, "") ?? null;
};
/** Máy phát triển thì chạy; máy khác (kể cả không khai vai) chỉ chạy khi khoá s4 của đợt đứng tên đúng worktree này. Trả lý do từ chối hoặc null. */
function tuChoi() {
  if (docVai("VAI") === "may-phat-trien") return null;
  const dot = process.env.CCS_GOP_DOT ? [process.env.CCS_GOP_DOT]
    : globSync(path.join(path.dirname(execFileSync("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd: ROOT, encoding: "utf8" }).trim()), ".acceptance-runs/dieu-phoi-*"));
  for (const d of dot) {
    const f = path.join(d, "khoa/s4/chu.json");
    if (existsSync(f) && path.resolve(JSON.parse(readFileSync(f, "utf8")).worktree ?? "/") === realpathSync(ROOT)) return null;
  }
  return "máy này không phải máy phát triển và worktree này không giữ khoá s4 — không mở kết nối nào";
}
const nguonDb = () => process.env.CLOUD_SYNC_SRC_DB ?? process.env.DB_THU_NGUON ?? docVai("DB_THU_NGUON") ?? "oneinvest";

const dauCay = () => {
  const g = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
  const la = g("ls-files", "--others", "--exclude-standard", "--", "pipeline", "db", "docs/ops", "scripts").split("\n").filter(Boolean).map((f) => f + readFileSync(path.join(ROOT, f), "utf8"));
  return `${g("rev-parse", "HEAD").trim()}:${createHash("sha256").update(g("diff", "HEAD", "--", "pipeline", "db", "docs/ops", "scripts") + la.join("")).digest("hex").slice(0, 12)}`;
};
const GOC_RA = path.join(ROOT, ".acceptance-runs", SLUG, "gop");
/** Bị ngắt thì thoát hẳn: các bước --rang chạy nhiều lượt nối nhau, trả về là lượt kế mở tiếp (28/12: --rang atomic nhận TERM vẫn chạy trọn 12 ca). */
const chayThat = async (o) => {
  const gia = process.env.CCS_GOP_LENH_THU; // lối thử của test: thay mọi lệnh con, không DB, không Docker, không ghi vào thư mục kết quả thật
  const thu = gia ? { viec: o.viec.map((v) => ({ ten: v.ten, tran: v.tran, lenh: [process.execPath, "-e", gia] })), thuMuc: mkdtempSync(path.join(tmpdir(), "ccs-gop-gia-")), dongBo: { tai: () => 0, ram: () => 99 }, nhipMo: 0 } : {};
  const ma = await chayGop({ thuMuc: GOC_RA, ...o, env: { CLOUD_SYNC_SRC_DB: nguonDb(), DB_THU_NGUON: nguonDb(), ...o.env }, ...thu });
  if (ma === 143) process.exit(143);
  return ma;
};

/** Đầu ra của 12 ca: đọc lại từ lượt gộp vừa chạy trên đúng cây này (dưới 12 giờ), không có thì chạy. */
async function dauRa12(motLuc) {
  const [ten, tep] = [CA.filter((c) => c.doc === "ccs"), path.join(GOC_RA, "luot.json")];
  const cu = existsSync(tep) ? JSON.parse(readFileSync(tep, "utf8")) : null;
  if (cu?.cay === dauCay() && cu.nguon === nguonDb() && Date.now() - Date.parse(cu.luc) < 12 * 3600e3 && ten.every((c) => c.viec.every((v) => cu.viec[v] === 0))) {
    console.log(`doc lai dau ra 12 ca tu luot ${cu.luc}, cung cay ${cu.cay}`);
  } else if (await chayVaGhi(ten, motLuc)) return null;
  return Object.fromEntries(ten.map((c) => [c.ten, c.viec.map((v) => readFileSync(path.join(GOC_RA, `${v}.txt`), "utf8")).join("\n")]));
}
async function chayVaGhi(ca, motLuc) {
  const can = new Set(ca.flatMap((c) => c.viec));
  const kqRa = new Map();
  const [cay, luc] = [dauCay(), new Date().toISOString()];
  if (!process.env.CCS_GOP_LENH_THU) rmSync(path.join(GOC_RA, "luot.json"), { force: true });
  const viec = VIEC.filter((v) => can.has(v.ten));
  console.log(`luot gop: ${ca.length} ca, ${viec.length} viec, toi da ${motLuc} mot luc; nguon ${nguonDb()}; cay ${cay}`);
  const ma = await chayThat({ viec, ca, motLuc, kqRa });
  if (!process.env.CCS_GOP_LENH_THU) writeFileSync(path.join(GOC_RA, "luot.json"), JSON.stringify({ cay, luc, nguon: nguonDb(), motLuc, viec: Object.fromEntries([...kqRa].map(([t, k]) => [t, k.ma])), giay: Object.fromEntries([...kqRa].map(([t, k]) => [t, k.giay])) }, null, 1));
  return ma;
}

// ─── chiều đỏ ───
let saiRang = 0;
const rang = (dung, chu) => { if (!dung) saiRang++; console.log(`${dung ? "PASS" : "FAIL"} ${chu}`); };

async function rangCa(motLuc) {
  const ra = await dauRa12(motLuc);
  if (!ra) return 1;
  const ten = Object.keys(ra);
  const thieu = soatDoiChung(ten, ra);
  rang(!thieu.length && ten.length === 12, `đối chứng đỏ có mặt ở ${ten.length - thieu.length}/12 ca${thieu.length ? `: ${thieu.join("; ")}` : ""}`);
  for (const t of ten) console.log(`  ${t}: ${DOI_CHUNG[t].loai}, ${DOI_CHUNG[t].cau.length} dòng`);
  // Gỡ đối chứng của từng ca khỏi đầu ra, rồi khỏi danh sách: phép soát phải gọi đúng tên ca ấy và chỉ ca ấy.
  const mu = ten.filter((t) => {
    const bo = soatDoiChung(ten, { ...ra, [t]: ra[t].split("\n").filter((d) => !DOI_CHUNG[t].cau.some((m) => m.test(d))).join("\n") });
    const { [t]: _, ...con } = DOI_CHUNG;
    const go = soatDoiChung(ten, ra, con);
    return !(bo.length === 1 && bo[0].startsWith(`${t}: không in`) && go.length === 1 && go[0] === `${t}: chưa khai đối chứng`);
  });
  rang(!mu.length, `ĐỎ-ĐÚNG gỡ đối chứng của từng ca: phép soát gọi đúng tên ${12 - mu.length}/12 ca${mu.length ? `, mù ở ${mu.join(", ")}` : ""}`);
  return 0;
}

async function chayPha(ds, motLuc) {
  const kq = new Map();
  await chayThat({ viec: ds, ca: [], motLuc, kqRa: kq, thuMuc: path.join(GOC_RA, "rang"), ghi: (d) => (/^(cho|bo|don|khong)/.test(d) ? console.log(d) : null) });
  return (ten) => kq.get(ten) ?? { ma: -1, chu: "(không chạy)", giay: 0 };
}

async function rangAtomic(motLuc) {
  const atomic = VIEC.find((v) => v.ten === "atomic");
  const lay = await chayPha([
    { ...atomic, ten: "atomic-tach-cu", env: { CCS_PHA: "tach-cau-cu" } },
    { ...atomic, ten: "atomic-khong-chen", env: { CCS_PHA: "khoi-khong-chen" } },
  ], motLuc);
  const cu = lay("atomic-tach-cu");
  rang(cu.ma === 1 && /^FAIL thước không bắt được tráo không nguyên tử/m.test(cu.chu), `hàm tách câu trước HT107: ca atomic đỏ vì đối chứng không thấy gì (thoát ${cu.ma}, ${cu.giay} s)`);
  const kc = lay("atomic-khong-chen");
  rang(kc.ma === 1 && /khối tráo đổi hình: 0 câu chèn/.test(kc.chu), `khối tráo không câu chèn: ca dừng, gọi tên khối đổi hình (thoát ${kc.ma}, ${kc.giay} s)`);
  const ra = await dauRa12(motLuc);
  rang(ra && DOI_CHUNG.atomic.cau.every((m) => m.test(ra.atomic)), "bản đang dùng: đối chứng tráo từng câu rời thấy lần đọc rỗng hay lẫn");
  return 0;
}

/** Nguồn là cụm dùng một lần dựng từ migration, gieo vài dòng: không cấy · cấy trigger, view thay bảng, khoá ngoại · bỏ một trigger 059. */
async function rangDung(motLuc) {
  if (!process.env.DB_THU_CONTAINER) {
    const p = spawn("bash", ["db/db-thu.sh", "oneinvest_suite_ht107r", "--chay-trong", process.execPath, fileURLToPath(import.meta.url), "--rang", "dung", "--mot-luc", String(motLuc)], { cwd: ROOT, stdio: "inherit" });
    for (const th of ["SIGTERM", "SIGINT"]) process.on(th, () => p.kill(th));
    process.exit(await new Promise((r) => p.on("exit", (ma) => r(ma ?? 1))));
  }
  const { default: pg } = await import("pg");
  const url = new URL(process.env.DATABASE_URL);
  const goc = url.pathname.slice(1);
  const mo = async (db) => { const u = new URL(url); u.pathname = `/${db}`; const c = new pg.Client({ connectionString: u.toString() }); await c.connect(); return c; };
  let c = await mo(goc);
  await c.query(`INSERT INTO areas (id, region_type, name, country_code) VALUES ('vn-a', 'ward', 'A', 'VN') ON CONFLICT (id) DO NOTHING`);
  for (const [i, so] of [[1, "+84900000801"], [2, "+84900000802"], [3, "+84900000802"]])
    await c.query(`INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, area_id, price_vnd, source, seller_phone, seller_phone_hash, seller_name)
      VALUES ($1, 'sale', $2, '2026-12-05T00:00:00Z', 'vn-a', 1000000000, 'S06', $3, left(encode(sha256(convert_to($3, 'UTF8')), 'hex'), 32), 'Người thử')`, [`gieo-${i}`, `2026-12-0${i}T00:00:00Z`, so]);
  // View sellers chỉ hiện số có bí danh trong danh bạ Người; thiếu thì view rỗng và đối chứng đảo cột ngày không có gì để đo.
  for (const [k, so] of [["pty_01HZZZZZZZZZZZZZZZZZZZZZ01", "+84900000801"], ["pty_01HZZZZZZZZZZZZZZZZZZZZZ02", "+84900000802"]]) {
    await c.query("INSERT INTO parties (party_key, source) VALUES ($1, 'S06')", [k]);
    await c.query("INSERT INTO registry_aliases (object_key, kind, value, source) VALUES ($1, 'sdt', $2, 'S06')", [k, so]);
  }
  const { rows: [{ n: soNguoiBan }] } = await c.query("SELECT count(*)::int AS n FROM sellers");
  rang(soNguoiBan === 2, `nguồn gieo: view sellers có ${soNguoiBan} người bán`);
  const khoaNgoai = "area_sources.cay_ngoai_id -> cay_ngoai";
  await c.end();
  const sys = await mo("postgres");
  await sys.query("SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = $1 AND pid <> pg_backend_pid()", [goc]); // cụm dùng một lần của chính lượt này
  for (const db of ["ccs_cay", "ccs_thieu"]) await sys.query(`CREATE DATABASE ${db} TEMPLATE ${goc}`);
  await sys.end();
  c = await mo("ccs_cay");
  await c.query(`CREATE FUNCTION cay_fn() RETURNS trigger LANGUAGE plpgsql AS 'BEGIN RETURN NEW; END';
    CREATE TRIGGER cay_trigger_la BEFORE INSERT ON areas FOR EACH ROW EXECUTE FUNCTION cay_fn();
    CREATE TABLE cay_ngoai (id int PRIMARY KEY);
    ALTER TABLE area_sources ADD COLUMN cay_ngoai_id int REFERENCES cay_ngoai (id);
    ALTER TABLE market_asset_stats RENAME TO market_asset_stats_goc;
    CREATE VIEW market_asset_stats AS SELECT * FROM market_asset_stats_goc;`);
  await c.end();
  c = await mo("ccs_thieu");
  await c.query("DROP TRIGGER history_doi_gia ON sale_offer_records");
  await c.end();
  const viec = (ca, db) => ({ ...VIEC.find((v) => v.ten === ca), ten: `${ca}@${db}`, env: { CLOUD_SYNC_SRC_CT: process.env.DB_THU_CONTAINER, CLOUD_SYNC_SRC_DB: db, CCS_NGUON_GIEO: "1" } });
  const lay = await chayPha([viec("stage", goc), viec("sellers-view", goc), viec("stage", "ccs_cay"), viec("sellers-view", "ccs_cay"), viec("sellers-view", "ccs_thieu")], motLuc);
  const loi = (k) => k.chu.split("\n").filter((d) => d.startsWith("FAIL "));
  for (const ca of ["stage", "sellers-view"]) { const k = lay(`${ca}@${goc}`); rang(k.ma === 0 && !loi(k).length, `nguồn không cấy: ca ${ca} xanh (thoát ${k.ma})${loi(k)[0] ? ` — ${catDong(loi(k)[0])}` : ""}`); }
  const s = lay("stage@ccs_cay");
  rang(s.ma === 0 && !loi(s).length, `nguồn thêm trigger, view, khoá ngoại: ca stage vẫn dựng và xanh (thoát ${s.ma})${loi(s)[0] ? ` — ${catDong(loi(s)[0])}` : ""}`);
  const v = lay("sellers-view@ccs_cay");
  const lv = loi(v);
  rang(v.ma === 1 && lv.length === 2 && lv.some((d) => /^FAIL trigger lệch/.test(d) && d.includes("chưa khai areas.cay_trigger_la;")) && lv.some((d) => /^FAIL khoá ngoại/.test(d) && d.includes(`chưa khai ${khoaNgoai};`)),
    `ĐỎ-ĐÚNG ca sellers-view gọi đúng tên trigger và khoá ngoại chưa khai (thoát ${v.ma}, ${lv.length} dòng đỏ)${lv.map((d) => ` | ${catDong(d, 200)}`).join("")}`);
  const t = lay("sellers-view@ccs_thieu");
  rang(t.ma === 1 && loi(t).some((d) => d.includes("thiếu trigger 059 sale_offer_records.history_doi_gia")), `ĐỎ-ĐÚNG nguồn mất một trigger 059: ca sellers-view gọi tên trigger thiếu (thoát ${t.ma})`);
  return 0;
}

async function chinh(argv) {
  const co = (k) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : null);
  const [nhom, r, ml] = [co("--nhom"), co("--rang"), Number(co("--mot-luc") ?? 3)];
  const RANG = { dung: rangDung, atomic: rangAtomic, ca: rangCa };
  const chon = nhom === "tat-ca" ? CA : nhom === "ccs" ? CA.filter((c) => c.doc === "ccs") : (nhom ?? "").split(",").map((t) => CA.find((c) => c.ten === t));
  if (![1, 2, 3].includes(ml) || (nhom ? r || chon.includes(undefined) : !RANG[r])) {
    console.error("dùng: check-cloud-sync-gop.mjs --nhom tat-ca|ccs|<ca,ca> [--mot-luc 1|2|3]  |  --rang dung|atomic|ca");
    return 2;
  }
  const chan = tuChoi();
  if (chan) { console.error(`tu choi: ${chan}`); return 2; }
  if (nhom) return chayVaGhi(chon, ml);
  return (await RANG[r](ml)) || (saiRang ? 1 : 0);
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) process.exit(await chinh(process.argv.slice(2)));
