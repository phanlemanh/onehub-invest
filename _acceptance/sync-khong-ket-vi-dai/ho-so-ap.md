# Hồ sơ áp HT64 sync không kẹt vì dải lên DB máy thu

Không migration, không DDL, không ghi tay dữ liệu. Áp là gộp PR vào `main`: launchd chạy mã từ checkout chính, nên lượt nạp S03 kế
(15 phút một lần) chạy bước dải theo luật B, vùng đệm 2 điểm (Cổng Phạm vi 11/12, Hỏi-1 = B, Hỏi-2 = 2 điểm) và ghi dòng sổ
`dtsr:dai` đầu tiên vào `ops_audit`. Lượt sync cloud kế đọc dòng sổ ấy ở rào tụt của `offer_area_band`.

Áp sau khi PR gộp, từ `main`, theo chữ ký Cổng Bằng chứng. Lệch số thì DỪNG và báo GS, không sửa cho khớp.

## Phần chạm cloud

- Không DDL, không câu SQL tay nào trên cloud, không qua Management API ngoài lượt sync có sẵn.
- Lượt sync định kỳ (đã chạy, không đổi lịch) chép bảng `offer_area_band` lên bảng cloud cùng tên như từ GC3. Sau áp, bảng cloud lớn
  lên theo số tin được phát dải theo luật B (mục 2), và cổng Invest hiện thêm chừng ấy tin thuê có dải.
- Khi luật chặn làm bảng co dưới 50 %, sync nay đi tiếp nếu dòng sổ mới nhất giải thích được số dòng (thay vì dừng cả lượt như sự cố
  11/12). Bảng khác giữ nguyên rào cũ.
- Cổng 1.5 (sổ `d-20261211T082655Z-20`): câu duyệt kế hoạch không kèm lời riêng cho lượt sync, nên lượt sync định kỳ chép thêm dải
  lên cloud đi theo chữ ký Hỏi-1 = B. **Mạnh xác nhận lại ở Cổng Bằng chứng**: chữ ký Cổng Bằng chứng phủ việc lượt sync định kỳ
  chép bảng dải mới lên cloud. Nếu anh muốn tách, ghi «sync cần lời riêng» khi ký — khi đó GS chưa gộp PR tới khi có lời (sync không
  có công tắc riêng cho một bảng; gộp chính là áp).
- **Đã xác nhận trước thẻ** (sổ `d-20261211T101421Z-21`, Mạnh gõ «Duyệt cả ba» 11/12 lúc 10:14Z): chữ ký Cổng Bằng chứng phủ lượt
  sync định kỳ chép bảng dải mới lên cloud, không cần lời riêng.

## 1. Lệnh áp

Gộp PR vào `main` (điều phối làn merge), rồi `git -C ~/dev/onehub-invest pull --ff-only origin main`. Lượt nạp S03 kế tự áp.
Muốn áp ngay, ngoài khung lượt nạp (bước giữ khoá cố vấn, trùng lượt nạp thì bỏ lượt, không hỏng):

```bash
cd ~/dev/onehub-invest/pipeline
node scripts/dien-tich-suy-ra.mjs --write
```

Chạy lại lần hai thì in `chèn 0, rút 0` và thêm đúng một dòng sổ.

## 2. Số chạy thử

Trên bản chép DB máy thu ở M5 (`bash pipeline/scripts/dien-tich-suy-ra-db.sh dem-man`, sha `cad2c1cd`, đo 11/12 13:56Z–13:58Z,
bản chép lấy 09/12 02:07Z; bằng chứng `evidence/so-do-m5.md` mục «Lượt 2»):

| Đo | Trước (luật A, đo 11/12) | Chạy thử (luật B, bản chép 09/12) |
|---|---|---|
| Tin thuê S03 trên màn có m² | 714 | 659 |
| Tin thuê S03 trên màn có dải | 0 | 1.512 |
| Tổng tin thuê S03 trên màn | 714 | 2.171 |
| Ô bị chặn | cả loại thuê | một ô: `rent_lt:toa` 145/185 (dưới ngưỡng) |
| Lượt ghi | — | chèn 27.527, rút 0 |

