// tai-bu.mjs — thân của tai-bu.sh (ZC25 AC-6). Chạy trong db/db-thu.sh --chay-trong; ZC25_GOC là cây của commit trước vòng.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { basename, join } from "node:path";
import { chotDbThu } from "../../../pipeline/lib/db-thu-chot.mjs";
import { KHO, chay, chepBoNap, moc, nap, tam, vietBanThu } from "../../../pipeline/tests/gian-nap-lai-raw.mjs";
import { createRequire } from "node:module";

const URL_DB = chotDbThu({ ten: "tai-bu" });
const DB_CHET = "postgres://oneinvest:oneinvest@127.0.0.1:1/oneinvest_suite_dia_chi_chet"; // KHÔNG để trống: bộ nạp sẽ rơi về DB máy thu
const pg = createRequire(join(KHO, "pipeline", "package.json"))("pg");
const c = new pg.Client({ connectionString: URL_DB });
await c.connect();

// máy chủ ảnh giả: đường /<ngày>/<số>.jpg; ngày nằm trong `chan` thì trả 403
const goi = [];
const chan = new Set();
const may = createServer((q, r) => {
  const ngay = q.url.split("/")[1];
  goi.push(ngay);
  if (chan.has(ngay)) { r.writeHead(403); r.end(); return; }
  r.writeHead(200, { "content-type": "image/jpeg" });
  r.end(Buffer.from(`anh ${q.url}`));
});
await new Promise((x) => may.listen(0, "127.0.0.1", x));
const NGAY = ["2026-11-10", "2026-11-11", "2026-11-12"]; // lệnh đi từ ngày mới nhất: 12, 11, 10
const link = (ngay, i) => `http://127.0.0.1:${may.address().port}/${ngay}/${i}.jpg`;

const bamThuMuc = (d) => {
  const h = createHash("sha256");
  for (const f of readdirSync(d, { recursive: true, withFileTypes: true }).filter((x) => x.isFile()).map((x) => join(x.parentPath, x.name)).sort()) h.update(f.slice(d.length)).update(readFileSync(f));
  return h.digest("hex");
};
const sql = async (cau, ts) => (await c.query(cau, ts)).rows;
const soBu = async () => (await sql("SELECT snapshot_id FROM airbnb_snapshots WHERE manifest->'coverage'->>'loai' = 'tai-bu-anh-2511' ORDER BY 1")).map((r) => r.snapshot_id);

/** Chạy lệnh tải bù của một cây trên DB sạch. hongLan: lần gọi bộ nạp thứ mấy thì hỏng (0 = không hỏng). */
async function chayTaiBu(goc, { hongLan = 0, moiTruong, pha } = {}) {
  await c.query("DELETE FROM airbnb_snapshots");
  const nha = tam("zc25-bu");
  const ong = join(nha, "pipeline");
  const snapshots = join(nha, "collector", "snapshots");
  mkdirSync(snapshots, { recursive: true });
  chepBoNap(goc, ong);
  if (pha) {
    const tep = join(ong, "backfill-s03-media-2511.mjs");
    const s = readFileSync(tep, "utf8");
    assert.equal(s.split(pha).length, 2, `bản phá: mẫu không có đúng một chỗ: ${pha}`);
    writeFileSync(tep, s.replace(pha, ""));
  }
  const goc0 = vietBanThu(snapshots, "2026-11-13T010000000", NGAY.flatMap((n) => [0, 1].map((i) => ({ id: `${n}/${i}`, dang: `${n}T05:00:00.000Z`, media: [link(n, i)], anh: { [link(n, i)]: "timeout" } }))));
  await nap(join(snapshots, "hanoi", goc0), undefined, { DATABASE_URL: URL_DB });
  // bộ nạp giả: đếm lần gọi, hỏng ở lần đã hẹn, còn lại chuyển cho bộ nạp thật
  const that = join(ong, "import-that.mjs");
  const gia = join(ong, "import-airbnb.mjs");
  renameSync(gia, that);
  writeFileSync(gia, `import { spawnSync } from "node:child_process"; import { existsSync, readFileSync, writeFileSync } from "node:fs";
const so = ${JSON.stringify(join(nha, "lan"))}; const n = 1 + Number(existsSync(so) ? readFileSync(so, "utf8") : 0); writeFileSync(so, String(n));
if (n === ${hongLan}) { console.error("bộ nạp giả hỏng"); process.exit(1); }
process.exit(spawnSync(process.execPath, [${JSON.stringify(that)}, ...process.argv.slice(2)], { stdio: "inherit" }).status ?? 1);\n`);
  const hauTo = join(nha, "hau-to.txt");
  writeFileSync(hauTo, "127.0.0.1\n");
  goi.length = 0;
  const kq = await chay(process.execPath, [join(ong, "backfill-s03-media-2511.mjs"), "--tu", NGAY[0], "--den", "2026-11-13", "--kho", URL_DB, "--root", snapshots,
    "--dist", join(KHO, "collector", "dist", "core", "media-fetch.js"), "--suffix-file", hauTo], { env: { DATABASE_URL: moiTruong ?? DB_CHET } }).xong;
  const trenDia = readdirSync(join(snapshots, "hanoi")).filter((t) => t !== goc0).sort((a, b) => (moc(a) < moc(b) ? -1 : 1));
  return { ...kq, goi: [...goi], trenDia, snapshots, ong, that, gia, nha };
}
const ca = async (ten, viec) => { await viec(); console.log(`✔ ${ten}`); };

