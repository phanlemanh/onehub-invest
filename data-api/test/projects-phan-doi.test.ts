/**
 * PB41 (data-api-du-an-cho-inventory) AC-7 — diễn lại một bên gọi giữ bản sao danh sách dự án: đọc trọn một lần, rồi mỗi lần chỉ lấy
 * phần đổi bằng `updatedSince` = `meta.asOf` đã lưu. Mỗi lượt công bố chạy bước làm tươi thật của máy thu và phép tráo bảng của sync.
 *
 * Chạy (từ gốc kho): bash _acceptance/data-api-du-an-cho-inventory/rang/chay.sh ban-sao
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";

process.env.NODE_ENV = "test";
delete process.env.DATA_API_KEYS;

const { congBoSoDuAn, datKhoaThu, dungDbBanChieu, lamTuoiSo, traoBangSo } = await import("./ban-chieu-db.js");
datKhoaThu();
const { BANG_PROJECTS, BANG_PROPERTIES } = await import("../src/contract/ban-chieu.js");
const db = await dungDbBanChieu([...new Set<string>([...BANG_PROPERTIES, ...BANG_PROJECTS])]);
const urlGoc = process.env.DATABASE_URL!;
process.env.DATABASE_URL = db.url;

const { pool } = await import("../src/db/client.js");
const { default: app } = await import("../src/app.js");
const { xoaBoNhoProperty } = await import("../src/routes/properties.js");

type Dong = Record<string, any>;
const SAU_TRUONG_GIA = ["builderPriceMinVnd", "builderPriceMaxVnd", "builderPriceAsOf", "inventoryTotal", "inventoryAvailable", "inventoryAsOf"];
const boGia = (d: Dong): Dong => Object.fromEntries(Object.entries(d).filter(([k]) => !SAU_TRUONG_GIA.includes(k)));

// ── Bên gọi: chỉ biết API ───────────────────────────────────────────────────────────────────────────────────────────
async function trang(tham: Record<string, string | number>): Promise<{ data: Dong[]; meta: { total: number; asOf: string } }> {
  const q = new URLSearchParams(Object.entries(tham).map(([k, v]) => [k, String(v)]));
  const r = await app.request(`/v1/projects?${q}`);
  assert.equal(r.status, 200, `${q} → ${r.status}`);
  return (await r.json()) as any;
}

/** Đọc hết các trang; `asOf` đổi giữa hai trang thì đọc lại từ đầu, như tài liệu dặn. */
async function docHet(tham: Record<string, string>, limit: number, giuaTrang?: () => Promise<void>) {
  for (let lan = 1; ; lan++) {
    assert.ok(lan <= 3, "đọc lại quá ba lần");
    const dau = await trang({ ...tham, limit, offset: 0 });
    const dong = [...dau.data];
    let doi = false;
    while (!doi && dong.length < dau.meta.total) {
      if (lan === 1 && giuaTrang) await giuaTrang();
      const t = await trang({ ...tham, limit, offset: dong.length });
      doi = t.meta.asOf !== dau.meta.asOf;
      dong.push(...t.data);
    }
    if (!doi) return { dong, asOf: dau.meta.asOf, lan };
  }
}

class BanSao {
  moc: string | null = null;
  dong = new Map<number, Dong>();
  /** `dongHo`: bên gọi làm sai lời dặn, lấy mốc bằng đồng hồ của mình thay vì `meta.asOf`. */
  constructor(readonly ten: string, readonly dongHo?: () => Promise<string>) {}
  private async nhan(d: Dong[], asOf: string) {
    for (const x of d) this.dong.set(x.projectId, boGia(x));
    this.moc = this.dongHo ? await this.dongHo() : asOf;
  }
  async docTron() {
    const { dong, asOf } = await docHet({}, 100);
    await this.nhan(dong, asOf);
  }
  async layDoi(limit = 100, giuaTrang?: () => Promise<void>) {
    const kq = await docHet({ updatedSince: this.moc! }, limit, giuaTrang);
    await this.nhan(kq.dong, kq.asOf);
    return kq;
  }
  /** Chỗ bản sao khác lần đọc trọn mới của API: danh sách không mốc (dự án active) và mọi dòng từ 1970. */
  async lech(): Promise<string[]> {
    const ra: string[] = [];
    const so = (nhan: string, api: Dong[], toi: Dong[]) => {
      const cuaToi = new Map(toi.map((d) => [d.projectId, JSON.stringify(d)]));
      for (const d of api.map(boGia)) {
        if (cuaToi.get(d.projectId) !== JSON.stringify(d)) ra.push(`${this.ten} sót: ${nhan} dự án ${d.projectId}`);
        cuaToi.delete(d.projectId);
      }
      for (const id of cuaToi.keys()) ra.push(`${this.ten} thừa: ${nhan} dự án ${id}`);
    };
    const toi = [...this.dong.values()];
    so("danh sách", (await docHet({}, 100)).dong, toi.filter((d) => d.status === "active"));
    so("từ 1970", (await docHet({ updatedSince: "1970-01-01T00:00:00Z" }, 100)).dong, toi);
    return ra;
  }
}

