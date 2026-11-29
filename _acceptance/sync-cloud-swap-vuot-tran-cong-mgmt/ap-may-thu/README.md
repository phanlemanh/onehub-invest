# Áp — sync-cloud-swap-vuot-tran-cong-mgmt (HT47)

**Gộp PR chưa phải là áp.** Sau khi gộp và checkout chính kéo `main`, job launchd `com.oneinvest.cloud-sync` chạy mã mới. Nhưng
`~/.oneinvest/cloud.env` chưa có khoá `SYNC_SWAP_*`, nên bước tráo vẫn đi mgmt như hôm nay, kèm một dòng
`WARN swap qua mgmt: cloud.env chưa có SYNC_SWAP_HOST, SYNC_SWAP_USER, SYNC_SWAP_PASSWORD`. Lượt ấy không tệ hơn hôm nay.

Áp gồm ba việc lên cloud, theo đúng thứ tự dưới đây:
- migration 139 (tạo role `sync_swap` và cấp quyền);
- đặt mật khẩu bằng bộ kiểm SCRAM;
- ghi khoá vào `cloud.env`.

Lời cho áp: Hỏi-1 «Có, cho tạo» (sổ `d-20261129T002830Z-12`) phủ việc tạo role và lưu mật khẩu. Chữ ký Cổng Bằng chứng phủ việc áp
đúng các bước ở đây, chỉ khi đủ năm mục. Mọi lệnh chạy từ checkout chính `~/dev/onehub-invest` sau `pull --ff-only`. Lệnh gọi cloud
tự kiểm cửa sổ: lượt sync cuối đã có dòng kết thúc, và dòng ấy cách lúc gọi không quá 7′. Lượt kế bắt đầu khoảng 19′ sau dòng kết
thúc, nên lệnh luôn còn ít nhất 12′. Ngoài cửa sổ thì lệnh thoát 3, không gọi cloud.

## 1. Lệnh áp

Đặt `A=_acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs`. Mọi bước dưới chạy trong cùng một cửa sổ, nối tiếp nhau.
Bước nào hỏng thì dừng, báo GS, làm theo mục 4.

1. **Mốc và sao lưu** (mục 3): `node $A moc`, rồi lệnh sao lưu của mục 3.
2. **Migration 139:** `node $A ap-139`. Đây là DDL, gửi một lời qua mgmt. Lệnh in lại quyền đọc được, chỉ đọc. Kỳ vọng:
   - `{"b":true,"l":true,"s":false}`;
   - 72 quyền bảng: 22 bảng × SELECT, INSERT, DELETE; UPDATE trên areas; hai quyền trên `sync_stage.rows`; ba quyền trên
     `sync_stage.swaps`.
3. **Mật khẩu và khoá:**
   `node scripts/sync-swap-mat-khau.mjs --host aws-0-ap-northeast-1.pooler.supabase.com --user sync_swap.smqpqiigzulwpmrsrhci`.
   - Lệnh gửi bộ kiểm SCRAM, không gửi chữ rõ.
   - Lệnh ghi `SYNC_SWAP_HOST`, `SYNC_SWAP_PORT`, `SYNC_SWAP_USER`, `SYNC_SWAP_PASSWORD` vào `cloud.env`, chmod 600.
4. **Thử nối:** `node $A thu-noi`. Lệnh dùng khoá vừa ghi, kiểm chứng chỉ TLS theo gốc đã ghim (mục 6), chạy một câu READ ONLY.
   Kỳ vọng `current_user=sync_swap · bypassrls=true`.
5. Không gõ lệnh sync tay. Lượt launchd kế là lượt đầu đi pooler. Theo dõi bằng `tail -f pipeline/logs/cloud-sync.log`. Kỳ vọng:
   - dòng `tráo qua pooler: N s` (N < 75 thì không có WARN chậm);
   - rồi dòng `sync xong … leak gate PASS`.

## 2. Số chạy thử (DB thử, cụm PostGIS dùng một lần, máy thu)

Lệnh: `bash db/db-thu.sh oneinvest_suite_ht47 --chay-trong node --test pipeline/sync-cloud-swap-pg.test.mjs`. Số của lượt chấm ghi
ở `evidence-report.md`. Số thử lúc thi công (S3, 29/11) ghi ở cuối mục này sau lượt chạy. Mỗi ca dùng role `sync_swap` thật, nối
bằng mật khẩu đặt qua bộ kiểm SCRAM.
- tráo qua pooler có `pg_sleep(110)` vẫn `sync xong`; cùng ca đi mgmt có trần 100 s thì `SYNC FAIL [swap] mgmt 524` (E1);
- quyền đúng 72, không hơn (E2);
- thiếu quyền, đứt giữa giao dịch, quá hạn đều lùi trọn (E3, E5, E6);
- khoá vắng, sai mật khẩu, cổng chết đều rơi về mgmt kèm một dòng WARN (E4);
- dấu vân tay bằng nhau giữa hai đường (E8);
- bỏ BYPASSRLS thì lượt đỏ (E12).

