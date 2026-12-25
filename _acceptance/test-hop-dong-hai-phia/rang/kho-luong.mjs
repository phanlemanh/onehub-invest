// kho-luong.mjs — luồng của kho.mjs: chạy lệnh kiểm mới và cũ trên từng bản thu, trả về số và loại lệch, không trả tên hay giá trị.
import { parentPort, workerData } from "node:worker_threads";
import { pathToFileURL } from "node:url";

const { ds, bang, moi, cu } = workerData;
const [M, C] = await Promise.all([moi, cu].map((p) => import(pathToFileURL(p).href)));
/** Lệch của bản quỹ căn S09 ngày 23/12: đúng hai trường này, không gì khác. */
const HAI_TRUONG = /payload thiếu trường bắt buộc '(duong|status)' cho kind 'quy-can'$/;
const lechCua = (s) => s.split("\n").filter((d) => d.startsWith("LỆCH "));
for (const b of ds) {
  const m = M.kiemSnapshot(b.duong, bang);
  const c = C.kiemSnapshot(b.duong, bang);
  const lc = lechCua(c.stdout);
  parentPort.postMessage({
    i: b.i, moi: m.trangThai, cu: c.trangThai,
    lyDo: m.trangThai === "bo-qua" ? m.stdout.match(/^BỎ QUA kiểm có tên: (.+)$/m)?.[1] ?? "không rõ" : null,
    lech: m.trangThai === "hong" ? lechCua(m.stdout).slice(0, 2) : null,
    cuDungHaiTruong: lc.length > 0 && lc.every((d) => HAI_TRUONG.test(d)) && new Set(lc.map((d) => d.match(HAI_TRUONG)[1])).size === 2,
  });
}
