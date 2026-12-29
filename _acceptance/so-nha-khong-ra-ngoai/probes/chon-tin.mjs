// chon-tin.mjs — PB43 E9: ba mã tin đang hiện trên trang tin để chụp: A cụm hẻm, B số nhà, C tên đường là ngày. Chỉ in mã và ô đã che số.
import { docTin } from "./doc-ban-chep.mjs";
const tin = docTin().filter((t) => t.hien && t.d).sort((a, b) => (a.m < b.m ? 1 : -1));
const DANG = { A: /^hẻm \d+[a-z]? \p{L}{2,}/iu, B: /^số \d+[a-z]? đường \p{L}{2,}/iu, C: /^(?:đường )?(?:3 tháng 2|30\/4)$/iu };
let thieu = 0;
for (const [k, re] of Object.entries(DANG)) {
  const t = tin.find((x) => re.test(x.d.trim()));
  if (!t) thieu++;
  console.log(k, t ? `${t.id} ${t.k} «${t.d.replace(/\d/g, "•")}»` : "không có tin nào");
}
process.exit(thieu ? 1 : 0);
