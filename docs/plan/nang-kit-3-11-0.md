# HT79 nâng kit 3.11.0 — các bước trong khoảng ngừng và cách lùi

Đợt `msd-nam-vong`. Soạn 22/12/2026. Lời Mạnh 22/12 ở phiên kit: «Nếu chọn điểm để nâng cấp giữa đợt MSD được không?», rồi
«Chuyển kế hoạch». Điểm nâng: sau khi HT72 bộ test dài chia phần song song vào `main`, trong một khoảng ngừng cấp lượt chấm.

## Đo trước (22/12, nhánh `chore/nang-kit-3-11-0` trên `main` 619e2029c)

- **Lưới trước-gộp ra cùng phán quyết.** Trên cùng một cây, `pre-merge-check.sh` bản 3.10.0 và bản 3.11.0 in trùng nhau từng dòng
  (hơn 790 dòng). Kho đã khai bốn trong năm khoá mà 3.11.0 bật mặc định; khoá còn lại (`feature_loop.cung_luot_khi_vat_khong_doi`) chỉ
  tác động lượt chấm, không tác động lưới.
- **Nhánh đang mở: 0 hồ sơ phải ghim lại vì bản nâng.** Đo HT69, HT76, VH5, HT11, HT72, BT5, GT6, BT3, PB41, ZC33, DO4, DA77
  bằng `rang/do-ho-so-cu.cjs` của hồ sơ.
- **`main`: 0 hồ sơ phải ghim lại ngay.** Lưới chỉ xét bằng chứng cũ của hồ sơ nằm trong diff của PR. Khi một PR sau sửa đúng hồ
  sơ ấy, 51 hồ sơ đã đóng sẽ bị gọi tên vì `paths` của chúng phủ tệp của bản nâng (phần lớn khai cả `scripts/`). Thêm 129 hồ sơ
  vốn đã bị gọi tên với mọi PR đổi mã, do thiếu `paths` hay `paths` trỏ tệp không có; bản nâng không thêm gì cho nhóm này.
- **HT65 nâng kit Delivery Loop 3.10.0:** eval E2 của nó so byte với 3.10.0, nên đỏ từ khi bản nâng vào `main`; E4 đòi đúng số
  3.10.0, cũng đỏ (đã chạy cả hai). Chỉ chạm khi có PR sửa hồ sơ ấy; khi đó khai hai eval này được thay bằng hồ sơ HT79.
- **Đỏ sẵn, không do bản nâng:** `check-lo-trinh.sh static` (hai dòng răng phủ, vì cảnh báo của lộ trình) và hai ca M2-AC-5 của
  `scripts/design-floor/gen-registry.test.mjs`. Chạy với gói 3.10.0 cũng đỏ y hệt.

- **Gói `dispatch` không đổi mã.** `git -C ~/dev/delivery-loop diff --stat v3.10.0 v3.11.0 -- plugins/dispatch` chỉ ra số bản và khuôn
  `LUAT.md` cho đợt mở mới. Vì vậy nâng lõi giữa đợt không đổi cách phát lịch.
- **Diễn thử công cụ nâng, lùi với `claude` thật** trong thư mục cấu hình tạm (22/12): sao lưu, nâng, lùi, lùi lần hai, lùi sau khi đứt
  giữa chừng đều đạt; 10 lệnh nâng mất 28 giây; sổ cài thật của máy không đổi. Chưa chạy lần nào trên cấu hình thật.

## Điều phải biết trước

- **Có mặt trong bộ đệm là được dùng.** `resolve-plugin.mjs` lấy số bản cao nhất nằm trong `~/.claude/plugins/cache`, không xét bản nào
  đang cài hay kho ghim bản nào. Vì vậy KHÔNG cài 3.11.0 lên M5 khi còn lượt chấm ở đó, và lùi phải đưa 3.11.0 ra khỏi bộ đệm.
- **Mac mini đang lẫn hai bản từ 16:58 ngày 22/12** (3.11.0 cài ở cấp user, ngoài hàng này): lệnh 3.10.0 không kèm `--ag-root` ghép với
  acceptance-gate 3.11.0. Đã so giá trị mọi khoá trên cấu hình của kho và của mọi worktree đang mở: cách ghép ấy không lệch khoá nào.
