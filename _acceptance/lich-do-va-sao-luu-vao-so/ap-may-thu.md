# Áp BT31 lịch đo và sao lưu vào sổ lên máy thu (BT31)

Không migration, không lệnh nào ghi DB, không nạp hay gỡ lịch, không gì lên cloud. Bốn tệp lịch launchd giữ nguyên.

**Điều kiện trước:** PR gộp bằng merge commit; không lượt nào của bốn lịch đang chạy (`pgrep -fl 'sao-luu-ssd.sh|do-chi-tieu-thu.sh'` rỗng). Khung an
toàn: sau 12:30 và trước 06:45 giờ VN; ngày Chủ nhật thì sau 18:00.

**Làm trước khi thay, theo thứ tự:** (a) hai tệp cũ phải bằng bản chép ở `probes/cu/`; lệch là có người vừa sửa thì dừng. Bản
chép của tệp sao lưu che hai mã phiên giám sát, nên che rồi mới so; (b) sao lưu hai tệp theo mục 3; (c) thêm dòng `GHI_CHU_GS` vào tệp cấu hình, lấy
hai mã phiên từ chính tệp cũ. Thiếu dòng này thì bản phụ thôi chép ghi chú của giám sát, nhật ký ghi «thấy 0/2 thư mục».

```bash
perl -pe 's/local_[0-9a-f-]{36}/local_PHIEN-GIAM-SAT-CU/; s/local_[0-9a-f-]{36}/local_PHIEN-GIAM-SAT/' ~/onehub-backups/bin/sao-luu-ssd.sh | cmp - ~/dev/onehub-invest/_acceptance/lich-do-va-sao-luu-vao-so/probes/cu/sao-luu-ssd.sh.txt
```

```bash
cmp ~/dev/onehub-invest/research-local/ops/do-chi-tieu-thu.sh ~/dev/onehub-invest/_acceptance/lich-do-va-sao-luu-vao-so/probes/cu/do-chi-tieu-thu.sh.txt
```

```bash
grep -q '^GHI_CHU_GS=' ~/.oneinvest/sao-luu-ssd.env || sed -n 's/^for g in \(.*\); do$/GHI_CHU_GS=\1/p' ~/onehub-backups/bin/sao-luu-ssd.sh >> ~/.oneinvest/sao-luu-ssd.env
```

1. **Lệnh áp:**
   - `git -C ~/dev/onehub-invest pull --ff-only origin main`
   - Làn Claude: `~/dev/onehub-invest/research-local/ops/do-chi-tieu-thu.sh` còn hai dòng, `#!/bin/bash` và
     `exec /bin/bash "$HOME/dev/onehub-invest/scripts/do-chi-tieu-thu.sh" "$@"`.
   - Điều phối liên làn: `~/onehub-backups/bin/sao-luu-ssd.sh` còn hai dòng, cùng khuôn, trỏ `scripts/sao-luu-ssd.sh`.
2. **Số chạy thử:** chạy lệnh `--phu` của nhánh trên lịch đang cài, đợi mã 0.
   - Mã ở ecb6ba1a3, chạy trên máy thu 30/12 01:49 giờ VN, chỉ đọc tệp lịch đang cài, không nối DB: «sổ phủ 18 trên 24 lịch · chưa đo 5 · chạy
     liên tục 1», thoát 0. Bản `main` hôm nay ra 14 trên 24.
   - Hai tệp đang chạy sau khi che bằng đúng hai bản chép ở `probes/cu/`.
3. **Sao lưu trước:** chép hai tệp cũ thành `<tên>.truoc-bt31` cùng thư mục, giữ quyền.
4. **Cách lùi:** chép hai tệp `.truoc-bt31` về tên cũ; có hiệu lực từ lượt kế. Dòng `GHI_CHU_GS` để lại không ảnh hưởng gì.
5. **Lệnh kiểm sau.** Ngay sau khi thay, đợi mã 0 ở cả hai:

```bash
cd ~/dev/onehub-invest && node pipeline/so-luot-chay/nap.mjs --phu
```

```bash
bash ~/onehub-backups/bin/sao-luu-ssd.sh trang-thai
```

   Sau lượt thật: đo chỉ tiêu 07:00 và sao lưu 10:30 ngày kế; kiểm bản sao lưu và kiểm cơ sở dữ liệu ở Chủ nhật 03/01. Trạng thái trong sổ
   phải khớp mã thoát của lịch. Lượt kiểm cơ sở dữ liệu tự bỏ vì tải cao thì mốc của nó lùi tới Chủ nhật 07/02.
