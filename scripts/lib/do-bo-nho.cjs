// do-bo-nho.cjs — HT130: đo bộ nhớ của một lượt sync-cloud. scripts/cloud-sync.sh nạp bằng --require, chỉ quanh bước ấy.
// Lúc tiến trình thoát in ĐÚNG MỘT dòng ra đầu ra lỗi, chỉ chữ cố định và số, không bao giờ có dữ liệu:
//   BO NHO [cloud-sync] ma <n> giu <n> MB tran <n> MB ti-le <n> rss <n> MB don <n>
// giu = heap lớn nhất còn giữ ngay sau một lần dọn rác (lớn hay nhỏ); tran = heap_size_limit; ti-le = giu/tran, phần trăm;
// rss = RSS cao nhất; don = số lần dọn rác. Không ép dọn rác, không chụp heap, không ghi tệp, không đổi mã thoát.
// Phép đo hỏng ở đâu cũng bị nuốt: mất dòng đo thì bộ đẩy cảnh báo nói «không đo được», lượt đồng bộ không được hỏng theo.
// Tràn bộ nhớ (mã 134) hay bị ngắt từ ngoài thì không có dòng này.
"use strict";
try {
  const { isMainThread } = require("node:worker_threads");
  if (isMainThread) {
    const v8 = require("node:v8");
    const fs = require("node:fs");
    const boGhi = new v8.GCProfiler();
    boGhi.start();
    process.on("exit", (ma) => {
      try {
        const don = boGhi.stop().statistics;
        const giu = don.reduce((m, x) => Math.max(m, x.afterGC.heapStatistics.usedHeapSize), 0);
        const tran = v8.getHeapStatistics().heap_size_limit;
        const mb = (x) => Math.round(x / 1048576);
        const rss = Math.round(process.resourceUsage().maxRSS / 1024);
        const dong = `BO NHO [cloud-sync] ma ${ma} giu ${mb(giu)} MB tran ${mb(tran)} MB ti-le ${Math.round((giu / tran) * 100)} rss ${rss} MB don ${don.length}\n`;
        fs.writeSync(2, dong);
      } catch {
        // mất dòng đo, giữ nguyên lượt
      }
    });
  }
} catch {
  // không bật được phép đo, giữ nguyên lượt
}