// ── Danh bạ thử ─────────────────────────────────────────────────────────────────────────────────────────────────────
const HAT = String(process.pid).replace(/[^0-9]/g, "").padStart(5, "0").slice(-5);
const goc = 2_020_000_000 + Number(HAT) * 100;
const [A, B, C, HET, NGUNG, HO_SO, MOI] = [1, 2, 3, 4, 5, 6, 7].map((n) => goc + n);

async function themDuAn(id: number) {
  await pool.query(`INSERT INTO asset_nodes (id, node_type, name, slug, parent_id, aliases, area_ids, meta, catalog_tier)
    VALUES ($1, 'project', $2, $3, NULL, '{}', '{}', '{}'::jsonb, 'xac_minh')`, [id, `PB41 Bản sao ${id}`, `pb41-ban-sao-${id}`]);
  await pool.query(`INSERT INTO project_public_profiles (project_node_id, slug, name, investor, building_count, eligibility_basis)
    VALUES ($1, $2, $3, 'CĐT một', 0, ARRAY['x'])`, [id, `pb41-ban-sao-${id}`, `PB41 Bản sao ${id}`]);
}
const datMeta = (id: number, meta: object) => pool.query("UPDATE asset_nodes SET meta = $2::jsonb WHERE id = $1", [id, JSON.stringify(meta)]);
const gop = (id: number, vao: number) => datMeta(id, { nghi: true, noi: { ve_nut: vao } });
const doiCdt = (id: number, ten: string) => pool.query("UPDATE project_public_profiles SET investor = $2 WHERE project_node_id = $1", [id, ten]);
/** Chép bảng rồi bỏ đệm 10 phút của route (đệm nóng có ca riêng). */
const chep = async () => { await traoBangSo(db.schema, urlGoc); xoaBoNhoProperty(); };
const congBo = async () => { await congBoSoDuAn(db.schema, urlGoc); xoaBoNhoProperty(); };

before(async () => {
  for (const id of [A, B, C, HET, NGUNG, HO_SO]) await themDuAn(id);
  await congBo();
});
after(async () => {
  await pool.end();
  await db.don();
});

test("PB41-ban-sao/tam-luot: sau mỗi lượt công bố, bản sao bằng lần đọc trọn mới", async () => {
  const ben = new BanSao("mốc asOf");
  await ben.docTron();
  assert.ok(ben.dong.has(A) && !ben.dong.has(MOI), "tiền đề");
  assert.deepEqual(await ben.lech(), [], "ngay sau lần đọc trọn");
  const LUOT: [string, () => Promise<unknown>, number[], (d: Map<number, Dong>) => void][] = [
    ["mới", () => themDuAn(MOI), [MOI], (d) => assert.equal(d.get(MOI)!.status, "active")],
    ["đổi tên", () => pool.query("UPDATE asset_nodes SET name = $2 WHERE id = $1", [C, `PB41 Tên mới ${HAT}`]), [C],
      (d) => assert.deepEqual(d.get(C)!.alternateNames, [`PB41 Bản sao ${C}`])],
    ["hết tin", () => pool.query("DELETE FROM project_public_profiles WHERE project_node_id = $1", [HET]), [],
      (d) => assert.equal(d.get(HET)!.status, "active")],
    ["gộp A vào B", () => gop(A, B), [A], (d) => assert.deepEqual([d.get(A)!.status, d.get(A)!.mergedInto], ["merged", B])],
    ["B gộp tiếp vào C", () => gop(B, C), [A, B], (d) => assert.deepEqual([d.get(A)!.mergedInto, d.get(B)!.mergedInto], [C, C])],
    ["ngừng", () => datMeta(NGUNG, { nghi: true }), [NGUNG], (d) => assert.equal(d.get(NGUNG)!.status, "retired")],
    ["sống lại", () => datMeta(NGUNG, {}), [NGUNG], (d) => assert.equal(d.get(NGUNG)!.status, "active")],
  ];
  for (const [ten, lam, mongDoi, soi] of LUOT) {
    await lam();
    await congBo();
    const { dong } = await ben.layDoi();
    assert.deepEqual(dong.map((d) => d.projectId), mongDoi, `lượt «${ten}»: phần đổi`);
    soi(ben.dong);
    assert.deepEqual(await ben.lech(), [], `lượt «${ten}»`);
  }
  // Lượt tám: hồ sơ đi một → hai → một, bảng được chép ở giữa. Bên gọi kịp lấy bản giữa và bên không kịp đều phải về đúng.
  const cham = new BanSao("mốc asOf, bỏ lỡ bản giữa");
  await cham.docTron();
  cham.dong = new Map(ben.dong); // cùng bản sao, gồm cả dòng đã gộp
  await doiCdt(HO_SO, "CĐT hai");
  await congBo();
  assert.deepEqual((await ben.layDoi()).dong.map((d) => d.builderName), ["CĐT hai"]);
  await doiCdt(HO_SO, "CĐT một");
  await congBo();
  for (const b of [ben, cham]) {
    assert.deepEqual((await b.layDoi()).dong.map((d) => [d.projectId, d.builderName]), [[HO_SO, "CĐT một"]], b.ten);
    assert.deepEqual(await b.lech(), [], `lượt «A→B→A», ${b.ten}`);
  }
});

