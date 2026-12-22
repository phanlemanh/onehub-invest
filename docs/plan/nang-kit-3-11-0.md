# HT79 nâng kit 3.11.0 — các bước trong khoảng ngừng và cách lùi

Đợt `msd-nam-vong`. Soạn 22/12/2026. Lời Mạnh 22/12 ở phiên kit: «Nếu chọn điểm để nâng cấp giữa đợt MSD được không?», rồi
«Chuyển kế hoạch». Điểm nâng: sau khi HT72 bộ test dài chia phần song song vào `main`, trong một khoảng ngừng cấp lượt chấm.

## Đo trước (22/12, nhánh `chore/nang-kit-3-11-0` trên `main` 619e2029c)

- **Lưới trước-gộp ra cùng phán quyết.** Trên cùng một cây, `pre-merge-check.sh` bản 3.10.0 và bản 3.11.0 in trùng nhau cả 794
  dòng. Kho đã khai bốn trong năm khoá mà 3.11.0 bật mặc định; khoá còn lại (`feature_loop.cung_luot_khi_vat_khong_doi`) chỉ
  tác động lượt chấm, không tác động lưới.
- **Nhánh đang mở: 0 hồ sơ phải ghim lại vì bản nâng.** Đo HT69, HT76, VH5, HT11, HT72, BT5, GT6, BT3, PB41, ZC33, DO4, DA77.
- **`main`: 0 hồ sơ phải ghim lại ngay.** Lưới chỉ xét bằng chứng cũ của hồ sơ nằm trong diff của PR. Khi một PR sau sửa đúng hồ
  sơ ấy, 51 hồ sơ đã đóng sẽ bị gọi tên vì `paths` của chúng phủ tệp của bản nâng (phần lớn khai cả `scripts/`). Thêm 129 hồ sơ
  vốn đã bị gọi tên với mọi PR đổi mã, do thiếu `paths` hay `paths` trỏ tệp không có; bản nâng không thêm gì cho nhóm này.
- **HT65 nâng kit Delivery Loop 3.10.0:** eval E2 của nó so byte với 3.10.0, nên đỏ từ khi bản nâng vào `main`; E4 đòi đúng số
  3.10.0, cũng đỏ (đã chạy cả hai). Chỉ chạm khi có PR sửa hồ sơ ấy; khi đó khai hai eval này được thay bằng hồ sơ HT79.
- **Đỏ sẵn, không do bản nâng:** `check-lo-trinh.sh static` (hai dòng răng phủ, vì cảnh báo của lộ trình) và hai ca M2-AC-5 của
  `scripts/design-floor/gen-registry.test.mjs`. Chạy với gói 3.10.0 cũng đỏ y hệt.

## Điều phải biết trước

- **Có mặt trong bộ đệm là được dùng.** `resolve-plugin.mjs` lấy số bản cao nhất nằm trong `~/.claude/plugins/cache`, không xét
  bản nào đang cài hay kho ghim bản nào. Vì vậy KHÔNG cài 3.11.0 lên M5 khi còn lượt chấm ở đó, và lùi về 3.10.0 phải đưa thư
  mục 3.11.0 ra khỏi bộ đệm; chỉ hoàn PR là chưa lùi.
- Mac mini có 3.11.0 trong bộ đệm từ 16:58 ngày 22/12 (cài ở cấp user, ngoài hàng này).
- `ref` trong `.claude/settings.json` là lời khai của kho. Nó không giữ được bản: ghim v3.10.0 mà máy vẫn nhận 3.11.0.
- Nhánh đang mở không cần lấy `main` riêng cho bản nâng. Bản gói theo máy và theo worktree; CI chấm trên bản gộp thử với `main`.

## Trước khoảng ngừng

1. HT72 đã vào `main`.
2. PR HT79 xanh CI, có hồ sơ đã ký. PR chạm `.claude/settings.json` (`t3_paths`) nên hồ sơ là hạng T3: Cổng Phạm vi, Cổng 1.5 và
   Cổng Bằng chứng đều cần Mạnh. PR không chạm `.github/workflows/`, nên lượt gộp theo luật thường của đợt.

