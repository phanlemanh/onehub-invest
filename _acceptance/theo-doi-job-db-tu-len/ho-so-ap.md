# Hồ sơ áp lên máy thu — theo-doi-job-db-tu-len (HT82 theo dõi job DB tự lên)

**Khi nào và ai làm.** Gộp chính là áp: bộ đẩy cảnh báo `com.oneinvest.canh-bao-day` chạy mã từ checkout chính mỗi 5 phút, nên lượt đầu
sau khi giám sát kéo `main` đã theo dõi thêm hai job. Không cài plist, không khởi động lại dịch vụ, không bước DB hay cloud. Mã chỉ gọi
`launchctl list` và `launchctl print`.

## 1. Sao lưu trước

Trước khi kéo `main`:

```bash
cp -p ~/dev/onehub-invest/state/canh-bao-day.json ~/dev/onehub-invest/state/canh-bao-day.json.truoc-ht82
```

Đó là tệp duy nhất mã mới ghi khác đi: thêm khoá `job.luotDay` và hai mục `colima-tu-len`, `so-luot-chay`.

## 2. Số chạy thử

- Test `HT82-AC-1` tới `HT82-AC-4`: 13 ca xanh (vòng chấm 2, commit `95d0c2543`). Sáu ô «phiên mới, lượt mới hỏng, số lượt trùng số cũ» đều mở đúng một issue; bản bỏ phần
  nhận phiên mới im lặng ở bốn ô.
- Nhãn trên máy thu lúc 07:00 ngày 23/12: 25 nhãn đang nạp, 20 ở bảng bật, 5 ở bảng chưa bật, 0 ngoài bảng. Trước hàng này là 2 ngoài bảng.
- Lượt chạy khô trên máy thu trưa 23/12: đủ 20 trên 20 job có kết cục, mở 0, nhắc 0. Lúc áp số có thể khác nếu có job vừa hỏng: job mới gặp lần đầu mà lượt gần nhất hỏng thì mở ngay (ngưỡng 1)
  hoặc sau hai lượt đỏ (ngưỡng 2); đó là báo thật, không phải lỗi áp.

## 3. Lệnh áp

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

## 4. Lệnh kiểm sau

Sau hai lượt, khoảng 10 phút:

```bash
tail -20 ~/dev/onehub-invest/pipeline/logs/canh-bao-day.log
```

```bash
jq '.job.luotDay, (.job.job | has("colima-tu-len")), (.job.job | has("so-luot-chay"))' ~/dev/onehub-invest/state/canh-bao-day.json
```

Mong đợi: mỗi lượt vẫn có `canh-bao-boc: lượt xong mã 0`; không còn dòng `WARN canh-bao: nhãn launchd «…» không ở bảng`; `jq` in một số
nguyên rồi `true`, `true`, và số ấy tăng 1 ở lượt sau. Số trên màn đổi của hàng này: dòng WARN nhãn lạ mỗi lượt từ 2 về 0.

Kiểm việc nhận phiên mới trên máy thật chỉ làm được ở lần khởi động lại kế tiếp: sau khi đăng nhập, `job.luotDay` nhỏ hơn số trước đó và
`colima-tu-len` có kết cục của phiên mới.

Sau khi áp, tránh chạy lại `cai.mjs cai` lúc đang có job hỏng dở: bộ đẩy đếm lại từ đầu nên một lượt hỏng cũ có thể bị tính thêm một lần và mở
issue sớm. Gặp thì chờ job ấy chạy tốt lại, issue tự đóng.

## 5. Cách lùi

Hoàn commit gộp bằng một PR rồi kéo `main`. Mã cũ bỏ qua khoá `luotDay` nên không cần khôi phục tệp trạng thái. Cần về đúng nguyên trạng thì
chép `state/canh-bao-day.json.truoc-ht82` về chỗ cũ; issue đang mở vẫn được đọc lại từ GitHub. Issue `colima-tu-len` hay `so-luot-chay` còn
mở lúc lùi thì đóng tay, vì mã cũ không biết hai tên ấy.
