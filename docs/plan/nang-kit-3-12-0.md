# HT128 nâng kit 3.12.0 — các bước trong khoảng ngừng và cách lùi

Đợt `msd-nam-vong`. Soạn 01/01/2027, thay cho `docs/plan/nang-kit-3-11-0.md` (HT79 nâng kit 3.11.0, không dùng nữa). Lời Mạnh 01/01/2027: «Đồng ý
nâng thẳng kit 3.12.0, hỏng thì lùi 3.10.0», trả lời câu hỏi nêu cả hai máy. Cùng ngày, 11:08 giờ VN: «Nâng kit xong mới nối lại đợt», nên không chờ
ZC43, ZC40, AC7 nữa: các dãy dừng việc khác tới khi nâng xong. Lúc ngừng do giám sát báo.

## Đo trước (01/01/2027, nhánh `chore/nang-kit-3-12-0` trên `main` 56cde441e)

- **Lưới trước-gộp không đổi.** 34 tệp kho chép từ kit cùng byte ở v3.11.0, v3.12.0 và `main`, nên PR không chép lại tệp nào.
- **Gói `dispatch` có đổi mã, khác lần HT79.** Từ 3.12.0 bộ phát lịch thôi gọi giám sát vì «giảm tải» và «PR chờ bấm gộp», thêm sự kiện `dot-dung` khi đợt
  đứng quá 20 phút; câu cần chủ kho trả lời chuyển sang bảng riêng của chủ kho. Cấu hình và lệnh Monitor của đợt không phải đổi.
- **Khởi lại bộ phát lịch lúc đang bật tự gộp thì nó chết ngay nhịp đầu**, ở cả 3.10.0 lẫn 3.12.0, khi đợt có hàng đã ký chưa gộp hoặc còn mục chờ bấm gộp.
  Ba tệp của kit nạp vòng nhau. Đường tránh là tắt tự gộp trước khi khởi lại; nó là bước bắt buộc ở cả lúc nâng lẫn lúc lùi dưới đây, và E8 chạy đúng các
  lệnh của tài liệu này trong một đợt giả.
- **Mac mini đang lẫn hai bản:** bản ghi ở 3.10.0, chợ ở v3.11.0, bộ đệm có sẵn cả năm gói 3.11.0 nên bộ dò chọn 3.11.0. Công cụ nâng thẳng được từ hình ấy.
- **Lệnh `claude plugin update` tự kéo chợ về bản cũ.** Cứ 20–50 giây dùng, nó lại tải chợ về thẻ ghi trong `known_marketplaces.json` (Mac mini: v3.11.0) rồi cài luôn bản
  ấy, không cần phiên nào mở. Công cụ cũ dừng ngay gói đầu vì vậy. Công cụ mới đưa chợ về đúng commit của thẻ trước từng lần cài và tự làm lại.
- **Đã diễn bằng lệnh `claude` thật** (2.1.358, 09:32 giờ VN 01/01/2027, thư mục cấu hình tạm trên Mac mini, không chạm `~/.claude`): bản ghi 3.10.0, chợ và bộ đệm 3.11.0, mười hai
  worktree ghim v3.11.0, 70 bản ghi. `nang` mã 0 trong 8 giây, năm gói trùng byte thẻ v3.12.0; `lui` mã 0 trong 1 giây, năm gói trùng byte thẻ v3.10.0.
- **M5 chưa xem lại** từ 31/12; bước 3 xem trước khi nâng.

## Điều phải biết trước

- **Có mặt trong bộ đệm là được dùng.** `resolve-plugin.mjs` lấy số bản cao nhất nằm trong `~/.claude/plugins/cache`, không xét bản nào đang cài hay kho ghim
  bản nào. Vì vậy KHÔNG cài 3.12.0 lên máy nào khi còn lượt chấm ở đó, và lùi phải đưa cả 3.11.0 lẫn 3.12.0 ra khỏi bộ đệm.
- `ref` trong `.claude/settings.json` không giữ được bản trên máy, nhưng kéo được chợ: phiên mở ở kho nào thì chợ của cả máy theo thẻ kho ấy ghim. Nâng xong mà
  có phiên mở ở worktree ghim v3.11.0 thì máy vẫn ở 3.12.0, vì bộ dò lấy bản cao nhất. Lùi thì ngược lại: phiên ấy đưa 3.11.0 về, nên mới có phần B.
- Gộp PR rồi mà máy chưa nâng thì ba bộ test đọc gói kit báo thiếu gói 3.12.0. Vì vậy gộp (bước 4) và nâng (bước 5) làm liền nhau.
- Nhánh đang mở không cần lấy `main` riêng cho bản nâng. CI chấm trên bản gộp thử với `main`.