## Trong khoảng ngừng

1. **Ngừng cấp lượt.** GS không cấp `s4`, `ghim-lai`, `duong-nen` mới. Các lượt đang chạy chạy hết, không cắt.
2. **Xác nhận trống.** Không còn `khoa/{s4,phu,phu-2,phu-3,phu-4}/chu.json`, và hai lệnh dưới không in gì:

   ```bash
   pgrep -fl 'repin-lane.mjs|s4-args.mjs|may-phu.mjs'
   ```

   ```bash
   ssh -o BatchMode=yes m5 "pgrep -fl '[r]epin-lane.mjs|[d]ung-cay.mjs|[s]oat.sh __chay'"
   ```

3. **Sao lưu để lùi** (cả hai máy; bộ đệm, chợ và hai sổ cài):

   ```bash
   ssh -o BatchMode=yes m5 'set -e; cd ~/.claude/plugins; b=~/.claude/sao-luu-ht79; mkdir "$b"; cp -Rp cache/delivery-loop "$b/cache"; cp -Rp marketplaces/delivery-loop "$b/cho"; cp -p installed_plugins.json known_marketplaces.json "$b/"; ls "$b"'
   ```

   ```bash
   mkdir ~/.claude/sao-luu-ht79 && cp -p ~/.claude/plugins/installed_plugins.json ~/.claude/plugins/known_marketplaces.json ~/.claude/sao-luu-ht79/
   ```

