# Tờ xin lời riêng: NG5 danh bạ Người lên cloud, phần chạm cloud

**Trạng thái: soạn sẵn 21/12, cập nhật 29/12 20:00 giờ VN, CHƯA trình, CHƯA chạy lệnh nào trên cloud ngoài đọc cỡ.** Chữ ký Cổng Bằng chứng không phủ ba việc dưới đây. Lệnh đầy đủ nằm ở
`ap.md`, bước 2, 3, 4, trừ các chỗ đổi ở mục «Đổi so với bản 22/12».

## Chỉ trình khi đủ các điều này

- [x] NG5 đã vào `main` và checkout chính trên máy thu đã kéo về.
- [x] Bước 1 của `ap.md` (migration 177 trên DB máy thu) đã áp và kiểm khớp.
- [x] HT69 chặn tin ảnh lên cloud (PR https://github.com/phanlemanh/onehub-invest/pull/821) đã vào `main` và một lượt đồng bộ sau đó đã xong. HT69 cùng
      sửa `pipeline/sync-cloud.mjs`, nên lượt đẩy đầu xếp sau nó (giám sát, 21/12).
- [ ] Chạy khô lại trên `main` lúc đó, bản chép DB máy thu mới (lệnh `--kho` ở `ap.md` bước 4). Điền số mới vào bảng dưới.
- [x] Đọc chỗ trống gói Supabase. Cỡ dự kiến lớn hơn nửa chỗ trống thì dừng. Đọc 22/12 06:02Z: đĩa cấp cho dự án 8 GB, đang dùng 5,05 GB, còn
      trống 3,36 GB; riêng DB 1,60 GB. Cỡ dự kiến 140 MB, bằng khoảng 4 % chỗ trống, dưới ngưỡng dừng (nửa chỗ trống là 1,68 GB). Đọc lại
      ngay trước khi áp nếu đã qua hơn một ngày: số này nay đã quá một tuần, **phải đọc lại**.
- [x] (đo xong 23/12) Đo lại thời lượng 100 lượt đồng bộ gần nhất, gồm các lượt sau DO2 và HT69 (mục «Rủi ro thời gian»). Phần tính vào trần, lượt dài nhất
      nhân 1,252 mà trên 1.350 giây thì báo giám sát trước khi trình.
- [ ] HT85 (bật lại đồng bộ tăng dần của HT10) đã bật và chạy ổn ít nhất hai ngày. Bật 28/12 10:30; giám sát hẹn hết canh lúc 15:00 ngày 30/12.
      Tới 19:42 ngày 29/12: 83 lượt tăng dần xong; 14 lượt hỏng, đều ở bước đọc danh mục cloud lúc mất mạng 07:21–11:24 ngày 29/12.
- [ ] `ap-cloud.mjs` và tờ này đã vào `main` (nay chỉ ở nhánh `docs/ng5-xin-loi-cloud`): lệnh áp phải chạy từ `main`.
- [ ] Soát mã tin gốc trên dữ liệu lúc đó. Lần soát 23/12 01:16 giờ VN: 0 trên 241.148 mã khớp tên nguồn thật (S06 dạng số, S03 và S05 dạng băm).
- [ ] Lượt đẩy đầu có giờ ban ngày, có người theo dõi, không trùng lượt chấm trên Mac mini.

## Ba việc xin

| Lời | Việc | Tác động |
|---|---|---|
| 1 | Tạo sáu bảng Người trên cloud, thêm nhãn tra cứu; sửa một dòng tra cứu «Đất» | Bảng rỗng, khách không đọc được; trang `/ops/people` trên cloud đổi thành danh sách 0 người. Dòng «Đất»: không trang nào đổi |
| 2 | Cấp quyền đọc, chèn, xoá trên sáu bảng cho role đồng bộ `sync_swap` | Không có quyền sửa; không role nào khác đổi |
| 3 | Thêm cột mã tin gốc vào `sale_offers`, bật công tắc `cloud-sync:danh-ba-nguoi` | Lượt đồng bộ kế tự đẩy dữ liệu: đây chính là lượt đẩy đầu |

Lời 1 và 2 có thể cho cùng lúc. Lời 3 nên cho riêng, sau khi đã kiểm xong lời 1 và 2.

**Dòng «Đất» là gì:** PB44 đất trả nhóm Land đã đổi giá trị chuẩn của loại hình «Đất» trong `ref_lookup` ở máy thu (migration 184), từ `UnimprovedLand`
sang `Land (PropertyType)`. Bảng `ref_lookup` không nằm trong đường đồng bộ, nên cloud phải sửa bằng một câu lệnh riêng. Không mã nào trong `app/`, `data-api/`, `agent/`
đọc cột ấy (tìm trên `main` 29/12), nên sửa hay chưa thì màn hình và API đều như cũ; sửa để cloud khớp máy thu. Giá trị đang có trên cloud suy từ tệp dựng
26/10, chưa đọc: `--chay truoc` in ra, khác `UnimprovedLand` thì dừng phần này và báo.

## Năm thứ của từng việc

| | Lời 1: tạo bảng | Lời 2: cấp quyền | Lời 3: bật công tắc, đẩy lượt đầu |
|---|---|---|---|
| Lệnh áp | `--chay bang`, tệp `docs/ops/cloud-schema-catchup-2026-12-20-danh-ba-nguoi.sql`; `--chay dat`, tệp `db/migrations/184_loai_hinh_dat_nhom_land.sql` | `ap.md` bước 3, tệp `docs/ops/cloud-grant-2026-12-20-danh-ba-nguoi-sync-swap.sql` | `ap.md` bước 4, `--cong-tac-nguoi bat` kèm lời nguyên văn |
| Số chạy thử (21/12, M5) | 6 bảng, 1 cột, 24 nhãn; áp hai lần không lỗi. Dòng «Đất»: áp thật ở máy thu 25/12 09:53, đúng 1 dòng; chưa thử qua `ap-cloud.mjs` | 18 quyền | 564.517 dòng, bảng dưới |
| Sao lưu trước | Ghi lại: sáu bảng và cột mới chưa có; số nhãn hiện có; giá trị cũ của dòng «Đất» | Ghi lại: `sync_swap` chưa có quyền nào trên sáu bảng | Sáu bảng đang rỗng; ghi số dòng `sale_offers` trên cloud |
| Cách lùi | Xoá sáu bảng, chỉ mục và cột mới (đã chạy thử trên DB thử); `--chay lui-dat` trả giá trị cũ | Thu hồi quyền (đã chạy thử trên DB thử) | Tắt công tắc, rồi xoá dòng trên cloud. **Xoá dòng cần thêm lời riêng** |
| Lệnh kiểm sau | `--chay kiem-bang`, `--chay kiem-dat` | Đúng 18 dòng quyền | `--kiem-anon` và `--hai-phia` (E9, AC-8) |

`--kiem-anon` và `--hai-phia` chưa chạy thử được vì cần cloud thật.

## Số chạy khô (vòng 5, bản chép DB máy thu ngày 21/12)

| Bảng | Dòng gửi | Ở lại máy thu | Cỡ trên khuôn cloud |
|---|---:|---:|---:|
| `parties` | 69.014 | 88 | 11,16 MB |
| `party_aliases` | 118.236 | 327 | 27,17 MB |
| `party_roles` | 235.411 | 1.051 | 58,16 MB |
| `party_contacts` | 952 | 48 | 0,48 MB |
| `party_activity_stats` | 50.804 | 88 | 26,82 MB |
| `party_activity_weeks` | 90.100 | 54 | 15,95 MB |
| **Cộng** | **564.517** | | **139,74 MB** |

Tên nguồn thật 0, cột cấm 0, dòng còn mã tin ảnh 0. Cỡ này đo trên bảng mới nạp; mỗi lượt đồng bộ trọn xoá rồi chèn lại, nên cỡ thật giữa
hai lần dọn có thể lớn hơn. Đo lại sau hai lượt đầu.

## Đổi so với bản 22/12 (soát 23/12 01:10 giờ VN)

1. **Lệnh áp mới, không nạp `sync-cloud.mjs`:** `node _acceptance/danh-ba-nguoi-len-cloud/ap-cloud.mjs`. Lệnh cũ ở `ap.md` bước 2 là `node -e 'import(...)'`, đúng
   kiểu đã khởi nhầm lượt đồng bộ thật lúc 17:08 ngày 22/12. Không dùng lệnh cũ, và không dùng `sync-cloud.mjs --kiem-anon` để kiểm: phần `kiem-bang` đã kiểm quyền
   của khách trên sáu bảng.
2. **Cột `sale_offers.originating_system_key` chuyển sang lời 3.** Cột này đã nằm trong danh sách được phép lên cloud, nay không gửi chỉ vì cloud chưa có
   cột (nhật ký in một dòng mỗi lượt). Tạo cột là lượt đồng bộ kế tự gửi mã tin gốc của khoảng 240 nghìn tin, dù công tắc vẫn tắt.
3. **Có bảng rỗng là trang cloud đổi ngay.** `/ops/people` hiện «Chỉ ở máy thu» khi cloud không có bảng `parties`. Có bảng rỗng thì trang hiện danh sách
   0 người; các bộ lọc theo khu, dự án đọc cột ở mục 2 nên báo lỗi. Vì vậy ba lời nên áp liền nhau trong một buổi.

Thứ tự áp trong buổi ấy, mỗi bước kiểm xong mới sang bước kế:

| Bước | Lệnh (`ap-cloud.mjs`) | Kiểm sau | Lùi |
|---|---|---|---|
| Trước | `--chay truoc` | 0 bảng, 0 cột, 0 quyền, có role; ghi lại danh sách nhãn | |
| Lời 1 | `--chay bang --loi "…"` | `--chay kiem-bang`: 6 bảng, 69 cột, 0 dòng, 0 quyền khách, 24 nhãn, 0 cột tin | `--chay lui-bang --loi "…"` (từ chối khi bảng đã có dòng; nhãn để lại) |
| Lời 1, dòng «Đất» | `--chay dat --loi "…"` | `--chay kiem-dat`: 1 dòng, `Land (PropertyType)` | `--chay lui-dat --loi "…"` |
| Lời 2 | `--chay quyen --loi "…"` | `--chay kiem-quyen`: 18 quyền, 0 quyền thừa, 6 bảng | `--chay lui-quyen --loi "…"` |
| Lời 3 | `--chay cot --loi "…"`, rồi bật công tắc theo `ap.md` bước 4 | `--chay kiem-cot`: 1; rồi các phép kiểm của `ap.md` bước 4 | Tắt công tắc; `--chay lui-cot --loi "…"` |

Chạy thử 23/12 trên một Postgres 17 tạm, có quyền mặc định mở cho khách như Supabase: áp hai lần, kiểm và lùi ra đúng các số trên. Chưa gọi cloud lần nào.

## Đổi sau HT85 (đọc mã trên `main` và nhật ký, 29/12)

1. **Lượt đẩy đầu tự thành lượt trọn.** Lượt tăng dần thấy quá 200.000 dòng đổi thì chính nó chép trọn, trần 1.500 giây. Không cần tắt HT85 hay ép lượt trọn. Nhật ký phải có
   dòng `đổi kiểu: tron (đổi … dòng, quá 200000)`; tiến trình canh của HT85 sẽ ghi sự kiện «CHEP TRON», đúng mong đợi.
2. **Tạo cột mã tin gốc là đủ gây một lượt trọn**, vì mọi dòng `sale_offers` đổi băm. Tạo cột rồi bật công tắc ngay trong cùng khoảng nghỉ giữa hai lượt, để chỉ tốn một lượt trọn.
3. **Ngoài-2 nay có máy canh:** lùi bằng cách xoá dòng trên cloud rồi bật lại thì số dòng cloud khác sổ, lượt kế tự chép trọn.
4. **Từ sau lượt đầu, phần lớn lượt là tăng dần.** Thêm mức dừng cho chúng: hai lượt quá 240 giây trong 24 giờ thì tiến trình canh của HT85 tự tắt HT85; lúc ấy tắt cả công tắc NG5
   và báo giám sát. Canh của HT85 tự kết thúc sau hai ngày, nên buổi đẩy có canh riêng:
   `~/.local/share/onehub/cham/ng5-canh.py`, tiến trình tách khỏi phiên, không thêm lịch launchd. Nó đọc nhật ký; vượt một mức dừng thì tự tắt công tắc NG5 một lần rồi ghi sự kiện.
   Soạn 29/12, thử ở chế độ không chạy lệnh trên nhật ký từ 23/12 (bắt đúng ba lượt quá 1.200 giây) và bảy dòng giả. **Chưa khởi**; khởi ngay trước khi bật công tắc.
5. **Lùi lời 3 cũng tốn một lượt trọn** (gỡ cột làm mọi dòng `sale_offers` đổi băm lần nữa).

| Giây, phần tính vào trần, nhật ký tới 29/12 19:42 | Lượt giữa | Phân vị 90 | Chậm nhất | Số lượt quá 1.200 |
|---|---:|---:|---:|---:|
| Lượt trọn, 212 lượt từ 23/12 | 803 | 921 | 1.413 | 3 |
| Thêm NG5: cộng 152 giây (600 nghìn dòng theo giá đo được) | 955 | 1.073 | 1.565 | 6 |
| Thêm NG5: nhân 1,252 (cận trên) | 1.005 | 1.153 | 1.769 | 13 |
| Lượt tăng dần, 83 lượt từ lúc bật HT85 | 65 | 85 | 133 | trần riêng 240 |

- Từ khi bật HT85 mới có hai lượt trọn (849 và 871 giây). Bình thường mỗi ngày một lượt, sau 03:00.
- Ba lượt vượt 1.200 giây ở trên đều chưa có NG5: 26/12 18:11, 27/12 09:36 và 11:27 giờ VN. Nghĩa là mức dừng có thể nổ vì cloud hay mạng chậm chứ không do NG5; vẫn tắt trước, tìm hiểu sau.
- Hai trong 212 lượt sẽ vượt cả trần 1.500 nếu cộng NG5. Lượt vượt trần để nguyên dữ liệu cũ (mục dưới), nhưng lượt kế lại phải chép trọn.
- Lượt tăng dần sẽ dài thêm vì đọc và so thêm khoảng một phần tư số dòng. Chưa đo; lượt tăng dần đầu sau khi bật phải ghi lại.

## Rủi ro thời gian, đo lại 23/12 (trước HT85, giữ để đối chiếu)

Nhật ký 763 lượt trọn, không chạm DB. Thay bảng «Dư địa» của bản 22/12.

| Giây, phần tính vào trần 1.500 | Lượt giữa | Lượt chậm nhất | Ngưỡng dừng |
|---|---:|---:|---:|
| Hiện nay (100 lượt) | 781 | 1.075 | 1.200 |
| Với NG5, cộng theo giá đo được | khoảng 950 | khoảng 1.260–1.310 | 1.200 |
| Với NG5, nhân 1,252 (cận trên) | khoảng 980 | 1.346 | 1.200 |

- Giá đo được: 25,4 giây mỗi 100 nghìn dòng, từ lần hai bảng danh bạ lên cloud 19/12 (thêm 736.801 dòng). NG5 lấy tròn 600 nghìn dòng.
- Bốn lượt sau HT69: 759–795 giây, không đổi thấy được.
- Giám sát phán 23/12: lượt giữa ước 950 giây thì được; lượt chậm nhất ước 1.310 quá sát mức 1.350 nên **không coi là đã đạt**. HT85 làm trước lời 3.
- HT85 giảm số lượt trọn trong ngày, không làm một lượt trọn nhẹ đi: mỗi ngày vẫn còn ít nhất một lượt trọn để đối soát.
- Có lượt chậm bất thường không do NG5: hai lượt 16/12 (15:56Z và 16:41Z) vượt trần 1.500 giây dù mới gửi khoảng 1,44 triệu dòng, các lượt sát
  trước và sau khoảng 600 giây. Chưa rõ vì sao. Vì vậy một lượt chậm sau khi bật chưa chắc do NG5, nhưng vẫn tắt trước rồi tìm hiểu sau.
- Chưa chạy khô lại số dòng NG5. HT85 đã tách mẫu cột cấm, nhưng lệnh `--kho` và `--hai-phia` vẫn nạp `sync-cloud.mjs`. Giám sát phán 29/12:
  - `--kho`: chạy trên M5 qua khe chấm, sau khi có bản chép DB mới; gọi đúng tệp, không `node -e`, không import tay. Kiểm trước là môi trường không có khoá cloud (chỉ in có hay
    không); có thì dừng.
  - `--hai-phia`: giữ phép đã ký, nhưng nó đọc cloud thật nên nằm trong lời 3. Có lời mới chạy, đúng một lần, giữa hai lượt đồng bộ.

### Lượt vượt trần để nguyên dữ liệu cũ trên cloud: đã kiểm bằng mã

Đọc `pipeline/sync-cloud.mjs` trên `main` tại `eadfe2033`:

- **Vượt trần trước bước ghi:** `kiemTran` dừng ở các dòng 1862, 1946, 1973, 2003, 2026. Lúc đó mới ghi vào bảng tạm `sync_stage.rows`, dọn ở dòng 1994;
  chưa bảng nào cổng đọc bị chạm.
- **Vượt trần trong bước ghi:** toàn bộ xoá và chèn nằm trong một giao dịch, `BEGIN` dòng 982 tới `COMMIT` dòng 1030, hạn của giao dịch là phần trần còn
  lại (dòng 983 và 2030). Câu cuối trước `COMMIT` kiểm tổng thời gian (dòng 1029, hàm ở dòng 965). Quá hạn thì Postgres lùi trọn (dòng 1237, 2044).
- **Ca thật:** hai lượt 16/12 nêu trên dừng trong bước ghi với mã «quá trần 1500 s trong tráo»; lượt 17:24Z ngay sau đó xong bình thường.

Hai ca câu trên không phủ:

- Mất kết nối đúng lúc `COMMIT`: không biết cloud đã đổi hay chưa. Dữ liệu là bản cũ trọn hoặc bản mới trọn, không lẫn; sổ băm bị đánh dấu hỏng để
  lượt kế chép trọn (dòng 2056).
- Bộ soát sau khi ghi (`gate`) báo lỗi hay quá 45 giây: dữ liệu mới đã ở trên cloud rồi. Lượt báo đỏ không có nghĩa là cloud còn bản cũ.

Mức 1.350 và 1.200 giây không có trong mã; mã chỉ dừng ở 1.500. Hai mức này do người hoặc phiên theo dõi đọc nhật ký rồi tắt công tắc.

**Ngưỡng dừng (giám sát siết 23/12, thay mức 1.350):** từ lượt đẩy đầu, mọi lượt trọn, đọc dòng `sync xong` trong `cloud-sync.log`. Cộng catalog,
gate-pre, read, so, che, scan, stage, swap (đúng phần trần 1.500 bọc). Tổng ấy trên **1.200 giây**, hoặc swap trên **270 giây**, hoặc gate trên
**40 giây**, hoặc lượt hỏng vì quá trần, thì tắt công tắc NG5 và báo giám sát. Không nâng trần. Tắt công tắc chỉ dừng gửi; dòng đã lên vẫn ở cloud.

**Giờ đẩy:** giờ vắng ban ngày, có người theo dõi, không trùng lượt chấm trên Mac mini. Lượt đẩy đầu phải là lượt trọn: khoảng 600 nghìn dòng vượt xa trần của lượt tăng dần.

## Nhắc cho người áp (giới hạn đã biết của vòng 5)

- **Ngoài-1 (soát 29/12: ba tệp chưa đổi):** bằng chứng không tự cũ khi ai đó sửa `pipeline/lib/danh-ba-nguoi.mjs`, `pipeline/lib/lien-lac-nguoi.mjs` hoặc
  `app/src/lib/ops/people-nguon.ts`. Trước lời 3, chạy `git log 89e4353c8..origin/main` trên ba tệp này; có đổi thì chạy lại E6, E7, E12.
- **Ngoài-4:** luật giữ hay gửi số điện thoại đọc từ chữ bài chưa có ca thử riêng. Trước lời 3, lượt chạy khô phải cho `party_contacts`
  khớp đếm thẳng; lệch một dòng cũng dừng.
- **Ngoài-2:** nếu lùi bằng cách xoá dòng trên cloud rồi bật lại, chạy một lượt trọn (`--tron`). Lượt tăng dần sẽ chỉ gửi dòng đổi và báo xong
  dù cloud thiếu gần hết.

## Chữ của thẻ (điền số mới rồi mới gửi)

Bốn mục tách rời, mỗi mục một câu trả lời riêng. Chữ ký không kéo theo lời cloud nào. Mạnh gõ sáng 30/12: «chấm xong thì gửi thẻ NG5 cho tôi»: vòng chấm xanh thì gửi
thẳng, giám sát nhận bản sao. Vòng chấm đỏ thì không gửi thẻ này, báo chỗ đỏ.

> **NG5 danh bạ Người lên cloud: đã chấm lại xanh, xin anh bốn câu trả lời.** Xong cả bốn, trang Người ở Cổng Ops mở được từ xa, thay cho dòng «Chỉ ở máy thu».
>
> **Mục 1. Ký lại bằng chứng.** Em khuyên: ký.
> - Vì sao ký lại: sau lần ký 22/12, lệnh đồng bộ và khối «Bằng chứng» trên hồ sơ người đã đổi do các việc khác. Kết quả lần này: `___` trên 15 phép chấm đạt.
> - Khác lần trước: ảnh màn hình chụp trước trên M5 rồi mới chấm, theo lời anh 29/12; có sáu ảnh thay vì bốn; số điện thoại và mã tài khoản trên ảnh đã che. Màn so với ảnh
>   anh đã ký: `___`.
> - Chữ ký này không cho phép chạm cloud.
>
> **Mục 2. Lời 1, tạo chỗ chứa trên cloud.** Em khuyên: cho.
> - Chạm gì: tạo sáu bảng rỗng và thêm 24 nhãn tra cứu; sửa một dòng tra cứu «Đất» cho khớp máy thu (việc còn lại của PB44 đất trả nhóm Land). Khách không đọc được sáu bảng này.
> - Thấy gì: trang Người trên cloud đổi thành danh sách 0 người cho tới khi xong lời 3.
> - Lùi: xoá sáu bảng khi còn rỗng và trả giá trị cũ của dòng «Đất»; 24 nhãn tra cứu để lại.
>
> **Mục 3. Lời 2, cấp quyền.** Em khuyên: cho.
> - Chạm gì: tài khoản đồng bộ được đọc, chèn, xoá trên đúng sáu bảng ấy. Không tài khoản nào khác đổi.
> - Lùi: thu hồi quyền.
>
> **Mục 4. Lời 3, đẩy lượt đầu.** Em khuyên: cho, áp ban ngày `___`.
> - Chạm gì: đưa lên cloud tên của `___` người bán và `___` số điện thoại, tổng cộng `___` dòng, `___` MB (cloud còn trống `___` GB). Tên và số chỉ hiện trong Cổng Ops. Mỗi tin
>   trên cloud có thêm mã tin gốc. Sau lượt đầu, em đọc cloud đúng một lần để đếm hai phía có khớp không.
> - Điều chưa đúng đã biết: `___` số điện thoại S06 nay có từ hai tài khoản trở lên cùng dùng, nhưng mỗi số chỉ hiện ở một trong các tài khoản ấy. Tin không bị trộn. Cloud hiện y
>   như máy thu; tách ở máy thu thì lượt đồng bộ sau tự sửa cloud. Việc tách để ở hàng riêng, NG9 số điện thoại chuyển thành dùng chung, sau NG5. (Bỏ dòng này nếu lúc gửi còn 0.)
> - Không lên cloud: mã tài khoản nguồn của người bán S03, ngày sinh, giới tính.
> - Lùi: tắt công tắc là dừng gửi, nhưng dòng đã lên vẫn ở cloud. **Xoá các dòng ấy cần thêm lời của anh.**
> - Có thể phải tắt dù NG5 không lỗi: lượt chép trọn mỗi đêm dài thêm khoảng hai phút rưỡi. Mức dừng là 1.200 giây; 3 trong 212 lượt gần đây đã vượt khi chưa có NG5, cộng NG5
>   thì ước 6. Vượt là máy tự tắt NG5 rồi em báo anh.
> - Lời này cần lời 1 và lời 2. `___` (nếu gửi trước 15:00 ngày 30/12: HT85 còn đang canh, em chỉ áp sau khi canh hết và không lỗi).

Trả lời mục 1 bằng dòng lệnh ký do thẻ Cổng Bằng chứng in ra, chép nguyên văn vào đây lúc gửi. Ba lời cloud, mỗi lời một dòng:

```text
NG5 lời 1, tạo sáu bảng rỗng trên cloud và sửa dòng Đất: ___
NG5 lời 2, cấp quyền sáu bảng cho tài khoản đồng bộ: ___
NG5 lời 3, thêm cột mã tin gốc, đẩy lượt đầu, đọc cloud một lần để đếm, máy tự tắt khi vượt mức dừng: ___
```

## Còn thiếu trước khi gửi

| Thiếu | Cách có | Khi nào |
|---|---|---|
| Số người, số điện thoại, số dòng, số MB mới | `do-danh-ba-nguoi-cloud.mjs --kho` trên bản chép DB máy thu mới ở M5: số người = người đang dùng trong phần gửi, không tính người đã gộp (lệnh in sẵn theo trạng thái); số điện thoại = số khác nhau, lệnh chỉ in số dòng nên phải thêm một câu đếm chỉ đọc trên cùng bản chép | dự kiến sau 11:15 ngày 30/12, khi giám sát báo có bản chép |
| Tên nguồn trong mã tin gốc = 0 | soát lại trên cùng bản chép | cùng lượt trên |
| Chỗ trống Supabase | đọc trang Usage | ngày trình |
| Hết canh HT85 | giám sát | 15:00 ngày 30/12 |
| Số S06 dùng chung mà người theo số còn gộp (soát 30/12 08:05: 2) | `dem-nguoi.mjs` in, cùng lượt chụp | cùng lượt `--kho` |
| Tệp áp ở `main` | PR tài liệu của nhánh này | trước buổi áp |
| Kết quả vòng chấm, câu so màn mới với ảnh đã ký | vòng S4 delta trên M5 | sau khi HT107 vào `main` và có bản chép DB |
