// gio-gia.mjs — đồng hồ giả, nạp trước bằng `node --import`. GIO_GIA: giờ lúc bắt đầu (ISO), đồng hồ vẫn chạy tiếp. GIO_NHAY: sau dòng in đầu tiên có
// chữ GIO_NHAY_SAU thì đồng hồ nhảy tới giờ này. Tiến trình con không nạp tệp này nên vẫn dùng giờ thật.
const That = Date, dat = (iso) => That.parse(iso) - That.now();
let lech = dat(process.env.GIO_GIA);
globalThis.Date = class extends That {
  constructor(...a) { if (a.length) super(...a); else super(That.now() + lech); }
  static now() { return That.now() + lech; }
};
const { GIO_NHAY, GIO_NHAY_SAU } = process.env, in0 = console.log;
let nhay = false;
console.log = (...a) => { in0(...a); if (GIO_NHAY && !nhay && a.join(" ").includes(GIO_NHAY_SAU)) { nhay = true; lech = dat(GIO_NHAY); } };