- Từ bước 5 trở đi không ai gõ `claude plugin update` bằng tay: nó có thể đưa một bản ghi về 3.11.0. Lỡ gõ thì chạy lại `nang` là xong.

Mọi lệnh dưới đây gõ trên Mac mini, chép nguyên dòng. Công cụ là `_acceptance/nang-kit-3-12-0/may/kit-may.py`; lệnh cho M5 đưa công cụ ấy qua `ssh`. Lệnh nào của
công cụ cũng chạy lại được khi đứt giữa chừng; dòng cuối là `ĐẠT …` khi xong, `DỪNG: …` khi chưa.

## Trước khoảng ngừng — đủ cả sáu mới ngừng cấp lượt

1. **Các dãy khác đã dừng, và Mac mini vào được M5.** Nâng không cần M5 khởi động lại, nhưng cần vào được nó: M5 vừa khởi động lại mà chưa ai nhập mật khẩu
   mở ổ đĩa ở máy thì `ssh` bị từ chối. Đạt khi lệnh đầu không in gì, lệnh hai in `vào được M5`:

   ```bash
   find ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/xin ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa -name '*.json'
   ```

   ```bash
   ssh -o BatchMode=yes m5 'echo "vào được M5"'
   ```

2. **Đợt còn từ ba hàng trở lên.** Lệnh in các hàng chưa ký trên `main`; đạt khi in từ ba dòng. Còn một hai dòng thì thôi, nâng sau khi đóng đợt:

   ```bash
   cd ~/dev/onehub-invest && git fetch -q origin && for s in $(jq -r '.hang[].slug' .acceptance-runs/dieu-phoi-msd-nam-vong/hang-viec.json); do git show origin/main:_acceptance/$s/contract.md 2>/dev/null | grep -qE '^status: (signed-off|machine-cleared)' || echo $s; done
   ```

3. **Nhánh HT128 đã lấy `main` mới và Mạnh đã ký.** Đạt khi lệnh in một dòng `OK [nang-kit-3-12-0]: PASS, signed off by …` và không dòng `VIOLATION` nào:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0 && git fetch -q origin && bash scripts/pre-merge-check.sh . --base origin/main --slug nang-kit-3-12-0 | grep -E '^(OK|VIOLATION) '
   ```

4. **CI của PR HT128 xanh trọn, trên đúng đầu nhánh.** Đạt khi lệnh in `CI xanh`:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0 && test $(gh pr view chore/nang-kit-3-12-0 --json headRefOid -q .headRefOid) = $(git rev-parse HEAD) && gh pr checks chore/nang-kit-3-12-0 > /dev/null && echo 'CI xanh'
   ```

5. **Không hồ sơ nào của nhánh đang mở thành bằng chứng cũ.** Đạt khi lệnh in ít nhất một dòng, và mọi dòng đều kết bằng `không cũ`:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0 && node _acceptance/nang-kit-3-12-0/rang/do-ho-so-cu.cjs HEAD $(gh pr list --limit 200 --state open --json headRefName -q '.[].headRefName' | grep -v '^chore/nang-kit-3-12-0$' | sed 's#^#origin/#') | grep ', có ghim)'
   ```

6. **Kho kit có đủ hai thẻ v3.12.0 và v3.10.0.** Công cụ cài theo thẻ, không theo đầu nhánh, nên kho kit có ra bản mới hơn cũng không sao. Đạt khi in
   `3.12.0` rồi `3.10.0`:

   ```bash
   for v in 3.12.0 3.10.0; do gh api "repos/phanlemanh/delivery-loop/contents/plugins/dispatch/.claude-plugin/plugin.json?ref=v$v" -q .content | base64 -d | jq -r .version; done
   ```

## Trong khoảng ngừng

1. **Tắt tự gộp, rồi ngừng cấp lượt**, để lượt đang chạy chạy hết. Bắt buộc đúng thứ tự: lệnh tắt chỉ nhận khi pha đang là `dang-chay`. Mã sau `--phien` phải là
   phiên đang giữ vai giám sát; đổi giám sát thì thay mã ở mọi lệnh. Trong lúc tắt, đợt không tự gộp PR nào:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --tu-merge khong --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 tắt tự gộp để khởi lại bộ phát lịch"
   ```

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha tam-dung --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 nâng kit 3.12.0"
   ```

   Đạt khi lệnh sau in `tam-dung · tự gộp false`. Ở pha này lõi không cấp đơn nào trong `xin/`:

   ```bash
   jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

