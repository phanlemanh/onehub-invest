// Nạp trước (--import) cho app/tests/do-lam-giau.test.tsx. Hai công tắc độc lập, đặt bằng biến môi trường:
//   HT90_GIO=nua-dem      nửa đêm rơi vào giữa lúc dungThu chốt ngày D và lúc người ghi đè: đồng hồ JS đứng ở HÔM QUA tới câu
//                         apply_enrichment đầu tiên rồi về giờ thật; đồng hồ DB không đổi, nên phát biểu người ghi đè mang ngày
//                         hôm nay còn D là hôm qua — đúng hình của lần đỏ đêm 07/12
//   HT90_SAN_PHAM=hong    mã sản phẩm pipeline/do-lam-giau.mjs quên đếm người ghi đè; đổi lúc nạp mô-đun, không đụng tệp trên đĩa
import { createRequire, registerHooks } from "node:module";
import { join } from "node:path";

if (process.env.HT90_SAN_PHAM === "hong") {
  const TU = 'const de = dotBien === "bo-de" ? 0 : demNguoiDe(', SANG = "const de = true ? 0 : demNguoiDe(";
  registerHooks({
    load(url, ctx, tiep) {
      const kq = tiep(url, ctx);
      if (!url.split("?")[0].endsWith("/pipeline/do-lam-giau.mjs")) return kq;
      const src = String(kq.source);
      if (src.split(TU).length !== 2) throw new Error("gio-gia: không thấy đúng một chỗ đếm người ghi đè để làm hỏng");
      console.log("gio-gia: mã sản phẩm đã bị làm hỏng, không đếm người ghi đè");
      return { ...kq, source: src.replace(TU, SANG) };
    },
  });
}
if (process.env.HT90_GIO === "nua-dem") {
  const pg = createRequire(join(process.cwd(), "package.json"))("pg");
  const gioThat = Date.now;
  let quaDem = false;
  Date.now = () => gioThat() - (quaDem ? 0 : 86_400_000);
  const goc = pg.Client.prototype.query;
  pg.Client.prototype.query = function (q, ...a) {
    if (!quaDem && String(q?.text ?? q).includes("apply_enrichment(")) {
      quaDem = true;
      console.log("gio-gia: qua nửa đêm ngay trước khi người ghi đè");
    }
    return goc.call(this, q, ...a);
  };
}
