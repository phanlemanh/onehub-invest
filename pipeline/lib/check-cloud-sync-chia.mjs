// HT107: vì sao một ô ở cloud thử khác máy thu thử — «đã che tên nguồn» hay «không rõ». Viết độc lập với bộ che của đường đẩy: gập chữ
// riêng, không nạp hàm che nào, để bộ che sai thì phép này thấy. Không trả và không in giá trị; bên gọi chỉ in số đếm, tên bảng, tên cột.
const gap = (s) => String(s).toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/%[0-9a-f]{2}/g, "").replace(/[^\p{L}\p{N}]+/gu, "");
const MA = /(S\d{2})/;
const NGAN = 3; // tên gập còn từ 3 chữ trở xuống chỉ tính khi đứng riêng một từ

/** Tên nguồn (tên thật, tên miền) → dạng gập để tìm. */
export const dungTen = (ten) => [...new Set(ten.map(gap).filter((x) => x.length >= 2))];
/** Từ đầu của tên nhiều từ không khai cờ khớp nguyên cụm, dài từ 4 chữ: vế «từ đầu» của luật che người bán (migration 112). */
export const dungTuDau = (dong) => [...new Set(dong.filter((d) => !d.ca).map((d) => String(d.ten).trim().split(/[\s.\-_/]+/).filter(Boolean))
  .filter((w) => w.length > 1).map((w) => gap(w[0])).filter((x) => x.length >= 4))];

function mangTen(s, ten) {
  const g = gap(s);
  let tu = null;
  return ten.some((t) => (t.length > NGAN ? g.includes(t) : (tu ??= new Set(String(s).split(/[^\p{L}\p{N}\p{M}]+/u).map(gap))).has(t)));
}

/** Đoạn bị thay đúng bằng một tên: bỏ từ đầu hay từ cuối thì hết mang tên. Dư từ nào là chữ khác bị mất theo. */
function dungMotTen(doan, ten) {
  if (!mangTen(doan, ten)) return false;
  const tu = doan.trim().split(/\s+/);
  return tu.length < 2 || (!mangTen(tu.slice(1).join(" "), ten) && !mangTen(tu.slice(0, -1).join(" "), ten));
}

/** Cloud là chữ máy thu trong đó mỗi đoạn mang tên nguồn được thay bằng một mã S0x, phần còn lại y nguyên. */
function thayBangMa(may, cloud, ten) {
  const manh = cloud.split(MA); // [chữ, mã, chữ, mã, …, chữ]
  if (!may.startsWith(manh[0])) return false;
  let tu = manh[0].length;
  let thay = 0;
  for (let i = 1; i < manh.length; i += 2) {
    const [ma, sau] = [manh[i], manh[i + 1]];
    if (may.startsWith(ma + sau, tu) && (i + 2 < manh.length || tu + ma.length + sau.length === may.length)) { tu += ma.length + sau.length; continue; }
    let den = i + 2 >= manh.length ? may.length - sau.length : may.indexOf(sau, tu + 1);
    while (den > tu && !dungMotTen(may.slice(tu, den), ten)) den = i + 2 >= manh.length || !sau ? -1 : may.indexOf(sau, den + 1);
    if (den <= tu || !may.startsWith(sau, den)) return false;
    thay++;
    tu = den + sau.length;
  }
  if (tu !== may.length || !thay) return false;
  return !manh.some((x, i) => i % 2 === 0 && ten.some((t) => t.length > NGAN && gap(x).includes(t)));
}

function xetChu(may, cloud, ten) {
  if (may === cloud) return "giong";
  if (may == null || !mangTen(may, ten)) return "khac";
  if (cloud == null) return "che";
  return thayBangMa(may, cloud, ten) ? "che" : "khac";
}

const doc = (s) => JSON.parse(s, (k, v, c) => (typeof v === "number" ? `#so ${c.source}` : v)); // số so theo chữ: 1.250 khác 1.25
const gop = (a, b) => (a === "khac" || b === "khac" ? "khac" : a === "che" || b === "che" ? "che" : "giong");
function xetJson(m, c, ten) {
  if (typeof m === "string") return typeof c === "string" || c === null ? xetChu(m, c, ten) : "khac";
  if (Array.isArray(m)) {
    if (!Array.isArray(c)) return "khac";
    let j = 0, kq = "giong";
    for (const x of m) {
      const k = j < c.length ? xetJson(x, c[j], ten) : "khac";
      if (k !== "khac") { kq = gop(kq, k); j++; } else if (typeof x === "string" && mangTen(x, ten)) kq = "che"; else return "khac";
    }
    return j === c.length ? kq : "khac";
  }
  if (m && typeof m === "object") {
    if (!c || typeof c !== "object" || Array.isArray(c)) return "khac";
    let kq = "giong";
    const con = new Set(Object.keys(c));
    for (const [k, v] of Object.entries(m)) {
      let kc = k;
      if (!con.has(k)) {
        kc = [...con].find((x) => !(x in m) && xetChu(k, x, ten) === "che");
        if (!kc) return "khac";
        kq = "che";
      }
      con.delete(kc);
      kq = gop(kq, xetJson(v, c[kc], ten));
      if (kq === "khac") return kq;
    }
    return con.size ? "khac" : kq;
  }
  return m === c ? "giong" : "khac";
}

/** Một ô dạng chữ của Postgres → "giong" · "che" · "khac". `json` khi hai vế là chữ json. */
export function xetO(may, cloud, ten, json = false) {
  if (may === cloud) return "giong";
  if (json && may != null && cloud != null) {
    try {
      const k = xetJson(doc(may), doc(cloud), ten);
      return k === "giong" ? "khac" : k; // chữ json khác mà cây giống: định dạng số hay khoá lặp đổi, không phải che
    } catch {
      return "khac";
    }
  }
  return xetChu(may, cloud, ten);
}
/** Như xetO; ô không rõ mà chỉ mang từ đầu của tên nguồn → "che-tu-dau". */
export function xetOHaiVe(may, cloud, ten, tuDau, json = false) {
  const k = xetO(may, cloud, ten, json);
  return k === "khac" && xetO(may, cloud, tuDau, json) === "che" ? "che-tu-dau" : k;
}

/** Tìm chữ trên từng gói nạp staging lúc gửi, chỉ giữ cờ: gom trọn mọi gói thì hết bộ nhớ. `cay` = gói thứ mấy được cấy chữ cấm (đối chứng). */
export function taoDoGoi({ phaiCo, cam, cay = 0 }) {
  const k = { goi: 0, co: false, lot: false };
  return {
    xem(sql) {
      if (!sql.startsWith("INSERT INTO sync_stage.rows")) return;
      const s = ++k.goi === cay ? `${sql} ${cam}` : sql;
      k.co ||= s.includes(phaiCo);
      k.lot ||= s.includes(cam);
    },
    ket: () => ({ ...k }),
  };
}
