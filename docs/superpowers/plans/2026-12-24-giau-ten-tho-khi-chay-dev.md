# HT94 giấu tên thô khi chạy dev: kế hoạch thi công

Thiết kế: `docs/superpowers/specs/2026-12-24-giau-ten-tho-khi-chay-dev-design.md`. Làm tuần tự, mọi việc `independent: false`.

| # | Việc | Tệp | Kiểm | Phục vụ |
|---|---|---|---|---|
| 1 | Chỗ chặn lúc app khởi động, chỉ ở bản phát triển, in một dòng nhật ký khi đã chặn | `app/src/instrumentation.ts`, `app/src/instrumentation-node.ts` | `npx tsc --noEmit`; test việc 3 | E1, E2, E6 |
| 2 | `realName` không liệt kê được trong mục do `entriesFromRows` trả về | `app/src/lib/mask-source-names.ts` | test việc 3 và các test che tên sẵn có không chạm DB | E1, E8 |
| 3 | Ba ca `HT94-AC-3`, `HT94-AC-4`, `HT94-AC-7`, mỗi ca có chiều đỏ; `trang.json` khai 15 trang, 19 lượt | `app/tests/giau-ten-tho-dev.test.tsx`, `app/tests/giau-ten-tho-dev.trang.json` | `node --import tsx --test tests/giau-ten-tho-dev.test.tsx` | E5, E6, E8 |
| 4 | Luật kết luận của phép đo, tách khỏi phần mở trình duyệt | `rang/luat-do.mjs`, `rang/luat-do.test.mjs` | `node --test rang/luat-do.test.mjs` | E3 |
| 5 | Dữ liệu thử, bản chạy, gom luồng, so chữ | `rang/nap.mjs`, `rang/luong.sh`, `rang/luong.mjs`, `rang/so-chu.mjs` | chạy trên cụm dùng một lần, sau khi giám sát cấp khe | E1, E2, E4, E7 |
| 6 | Che chữ trước props ở trang nào còn lọt | theo phép đo | chạy lại việc 5 | E1 |
