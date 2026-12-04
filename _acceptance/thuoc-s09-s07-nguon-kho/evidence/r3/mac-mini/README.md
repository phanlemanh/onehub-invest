# NK5 r3 — eval nk_db chạy trên Mac mini (máy thu)

- Lệnh (đúng lệnh GS giao, giữ khoá s4 của P4):
  `export DBV_PG_SERVER=postgres://oneinvest:oneinvest@127.0.0.1:5433; bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-concurrency=1 scripts/so-nguon-kho.test.mjs scripts/check-freshness.test.mjs scripts/freshness-parity.test.mjs`
- sha chạy: 9936d1250738d767659bee619c7f0697c62f8003 (worktree thuoc-s09-s07, cây sạch).
- Giờ bắt đầu/kết thúc và mã thoát: dòng đầu và dòng cuối của `nk_db.txt` (bản MSA commit; `.gitignore` loại `*.log` nên tệp .log gốc không vào kho) (do `date -u` ghi trong lượt chạy).
- Kết quả: tests 129, pass 129, fail 0; exit 0. Khoá s4 nhả ngay sau lượt chạy.