try {
  await ca("bộ nạp hỏng ở ngày thứ hai: thoát 4, gọi tên bản thu, không gọi nguồn cho ngày thứ ba, nạp lại được", async () => {
    const k = await chayTaiBu(KHO, { hongLan: 2 });
    assert.equal(k.ma, 4, k.chu);
    assert.deepEqual([...new Set(k.goi)], [NGAY[2], NGAY[1]], "ngày thứ ba không được có lời gọi nào");
    assert.equal(k.trenDia.length, 2);
    const [dau, hong] = k.trenDia;
    assert.deepEqual(await soBu(), [dau], "ngày đầu đã vào DB, ngày hỏng chưa");
    const loi = k.chu.split("\n").filter((l) => l.startsWith("❌"));
    assert.equal(loi.length, 1);
    assert.ok(loi[0].includes(hong) && !loi[0].includes(dau), loi[0]);
    assert.doesNotMatch(k.chu, /hàng đợi sẽ nạp lại/);
    assert.ok(!k.chu.includes(URL_DB) && !k.chu.includes(DB_CHET), "không in địa chỉ DB");
    const dong = k.chu.split("\n").filter((l) => /^node ".*" ".*"$/.test(l));
    assert.equal(dong.length, 1, k.chu);
    const dir = join(k.snapshots, "hanoi", hong);
    const truoc = bamThuMuc(dir);
    renameSync(k.that, k.gia); // sửa xong bộ nạp
    const lai = await chay("/bin/bash", ["-c", dong[0].replace(/^node/, `"${process.execPath}"`)], { env: { DATABASE_URL: URL_DB } }).xong;
    assert.equal(lai.ma, 0, lai.chu);
    assert.deepEqual(await soBu(), [dau, hong]);
    assert.equal(bamThuMuc(dir), truoc, "bản thu trên đĩa bị đổi");
    rmSync(k.nha, { recursive: true, force: true });
  });
  await ca("đối chứng: không hỏng thì thoát 0, đủ ba ngày, nạp vào đúng --kho dù DATABASE_URL trỏ địa chỉ chết", async () => {
    const k = await chayTaiBu(KHO);
    assert.equal(k.ma, 0, k.chu);
    assert.deepEqual(await soBu(), k.trenDia.map((t) => basename(t)));
    assert.equal(k.trenDia.length, 3);
    const [{ n }] = await sql("SELECT count(*)::int AS n FROM stg_zalo_posts WHERE media_files->0->>'file' IS NOT NULL");
    assert.equal(n, 6);
    rmSync(k.nha, { recursive: true, force: true });
  });
  await ca("đối chứng: nguồn trả 403 vẫn thoát 3, không ghi bản thu nào", async () => {
    chan.add(NGAY[2]);
    const k = await chayTaiBu(KHO);
    chan.clear();
    assert.equal(k.ma, 3, k.chu);
    assert.deepEqual(k.trenDia, []);
    assert.equal(k.goi.length, 1);
    rmSync(k.nha, { recursive: true, force: true });
  });
  await ca("chiều đỏ: bỏ dòng truyền --kho cho bộ nạp thì không bản bù nào vào DB của lượt", async () => {
    const k = await chayTaiBu(KHO, { pha: "        env: { ...process.env, DATABASE_URL: kho }, // ZC25: nạp vào đúng DB của --kho, không rơi về DB máy thu\n" });
    assert.equal(k.ma, 4, k.chu);
    assert.deepEqual(await soBu(), []);
    rmSync(k.nha, { recursive: true, force: true });
  });
  await ca("chiều đỏ: bản trước vòng này gặp bước nạp hỏng vẫn thoát 0 và đi tiếp", async () => {
    const k = await chayTaiBu(process.env.ZC25_GOC, { hongLan: 2, moiTruong: URL_DB });
    assert.equal(k.ma, 0, k.chu);
    assert.deepEqual([...new Set(k.goi)], [NGAY[2], NGAY[1], NGAY[0]]);
    assert.equal((await soBu()).length, 2);
    rmSync(k.nha, { recursive: true, force: true });
  });
} finally {
  may.close();
  await c.end();
}