## 3. Sao lưu trước (chỉ đọc, ngay trước bước 2)

22 bảng FILL trên cloud là bản chiếu của DB máy thu. Bản sao lưu thật là DB máy thu (restic hằng ngày); hàng này không ghi gì vào DB
máy thu. Trước khi áp, lấy hai thứ:
- `node $A moc` → `pipeline/logs/ht47-moc-truoc-ap.txt`: giờ lấy mốc, `max(swapped_at)` và số role `sync_swap` (kỳ vọng 0).
  Đây là mốc của E9.
- Dấu vân tay 22 bảng cloud bằng lệnh của HT26 (đã trên `main`):
  `cd pipeline && node ../_acceptance/sync-cloud-che-ten-nguon-moi-cot/ap-may-thu/sao-luu.mjs | tee logs/ht47-sao-luu-truoc.txt`.
  Lệnh chỉ đọc, có bước chờ rảnh riêng.

## 4. Cách lùi

- **Lùi nhanh, không DDL:** xoá bốn dòng `SYNC_SWAP_*` khỏi `~/.oneinvest/cloud.env`. Lượt kế đi mgmt như trước áp, kèm một dòng
  `WARN swap qua mgmt`. Lùi được ngay, không cần lời ai, vì chỉ sửa tệp trên máy thu.
- **Gỡ role trên cloud** (DDL, cần lời riêng của Mạnh): `REVOKE ALL ON ALL TABLES IN SCHEMA public, sync_stage FROM sync_swap;
  REVOKE USAGE ON SCHEMA public, sync_stage FROM sync_swap; DROP ROLE sync_swap;`.
- Bước tráo luôn là một giao dịch. Lượt hỏng giữa chừng ở đường nào cũng lùi phía DB, nên không có trạng thái nửa-tráo để dọn.

## 5. Lệnh kiểm sau (E9)

Sau lượt launchd đầu tiên có `sync xong` kể từ mốc, trong cửa sổ, chạy `node $A kiem-sau`. Mã 0 khi đủ ba điều:
- lượt ấy có `leak gate PASS`;
- lượt ấy có dòng `tráo qua pooler: N s`;
- `max(swapped_at)` mới hơn mốc ở mục 3.

Báo GS số thật (N giây, giờ xong, `max(swapped_at)`) cạnh số chạy thử ở mục 2. Lệch thì dừng và báo, không tự sửa cho khớp.

## 6. Chứng chỉ TLS của pooler

Pooler trình chuỗi chứng chỉ riêng của Supabase: `*.pooler.supabase.com` ← «Supabase Intermediate 2021 CA» ← «Supabase Root 2021 CA»
(tự ký). Node từ chối chuỗi này khi chỉ có CA hệ thống (`SELF_SIGNED_CERT_IN_CHAIN`, đo 29/11).
- Gốc nằm ở `pipeline/certs/supabase-root-2021.crt`, sha256
  `80:70:25:AD:50:D4:ED:21:9D:2C:9C:7D:29:9C:00:4F:82:4E:B0:0C:F7:F6:5A:FE:F6:07:D0:7B:72:E6:CA:FA`, hết hạn 26/04/2031.
- `swapKhoa` dùng gốc này khi `cloud.env` không khai `SYNC_SWAP_CA`. Nối vẫn kiểm cả chuỗi lẫn tên máy.
- Gốc lấy từ chính lần bắt tay ngày 29/11 (tin lần đầu). Ai muốn đối chiếu thì so dấu sha256 trên với tệp «SSL certificate» tải từ
  trang cài đặt Database của dự án trên Supabase.
- Kiểm chứng chỉ hỏng thì lượt rơi về mgmt kèm WARN, không bao giờ nối mà không kiểm.

## 7. Rủi ro còn lại sau áp (ghi 29/11)

- **Các pha khác vẫn đi mgmt.** HT47 chỉ chuyển bước tráo sang pooler (ngoài phạm vi: chuyển catalog, stage, gate — hợp đồng
  «Out of scope»). Lượt 29/11 09:15Z hỏng ở pha nạp stage với `SYNC FAIL [stage] … mgmt 500: Failed to check user auth status`
  — lỗi phía cổng mgmt, không phải trần 100 s. Sau áp, lỗi loại này vẫn làm lượt hỏng (lùi sạch, cloud giữ bản cũ); HT47 không phủ.
- **Lệnh của hồ sơ áp phải chạy từ đường gốc**, không qua symlink `~/dev/one-invest`: `ap.mjs` so lối vào bằng `path.resolve`,
  gọi qua symlink thì `main()` không chạy và thoát 0 im lặng (mục ngoài hợp đồng t1, chờ Cổng 2). Chạy đúng:
  `cd ~/dev/onehub-invest && node _acceptance/sync-cloud-swap-vuot-tran-cong-mgmt/ap-may-thu/ap.mjs <lệnh>`, và mỗi lệnh phải in
  dòng `cửa sổ: …` — không thấy dòng ấy là lệnh đã không chạy.
