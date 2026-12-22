# Kế hoạch HT73 DB máy thu tự lên sau khởi động

Thiết kế: `docs/superpowers/specs/2026-12-21-db-tu-len-sau-khoi-dong-design.md`. Hợp đồng: `_acceptance/db-tu-len-sau-khoi-dong/contract.md`.

1. `scripts/colima-tu-len/chay.sh`: tác vụ gỡ. Mọi đường dẫn, nhãn, ngưỡng đọc từ biến `CTL_*` có mặc định là Mac mini, để bản giả và máy ảo thử dùng đúng tệp này.
2. `scripts/colima-tu-len/chay.test.mjs`: 13 ca, lệnh ngoài là bản giả trên PATH, đồng hồ giả (E3).
3. `scripts/colima-tu-len/cai.sh`: `cai`, `go`, `dien-tap`; thiếu `--that` thì chỉ in kế hoạch. Nạp hàm chung từ `chay.sh`.
4. `scripts/colima-tu-len/cai.test.mjs`: cài, gỡ, từng rào, thứ tự bước, lỗi từng bước, đường lùi (E4).
5. `_acceptance/db-tu-len-sau-khoi-dong/rang/thu-may-ao.sh`: chạy trên M5, máy ảo `ht73-thu` (E1, E2, E8).
6. `docs/ops/runtime-map.md` và tờ áp với số chạy thử thật (E7).

Đo trên M5 làm đổi một điều so với thiết kế đầu: DB phải chạy liền 60 giây mới tính là xong (thiết kế mục 2).

Bước 5 làm sau khi 1–4 xanh. Không bước nào đụng launchd hay colima của Mac mini.