Hai cột khác ngày dữ liệu: cột trước đo trên DB máy thu 11/12, cột chạy thử trên bản chép 09/12, nên số tin có m² lệch 714 / 659. Ước
luật B trước khi đo là khoảng 2.414; số đo 2.171. Kỳ vọng lượt áp trên DB máy thu: số tin có dải lệch 1.512 không quá 10 % (DB máy thu
mới hơn bản chép hai ngày); lệch hơn thì dừng và báo, không tự sửa cho khớp.

Chiều đỏ cùng lệnh: ghi không chặn thì có dải 1.533 (tổng 2.192); bỏ vế dải trong câu đếm thì có dải 0 (tổng 659).

## 3. Sao lưu trước

Trên Mac mini, trước khi gộp:

```bash
D=~/.local/share/onehub/sao-luu; G=$(date -u +%Y%m%dT%H%M%SZ); mkdir -p "$D"
docker exec -i one-invest-db psql -U oneinvest -d oneinvest -c "\copy (SELECT * FROM field_assertions WHERE rule_id LIKE 'dtsr-%') TO STDOUT" > "$D/ht64-$G-dtsr.tsv"
docker exec -i one-invest-db psql -U oneinvest -d oneinvest -c "\copy (SELECT * FROM ops_audit WHERE action = 'dtsr:dai') TO STDOUT" > "$D/ht64-$G-so.tsv"
wc -l "$D"/ht64-$G-*.tsv
```

Ghi hai số dòng vào báo áp. Bảng `ops_audit` chưa có dòng `dtsr:dai` nào trước áp, nên tệp thứ hai rỗng là đúng.

## 4. Cách lùi

Revert PR trên `main`, `pull --ff-only`. Lượt nạp kế ghi lại dải theo luật A, không cần khôi phục tay. Dòng sổ `dtsr:dai` đã ghi nằm
lại, mã cũ không đọc chúng (không xoá: xoá dữ liệu cần lời riêng).

Lùi đem lại rủi ro cũ: luật A chặn cả loại thì bảng co dưới 50 % và sync dừng như 11/12. Cách gỡ nhanh hôm đó (xoá có lọc trên cloud)
là ghi cloud, cần lời riêng của Mạnh.

## 5. Lệnh kiểm sau

```bash
cd ~/dev/onehub-invest/pipeline
node scripts/dien-tich-suy-ra.mjs --dem-man      # có số, có dải lệch số chạy thử không quá 10 %
node scripts/dien-tich-suy-ra.mjs --kiem-phat    # thoát 0
docker exec -i one-invest-db psql -U oneinvest -d oneinvest -At -c "SELECT count(*), max(at) FROM ops_audit WHERE action = 'dtsr:dai'"
grep -E 'offer_area_band|sync xong' logs/cloud-sync.log | tail -5   # lượt sync kế không dừng ở offer_area_band
```

Đạt khi: có ít nhất một dòng sổ mới sau giờ gộp; `--kiem-phat` thoát 0; số trên màn lệch số chạy thử không quá 10 %; lượt sync kế
tiếp xong không dừng ở `offer_area_band`.

## Ghi chú vận hành — DB tạm của lệnh đo

Từ vòng 2, `pipeline/scripts/dien-tich-suy-ra-db.sh` đặt tên DB tạm có đuôi số tiến trình (`oneinvest_p2_gc2_tn_<pid>`, `…_kd_<pid>`,
`…_ht64_dm_<pid>`), bẫy thoát xoá đúng DB của lượt mình. Lượt bị giết cứng (`kill -9`, máy tắt) để sót DB mang đuôi số; lượt sau không
ghi đè nó. Soát DB sót (chỉ liệt kê, không tự xoá; xoá là việc của người sau khi chắc không lượt nào đang chạy):

```bash
docker exec one-invest-db psql -U oneinvest -At -d postgres -c "SELECT datname FROM pg_database WHERE datname LIKE 'oneinvest_p2_%'"
```

Giới hạn: lượt đường nền của bộ chấm chạy bản main (tên cố định) cho tới khi HT64 gộp — đuôi số chỉ hết va chạm giữa lượt nhánh và lượt nền.
