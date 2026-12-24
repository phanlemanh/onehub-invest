// e3.mjs — AC-3: ca chạy giữa trần cũ và trần mới thì xanh; treo thật thì đỏ, nêu «quá trần», không để lại tiến trình.
// Mã test là bản trong cây; chỉ trần được chia cho CHIA, nên trần cũ và trần mới co cùng một tỉ lệ. Mười hai cảnh chạy song song, khoảng nửa phút.
import { createServer } from "node:net";
import path from "node:path";
import { KDM, POSTS, RANG, banGoc, chayTep, docTep, ket } from "./chung.mjs";

const loi = [];
const doi = (dk, chu) => { if (!dk) loi.push(chu); };
const CA_POSTS = ["AC-2", "AC-4", "AC-5", "AC-6", "AC-8"];
const CA_KDM = ["KDM-AC-3", "HT5-AC-2", "HT5-AC-3"];
const LUOT_DAU = { "KDM-AC-3": "--thu --ba-chieu", "HT5-AC-2": "--phan-xu", "HT5-AC-3": "--thu --pha bo-099" };
const dauCa = (ra, dau) => new Set([...ra.split(/^✖ failing tests:/m)[0].matchAll(new RegExp(`^${dau} (\\S+) `, "gm"))].map((m) => m[1]));
const bang = (tap, ds) => tap.size === ds.length && ds.every((x) => tap.has(x));
const gon = (ra) => ra.replace(/\s+/g, " ").slice(-500);

// ---- test-posts. CHIA 300: trần mới 4,5 giây, trần cũ 3 giây, máy bận 3,7 giây.
const CP = 300;
/** Máy chủ Postgres giả: cho đăng nhập rồi không bao giờ trả lời câu nào. */
const treo = { cau: 0, noi: 0 };
const may = createServer((s) => {
  let vao = false;
  treo.noi++;
  s.on("error", () => {});
  s.on("data", (d) => {
    if (vao) { if (d[0] === 0x51) treo.cau++; return; } // 'Q' — nhận câu, im lặng
    vao = true;
    s.write(Buffer.from([0x52, 0, 0, 0, 8, 0, 0, 0, 0, 0x5a, 0, 0, 0, 5, 0x49])); // AuthenticationOk, ReadyForQuery
  });
});
await new Promise((r) => { may.listen(0, "127.0.0.1", r); });
const url = `postgres://t@127.0.0.1:${may.address().port}/t`;

async function posts() {
  const ban = (nguon) => chayTep(POSTS, { nguon, than: "cho", choMs: 1_110_000 / CP, chia: CP, chiCa: CA_POSTS });
  const [moi, cu, hong] = await Promise.all([ban(null), ban(banGoc(POSTS)),
    chayTep(POSTS, { than: "that", chia: CP, chiCa: CA_POSTS, url, thoat: true })]);
  doi(moi.ma === 0 && bang(dauCa(moi.ra, "✔"), CA_POSTS), `test-posts, máy bận, trần mới: phải xanh năm ca: ${gon(moi.ra)}`);
  // AC-8 đã có trần 1.350 từ HT72 nên xanh cả ở bản trước: phép đo phân biệt được theo trần, không phải đỏ hết.
  doi(cu.ma !== 0 && bang(dauCa(cu.ra, "✖"), CA_POSTS.slice(0, 4)) && bang(dauCa(cu.ra, "✔"), ["AC-8"]), `test-posts, máy bận, trần cũ: phải đỏ đúng AC-2, AC-4, AC-5, AC-6: ${gon(cu.ra)}`);
  doi(hong.ma !== 0 && bang(dauCa(hong.ra, "✖"), CA_POSTS), `test-posts, truy vấn treo: phải đỏ đúng năm ca: ${gon(hong.ra)}`);
  doi((hong.ra.split(/^✖ failing tests:/m)[1]?.match(/test timed out after 4500ms/g) ?? []).length === 5, "test-posts, truy vấn treo: năm ca phải đỏ vì hết giờ, không vì lỗi khác");
  doi(treo.cau >= 5, `test-posts, truy vấn treo: máy chủ giả nhận ${treo.cau} câu, phải ít nhất năm (mỗi ca đã tới câu truy vấn)`);
}

// ---- KDM. CHIA 200: trần lượt con mới 13,5 giây, cũ 9 giây, máy bận 10 giây cộng phần dựng của db-thu.sh. db/db-thu.sh là bản thật.
const CK = 200;
const conSong = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const kdm = (ca, canh, nguon = null, khiChay = null) => chayTep(KDM, { nguon, than: "that", canh, choMs: 2_000_000 / CK, chia: CK, chiCa: [ca], kiemGia: path.join(RANG, "kiem-gia.mjs"), khiChay });

async function kdmBan(ca) {
  const moi = await kdm(ca, "cham");
  doi(moi.ma === 0 && bang(dauCa(moi.ra, "✔"), [ca]), `${ca}, máy bận, trần mới: phải xanh: ${gon(moi.ra)}`);
}
async function kdmBanCu(ca) {
  const cu = await kdm(ca, "cham", banGoc(KDM));
  doi(cu.ma !== 0 && bang(dauCa(cu.ra, "✖"), [ca]) && !cu.ra.includes("quá trần"), `${ca}, máy bận, trần cũ: phải đỏ mà không nói quá trần: ${gon(cu.ra)}`);
}
async function kdmTreo(ca) {
  let thay = 0;
  const r = await kdm(ca, "treo", null, (dong) => { for (const o of dong) if (o.k === "song") thay = Math.max(thay, [o.con, o.chau].filter(conSong).length); });
  doi(r.ma !== 0 && bang(dauCa(r.ra, "✖"), [ca]), `${ca}, treo: phải đỏ: ${gon(r.ra)}`);
  doi(r.ra.includes(`quá trần 2700 giây: lượt con «${LUOT_DAU[ca]}» bị cắt vì hết giờ`), `${ca}, treo: thông điệp thiếu quá trần, số giây hay tên lượt con: ${gon(r.ra)}`);
  const song = r.dong.filter((o) => o.k === "song");
  doi(song.length === 1 && thay === 2, `${ca}, treo: lúc đang chạy phải đếm được một con và một cháu, có ${song.length} lượt, ${thay} tiến trình`);
  doi(r.dong.find((o) => o.k === "xong")?.conSong === 0, `${ca}, treo: ngay khi ca đỏ còn ${r.dong.find((o) => o.k === "xong")?.conSong ?? "?"} tiến trình sống`);
}
async function kdmSaiMa(ca) {
  const r = await kdm(ca, "sai-ma");
  doi(r.ma !== 0 && /phải exit [01]:/.test(r.ra) && r.ra.includes("FAIL lỗi thật của mã") && !r.ra.includes("quá trần"), `${ca}, lượt con lỗi thật: phải đỏ bằng câu cũ, không nói quá trần: ${gon(r.ra)}`);
}

await Promise.all([posts(), ...CA_KDM.flatMap((ca) => [kdmBan(ca), kdmTreo(ca), kdmBanCu(ca)]), kdmSaiMa("KDM-AC-3")]);
may.close();
ket("E3", loi, "máy bận: trần mới xanh, trần cũ đỏ; treo thật: năm ca test-posts và ba ca KDM đỏ vì quá trần, 0 tiến trình còn lại; lỗi thật vẫn báo bằng câu cũ");
