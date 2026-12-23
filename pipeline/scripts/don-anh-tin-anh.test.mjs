// don-anh-tin-anh.test.mjs — HT69 chan-tin-anh-len-cloud E12 · AC-10 (nâng từ Ngoài-1, Ngoài-2 ở Cổng Bằng chứng vòng 1) và ca đích xoá
// của AC-9 (chuyển từ lib/anh-cong-khai.test.mjs để tệp ấy giữ đúng bản AC5). Thuần: client và fetch giả, không DB, không mạng.
import { strict as assert } from "node:assert";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { taoDich } from "../lib/day-anh.mjs";
import { donAnhTinAnh } from "./don-anh-tin-anh.mjs";

const LOI = "xoá ảnh thử (lời bịa của test)";
const K = "ht69abcdefgh.webp";
const ENV = { SUPABASE_URL: "https://thu.example", SUPABASE_SERVICE_ROLE_KEY: "khoa-gia", SUPABASE_BUCKET_ANH: "thung" };

/** Client giả: trả tên DB; khoá tư vấn luôn bận — lệnh qua được rào đích thì dừng ở cửa kế với thông điệp «đang chạy». */
function clientGia(db) {
  const cau = [];
  return {
    cau,
    query: async (q) => {
      cau.push(q);
      if (/current_database/.test(q)) return { rows: [{ db }] };
      if (/pg_try_advisory_lock/.test(q)) return { rows: [{ duoc: false }] };
      throw new Error(`client giả không biết câu: ${q}`);
    },
  };
}
const dichGia = (loai) => ({ loai, xoa: async () => { throw new Error("không được gọi xoá"); } });

test("HT69-AC-10 đích theo DB: thùng thật chỉ trên DB máy thu, thư mục chỉ ngoài DB máy thu; dừng ngay sau câu hỏi tên DB", async () => {
  const QUA = /bộ dựng ảnh.*đang chạy/s;
  // Ma trận viết trước: [DB, đích, mẫu thông điệp, dừng ở rào đích?]
  const MA_TRAN = [
    ["oneinvest", "supabase", QUA, false],
    ["oneinvest_suite_ht69", "supabase", /--dich supabase.*oneinvest_suite_ht69/s, true],
    ["oneinvest_may_thu", "supabase", /--dich supabase.*oneinvest_may_thu/s, true],
    ["oneinvest", "thu-muc", /--dich thu-muc.*DB máy thu/s, true],
    ["oneinvest_suite_ht69", "thu-muc", QUA, false],
  ];
  for (const [db, loai, mau, dungRao] of MA_TRAN) {
    const c = clientGia(db);
    await assert.rejects(donAnhTinAnh(c, { dich: dichGia(loai), thuMucSaoLuu: join(tmpdir(), "khong-ghi"), loi: LOI }), mau, `HT69-AC-10 ô ${db} × ${loai}`);
    if (dungRao) assert.equal(c.cau.length, 1, `HT69-AC-10 ô ${db} × ${loai}: phải dừng ngay sau câu hỏi tên DB`);
    else assert.ok(c.cau.some((q) => /pg_try_advisory_lock/.test(q)), `HT69-AC-10 ô ${db} × ${loai}: phải qua rào đích`);
  }
});

/** Đích supabase với fetch giả; `than`: đối tượng (trả qua json()), chuỗi (thân không phải JSON: json() ném) hay null (thân rỗng). */
function dichSupabase(status, than, goi = []) {
  return taoDich({
    loai: "supabase", env: ENV,
    fetchImpl: async (u, o) => {
      goi.push([o.method, u]);
      return { ok: status >= 200 && status < 300, status, json: async () => {
        if (than === null || typeof than === "string") throw new SyntaxError("Unexpected token");
        return than;
      } };
    },
  });
}

test("HT69-AC-9 đích xoá: thư mục trả xoa rồi khong_co, khoá sai khuôn thì ném; supabase gọi DELETE đúng đường", async () => {
  const d = mkdtempSync(join(tmpdir(), "ht69-dich-"));
  try {
    const tm = taoDich({ loai: "thu-muc", thuMuc: d });
    await tm.day(K, Buffer.from("x"));
    assert.deepEqual([await tm.xoa(K), await tm.xoa(K)], ["xoa", "khong_co"]);
    await assert.rejects(tm.xoa("../x.webp"), /object_key sai khuôn/);
  } finally { rmSync(d, { recursive: true, force: true }); }
  const goi = [];
  assert.equal(await dichSupabase(200, {}, goi).xoa(K), "xoa");
  assert.deepEqual(goi, [["DELETE", `https://thu.example/storage/v1/object/thung/${K}`]]);
});

test("HT69-AC-10 trả lời xoá: chỉ thân JSON «không thấy tệp» của Storage là khong_co; thân lạ, sai thùng, lỗi quyền, lỗi máy chủ thì ném", async () => {
  const NOT_FOUND = { statusCode: "404", error: "not_found", message: "Object not found" };
  // Ma trận viết trước: [nhãn, status, thân, kết quả mong đợi ("xoa" | "khong_co" | RegExp lời ném)]
  const MA_TRAN = [
    ["2xx", 200, {}, "xoa"],
    ["404 thân not_found", 404, NOT_FOUND, "khong_co"],
    ["400 thân statusCode 404 not_found", 400, NOT_FOUND, "khong_co"],
    ["404 thân mã NoSuchKey", 404, { statusCode: "404", code: "NoSuchKey", message: "Object not found" }, "khong_co"],
    ["404 thân không phải JSON (trang HTML)", 404, "<html>Not Found</html>", /supabase xoá trả 404/],
    ["404 thân rỗng", 404, null, /supabase xoá trả 404/],
    ["404 JSON rỗng", 404, {}, /supabase xoá trả 404/],
    ["404 JSON khác khuôn", 404, { message: "route not found" }, /supabase xoá trả 404/],
    ["404 Bucket not found", 404, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" }, /supabase xoá trả 404/],
    ["400 Bucket not found", 400, { statusCode: "404", error: "Bucket not found", message: "Bucket not found" }, /supabase xoá trả 400/],
    ["404 not_found nhưng nói thùng", 404, { statusCode: "404", error: "not_found", code: "NoSuchBucket", message: "Bucket not found" }, /supabase xoá trả 404/],
    ["403", 403, { statusCode: "403" }, /supabase xoá trả 403/],
    ["500", 500, {}, /supabase xoá trả 500/],
  ];
  for (const [nhan, status, than, mong] of MA_TRAN) {
    const lam = dichSupabase(status, than).xoa(K);
    if (mong instanceof RegExp) await assert.rejects(lam, mong, `HT69-AC-10 «${nhan}» phải ném`);
    else assert.equal(await lam, mong, `HT69-AC-10 «${nhan}»`);
  }
});
