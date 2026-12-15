// dong-json.mjs — tách một dòng JSON phẳng (row_to_json) theo cột mà không giải cả dòng: dùng chung cho che từng ô (HT26), che
// người bán (HT10 AC-3) và băm dòng của sổ sync-cloud (HT10). Chuyển nguyên văn từ pipeline/sync-cloud.mjs.

const hetChuoi = (j, i) => {
  for (i++; i < j.length; i++) {
    const c = j.charCodeAt(i);
    if (c === 92) i++;
    else if (c === 34) return i + 1;
  }
  throw new Error("dòng JSON hỏng: chuỗi không đóng");
};
const laKhoangTrang = (c) => c === 32 || c === 9 || c === 10 || c === 13;

/** Tách một dòng JSON phẳng (row_to_json) thành [{ k, a, b }]: tên cột và đoạn [a, b) của giá trị trong chính chuỗi dòng — để thay
 *  đúng ô trúng và giữ nguyên từng byte ô khác (khoảng trắng jsonb, chữ số thập phân). Dòng không đúng khuôn thì ném. */
export function tachDong(j) {
  const n = j.length;
  let i = 0;
  const bo = () => { while (i < n && laKhoangTrang(j.charCodeAt(i))) i++; };
  const loi = () => { throw new Error(`dòng JSON không đúng khuôn ở ký tự ${i}`); };
  bo();
  if (j[i] !== "{") loi();
  i++;
  bo();
  const out = [];
  if (j[i] === "}") return out;
  for (;;) {
    bo();
    if (j[i] !== '"') loi();
    const ka = i;
    i = hetChuoi(j, i);
    const k = JSON.parse(j.slice(ka, i));
    bo();
    if (j[i] !== ":") loi();
    i++;
    bo();
    const a = i;
    if (j[i] === '"') i = hetChuoi(j, i);
    else if (j[i] === "{" || j[i] === "[") {
      let sau = 0;
      for (; i < n; i++) {
        const c = j[i];
        if (c === '"') { i = hetChuoi(j, i) - 1; continue; }
        if (c === "{" || c === "[") sau++;
        else if ((c === "}" || c === "]") && --sau === 0) { i++; break; }
      }
      if (sau !== 0) loi();
    } else {
      while (i < n && j[i] !== "," && j[i] !== "}" && !laKhoangTrang(j.charCodeAt(i))) i++;
      if (i === a) loi();
    }
    out.push({ k, a, b: i });
    bo();
    if (j[i] === ",") { i++; continue; }
    if (j[i] === "}") { i++; bo(); if (i !== n) loi(); return out; }
    loi();
  }
}
