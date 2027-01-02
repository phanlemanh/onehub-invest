# Hồ sơ áp lên máy thu — bieu-do-vong-phut (BT37 biểu đồ vòng phút)

**Khi nào và ai làm.** Gộp mã và kéo `main` chưa ghi gì: bước hằng ngày đứng yên khi chưa có dòng nào. Lệnh dựng lại dưới đây là công tắc bật,
chạy tay một lần trên máy thu sau khi giám sát kéo `main`, dưới khoá `s4`, tránh khung 00:00 tới 05:30. Không migration, không lịch launchd, không
khởi động lại dịch vụ, không lệnh nào chạm cloud, không đổi công tắc đường nhanh.

**Hai lượt ghi DB mà chữ ký phủ.** (1) Lệnh dựng lại thêm tối đa 28 dòng `s03-vong-phut` vào `dq_check_results`, mỗi ngày một dòng, chỉ số và ngày.
(2) Từ lúc đó, chuỗi đồng bộ gọi bước đo một lần mỗi ngày sau 05:00 và thay tối đa 28 dòng của chính tên kiểm ấy. Cả hai không chạm dòng của tên kiểm
khác. Các dòng này lên cloud theo đường gửi sẵn có của bảng `dq_check_results`, như mọi dòng kiểm khác.

## 1. Sao lưu trước

```bash
mkdir -p ~/.local/share/onehub/sao-luu && docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -h localhost -U oneinvest -d oneinvest --data-only -t dq_check_results > ~/.local/share/onehub/sao-luu/dq_check_results.truoc-bt37.sql
```

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -Atc "SELECT count(*) FILTER (WHERE check_name = 's03-vong-phut'), count(*) FILTER (WHERE check_name <> 's03-vong-phut') FROM dq_check_results"
```

Số đầu phải là 0. Ghi lại số thứ hai để so sau khi áp.

## 2. Số chạy thử

Trên M5 lúc 11:41 ngày 02/01/2027, mã `11f57cb41`, bản chép DB máy thu có bài mới nhất 13:14 ngày 30/12, chỉ đọc:

- Lệnh dựng lại 28 ngày mất 32 giây (trần câu đo 90 giây), in 28 dòng, 24 ngày đã chốt lúc chép.
- Khớp bảng đo riêng ngày 30/12 (tin lên kịp · một nửa · 90% · tin muộn): 13/12 là 61 · 35 · 48 phút · 46; 20/12 là 136 · 1.080 · 1.756 phút · 4;
  23/12 là 204 · 47,5 · 139 phút · 10.
- Nạp các dòng ấy vào DB dùng một lần rồi mở trang thật: 24 ngày có điểm, 144 số trên trang, lệch 0 so với dòng.
- Một ngày mang dấu thiếu bài: 28/12.

Số lúc áp sẽ khác ở các ngày sau 28/12 và có thể thấp hơn ở ngày cũ, vì cổng chỉ giữ tin còn thấy trong 30 ngày.

Ngày 02/01/2027 S03 không thu được bài từ 09:21:11 tới 11:13:40 giờ VN, không thu bù. Dấu «thiếu bài» chỉ hiện khi số bài dưới nửa mức thường, nên
ngày ấy có thể không mang dấu.

## 3. Lệnh áp

Xem trước, không ghi, có đo giờ:

```bash
cd ~/dev/onehub-invest && time DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node scripts/vong-phut/do-ngay.mjs --dung-lai 28 --thu > ~/.local/share/onehub/sao-luu/bt37-thu.jsonl; wc -l ~/.local/share/onehub/sao-luu/bt37-thu.jsonl
```

Chỉ ghi khi bước xem trước in đủ 28 dòng và xong trong 60 giây. Quá 60 giây thì dừng và báo: câu đo phải chia đôi trước, vì bước hằng ngày dùng cùng câu ấy
và làm một lượt của chuỗi đồng bộ dài thêm từng ấy giây mỗi ngày (trần 120 giây mỗi lần thử, tối đa ba lần một ngày).

Ghi:

```bash
cd ~/dev/onehub-invest && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest node scripts/vong-phut/do-ngay.mjs --dung-lai 28
```

Lệnh tự từ chối khi nhật ký đồng bộ dừng sớm hơn bài mới nhất quá một ngày.

## 4. Lệnh kiểm sau

Lệnh dựng app trong một worktree tạm lấy từ HEAD rồi tự gỡ, nên không đụng bản dev đang chạy ở cổng 3456.

Chạy ở worktree đang giữ tệp tài khoản thử khớp DB (`bt34-bieu-do-so-thu`), đưa về `main` trước:

```bash
cd ~/dev/onehub-invest/.claude/worktrees/bt34-bieu-do-so-thu && git fetch origin main && git switch --detach origin/main && DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/oneinvest bash _acceptance/bieu-do-vong-phut/rang/chay.sh sau-ap
```

Mong đợi: thoát 0, ít nhất 14 ngày có điểm, lệch 0 giữa trang và dòng, bảng `users` không đổi. Lệnh đăng nhập Ops bằng tài khoản thử có sẵn ở cây
ấy; thiếu tệp tài khoản thì thoát 2, không tự tạo và không xoay mật khẩu. Nó thêm một phiên đăng nhập của tài khoản ấy.

Chạy lại câu đếm ở mục 1: số thứ hai không giảm. Báo số thật cạnh số chạy thử; lệch thì dừng và báo, không tự sửa cho khớp.

Hôm sau, sau 05:30, chạy lại lệnh trên: bước hằng ngày phải đã đo tới hôm qua, số ngày tăng đúng một. Mạnh nhìn hình trên trang Dòng chảy dữ liệu của
Ops máy thu; Ops máy chủ hiện sau lượt đồng bộ kế và bản triển khai của app.

## 5. Cách lùi

Cách lùi của hồ sơ này là dừng bước hằng ngày, giữ số đã có:

```bash
touch ~/dev/onehub-invest/pipeline/logs/vong-phut.dung
```

Gỡ hẳn các dòng đã ghi **không nằm trong chữ ký này**: lượt đồng bộ giữ cloud giống máy thu, nên câu dưới cũng xoá các dòng ấy trên cloud ở lượt kế. Chỉ chạy
khi có lời riêng của Mạnh:

```bash
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest -c "DELETE FROM dq_check_results WHERE check_name = 's03-vong-phut'"
```