4. **Gộp PR HT79** bằng `gh pr merge`, rồi `git -C ~/dev/onehub-invest pull --ff-only origin main`.
5. **M5 lên 3.11.0** (cấp user; các gói vẫn tắt ở cấp user như cũ):

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; set -e; claude plugin marketplace update delivery-loop; for p in acceptance-gate feature-loop dispatch roadmap knowledge; do claude plugin update "$p@delivery-loop" --scope user; done; ls -d ~/.claude/plugins/cache/delivery-loop/*/3.1*'
   ```

   Kiểm, đạt khi dòng cuối là `TỔNG KẾT: ĐẠT` và không còn «bản ghi khác số»:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; M=~/.claude/plugins/marketplaces/delivery-loop; git -C "$M" fetch -q --tags origin; node "$M/plugins/acceptance-gate/scripts/kiem-ban-cai.mjs" --may --ref v3.11.0 --root "$M"'
   ```

6. **Mac mini: nâng bản ghi của checkout chính và từng worktree.** Lệnh đọc sổ cài để lấy danh sách, chạy tuần tự vì mọi lệnh
   ghi chung một sổ. Đo 22/12: 17 chỗ, 5 gói mỗi chỗ.

   ```bash
   python3 - <<'PY'
   import json, os, subprocess
   d = json.load(open(os.path.expanduser('~/.claude/plugins/installed_plugins.json')))['plugins']
   goc = os.path.expanduser('~/dev/onehub-invest')
   viec = sorted({(e['projectPath'], k) for k, v in d.items() if k.endswith('@delivery-loop') and not k.startswith('diagram')
                  for e in v if e['scope'] == 'project' and e['version'] != '3.11.0'
                  and (e['projectPath'] + '/').startswith(goc + '/') and os.path.isdir(e['projectPath'])})
   for cho, goi in viec:
       r = subprocess.run(['claude', 'plugin', 'update', goi, '--scope', 'project'], cwd=cho, capture_output=True, text=True)
       print('ok  ' if r.returncode == 0 else 'HONG', os.path.basename(cho), goi, '' if r.returncode == 0 else r.stderr.strip()[:200])
   for cho in sorted({c for c, _ in viec}):
       if subprocess.run(['git', 'diff', '--quiet', '--', '.claude/settings.json'], cwd=cho).returncode: print('settings.json BỊ ĐỔI:', cho)
   PY
   ```

   Tệp `settings.json` nào bị đổi thì xem diff rồi trả về đúng byte. Kiểm bản cài:

   ```bash
   node ~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.11.0/scripts/kiem-ban-cai.mjs --may --ref v3.11.0 --root ~/dev/delivery-loop
   ```

   Đạt khi mọi dòng «khác số» còn lại là của kho khác (`design-assembly`, `zalo-lookup`, `delivery-loop`).
7. **Lõi của đợt.** Chạy `dung` rồi `chay` TỪ GÓI 3.11.0. Chạy từ `loi/` của đợt thì vẫn là lõi cũ:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs dung && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs chay && cat .acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

8. **Mở lại phiên các dãy.** Phiên đang mở giữ skill 3.10.0 đã nạp. Script khởi làn viết tay ở `~/.local/share/onehub/cham/` ghi
   cứng đường `3.10.0`; script mới phải trỏ 3.11.0.
9. **Thử một dãy trước.** Cấp cho đúng một dãy một lượt chấm hay ghim lại trọn trên M5. Đạt khi lượt chạy tới hết, kết quả về
   `refs/may-phu/kq/<dãy>`, và lưới `--base origin/main` không báo VIOLATION lạ. Đạt thì cấp lại cho các dãy khác.

Dặn các dãy: commit mọi tệp trước khi chấm. 3.11.0 có giới hạn đã biết là bản sửa chỉ thêm tệp mã mới chưa commit có thể bị coi là
«vật không đổi». Không cần khai `--carry-anchor` nữa. Không bật thêm khoá nào mà `so-khoa.cjs --nang` nhắc.

## Lùi về 3.10.0

Lùi khi bước 5–7 hỏng, hay lượt thử ở bước 9 đỏ vì kit. Mọi khe phải trống trước khi lùi.

1. **M5:** đưa bản 3.11.0 ra khỏi bộ đệm (dời, không xoá) và trả sổ cài:

   ```bash
   ssh -o BatchMode=yes m5 'set -e; b=~/.claude/sao-luu-ht79; cd ~/.claude/plugins; mkdir "$b/bo-3110"; mv cache/delivery-loop "$b/bo-3110/cache"; mv marketplaces/delivery-loop "$b/bo-3110/cho"; cp -Rp "$b/cache" cache/delivery-loop; cp -Rp "$b/cho" marketplaces/delivery-loop; cp -p "$b/installed_plugins.json" "$b/known_marketplaces.json" .; ls cache/delivery-loop/*'
   ```

2. **Kho:** hoàn PR HT79 bằng một PR `git revert -m 1 <commit gộp>`, rồi kéo `main` về checkout chính.
3. **Mac mini:** các kho khác cũng dùng 3.11.0, nên không dời cả bộ đệm và không trả nguyên sổ cài. Lệnh chấm ghi đích danh đường
   gói `3.10.0` và thêm `--ag-root ~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`; thiếu cờ ấy thì bộ dò lấy
   3.11.0. Bản ghi của từng worktree trả về theo tệp ở `~/.claude/sao-luu-ht79/`, chỉ các dòng của onehub-invest.
4. **Lõi của đợt:** `dung` rồi `chay` từ `dispatch/3.10.0/scripts/dieu-phoi.mjs`, rồi mở lại phiên các dãy.

Bản sao lưu giữ tới khi đợt đóng.

## Ước thời gian

- Chờ các khe trống: tuỳ lượt đang chạy. 231 lượt M5 dài hơn 5 phút của đợt: trung vị 13 phút, 90% dưới 97 phút, dài nhất 203 phút.
- Bước 3–8: khoảng 20–30 phút, ước lượng, chưa diễn thử lệnh nâng nào.
- Bước 9: 15 phút nếu chọn hồ sơ ngắn; 100–150 phút nếu là làn trọn như HT73 hay BT5 ngày 22/12.