2. **Xác nhận khe trống trên cả hai máy.** Đạt khi cả ba lệnh không in gì. Chờ quá 100 phút mà chưa trống thì dùng lối thoát ngay dưới:

   ```bash
   ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa/{s4,phu,phu-2,phu-3,phu-4}/chu.json 2>/dev/null
   ```

   ```bash
   ps -axo pid,command | grep -E '^ *[0-9]+ ([^ ]*/)?node .*(repin-lane|s4-args|may-phu|duong-nen)\.mjs'
   ```

   ```bash
   ssh -o BatchMode=yes m5 "ps -axo pid,command | grep -E '^ *[0-9]+ ([^ ]*/)?node .*(repin-lane|dung-cay|suite-neu-doi)\.mjs'"
   ```

   **Lối thoát của bước 2, 3 và 4**: chờ quá lâu, hay một bước không đạt mà chưa gỡ được, thì chưa máy nào bị nâng. Mở lại pha, bật lại tự gộp và chọn lúc khác; PR đã gộp
   cũng làm vậy rồi nâng sớm nhất có thể, vì ba bộ test đọc gói kit báo thiếu gói 3.12.0 tới lúc ấy. Đạt khi in `dang-chay · tự gộp true`:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --tu-merge co --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 chưa nâng, chọn lúc khác" && jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

3. **Xem rồi sao lưu** M5 trước, Mac mini sau. Lệnh `xem` chỉ đọc; ghi lại đầu ra để so sau khi nâng:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - xem' < ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0/_acceptance/nang-kit-3-12-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0/_acceptance/nang-kit-3-12-0/may/kit-may.py xem
   ```

   Cả hai máy đã có bản sao lưu từ 23/12; lệnh dưới không ghi đè, chỉ kiểm lại. Đạt khi dòng cuối của mỗi lệnh là `ĐẠT sao lưu: năm gói 3.10.0 trùng byte, ở …`:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - sao-luu' < ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0/_acceptance/nang-kit-3-12-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0/_acceptance/nang-kit-3-12-0/may/kit-may.py sao-luu
   ```

   Ra `DỪNG: bản sao lưu lệch bộ đệm: <gói>` thì không sao lưu đè được. Dùng lối thoát của bước 2, rồi báo dãy P1 tìm bên nào lệch thẻ v3.10.0.

   Rồi kiểm cả hai máy tải được hai thẻ v3.10.0 và v3.12.0, vì lùi cũng cần mạng. Đạt khi mỗi lệnh in đủ hai dòng; thiếu thì chưa gộp, chưa nâng, dùng lối thoát của bước 2:

   ```bash
   git -C ~/.claude/plugins/marketplaces/delivery-loop ls-remote --exit-code origin refs/tags/v3.10.0 refs/tags/v3.12.0
   ```

   ```bash
   ssh -o BatchMode=yes m5 'git -C ~/.claude/plugins/marketplaces/delivery-loop ls-remote --exit-code origin refs/tags/v3.10.0 refs/tags/v3.12.0'
   ```

4. **Gộp PR HT128** đúng commit vừa kiểm ở điều kiện 4, rồi kéo `main` về checkout chính. Giám sát đã báo Mạnh là Mạnh bấm gộp PR này: chờ Mạnh bấm trên
   GitHub thì bỏ qua lệnh đầu, hoặc chạy lệnh đầu khi Mạnh bảo giám sát gộp hộ:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/ht128-nang-kit-3-12-0 && gh pr merge chore/nang-kit-3-12-0 --merge --match-head-commit $(git rev-parse HEAD)
   ```

   ```bash
   git -C ~/dev/onehub-invest pull --ff-only origin main
   ```

   Đạt khi lệnh sau in `đã gộp và đã kéo về`. Không in thì xem lý do ở hai lệnh trên; PR chưa gộp được thì dùng lối thoát của bước 2:

   ```bash
   cd ~/dev/onehub-invest && git merge-base --is-ancestor $(gh pr view chore/nang-kit-3-12-0 --json mergeCommit -q .mergeCommit.oid) HEAD && ls _acceptance/nang-kit-3-12-0/may/kit-may.py > /dev/null && echo 'đã gộp và đã kéo về'
   ```

5. **Nâng M5 rồi Mac mini.** Trước đó chạy lại hai lệnh `ps` của bước 2; cả hai phải không in gì. Đạt khi dòng cuối của mỗi lệnh là
   `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.12.0`:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - nang' < ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py nang
   ```

   - `DỪNG: … chạy lại lệnh này để làm nốt`: chạy lại đúng lệnh ấy. Gồm cả `… còn ở bản 3.11.0 sau 5 lần`: chợ bị kéo đi liên tục.
   - `DỪNG: chưa đưa được chợ về 3.12.0`: xem mạng rồi chạy lại đúng lệnh ấy.
   - `DỪNG: … ra bản …, không phải 3.12.0`: lùi theo mục dưới, trên cả hai máy.
   - `DỪNG: chưa đúng bản 3.12.0: … chỗ`: các dòng ngay trên nêu tối đa 12 chỗ. Chạy lại đúng lệnh ấy một lần; vẫn dừng thì lùi cả hai máy.
   - `DỪNG: sổ cài bị phiên khác ghi liên tục …`: chạy lại đúng lệnh ấy.
   - `theo gốc kho: <gói> ở <thư mục>` và `đặt lại từ chợ: <gói>`: không phải lỗi, công cụ tự làm nốt chỗ lệnh cài bỏ sót.
   - `XEM LẠI: settings.json bị đổi ở <thư mục>`: xem bằng `git -C <thư mục> diff -- .claude/settings.json`, rồi hỏi dãy giữ thư mục ấy trước khi trả tệp về.