- **Phiên đang mở cũng có thể nạp gói 3.11.0** (đã thấy ở phiên của BT3 và của HT11 chiều 22/12; worktree HT11 có ghi 3.10.0). Lượt chấm gọi bằng đường
  gói 3.11.0 thì M5 báo thiếu bản: khe ấy bị coi là hỏng 15 phút và lượt quay về Mac mini. Tới khoảng ngừng, lệnh chấm phải ghi đường 3.10.0.
- `ref` trong `.claude/settings.json` là lời khai của kho, không giữ được bản trên máy.
- Nhánh đang mở không cần lấy `main` riêng cho bản nâng. CI chấm trên bản gộp thử với `main`.

Công cụ dùng ở dưới, viết tắt là `KIT`; mọi lệnh chạy lại được khi đứt giữa chừng, và dòng cuối là `ĐẠT …` hay `DỪNG: …`:

- Mac mini: `python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py <lệnh>`
- M5: `ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - <lệnh>' < ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py`

Trước khi PR gộp thì checkout chính chưa có tệp này; bước 3 dùng bản ở worktree của P1.

## Trước khoảng ngừng — đủ cả năm mới ngừng cấp lượt

1. HT72 đã vào `main`.
2. Đợt còn từ ba hàng trở lên. Còn một hai hàng thì thôi, nâng sau khi đóng đợt.
3. Nhánh HT79 đã lấy `main` mới, hồ sơ ghim lại và ký xong. Chấm và ghim lại HT79 trên Mac mini, vì E5 và E6 cần cả hai bản gói.
4. CI của PR xanh trọn trên đúng đầu nhánh.
5. Đo lại hồ sơ cũ trên các nhánh đang mở lúc đó, đạt khi không hồ sơ «có ghim» nào thành cũ:
   `node _acceptance/nang-kit-3-11-0/rang/do-ho-so-cu.cjs chore/nang-kit-3-11-0 <nhánh …>`

## Trong khoảng ngừng

1. **Ngừng cấp lượt**, để lượt đang chạy chạy hết. Mã sau `--phien` phải là phiên đang giữ vai giám sát;
   đổi giám sát thì thay mã:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha tam-dung --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 nâng kit 3.11.0"
   ```

   Ở pha này lõi không cấp đơn nào trong `xin/`. Chờ quá 100 phút mà khe cuối chưa trống thì mở lại pha `dang-chay` và chọn lúc khác.
2. **Xác nhận trống.** Đạt khi cả ba lệnh không in gì. Chạy lại hai lệnh cuối ngay trước bước 5:

   ```bash
   ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa/{s4,phu,phu-2,phu-3,phu-4}/chu.json 2>/dev/null
   ```

   ```bash
   ps -axo pid,command | grep -E '^ *[0-9]+ node .*(repin-lane|s4-args|may-phu|duong-nen)\.mjs'
   ```

   ```bash
   ssh -o BatchMode=yes m5 "ps -axo pid,command | grep -E '^ *[0-9]+ node .*(repin-lane|dung-cay|suite-neu-doi)\.mjs'"
   ```

3. **Sao lưu** trên cả hai máy: `KIT sao-luu`. Lệnh so trùng byte rồi mới báo đạt.
4. **Gộp PR HT79** bằng `gh pr merge --merge --match-head-commit <sha40>`, rồi `git -C ~/dev/onehub-invest pull --ff-only origin main`.
5. **Nâng M5 rồi Mac mini:** `KIT nang` trên từng máy. Đạt khi dòng cuối là `ĐẠT kiểm: … ở 3.11.0`. Dòng `XEM LẠI: settings.json bị
   đổi` thì xem diff rồi trả tệp ấy về đúng byte.
6. **Lõi của đợt, từ gói 3.11.0** (chạy từ `loi/` thì vẫn là lõi cũ). Đạt khi lệnh cuối in `3.11.0`; `chay` hỏng thì chỉ chạy lại `chay`:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs dung
   ```

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs chay
   ```

   ```bash
   cat ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

