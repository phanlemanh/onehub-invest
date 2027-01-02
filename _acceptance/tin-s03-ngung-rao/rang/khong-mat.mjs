// khong-mat.mjs — GT22 AC-8 (E8): bước trạng thái hai lượt trên bản chép thật không làm mất dòng tin, không đổi cột nghỉ, tên, số người bán; lượt hai đứng yên.
import { apLuat, ket, lenh, mot, ngungRao, noi, q } from "./chung.mjs";

const c = await noi(), loi = [];
const anh = () => q(c, `SELECT source, count(*)::int AS dong, count(retired_at)::int AS nghi, count(seller_name)::int AS co_ten, count(seller_phone)::int AS co_so,
  md5(string_agg(md5(concat_ws('|', offer_id, retired_at, retired_reason, seller_name, seller_phone, seller_ref, seller_phone_hash)), '' ORDER BY offer_id)) AS bam
  FROM sale_offer_records GROUP BY 1 ORDER BY 1`);
const so = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const truoc = await anh();
await apLuat(c);
const phatBieu = () => mot(c, "SELECT count(*)::text || '/' || count(retracted_at)::text FROM field_assertions WHERE field = 'offer_status'");
lenh("trang-thai-chao.mjs");
const sau1 = await anh(), pb1 = await phatBieu(), ra2 = lenh("trang-thai-chao.mjs"), pb2 = await phatBieu(), sau2 = await anh();
const nr = await ngungRao(c), s03 = nr.find((r) => r.source === "S03")?.n ?? 0;
console.log(`GT22-AC-8 dòng tin theo nguồn: ${truoc.map((r) => `${r.source} ${r.dong}`).join(" · ")}; ngừng rao S03 ${s03}`);
if (!s03) loi.push("GT22-AC-8 không có gì để đo: 0 tin ngừng rao");
if (!so(truoc, sau1) || !so(truoc, sau2)) loi.push("GT22-AC-8 số dòng, cột nghỉ hay người bán đổi sau bước trạng thái");
if (pb1 !== pb2) loi.push(`GT22-AC-8 lượt hai còn ghi hay rút phát biểu: ${pb1} → ${pb2}`);
if (!/ 0 phát biểu mới · 0 rút$/m.test(ra2) || !/ 0 phát biểu luật mới · 0 rút$/m.test(ra2)) loi.push("GT22-AC-8 lượt hai không in 0 mới, 0 rút");
// Chiều đỏ: mất một dòng, rồi đổi tên một người bán, phép so phải thấy.
await c.query("BEGIN");
await c.query("SET LOCAL session_replication_role = replica");
await c.query("DELETE FROM sale_offer_records WHERE offer_id = (SELECT min(offer_id) FROM sale_offer_records WHERE source = 'S03')");
if (so(truoc, await anh())) loi.push("GT22-AC-8 chiều đỏ: xoá một dòng mà phép so vẫn xanh");
await c.query("ROLLBACK");
await c.query("BEGIN");
await c.query("UPDATE sale_offer_records SET seller_name = 'Người Thử' WHERE offer_id = (SELECT min(offer_id) FROM sale_offer_records WHERE source = 'S03')");
if (so(truoc, await anh())) loi.push("GT22-AC-8 chiều đỏ: đổi tên người bán mà phép so vẫn xanh");
await c.query("ROLLBACK");
await c.end();
ket("GT22-AC-8 không mất dòng nào, chạy lại đứng yên", loi);
