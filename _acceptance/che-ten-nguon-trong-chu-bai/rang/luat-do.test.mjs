// luat-do.test.mjs: hai chiều của luật kết luận HT95, trên bản gom dựng tay. Bản gom đạt phải đạt; mỗi lỗi cấy vào phải bị gọi đúng tên.
import assert from "node:assert/strict";
import { test } from "node:test";
import { ketLuanChe, ketLuanCloud, ketLuanLuu, ketLuanTocDo, SO_COT_CAY } from "./luat-do.mjs";
import { cauKy, COT_GIU, DAI, KEP, KHAC, LUOT, LUOT_CLOUD, O } from "./luot.mjs";

const cot = Object.fromEntries(["sale_offer_records.note", ...COT_GIU, ...Array.from({ length: SO_COT_CAY - 3 }, (_, i) => `sale_offer_records.thu${i}`)].map((c, i) => [c, KHAC.cot(i)]));
function gomChe(che) {
  const g = Object.fromEntries(LUOT(1, "S03-N001").map((l) => [l.ten, { mo: true, buoc: Object.fromEntries(l.buoc.map((b) => [b.ten, "Đầu trang 5 phút trước\n"])), duLieu: ["{}"], loi: [] }]));
  for (const o of O) {
    if (o.trong) g[o.luot].buoc[o.buoc] += che ? "project=\n1/25" : `${cauKy(o, false)}\n2/25`;
    else if (o.duLieu) g[o.luot].duLieu.push(cauKy(o, che));
    else g[o.luot].buoc[o.buoc] += `${cauKy(o, che)}\n`;
  }
  for (const [l, b] of [["dong-chay", "bang-nhom"], ["gan-nhan", "chon-nhom-mo"], ["gan-nhan", "truong-hop"], ["thu-thap", "bang-nhom"]]) for (const t of KEP.ten) g[l].buoc[b] += `${KEP.nhom(che ? KEP.ma : t)}\n`;
  g["can-gia-tot"].buoc["the-can"] += `${COT_GIU.map((c) => cot[c]).join(" ")}\n`; // số nhà, mã căn: giữ nguyên chữ ở cả hai cây
  g["bai-dai"].buoc["ho-so"] += [...DAI.bai.replace(DAI.ten, che ? DAI.ma : DAI.ten)].slice(0, 600).join("");
  return g;
}
const vao = () => ({ truoc: gomChe(false), sau: gomChe(true), cot, nguoiXem: { mo: true, buoc: { "ho-so": "Bài gốc chỉ hiện cho vai Vận hành trở lên." }, duLieu: [], loi: [] } });