7. **Mở lại phiên các dãy**, vì phiên đang mở giữ skill 3.10.0. Script khởi làn viết tay còn ghi cứng bản cũ thì sửa trước khi dùng lại:

   ```bash
   grep -ls 'delivery-loop.*3\.10\.0\|/3\.10\.0/' ~/.local/share/onehub/cham/*/*.sh
   ```

8. **Thử một dãy, một lượt trên M5.** Ở pha `dang-chay` lõi tự cấp mọi đơn nằm trong `xin/`, nên làm đúng thứ tự:
   1. Dặn các dãy khác rút đơn (`loi/dieu-phoi.mjs rut <loại>`, chạy ở worktree của từng dãy). Đạt khi `ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/xin` chỉ còn đơn của dãy thử.
   2. Ở worktree của dãy thử, lưu `bash scripts/pre-merge-check.sh . --base origin/main` ra tệp để so.
   3. Mở pha `dang-chay` (cùng lệnh bước 1, đổi tên pha), chờ lõi cấp khe cho dãy thử (nhịp 5 giây), rồi đặt lại `tam-dung`. Lượt đã cấp
      vẫn chạy tiếp.
   4. Đạt khi đủ bốn: lượt chạy tới hết; nhật ký ghi đường gói `3.11.0`; kết quả có ở `refs/may-phu/kq/<dãy>`; lưới sau lượt không thêm
      dòng VIOLATION nào so với bản đã lưu. Đạt thì mở pha `dang-chay` cho mọi dãy.

Dặn các dãy: commit mọi tệp trước khi chấm (xem Known limits của hồ sơ). Không cần khai `--carry-anchor` nữa. Không bật thêm khoá nào mà
`so-khoa.cjs --nang` nhắc.

## Lùi về 3.10.0

Lùi khi bước 5 hay 6 hỏng mà chạy lại không gỡ được, hoặc lượt thử ở bước 8 đỏ vì kit.

1. Pha `tam-dung` và khe trống, như bước 1 và 2 ở trên.
2. `KIT lui` trên từng máy. Lệnh dựng lại 3.10.0 trước, trả sổ cài, rồi dời 3.11.0 khỏi bộ đệm sang `~/.claude/sao-luu-ht79` (không xoá).
   Đạt khi dòng cuối là `ĐẠT kiểm: … ở 3.10.0`. Trên Mac mini, bản ghi cấp user và kho kit `delivery-loop` cũng về 3.10.0; lệnh in tên chúng
   ở dòng `kéo theo`. Các phiên đang mở ở kho kit phải mở lại.
3. Lõi của đợt: ba lệnh của bước 6, thay `3.11.0` bằng `3.10.0`. Rồi mở lại phiên các dãy, pha `dang-chay`.
4. **Không cần hoàn PR ngay.** Lớp CI 3.11.0 trên `main` cho cùng phán quyết với 3.10.0, nên đợt chạy tiếp được. Khi ấy
   `scripts/design-floor/*.test.mjs` và `check-lo-trinh.sh` không thấy gói 3.11.0; ai chấm các hồ sơ đó thì đặt `ACCEPTANCE_GATE_KIT` và `AG`
   trỏ gói 3.10.0. Hoàn hẳn thì mở một hàng riêng có hồ sơ (chạm `.claude/settings.json`), giữ nguyên hồ sơ HT79 và tệp này.

Bản sao lưu giữ tới khi đợt đóng.

## Ước thời gian

- Chờ khe trống: 231 lượt M5 dài hơn 5 phút của đợt có trung vị 13 phút, 90% dưới 97 phút, dài nhất 203 phút.
- Bước 3 đến 7: khoảng 15 phút. Nâng M5 khoảng 20 giây (5 lệnh), Mac mini khoảng 4 phút (85 lệnh, ngoại suy từ lượt diễn).
- Bước 8: khoảng 15 phút nếu chọn lượt ngắn; 100–150 phút nếu là làn trọn như HT73 hay BT5 ngày 22/12.
- Lùi: `KIT lui` dưới một phút mỗi máy ở lượt diễn.
