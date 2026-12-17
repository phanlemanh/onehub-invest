# Sổ thực thể (BT2)

`so-thuc-the.yaml` khai 12 thực thể lõi của kho — nguồn, snapshot, tin, căn, toà, phân khu, dự án, khu vực, người, tổ chức,
ảnh, phát biểu — mỗi mục một định nghĩa một câu, nơi giữ, khoá, quan hệ, tên RESO, ADR căn cứ và nhãn thuật ngữ của
`CONTEXT.md`. Sổ chỉ được kiểm: không sinh kiểu, migration hay tài liệu (luật 11). Nghĩa đầy đủ của từ vẫn ở `CONTEXT.md`.

```bash
# kiểm đầy đủ trên DB trống dựng từ migration (như CI)
bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node pipeline/so-thuc-the/kiem.mjs
# chỉ phần không cần DB (CONTEXT.md, docs/adr, mappings.yaml)
node pipeline/so-thuc-the/kiem.mjs --chi-tinh
# test: ma trận cấy sai trên bản sao sổ thật
bash db/db-thu.sh oneinvest_suite_so_thuc_the --chay-trong node --test --test-concurrency=1 pipeline/so-thuc-the/kiem.test.mjs
```

Mã thoát: 0 sạch · 1 có lệch (mỗi lệch một dòng `so-thuc-the: <thực thể>[.<quan hệ>]: <điều sai>`) · 2 không đọc được sổ hay
không kiểm được DB. Lệnh chỉ nhận DB `oneinvest_suite_*`, hay mọi tên khi `CI=true`.

Thêm thực thể: thêm một mục theo khuôn ở `docs/superpowers/specs/2026-12-16-so-thuc-the-design.md`, chạy lệnh kiểm. Đổi
migration mà lệnh đỏ: sửa sổ cho khớp DB, không sửa DB cho khớp sổ.

Giới hạn: quan hệ khoá ngoại tới dự án, phân khu (cùng bảng `asset_nodes`, phân biệt bằng `node_type`) chỉ kiểm tới bảng;
quan hệ qua khoá văn bản, mã nguồn, phát biểu chỉ kiểm cột hay trường có mặt, không kiểm dòng dữ liệu.

`kiem-khoi-to-chuc.mjs --context | --pham-vi` là hai lệnh kiểm ranh giới riêng của hàng BT2 (khối «Tổ chức» của
`CONTEXT.md`, tệp đổi của nhánh); chúng so với nhánh chính nên chỉ có nghĩa trên nhánh của hàng.