test("che: bản gom đúng thì đạt, đúng câu của hợp đồng", () => {
  const k = ketLuanChe(vao());
  assert.deepEqual([k.ma, k.dong], [0, [`  ngoài 24 ô: cấy ${SO_COT_CAY} cột, 2 cột hiện tên ở cây không che, trong đó 2 cột giữ nguyên chữ`]]);
  assert.equal(k.cuoi, "che: ĐẠT — cây không che lọt 24/24 ô, cây đang chấm lọt 0/24, 23/23 ô hiện đúng mã, 1/1 ô nháp để trống, chữ khác giống hệt");
});
test("che: từng ô lọt hay từng ô cây không che không lọt đều bị gọi tên", () => {
  for (const o of O) {
    const v = vao();
    if (o.duLieu) v.sau[o.luot].duLieu = [cauKy(o, false)]; else v.sau[o.luot].buoc[o.buoc] = v.sau[o.luot].buoc[o.buoc].replace(o.trong ? "project=" : cauKy(o, true), cauKy(o, false));
    const k = ketLuanChe(v);
    assert.equal(k.ma, 1, o.o);
    assert.ok(k.dong.some((d) => d.includes("còn lọt") && d.includes(o.o)), o.o);
    const r = vao();
    if (o.duLieu) r.truoc[o.luot].duLieu = []; else r.truoc[o.luot].buoc[o.buoc] = "";
    const kr = ketLuanChe(r);
    assert.equal(kr.ma, 3, o.o);
    assert.ok(kr.dong.some((d) => d.includes("không lọt") && d.includes(o.o)), o.o);
  }
});
test("che: các lỗi khác đều trượt", () => {
  const CA = [
    ["cột sale_offer_records.note", (v) => { v.sau["thu-thap"].duLieu.push("x Wexloaaqiz"); }], ["không hiện mã", (v) => { v.sau["thu-thap"].buoc["bang-nhom"] = v.sau["thu-thap"].buoc["bang-nhom"].replace("S94", ""); }],
    ["hai nhóm trùng tên", (v) => { v.sau["gan-nhan"].buoc["truong-hop"] = v.sau["gan-nhan"].buoc["truong-hop"].replace(`${KEP.nhom(KEP.ma)}\n`, ""); }], ["lỗi console mới", (v) => { v.sau.nhap.loi.push("x"); }],
    ["vai Người xem nhận chữ bài", (v) => { v.nguoiXem.duLieu.push(cauKy(O[0], true)); }], ["không hiện câu riêng", (v) => { v.nguoiXem.buoc["ho-so"] = ""; }], ["mốc cắt", (v) => { v.sau["bai-dai"].buoc["ho-so"] += DAI.ten; }],
  ];
  for (const [chu, sua] of CA) { const v = vao(); sua(v); const k = ketLuanChe(v); assert.equal(k.ma, 1, chu); assert.ok(k.dong.some((d) => d.includes(chu)), `${chu}: ${k.dong}`); }
  const v = vao(); v.sau["luot-hai"].buoc.bai += "chữ lạ"; assert.match(ketLuanChe(v).cuoi, /TRƯỢT.*KHÁC ở luot-hai\/bai/);
  const c = vao(); c.sau["bai-dai"].buoc["ho-so"] = c.sau["bai-dai"].buoc["ho-so"].slice(0, -3); assert.match(ketLuanChe(c).cuoi, /bai-dai/);
  const vo = vao(); vo.sau.nhap = { mo: false, vi: "mã 500" }; assert.equal(ketLuanChe(vo).ma, 2);
});
test("che: phép soát ngoài 24 ô không có đối chứng thì là phép đo rỗng, không phải đạt", () => {
  const xoa = (g, t) => { g["can-gia-tot"].buoc["the-can"] = g["can-gia-tot"].buoc["the-can"].replace(t, ""); };
  const CA = [
    ["chỉ cấy 0/", (v) => { v.cot = {}; }], [`chỉ cấy ${SO_COT_CAY - 1}/`, (v) => { v.cot = Object.fromEntries(Object.entries(cot).slice(0, -1)); }],
    ...COT_GIU.flatMap((c) => [["truoc", "không che"], ["sau", "đang chấm"]].map(([k, ban]) => [`cột ${c} không thấy ở cây ${ban}`, (v) => xoa(v[k], cot[c])])),
  ];
  for (const [chu, sua] of CA) { const v = vao(); sua(v); const k = ketLuanChe(v); assert.equal(k.ma, 3, chu); assert.ok(k.dong.some((d) => d.includes(chu)), `${chu}: ${k.dong}`); }
});
test("cloud: giống thì đạt; khác, rỗng hay bản lỗi không bị bắt thì không đạt", () => {
  const gom = (xoa) => Object.fromEntries(LUOT_CLOUD.map((l) => [l.ten, { mo: true, buoc: Object.fromEntries(l.buoc.map((b) => [b.ten, xoa ? "—" : O.filter((o) => o.luot === l.ten && o.buoc === b.ten).map((o) => cauKy(o, false)).join("\n")])) }]));
  const k = ketLuanCloud({ truoc: gom(), sau: gom(), do: gom(true) });
  assert.deepEqual([k.ma, k.cuoi], [0, "cloud: ĐẠT 3/3 trang giống cây không che, 8 ô chữ có nội dung"]);
  assert.equal(ketLuanCloud({ truoc: gom(), sau: gom(true), do: gom(true) }).ma, 3);
  const mot = gom(); mot["thu-thap"].buoc["bang-nhom"] = "—"; assert.equal(ketLuanCloud({ truoc: gom(), sau: mot, do: gom(true) }).ma, 1);
  assert.equal(ketLuanCloud({ truoc: gom(), sau: gom(), do: gom() }).ma, 3);
});
test("tốc độ và lưu: hai chiều", () => {
  const m = (a, b, c) => ({ "/x": { truoc: [a, a, a], sau: [b, b, b], do: [c, c, c] } });
  assert.deepEqual([ketLuanTocDo(m(100, 140, 210)).ma, ketLuanTocDo(m(100, 160, 210)).ma, ketLuanTocDo(m(100, 100, 120)).ma, ketLuanTocDo(m(1000, 1090, 1200)).ma], [0, 1, 3, 0]);
  const t = { project: `khu ${O.find((o) => o.trong).ten}` }, nk = { building: "S5.03" };
  assert.equal(ketLuanLuu({ truoc: t, sau: { project: null, building: "s5.03" }, nhapKhac: nk }).ma, 0);
  for (const sau of [{ project: "khu S76", building: "s5.03" }, { project: null, building: "s5.03", floor: "S76" }, { project: null, building: null }]) assert.equal(ketLuanLuu({ truoc: t, sau, nhapKhac: nk }).ma, 1);
  assert.equal(ketLuanLuu({ truoc: { project: null }, sau: { project: null }, nhapKhac: {} }).ma, 3);
  assert.equal(ketLuanLuu({ truoc: null, sau: null, nhapKhac: {} }).ma, 2);
});