6. **Lõi của đợt, gọi từ gói 3.12.0** (gọi từ `loi/` thì vẫn là lõi cũ). Chỉ làm khi lệnh kiểm của bước 1 còn in `tam-dung · tự gộp false`:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.12.0/scripts/dieu-phoi.mjs dung
   ```

   Chờ nó tắt hẳn: đang giữa nhịp thì nó còn sống thêm vài giây, và `chay` lúc ấy không mở gì. Đạt khi in `đã dừng hẳn`:

   ```bash
   P=~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/phat-lich.pid; for i in $(seq 90); do kill -0 $(cat $P 2>/dev/null) 2>/dev/null || break; sleep 1; done; ! kill -0 $(cat $P 2>/dev/null) 2>/dev/null && echo 'đã dừng hẳn'
   ```

   Cất các mục chờ bấm gộp, vì còn một mục là bộ phát lịch cũng chết. Đạt khi in `không còn mục gộp`:

   ```bash
   mkdir -p ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat && find ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi -maxdepth 1 -name 'gop-*.json' -exec mv {} ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat/ \; 2>/dev/null; ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi 2>/dev/null | grep '^gop-' || echo 'không còn mục gộp'
   ```

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.12.0/scripts/dieu-phoi.mjs chay
   ```

   Đạt khi lệnh sau in hai mốc giờ cách nhau dưới 30 giây. In `no such process` hay không tìm thấy tệp `phat-lich.pid` là bộ phát lịch đã chết: xem lại
   trạng thái tự gộp và các mục vừa cất, rồi chạy lại `chay`:

   ```bash
   sleep 15; kill -0 $(cat ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/phat-lich.pid) && jq -r .nhip_cuoi ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/trang-thai.json && date -u +%FT%TZ
   ```

   Và đạt khi lệnh sau in `3.12.0`:

   ```bash
   jq -r .phien_ban ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

   Trả các mục đã cất về chỗ cũ. Đạt khi không in gì. In tên tệp nào là lõi mới đã ghi mục cùng tên: bản trong `cho-nguoi/` mới hơn, xoá bản cất ấy:

   ```bash
   mkdir -p ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi && find ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat -maxdepth 1 -name 'gop-*.json' -exec mv -n {} ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi/ \;; ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat
   ```

7. **Mở lại phiên các dãy**, vì phiên đang mở giữ skill và hook bản cũ. Đây là thao tác tay, không có lệnh, của giám sát trong app: đóng phiên cũ, mở phiên mới ở đúng worktree của
   dãy. Đạt khi phiên mới gọi `/feature-loop:feature-loop` và dòng «Base directory for this skill» có `/3.12.0/`.
   Script viết tay cũng phải hết số cũ. Lệnh sau liệt các tệp còn ghi bản cũ: bốn script của giám sát ở `gs/` phải sửa ngay (`nhip.sh`, `bc-s4.sh`,
   `gs-doi-chung.sh`, `chep-m5-ngay.sh`), tệp dưới `cham/` thì dãy giữ nó sửa số trước khi dùng lại. Đạt khi không còn tệp nào ở `gs/`:

   ```bash
   grep -ls '/3\.1[01]\.0/' ~/.local/share/onehub/gs/*.sh ~/.local/share/onehub/cham/*/*.sh
   ```

   Sửa tay số bản trong `LUAT.md` của đợt, vì lệnh `chay` không đè tệp ấy. Đạt khi lệnh in `LUAT.md sạch`:

   ```bash
   grep -nE '3\.1[01]\.0' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/LUAT.md || echo 'LUAT.md sạch'
   ```

8. **Thử một dãy, một lượt trên M5**, trước khi cấp lại cho mọi dãy. Pha `dang-chay` tự cấp mọi đơn nằm trong `xin/`, nên làm đúng thứ tự.
   **M5 chưa khởi động lại hay DB của nó chưa lên** (lệnh dưới in ngày trước `2027-01-01`, hoặc không in dòng `one-invest-db Up …`) thì thử trên Mac mini: làm đúng bảy bước, đổi theo các dòng mở bằng «Trên Mac mini»:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; date -r $(sysctl -n kern.boottime | sed "s/.*sec = \([0-9]*\),.*/\1/") +%F; docker ps --format "{{.Names}} {{.Status}}" | grep "^one-invest-db "'
   ```

   1. Dặn các dãy khác rút đơn: mỗi dãy chạy `node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs rut s4` ở worktree của mình (thay `s4` bằng
      loại đơn đang xếp). Đạt khi lệnh sau không in gì:

      ```bash
      ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/xin
      ```

   2. Dãy thử, ở worktree của mình, lưu kết quả lưới trước lượt. Đạt khi tệp có dòng:

      ```bash
      bash scripts/pre-merge-check.sh . --base origin/main > ~/.oneinvest/ht128-luoi-truoc.txt 2>&1; wc -l ~/.oneinvest/ht128-luoi-truoc.txt
      ```

   3. Dãy thử chọn một hồ sơ đã ký đang cần ghim lại, ưu tiên hồ sơ có lượt ngắn, rồi thay `ten-ho-so` và số phút ở dòng dưới. Lệnh ghi tên
      hồ sơ ra tệp cho các bước sau, và xếp đơn; chạy ở worktree của dãy thử. Đạt khi lệnh in đường tệp đơn trong `xin/`:

      ```bash
      echo ten-ho-so > ~/.oneinvest/ht128-slug.txt; node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs xin s4 --uoc-phut 100 --slug "$(cat ~/.oneinvest/ht128-slug.txt)"
      ```

      Trên Mac mini: chạy thêm lệnh sau ngay khi đơn vừa xếp, để lõi không cấp khe M5 (thay `ten-day` bằng tên dãy thử). Đạt khi in `dat khong_phu`:

      ```bash
      node ~/.local/share/onehub/gs/dat-khong-phu.mjs ten-day 1
      ```

   4. Mở pha, chờ lõi cấp khe cho dãy thử (nhịp 5 giây), rồi đóng lại ngay. Lượt đã cấp vẫn chạy tiếp. Đạt khi `ls` in một khe `phu…`
      và lệnh cuối in `tam-dung · tự gộp false`. Lệnh in `khoa/s4` tức là lõi cấp máy chính: dãy thử chạy `node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs nha s4 --ma 1`, xếp lại đơn ở bước 3 rồi làm lại bước này.
      Trên Mac mini: đạt khi `ls` in `khoa/s4/chu.json`, không nhả:

      ```bash
      cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 thử một dãy"
      ```

      ```bash
      ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa/*/chu.json
      ```

      ```bash
      cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha tam-dung --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 chờ lượt thử" && jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
      ```

   5. Dãy thử chạy lượt ghim trên M5, ở worktree của mình, giữ nhật ký ở một tệp. Lệnh đếm số dòng sổ sự kiện trước lượt để
      bước 6 chỉ xem phần mới. Đạt khi dòng cuối in `mã 0`:

      ```bash
      wc -l < ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/su-kien.jsonl > ~/.oneinvest/ht128-dong.txt; P=~/.claude/plugins/cache/delivery-loop; node $P/dispatch/3.12.0/scripts/giu-nhip.mjs -- node $P/dispatch/3.12.0/scripts/may-phu.mjs -- node $P/dispatch/3.12.0/scripts/ve-sinh-ghim.mjs -- node $P/feature-loop/3.12.0/scripts/repin-lane.mjs --root . --slug "$(cat ~/.oneinvest/ht128-slug.txt)" --write > ~/.oneinvest/ht128-luot-thu.log 2>&1; echo "mã $?" | tee -a ~/.oneinvest/ht128-luot-thu.log
      ```

   6. Xem lượt có chạy ở M5 bằng gói 3.12.0 không. Đạt khi lệnh đầu in sự kiện `may-phu-xong` có `"ma":0`, lệnh hai in `3.12.0`, và lệnh ba,
      gõ ở worktree của dãy thử, in `không VIOLATION mới`. Lệnh đầu không in gì tức là lượt đã quay về Mac mini, chưa chứng được M5: xem nhật ký lượt, chưa mở pha.
      Trên Mac mini: bỏ lệnh đầu, vì bước 5 đã in `mã 0`; lệnh hai bỏ phần `ssh … m5`, gõ thẳng `ls … | tail -1`; lệnh ba giữ nguyên:

      ```bash
      tail -n +$(($(cat ~/.oneinvest/ht128-dong.txt) + 1)) ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/su-kien.jsonl | grep '"may-phu-xong"' | grep "\"slug\":\"$(cat ~/.oneinvest/ht128-slug.txt)\"" | tail -1
      ```

      ```bash
      ssh -o BatchMode=yes m5 'ls ~/.claude/plugins/cache/delivery-loop/feature-loop | sort -V | tail -1'
      ```

      ```bash
      bash scripts/pre-merge-check.sh . --base origin/main > ~/.oneinvest/ht128-luoi-sau.txt 2>&1; test -s ~/.oneinvest/ht128-luoi-sau.txt && grep -qE '^(OK|NOTE|VIOLATION) ' ~/.oneinvest/ht128-luoi-sau.txt && { grep '^VIOLATION' ~/.oneinvest/ht128-luoi-sau.txt | grep -vxFf ~/.oneinvest/ht128-luoi-truoc.txt || echo 'không VIOLATION mới'; } || echo 'LƯỚI KHÔNG CHẠY'
      ```

   7. Đạt cả thì mở pha và **bật lại tự gộp** cho mọi dãy, rồi dặn các dãy đã rút đơn xếp lại đơn của mình. Trên Mac mini: M5 đã nâng nhưng chưa được thử, nên giám sát
      đặt cờ `khong_phu` như bước 3 cho mọi đơn, tới khi M5 khởi động lại và một lượt ở đó qua bước 3 đến 6. Đạt khi lệnh in `dang-chay · tự gộp true`:

      ```bash
      cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --tu-merge co --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 đã nâng xong 3.12.0" && jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
      ```