test("PB41-ban-sao/dem-nong: bảng vừa tráo mà đệm còn nóng → asOf và dòng cùng thuộc bản cũ", async () => {
  const ben = new BanSao("mốc asOf");
  await ben.docTron();
  const cu = ben.moc!;
  await doiCdt(HO_SO, "CĐT đệm nóng");
  await congBoSoDuAn(db.schema, urlGoc); // không bỏ đệm
  const nong = await trang({ updatedSince: cu });
  assert.deepEqual([nong.data, nong.meta.asOf], [[], cu]);
  await ben.layDoi();
  xoaBoNhoProperty();
  assert.deepEqual((await ben.layDoi()).dong.map((d) => d.projectId), [HO_SO], "đệm hết hạn thì phần đổi tới, không sót");
});

test("PB41-ban-sao/trao-giua-trang: bảng tráo giữa hai trang → asOf khác, đọc lại từ đầu thì đủ", async () => {
  const ben = new BanSao("mốc asOf");
  await ben.docTron();
  for (const id of [A, B]) await datMeta(id, {});
  await congBo();
  let daTrao = false;
  const { lan, dong } = await ben.layDoi(1, async () => {
    if (daTrao) return;
    daTrao = true;
    await doiCdt(C, "CĐT giữa trang");
    await congBo();
  });
  assert.equal(lan, 2, "bên gọi phải thấy asOf đổi và đọc lại");
  assert.deepEqual(dong.map((d) => d.projectId), [A, B, C]);
});

test("PB41-ban-sao/goi-hai-lan: cùng mốc, hai lời gọi bằng nhau từng byte, kể cả sau khi đệm nạp lại", async () => {
  const goi = async () => (await app.request("/v1/projects?updatedSince=1970-01-01T00:00:00Z&limit=100")).text();
  const mot = await goi();
  xoaBoNhoProperty();
  assert.equal(await goi(), mot);
  assert.ok(mot.includes('"projectId"'), "đối chứng: có dòng");
});

test("PB41-ban-sao/khong-doi: lượt làm tươi không thấy gì đổi → phần đổi rỗng, asOf giữ nguyên", async () => {
  const ben = new BanSao("mốc asOf");
  await ben.docTron();
  const cu = ben.moc;
  await congBo();
  const { dong, asOf } = await ben.layDoi();
  assert.deepEqual([dong, asOf], [[], cu]);
});

test("PB41-ban-sao/limit-1: phần đổi ghép từng dòng một, đủ và không trùng", async () => {
  const ben = new BanSao("mốc asOf");
  await ben.docTron();
  for (const id of [B, HO_SO, A]) await doiCdt(id, "CĐT từng dòng");
  await congBo();
  assert.deepEqual((await ben.layDoi(1)).dong.map((d) => d.projectId), [A, B, HO_SO]);
});

test("PB41-ban-sao/moc-sai: ba dạng mốc sai → 400 BAD_REQUEST", async () => {
  for (const x of ["hôm qua", "2026-12-21", "2026-12-21T10:00:00"]) {
    const r = await app.request(`/v1/projects?updatedSince=${encodeURIComponent(x)}`);
    assert.deepEqual([r.status, ((await r.json()) as any).error.code], [400, "BAD_REQUEST"], `«${x}»`);
  }
});

test("PB41-ban-sao/dong-ho-rieng: bên gọi lấy mốc bằng đồng hồ của mình thì sót dòng công bố trễ (chiều đỏ)", async () => {
  const dung = new BanSao("mốc asOf");
  const rieng = new BanSao("mốc đồng hồ riêng", async () => (await pool.query("SELECT clock_timestamp() AS t")).rows[0].t.toISOString());
  await doiCdt(HO_SO, "CĐT công bố trễ");
  await lamTuoiSo(db.schema, urlGoc); // giờ đổi đóng ở đây…
  for (const b of [dung, rieng]) await b.docTron();
  await chep(); // …bảng tới sau khi cả hai đã đọc
  for (const b of [dung, rieng]) await b.layDoi();
  const cua = async (b: BanSao) => (await b.lech()).filter((x) => x.includes("danh sách"));
  assert.deepEqual(await cua(dung), []);
  assert.deepEqual(await cua(rieng), [`mốc đồng hồ riêng sót: danh sách dự án ${HO_SO}`]);
});
