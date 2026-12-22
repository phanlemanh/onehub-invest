# Hồ sơ áp lên máy thu — don-bao-dong-gia (VH5 job hỏng thì báo)

**Khi nào và ai làm.** Gộp chính là áp. Bộ đẩy `com.oneinvest.canh-bao-day` (VH1b, đã cài) chạy mã từ checkout chính
`~/dev/onehub-invest` mỗi 5′, nên lượt đầu sau khi GS kéo `main` đã đọc kết cục job từ launchd và có thể mở issue
`[canh-bao] Job nền thất bại — <tên>` ở kho nhận `phanlemanh/onehub-canh-bao`. Không cài lại plist, không khởi động lại dịch vụ,
không bước DB hay cloud, không đổi token. Việc này chỉ đọc `launchctl list` và `launchctl print`.

- GS: sao lưu tệp trạng thái (bước 3) rồi mới kéo `main`; ghi số thật ở bước 5 cạnh số chạy thử.
- Không ai khác phải làm gì. Issue mở ra là việc của làn sở hữu job (cột «Việc cần làm» ở `docs/ops/canh-bao-day.md` §Job hỏng).

## 1. Trạng thái trước (ghi lại trước khi áp)

```bash
node scripts/canh-bao-day/cai.mjs kiem
tail -3 ~/dev/onehub-invest/pipeline/logs/canh-bao-day.log
gh issue list -R phanlemanh/onehub-canh-bao --label canh-bao --state open --limit 50
```

Mong đợi: `com.oneinvest.canh-bao-day: đã nạp`; dòng cuối `canh-bao-boc: lượt xong mã 0` cách nhau khoảng 300 giây. Ghi số issue
`canh-bao` đang mở (chưa có issue nào tên «Job nền thất bại»).

## 2. Số chạy thử

- **Lượt khô trên máy thu** (`node _acceptance/don-bao-dong-gia/rang/chay-kho.mjs`, mã của nhánh, nhật ký và launchd thật, trạng
  thái chép ra thư mục tạm, 0 lời gọi `gh`). Lượt 22/12 lúc 09:13 VN: 18/18 job có kết cục; 16 job `mã 0`, `thu-so-s06` mã 2 (mã
  không tính), `s09-danh-ba` «chưa chạy từ lúc khởi động»; 0 dòng «không đo được»; 0,5 giây. Khoá job sẽ mở ở lượt đầu: **0**.
  Lượt chấm S4 chạy lại lệnh này và ghi số mới vào hồ sơ bằng chứng.
- **Phát lại 14 ngày** (08–21/12, ca `VH5-AC-9` của `scripts/canh-bao-job.test.mjs`): 13 issue, cloud-sync 8, s03-nap-15phut 2,
  s03-nap-dem 1, s09-danh-ba 1, thu-so-s06 1 — khoảng một issue mỗi ngày; mọi issue trừ S09 tự đóng trong cửa sổ. Cùng số khi
  chạy thước «Đồng bộ cloud» thật.

## 3. Sao lưu trước

Trước khi kéo `main`:

```bash
cp -p ~/dev/onehub-invest/state/canh-bao-day.json ~/dev/onehub-invest/state/canh-bao-day.json.truoc-vh5
```

Tệp trạng thái là thứ duy nhất mã mới ghi khác đi (thêm khoá `job`). Nhật ký và launchd chỉ được đọc.

## 4. Lệnh áp

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

Lượt launchd kế tiếp (trong 5′) chạy mã mới.

## 5. Lệnh kiểm sau

Sau hai lượt (khoảng 10′):

```bash
tail -20 ~/dev/onehub-invest/pipeline/logs/canh-bao-day.log
jq '.job.job | keys | length' ~/dev/onehub-invest/state/canh-bao-day.json
gh issue list -R phanlemanh/onehub-canh-bao --label canh-bao --state open --limit 50
```

Mong đợi: `canh-bao-boc: lượt xong mã 0` vẫn đều 300 giây; không dòng `WARN canh-bao: launchctl list không đo được`; không dòng
`nhãn launchd «…» không ở bảng`; khoá `job.job` trong trạng thái có 18 mục; số issue «Job nền thất bại» mới bằng số khoá đỏ lượt
khô ở bước 2 (0 nếu không job nào hỏng giữa hai lần đo). Lệch → dừng, báo, không tự sửa cho khớp.

Theo dõi tuần đầu: số issue «Job nền thất bại» mỗi tuần, so với mức gần một mỗi ngày của bước 2.

## 6. Cách lùi

```bash
git -C ~/dev/onehub-invest revert --no-edit <sha gộp>   # qua PR revert như mọi lần vào main
cp -p ~/dev/onehub-invest/state/canh-bao-day.json.truoc-vh5 ~/dev/onehub-invest/state/canh-bao-day.json
```

Mã cũ chỉ đọc `dieuKien`, `vach`, `kho` của tệp trạng thái và bỏ qua khoá `job`, nên chép lại bản sao lưu là đủ, không bắt buộc.
Issue «Job nền thất bại» đang mở không tự đóng sau khi lùi (mã cũ không biết khoá ấy): đóng tay ở kho nhận.