Dặn các dãy: commit mọi tệp trước khi chấm (xem Known limits của hồ sơ). Không bật thêm khoá nào mà
`so-khoa.cjs --nang` nhắc.

## Lùi về 3.10.0

Lùi khi bước 5 hay 6 hỏng mà chạy lại không gỡ được, khi một máy nhận bản khác 3.12.0, hoặc khi lượt thử ở bước 8 đỏ vì kit. Máy nào chưa có
`~/.claude/sao-luu-ht79` thì cũng chưa bị nâng: `lui` dừng ở `không có bản sao lưu`, bỏ qua máy ấy. Bước 3 dừng vì `bản sao lưu lệch bộ đệm` thì thư mục ấy đã có,
và `lui` vẫn chạy.

Có hai phần. Phần A cho đợt chạy lại bằng 3.10.0 trong vài phút. Phần B làm sau, để bản mới không về lại nữa. Lý do phải có phần B: phiên mở ở đâu thì chợ của cả
máy theo ghim của nơi ấy, mà `main` lúc đó ghim v3.12.0, nhiều worktree ghim v3.11.0, và kho chưa ghim bản thì theo đầu nhánh của kho kit.

### Phần A — chạy lại ngay bằng 3.10.0 (giám sát làm cả bốn bước)

1. **Tắt tự gộp, ngừng cấp lượt, chờ khe trống.** Bắt buộc, kể cả khi vừa nâng xong: bộ phát lịch 3.10.0 cũng chết ở nhịp đầu như 3.12.0. Pha đang `tam-dung` và tự
   gộp đã `false` từ khoảng ngừng thì bỏ qua hai lệnh đầu:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --tu-merge khong --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 tắt tự gộp để lùi"
   ```

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha tam-dung --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 lùi về 3.10.0"
   ```

   Đạt khi lệnh sau in `tam-dung · tự gộp false`, và ba lệnh xem khe ở bước 2 của khoảng ngừng không in gì:

   ```bash
   jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

2. **Lùi từng máy.** Lệnh làm bốn việc, theo thứ tự:
   - Đưa chợ về thẻ v3.10.0 (cần mạng). Chợ còn ở bản mới thì phiên đang mở tự chép bản ấy về lại bộ đệm ngay sau khi lùi. `DỪNG: chưa đưa được chợ về …` nghĩa
     là chưa đổi gì: xem mạng rồi chạy lại đúng lệnh ấy. Chợ dùng chung cho mọi kho trên máy.
   - Dựng lại 3.10.0 từ bản sao lưu nếu thư mục ấy mất hay lệch.
   - Đưa mọi bản ghi cao hơn 3.10.0 trong sổ cài về như lúc sao lưu; bản ghi nào lúc ấy đã cao hơn 3.10.0, chưa có, hay trỏ thư mục đã mất thì về 3.10.0.
   - Dời mọi bản cao hơn 3.10.0 khỏi bộ đệm sang `~/.claude/sao-luu-ht79` (không xoá), gồm cả 3.11.0 nằm sẵn trên Mac mini.

   Phiên khác ghi sổ cài đúng lúc ấy thì lệnh đọc lại rồi làm lại, không đè. `DỪNG: sổ cài bị phiên khác ghi liên tục …`, hay `DỪNG: chưa đúng bản 3.10.0 …` ngay
   sau khi lùi: chạy lại đúng lệnh ấy. Bản 3.10.0 trong bộ đệm và bản sao lưu cùng hỏng thì lệnh dừng, chưa đổi chợ, sổ và bộ đệm.

   M5 rồi Mac mini. Đạt khi dòng cuối của mỗi lệnh là `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.10.0`. Lệnh in tên kho khác bị đưa về 3.10.0 ở các dòng
   `kéo theo`; phiên đang mở ở kho ấy phải mở lại:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - lui' < ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py lui
   ```

   Phiên đang mở nạp lại gói trong vài giây sau lệnh ấy. Chờ 10 giây rồi **kiểm cả hai máy**, dòng cuối của mỗi lệnh vẫn phải như trên:

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py kiem 3.10.0
   ```

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - kiem 3.10.0' < ~/dev/onehub-invest/_acceptance/nang-kit-3-12-0/may/kit-may.py
   ```

   Ra `bộ dò chọn <gói> 3.11.0` hay `3.12.0` nghĩa là một phiên vừa mở ở nơi chưa ghim v3.10.0 và đưa bản ấy về: chạy lại `lui` ở máy ấy. `lui` dời thư mục gói, nên
   chỉ chạy khi pha là `tam-dung` và khe trống; đã mở pha rồi thì làm lại từ bước 1.
