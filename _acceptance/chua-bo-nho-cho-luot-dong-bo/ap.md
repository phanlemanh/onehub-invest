# Tờ áp — HT130 chừa bộ nhớ cho lượt đồng bộ

Chạy trên Mac mini, ở checkout chính, SAU khi PR gộp. Giám sát làm; lệch thì dừng và báo, không tự sửa cho khớp. Không migration, không ghi dữ liệu nào,
không đổi lịch chạy, không khởi động lại gì.

**Gộp vào main rồi kéo về máy thu là có hiệu lực ở lượt kế**: không có công tắc nào phải bật. Làm **trước** khi bật danh bạ Người (NG5) và ảnh tin mới (AC7).

## Lệnh áp

1. Chờ một lượt đồng bộ vừa xong và chưa có lượt mới mở. Dòng cuối phải là dòng kết của bước `sync-cloud`, không phải «sync bắt đầu»:

```bash
grep -E '^sync bắt đầu|^JOB STEP \[cloud-sync\] bước sync-cloud' pipeline/logs/cloud-sync.log | tail -2
```

2. Kéo main về checkout chính:

```bash
git -C ~/dev/onehub-invest pull --ff-only origin main
```

## Số chạy thử

Mô hình một phần mười, hai mươi lượt: số đo được nằm trong khoảng 83% tới 108% mức thật; phép đo kiểu cũ (chỉ đọc sau lần dọn rác lớn) có lượt chỉ thấy 49%.

Trên bản chép DB máy thu ở M5, trần đặt 8.192 MB (tiến trình đọc được 8.384 MB):

| Lượt | Mã | Số dòng | Giữ | Tỉ lệ | RSS | Giây |
|---|---|---|---|---|---|---|
| 1. Trọn, danh bạ Người tắt | CHƯA ĐO | | | | | |
| 2. Bật danh bạ Người, tự đổi sang trọn | CHƯA ĐO | | | | | |
| 3. Tăng dần, không gì đổi | CHƯA ĐO | | | | | |
| 4. Ép trọn, danh bạ Người bật | CHƯA ĐO | | | | | |

Giây ở bảng này không có mạng: lượt thật ở Mac mini dài hơn nhiều.

## Sao lưu trước

Không dữ liệu nào đổi nên không có bản sao lưu. Ghi lại hai thứ trước khi kéo để so sau đó: trạng thái sổ, và vùng tráo đĩa của máy.

```bash
node scripts/cloud-sync-kieu.mjs xem
```

```bash
sysctl vm.swapusage kern.memorystatus_level
```

Cần: sổ tốt, không bảng nào bị chặn, lượt gần nhất mã 0. Chưa đủ thì chưa kéo.

## Cách lùi

Hoàn lại commit gộp bằng một PR rồi kéo main như bước 2 của «Lệnh áp». Lượt kế chạy lại với trần cũ 4.288 MB và không in dòng đo. Sổ và cloud không cần
sửa. Nếu đã bật danh bạ Người thì tắt công tắc của nó trước khi lùi: trần cũ có thể không đủ.

Lùi ngay khi gặp một trong hai:
- bước `sync-cloud` thoát ngay, nhật ký không có dòng «sync bắt đầu»;
- áp lực bộ nhớ của Mac mini lên mức 4 trong lúc lượt chép trọn chạy (`sysctl kern.memorystatus_vm_pressure_level`).

## Lệnh kiểm sau

**Lượt kế:** có đúng một dòng đo, trần khoảng 8.384 MB, mã 0.

```bash
grep '^BO NHO \[cloud-sync\]' pipeline/logs/cloud-sync.log | tail -1
```

**Lượt chép trọn đầu tiên** (sau 03:00 đêm kế): lệnh sau in đúng một số, là phần trăm trần mà lượt ấy đã dùng. Không in gì là chưa có lượt chép trọn nào xong kể từ khi kéo.

```bash
awk '/^sync bắt đầu/{k=0} /kiểu lượt: tron|đổi kiểu: tron/{k=1} k && /^BO NHO \[cloud-sync\] ma 0 /{for(i=1;i<NF;i++) if($i=="ti-le") print $(i+1); exit}' pipeline/logs/cloud-sync.log
```

**Ghim lại hồ sơ `do-mot-can-nha`:** một phép đo của nó đòi `scripts/cloud-sync.sh` không khác main, nên đỏ trên nhánh này và xanh lại sau khi gộp.

## Hai điều kiện trước khi bật danh bạ Người (NG5) hay ảnh tin mới (AC7)

1. Số phần trăm của lượt chép trọn đầu tiên ở trên **dưới 60%**. Từ 60% trở lên thì chưa bật: báo giám sát để mở hàng giảm bộ nhớ trước.
2. **Thời gian** của chính lượt ấy còn cách ngưỡng dừng **1.350 giây** mà NG5 đã ghi (`_acceptance/danh-ba-nguoi-len-cloud/xin-loi-cloud.md`). Lệnh sau in số giây
   theo đúng cách cộng của NG5 cho lượt chép trọn đầu tiên. NG5 ước thời gian nhân khoảng 1,25: số ấy nhân 1,25 mà từ 1.350 trở lên thì chưa bật. Hàng này chỉ
   nới bộ nhớ, không làm lượt nhanh hơn.

```bash
awk '/^sync bắt đầu/{k=0} /kiểu lượt: tron|đổi kiểu: tron/{k=1} k && /^sync xong /{x=$0} k && x!="" && /^BO NHO \[cloud-sync\] ma 0 /{n=split(x,p,/ · |; /); t=0; for(i=1;i<=n;i++) if(match(p[i],/^(catalog|gate-pre|read|so|che|scan|stage|swap) [0-9.]+s$/)){split(p[i],g," "); t+=g[2]} print int(t); exit} /^sync bắt đầu/{x=""}' pipeline/logs/cloud-sync.log
```