3. **Lõi của đợt về 3.10.0.** Chỉ làm khi lệnh kiểm của bước 1 còn in `tam-dung · tự gộp false`:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.10.0/scripts/dieu-phoi.mjs dung
   ```

   Chờ nó tắt hẳn: đang giữa nhịp thì nó còn sống thêm vài giây, và `chay` lúc ấy không mở gì. Đạt khi in `đã dừng hẳn`:

   ```bash
   P=~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/phat-lich.pid; for i in $(seq 90); do kill -0 $(cat $P 2>/dev/null) 2>/dev/null || break; sleep 1; done; ! kill -0 $(cat $P 2>/dev/null) 2>/dev/null && echo 'đã dừng hẳn'
   ```

   Cất các mục chờ bấm gộp, vì còn một mục là bộ phát lịch cũng chết. Đạt khi in `không còn mục gộp`:

   ```bash
   mkdir -p ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat && find ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi -maxdepth 1 -name 'gop-*.json' -exec mv {} ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat/ \; 2>/dev/null; ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi 2>/dev/null | grep '^gop-' || echo 'không còn mục gộp'
   ```

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.10.0/scripts/dieu-phoi.mjs chay
   ```

   Đạt khi lệnh sau in hai mốc giờ cách nhau dưới 30 giây. In `no such process` hay không tìm thấy tệp `phat-lich.pid` là bộ phát lịch đã chết: xem lại
   trạng thái tự gộp và các mục vừa cất, rồi chạy lại `chay`:

   ```bash
   sleep 15; kill -0 $(cat ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/phat-lich.pid) && jq -r .nhip_cuoi ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/trang-thai.json && date -u +%FT%TZ
   ```

   Và đạt khi lệnh sau in `3.10.0`:

   ```bash
   jq -r .phien_ban ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

   Trả các mục đã cất về chỗ cũ. Đạt khi không in gì. In tên tệp nào là lõi mới đã ghi mục cùng tên: bản trong `cho-nguoi/` mới hơn, xoá bản cất ấy:

   ```bash
   mkdir -p ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi && find ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat -maxdepth 1 -name 'gop-*.json' -exec mv -n {} ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi/ \;; ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/cho-nguoi-cat
   ```

4. **Mở lại phiên các dãy**, thao tác tay như bước 7 của khoảng ngừng, rồi làm theo thứ tự:
   - Mở lại đủ các phiên. Phần lớn worktree còn ghim v3.11.0, nên việc mở phiên có thể đưa 3.11.0 về.
   - Chạy lại hai lệnh kiểm của bước 2. Máy nào đỏ thì chạy lại `lui` ở máy ấy; pha vẫn đang `tam-dung`.
   - Bảo từng phiên vừa mở gọi `/feature-loop:feature-loop`. Đạt khi dòng «Base directory for this skill» có `/3.10.0/`. Phiên nào ra số khác thì mở lại phiên ấy rồi
     kiểm lại.
   - Nhắn mọi dãy ba điều, giữ tới khi xong phần B: lệnh kit gọi bằng đường `/3.10.0/` viết đủ; `s4-args.mjs` và `repin-lane.mjs` kèm thêm
     `--ag-root ~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`, vì thiếu cờ ấy thì chúng tự tìm bản cao nhất; không mở thêm phiên mới.

   Script viết tay và `LUAT.md` của đợt đã sửa sang 3.12.0 thì đổi số về 3.10.0. Đạt khi lệnh sau không in tệp nào:

   ```bash
   grep -lsE '3\.12\.0' ~/.local/share/onehub/gs/*.sh ~/.local/share/onehub/cham/*/*.sh ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/LUAT.md
   ```

   Rồi mở pha và bật lại tự gộp. Đạt khi lệnh in `dang-chay · tự gộp true`:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --tu-merge co --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT128 đã lùi về 3.10.0" && jq -r '"\(.pha) · tự gộp \(.auto_merge)"' ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

### Phần B — lùi hẳn (đúng thứ tự này)

1. **Đổi ghim của kho về v3.10.0.** Dãy P1 mở một hàng riêng có hồ sơ; PR chỉ đổi `ref` của chợ `delivery-loop` trong `.claude/settings.json`. Mạnh ký,
   giám sát gộp rồi kéo `main` về checkout chính như bước 4 của khoảng ngừng. Giữ nguyên lớp CI (cùng byte ở 3.11.0 và 3.12.0, cùng phán quyết với 3.10.0),
   hồ sơ HT128 và tệp này. Đạt khi lệnh in `v3.10.0`:

   ```bash
   jq -r '.extraKnownMarketplaces["delivery-loop"].source.ref' ~/dev/onehub-invest/.claude/settings.json
   ```

2. **Mọi nơi trên hai máy ghim v3.10.0.** Ba việc, ba người làm:
   - Worktree của kho này: dãy nào giữ thì dãy ấy lấy `main` bằng merge, lúc không có lượt chấm hay ghim đang chạy ở đó. Không còn phiên giữ thì giám sát quyết.
   - Kho khác bật kit mà không ghim bản (23/12: `delivery-loop` và `zalo-lookup` trên Mac mini, `onehub-inventory` trên M5): giám sát hỏi Mạnh, vì ngoài kho
     này. Mạnh đồng ý thì ghim tạm v3.10.0; không thì nhận giới hạn: mỗi lần mở phiên ở đó là phải làm lại bước 3 và 4.
   - Giám sát đếm trên cả hai máy. Đạt khi không lệnh nào in tệp của kho này; tệp của kho khác còn lại đúng những kho Mạnh đã nhận giới hạn. Bốn thư mục
     `worktrees*.noindex` trên M5 là cây của máy phụ, không mở phiên ở đó, nên lệnh đã bỏ ra:

   ```bash
   find ~/dev -maxdepth 6 -name node_modules -prune -o -path '*/.claude/settings.json' -exec jq -r 'select(.extraKnownMarketplaces["delivery-loop"] and .extraKnownMarketplaces["delivery-loop"].source.ref != "v3.10.0") | input_filename' {} +
   ```

   ```bash
   ssh -o BatchMode=yes m5 'find ~/dev -maxdepth 6 \( -name node_modules -o -name "worktrees*.noindex" \) -prune -o -path "*/.claude/settings.json" -exec jq -r "select(.extraKnownMarketplaces[\"delivery-loop\"] and .extraKnownMarketplaces[\"delivery-loop\"].source.ref != \"v3.10.0\") | input_filename" {} +'
   ```

3. **Dọn các thư mục 3.11.0 và 3.12.0.** Giám sát làm lại bước 1 phần A (pha `tam-dung`, khe trống trên cả hai máy), rồi chạy lại hai lệnh `lui` của bước 2 phần A, M5
   rồi Mac mini, cùng câu «đạt khi».
4. **Kiểm.** Giám sát mở một phiên mới ở một worktree vừa lấy `main` trên mỗi máy có phiên, chờ 10 giây, rồi chạy lại hai lệnh kiểm của bước 2 phần A. Đạt khi
   dòng cuối của cả hai là `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.10.0`. Khi ấy bỏ ba điều đã nhắn ở bước 4 phần A và mở lại pha bằng lệnh
   cuối của bước ấy.

Từ lúc lùi, `scripts/don-hex-tho.test.mjs`, `scripts/design-floor/*.test.mjs` và `check-lo-trinh.sh` không thấy gói 3.12.0; ai chấm các hồ sơ đó thì đặt
`ACCEPTANCE_GATE_KIT` và `AG` trỏ `~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`. Không đặt thì một ca của `don-hex-tho` tự bỏ mà không báo đỏ.

Bản sao lưu giữ tới khi đợt đóng.

## Ước thời gian

- Khoảng ngừng 23/12, gồm cả nâng hỏng và lùi, mất 35 phút. Nâng lên 3.12.0 chưa chạy trên máy thật nên chưa có số.
- Chờ khe trống (đo tới 22/12): lượt M5 dài hơn 5 phút có trung vị 13 phút, 90% dưới 97 phút, dài nhất 203 phút.
- Bước 3 đến 7: ước 15 phút, cộng khoảng 1 phút chờ nhịp của bộ phát lịch.
- Bước 8: khoảng 15 phút nếu chọn lượt ngắn; 100–150 phút nếu là làn trọn.
- Lùi: lệnh `lui` dưới một phút mỗi máy ở lượt diễn.
