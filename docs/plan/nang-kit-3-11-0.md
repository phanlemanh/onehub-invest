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
- **Diễn thử công cụ nâng, lùi với `claude` thật** trong thư mục cấu hình tạm (22/12, 20:40, bản công cụ trước các bản vá 23/12): nâng khi chưa
  sao lưu bị chặn; sao lưu, nâng bản ghi cấp user, project và local, nâng lại khi gói 3.11.0 thiếu tệp, lùi, lùi lần hai đều đạt; 15 lệnh nâng
  mất 10 giây; sổ cài thật của máy không đổi. Ca chợ đã lên bản cao hơn chỉ diễn được với lệnh `claude` giả (E6), vì kho kit chưa có bản nào
  trên 3.11.0. Bản hiện tại chưa diễn trọn với `claude` thật: 23/12 chỉ diễn lại nâng, lùi, nâng lại, lùi lại sau hai lỗi đầu (gạch dưới); các phần
  thêm sau đó (đưa chợ về đúng thẻ, dọn thư mục chép dở) mới đo bằng `claude` giả ở E6.

- **Lượt nâng thật 23/12, 14:10:** M5 đạt. Mac mini dừng ở worktree đầu tiên rồi lùi. Hai lỗi của công cụ, lượt diễn 22/12 không bắt được vì sổ cài
  tạm không có bản ghi ở gốc kho và không có phiên app nào mở:
  - Nâng: `claude plugin update --scope project` chạy trong worktree lại nâng bản ghi của gốc kho, bản ghi của worktree đứng yên.
  - Lùi: chợ còn ở 3.11.0. Sổ cài đổi thì app bắt mọi phiên đang mở nạp lại gói, và phiên lấy bản của chợ, nên 3.11.0 có lại sau hai giây.

  Đã sửa cả hai. Dựng lại bằng đúng bản Claude của app, tám phiên mở và nhận lệnh nạp lại: nâng, lùi, nâng lại, lùi lại đều đạt. Không cần
  đóng app. Máy thật có 19 phiên, chưa thử đúng số ấy.
- **Lỗi thứ ba, lượt chấm lại 23/12 thấy trước khi nâng:** phiên mở ở worktree nào thì chợ của cả máy theo thẻ mà worktree ấy ghim. Chiều 23/12 Mac
  mini có 39 worktree ghim v3.10.0 và 14 ghim v3.11.0, nên chợ đổi qua lại. Lùi xong mà mở phiên ở worktree ghim v3.11.0 thì 3.11.0 về lại; nâng mà
  chợ bị kéo về giữa chừng thì thư mục 3.11.0 có thể chứa mã 3.10.0. Phần nâng đã sửa trong công cụ. Phần lùi thì công cụ không tự giữ được: còn
  worktree ghim v3.11.0 là 3.11.0 còn về lại được. Vì vậy lùi hẳn là một chuỗi bước, bắt đầu từ việc đổi ghim của kho (phần B của mục lùi). Lệnh
  `kiem 3.10.0` đỏ khi 3.11.0 về lại, và chạy lại `lui` là sạch.

## Điều phải biết trước

- **Có mặt trong bộ đệm là được dùng.** `resolve-plugin.mjs` lấy số bản cao nhất nằm trong `~/.claude/plugins/cache`, không xét bản nào
  đang cài hay kho ghim bản nào. Vì vậy KHÔNG cài 3.11.0 lên M5 khi còn lượt chấm ở đó, và lùi phải đưa 3.11.0 ra khỏi bộ đệm.
- **Mac mini đang lẫn hai bản từ 16:58 ngày 22/12** (3.11.0 cài ở cấp user, ngoài hàng này): lệnh 3.10.0 không kèm `--ag-root` ghép với
  acceptance-gate 3.11.0. Đã so giá trị mọi khoá trên cấu hình của kho và của mọi worktree đang mở: cách ghép ấy không lệch khoá nào.
- **Phiên đang mở cũng có thể nạp gói 3.11.0** (đã thấy ở phiên của BT3 và của HT11 chiều 22/12; worktree HT11 có ghi 3.10.0). Lượt chấm gọi bằng đường
  gói 3.11.0 thì M5 báo thiếu bản: khe ấy bị coi là hỏng 15 phút và lượt quay về Mac mini. Tới khoảng ngừng, lệnh chấm phải ghi đường 3.10.0.
- `ref` trong `.claude/settings.json` không giữ được bản trên máy, nhưng kéo được chợ: phiên mở ở kho nào thì chợ theo thẻ kho ấy ghim. Chợ ở bản
  nào không quyết bản đang chạy; bộ đệm và sổ cài mới quyết.
- Nhánh đang mở không cần lấy `main` riêng cho bản nâng. CI chấm trên bản gộp thử với `main`.

Mọi lệnh dưới đây gõ trên Mac mini, chép nguyên dòng. Công cụ là `_acceptance/nang-kit-3-11-0/may/kit-may.py`; lệnh cho M5 đưa công cụ ấy qua `ssh`. Lệnh nào của công cụ
cũng chạy lại được khi đứt giữa chừng; dòng cuối là `ĐẠT …` khi xong, `DỪNG: …` khi chưa. PR HT79 là số 836, PR HT72 là số 837.
Trước khi PR HT79 gộp, checkout chính chưa có công cụ, nên bước 3 gọi bản ở worktree của P1:
`~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong`.

## Trước khoảng ngừng — đủ cả sáu mới ngừng cấp lượt

1. **HT72 đã vào `main`.** Đạt khi in `MERGED`:

   ```bash
   cd ~/dev/onehub-invest && gh pr view 837 --json state -q .state
   ```

2. **Đợt còn từ ba hàng trở lên.** Lệnh in các hàng chưa ký trên `main`; đạt khi in từ ba dòng. Còn một hai dòng thì thôi, nâng sau khi
   đóng đợt:

   ```bash
   cd ~/dev/onehub-invest && git fetch -q origin && for s in $(jq -r '.hang[].slug' .acceptance-runs/dieu-phoi-msd-nam-vong/hang-viec.json); do git show origin/main:_acceptance/$s/contract.md 2>/dev/null | grep -qE '^status: (signed-off|machine-cleared)' || echo $s; done
   ```

3. **Nhánh HT79 đã lấy `main` có HT72, ghim lại và Mạnh đã ký.** P1 làm, trên Mac mini, vì E5 và E6 cần cả hai bản gói. Đạt khi lệnh in một
   dòng `OK [nang-kit-3-11-0]: PASS, signed off by …` và không dòng `VIOLATION` nào:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong && git fetch -q origin && git merge-base --is-ancestor $(gh pr view 837 --json mergeCommit -q .mergeCommit.oid) HEAD && bash scripts/pre-merge-check.sh . --base origin/main --slug nang-kit-3-11-0 | grep -E '^(OK|VIOLATION) '
   ```

   **Lượt nâng lại sau 23/12:** bản vá là PR 848, ở worktree khác. Dùng lệnh này, cùng câu «đạt khi»:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit && git fetch -q origin && bash scripts/pre-merge-check.sh . --base origin/main --slug nang-kit-3-11-0 | grep -E '^(OK|VIOLATION) '
   ```

4. **CI của PR HT79 xanh trọn, trên đúng đầu nhánh của P1.** Đạt khi lệnh in `CI xanh`:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong && test $(gh pr view 836 --json headRefOid -q .headRefOid) = $(git rev-parse HEAD) && gh pr checks 836 > /dev/null && echo 'CI xanh'
   ```

   **Lượt nâng lại sau 23/12**, cùng câu «đạt khi»:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit && test $(gh pr view 848 --json headRefOid -q .headRefOid) = $(git rev-parse HEAD) && gh pr checks 848 > /dev/null && echo 'CI xanh'
   ```

5. **Không hồ sơ nào của nhánh đang mở thành bằng chứng cũ.** Đạt khi lệnh in ít nhất một dòng, và mọi dòng đều kết bằng `không cũ`:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong && node _acceptance/nang-kit-3-11-0/rang/do-ho-so-cu.cjs HEAD $(gh pr list --limit 200 --state open --json headRefName -q '.[].headRefName' | grep -v '^chore/nang-kit' | sed 's#^#origin/#') | grep 'có ghim'
   ```

   **Lượt nâng lại sau 23/12**, cùng câu «đạt khi»:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit && node _acceptance/nang-kit-3-11-0/rang/do-ho-so-cu.cjs HEAD $(gh pr list --limit 200 --state open --json headRefName -q '.[].headRefName' | grep -v '^fix/va-cong-cu-nang-kit$' | sed 's#^#origin/#') | grep 'có ghim'
   ```

6. **Chợ của kho kit vẫn phát hành 3.11.0.** Lệnh cài lấy đầu nhánh chính của kho kit, không lấy theo thẻ. Đạt khi in `"version": "3.11.0"`. Ra
   số khác thì không ngừng cấp lượt: báo Mạnh, vì bản ấy chưa ai soát cho kho này:

   ```bash
   gh api repos/phanlemanh/delivery-loop/contents/plugins/dispatch/.claude-plugin/plugin.json -q .content | base64 -d | grep '"version"'
   ```

## Trong khoảng ngừng

1. **Ngừng cấp lượt**, để lượt đang chạy chạy hết. Mã sau `--phien` phải là phiên đang giữ vai giám sát; đổi giám sát thì thay mã:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha tam-dung --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 nâng kit 3.11.0"
   ```

   Đạt khi lệnh sau in `tam-dung`. Ở pha này lõi không cấp đơn nào trong `xin/`:

   ```bash
   jq -r .pha ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

2. **Xác nhận khe trống trên cả hai máy.** Đạt khi cả ba lệnh không in gì. Chờ quá 100 phút mà chưa trống thì mở lại pha bằng lệnh thứ
   tư và chọn lúc khác:

   ```bash
   ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa/{s4,phu,phu-2,phu-3,phu-4}/chu.json 2>/dev/null
   ```

   ```bash
   ps -axo pid,command | grep -E '^ *[0-9]+ ([^ ]*/)?node .*(repin-lane|s4-args|may-phu|duong-nen)\.mjs'
   ```

   ```bash
   ssh -o BatchMode=yes m5 "ps -axo pid,command | grep -E '^ *[0-9]+ ([^ ]*/)?node .*(repin-lane|dung-cay|suite-neu-doi)\.mjs'"
   ```

   Chỉ khi chờ quá 100 phút, mở lại pha, đạt khi in `dang-chay`:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 chưa nâng, chọn lúc khác" && jq -r .pha ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

3. **Sao lưu** M5 rồi Mac mini. Đạt khi dòng cuối của mỗi lệnh là `ĐẠT sao lưu: năm gói 3.10.0 trùng byte, ở …`:

   **Lượt nâng lại sau 23/12:** dùng hai lệnh này, cùng câu «đạt khi». Cả hai máy đã có bản sao lưu từ lượt trước; lệnh không ghi đè, chỉ kiểm lại.

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - sao-luu' < ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit/_acceptance/nang-kit-3-11-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit/_acceptance/nang-kit-3-11-0/may/kit-may.py sao-luu
   ```

   Lượt đầu:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - sao-luu' < ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong/_acceptance/nang-kit-3-11-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong/_acceptance/nang-kit-3-11-0/may/kit-may.py sao-luu
   ```

4. **Gộp PR HT79** đúng commit vừa kiểm ở điều kiện 4, rồi kéo `main` về checkout chính:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/db-tu-len-sau-khoi-dong && gh pr merge 836 --merge --match-head-commit $(git rev-parse HEAD)
   ```

   ```bash
   git -C ~/dev/onehub-invest pull --ff-only origin main
   ```

   **Lượt nâng lại sau 23/12:** PR 836 đã gộp. Thay lệnh gộp ở trên bằng lệnh gộp PR 848 dưới đây rồi kéo `main`; PR 848 đã gộp thì chỉ kéo `main`:

   ```bash
   cd ~/dev/onehub-invest/.claude/worktrees/va-cong-cu-nang-kit && gh pr merge 848 --merge --match-head-commit $(git rev-parse HEAD)
   ```

   Đạt khi lệnh sau in `công cụ đã có bản vá`; không in thì
   PR vá chưa vào checkout chính, chưa nâng:

   ```bash
   grep -q 'def theo_goc' ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py && grep -q 'def cho_ve(ban)' ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py && echo 'công cụ đã có bản vá'
   ```

   Và đạt khi lệnh sau in `đã gộp và đã kéo về`:

   ```bash
   cd ~/dev/onehub-invest && git merge-base --is-ancestor $(gh pr view 848 --json mergeCommit -q .mergeCommit.oid) HEAD && echo 'đã gộp và đã kéo về'
   ```

   Lượt đầu (PR 836), đạt khi lệnh sau in `đã gộp và đã kéo về`:

   ```bash
   cd ~/dev/onehub-invest && git merge-base --is-ancestor $(gh pr view 836 --json mergeCommit -q .mergeCommit.oid) HEAD && ls _acceptance/nang-kit-3-11-0/may/kit-may.py > /dev/null && echo 'đã gộp và đã kéo về'
   ```

5. **Nâng M5 rồi Mac mini.** Trước đó chạy lại hai lệnh `ps` của bước 2; cả hai phải không in gì. Rồi kiểm cả hai máy tải được thẻ v3.10.0, vì
   lùi cần thẻ ấy. Đạt khi mỗi lệnh in một dòng có `refs/tags/v3.10.0`; không in thì chưa nâng:

   ```bash
   git -C ~/.claude/plugins/marketplaces/delivery-loop ls-remote --exit-code origin refs/tags/v3.10.0
   ```

   ```bash
   ssh -o BatchMode=yes m5 'git -C ~/.claude/plugins/marketplaces/delivery-loop ls-remote --exit-code origin refs/tags/v3.10.0'
   ```

   Đạt khi dòng cuối của mỗi lệnh là `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.11.0`:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - nang' < ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py
   ```

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py nang
   ```

   - `DỪNG: … chạy lại lệnh này để làm nốt`: chạy lại đúng lệnh ấy. Gồm cả `… còn ở bản 3.10.0: phiên khác vừa đổi chợ hay sổ cài`.
   - `DỪNG: chưa đưa được chợ về 3.11.0`: xem mạng rồi chạy lại đúng lệnh ấy.
   - `DỪNG: chợ đang ở …, không phải 3.11.0 — lượt này chưa cài gói nào`: kho kit đã phát hành bản khác. Lượt trước đứt giữa chừng thì máy có thể đã
     nâng dở, xem bằng `kit-may.py xem`. Máy nào đã có 3.11.0 thì lùi theo mục dưới, rồi mở lại pha.
   - `DỪNG: … ra bản …, không phải 3.11.0`: lùi theo mục dưới, trên cả hai máy.
   - `DỪNG: cập nhật chợ hỏng`: chưa cài gì; xem mạng rồi chạy lại đúng lệnh ấy.
   - `DỪNG: chưa đúng bản 3.11.0: … chỗ`: các dòng ngay trên nêu tối đa 12 chỗ. Chạy lại đúng lệnh ấy một lần; vẫn dừng thì lùi cả hai máy.
   - `theo gốc kho: <gói> ở <thư mục>`: không phải lỗi. Lệnh cài đã nâng bản ghi của gốc kho thay cho worktree ấy, nên công cụ chép bản của gốc sang.
   - `DỪNG: sổ cài bị phiên khác ghi liên tục …`: chạy lại đúng lệnh ấy.
   - `đặt lại từ chợ: <gói>`: không phải lỗi, gói ấy trong bộ đệm thiếu hay lệch tệp nên công cụ chép lại.
   - `XEM LẠI: settings.json bị đổi ở <thư mục>`: xem bằng `git -C <thư mục> diff -- .claude/settings.json`, rồi hỏi dãy giữ thư mục ấy trước khi
     trả tệp về.
6. **Lõi của đợt, gọi từ gói 3.11.0** (gọi từ `loi/` thì vẫn là lõi cũ). `chay` hỏng thì chỉ chạy lại `chay`:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs dung
   ```

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.11.0/scripts/dieu-phoi.mjs chay
   ```

   Đạt khi lệnh sau in `3.11.0`:

   ```bash
   jq -r .phien_ban ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

7. **Mở lại phiên các dãy**, vì phiên đang mở giữ skill bản cũ. Đây là thao tác tay của giám sát trong app: đóng phiên cũ, mở phiên mới ở đúng
   worktree của dãy. Đạt khi phiên mới gọi `/feature-loop:feature-loop` và dòng «Base directory for this skill» có `/3.11.0/`.
   Script khởi làn viết tay cũng phải hết số cũ. Đạt khi lệnh sau không in tệp nào; còn tệp thì dãy giữ nó sửa số trước khi dùng lại:

   ```bash
   grep -ls 'delivery-loop.*3\.10\.0\|/3\.10\.0/' ~/.local/share/onehub/cham/*/*.sh
   ```

8. **Thử một dãy, một lượt trên M5**, trước khi cấp lại cho mọi dãy. Pha `dang-chay` tự cấp mọi đơn nằm trong `xin/`, nên làm đúng thứ tự:
   1. Dặn các dãy khác rút đơn: mỗi dãy chạy `node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs rut s4` ở worktree của mình (thay `s4` bằng
      loại đơn đang xếp). Đạt khi lệnh sau không in gì:

      ```bash
      ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/xin
      ```

   2. Dãy thử, ở worktree của mình, lưu kết quả lưới trước lượt. Đạt khi tệp có dòng:

      ```bash
      bash scripts/pre-merge-check.sh . --base origin/main > ~/.oneinvest/ht79-luoi-truoc.txt 2>&1; wc -l ~/.oneinvest/ht79-luoi-truoc.txt
      ```

   3. Dãy thử chọn một hồ sơ đã ký đang cần ghim lại, ưu tiên hồ sơ có lượt ngắn, rồi thay `ten-ho-so` và số phút ở dòng dưới. Lệnh ghi tên
      hồ sơ ra tệp cho các bước sau, và xếp đơn; chạy ở worktree của dãy thử. Đạt khi lệnh in đường tệp đơn trong `xin/`:

      ```bash
      echo ten-ho-so > ~/.oneinvest/ht79-slug.txt; node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs xin s4 --uoc-phut 100 --slug "$(cat ~/.oneinvest/ht79-slug.txt)"
      ```

   4. Mở pha, chờ lõi cấp khe cho dãy thử (nhịp 5 giây), rồi đóng lại bằng lệnh của bước 1. Lượt đã cấp vẫn chạy tiếp. Đạt khi `ls` in một
      khe `phu…` và pha đã về `tam-dung`. Lệnh in `khoa/s4` tức là lõi cấp máy chính: dãy thử chạy `node ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs nha s4 --ma 1`, xếp lại đơn ở bước 3 rồi làm lại bước này:

      ```bash
      cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 thử một dãy"
      ```

      ```bash
      ls ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/khoa/*/chu.json
      ```

   5. Dãy thử chạy lượt ghim trên M5, ở worktree của mình, giữ nhật ký ở một tệp. Lệnh đếm số dòng sổ sự kiện trước lượt để
      bước 6 chỉ xem phần mới. Đạt khi dòng cuối in `mã 0`:

      ```bash
      wc -l < ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/su-kien.jsonl > ~/.oneinvest/ht79-dong.txt; P=~/.claude/plugins/cache/delivery-loop; node $P/dispatch/3.11.0/scripts/giu-nhip.mjs -- node $P/dispatch/3.11.0/scripts/may-phu.mjs -- node $P/dispatch/3.11.0/scripts/ve-sinh-ghim.mjs -- node $P/feature-loop/3.11.0/scripts/repin-lane.mjs --root . --slug "$(cat ~/.oneinvest/ht79-slug.txt)" --write > ~/.oneinvest/ht79-luot-thu.log 2>&1; echo "mã $?" | tee -a ~/.oneinvest/ht79-luot-thu.log
      ```

   6. Xem lượt có chạy ở M5 bằng gói 3.11.0 không. Đạt khi lệnh đầu in sự kiện `may-phu-xong` có `"ma":0`, lệnh hai in `3.11.0`, và lệnh ba
      không in dòng nào. Lệnh đầu không in gì tức là lượt đã quay về Mac mini, chưa chứng được M5: xem nhật ký lượt, chưa mở pha:

      ```bash
      tail -n +$(($(cat ~/.oneinvest/ht79-dong.txt) + 1)) ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/su-kien.jsonl | grep '"may-phu-xong"' | grep "\"slug\":\"$(cat ~/.oneinvest/ht79-slug.txt)\"" | tail -1
      ```

      ```bash
      ssh -o BatchMode=yes m5 'ls ~/.claude/plugins/cache/delivery-loop/feature-loop | sort -V | tail -1'
      ```

      ```bash
      bash scripts/pre-merge-check.sh . --base origin/main 2>&1 | grep '^VIOLATION' | grep -vxFf ~/.oneinvest/ht79-luoi-truoc.txt
      ```

   7. Đạt cả thì mở pha cho mọi dãy, rồi dặn các dãy đã rút đơn xếp lại đơn của mình. Đạt khi lệnh in `dang-chay`:

      ```bash
      cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 đã nâng xong 3.11.0" && jq -r .pha ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
      ```

Dặn các dãy: commit mọi tệp trước khi chấm (xem Known limits của hồ sơ). Không cần khai `--carry-anchor` nữa. Không bật thêm khoá nào mà
`so-khoa.cjs --nang` nhắc.

## Lùi về 3.10.0

Lùi khi bước 5 hay 6 hỏng mà chạy lại không gỡ được, khi một máy nhận bản khác 3.11.0, hoặc khi lượt thử ở bước 8 đỏ vì kit. Máy nào chưa có
`~/.claude/sao-luu-ht79` thì cũng chưa bị nâng: `lui` dừng ở `không có bản sao lưu`, bỏ qua máy ấy. Bước 3 dừng vì `bản sao lưu lệch bộ đệm`
thì thư mục ấy đã có, và `lui` vẫn chạy.

Có hai phần. Phần A cho đợt chạy lại bằng 3.10.0 trong vài phút. Phần B làm sau, để 3.11.0 không về lại nữa. Lý do phải có phần B: phiên mở ở đâu
thì chợ của cả máy theo ghim của nơi ấy, mà `main` đang ghim v3.11.0, và kho chưa ghim bản thì theo đầu nhánh của kho kit, cũng là 3.11.0.

### Phần A — chạy lại ngay bằng 3.10.0 (giám sát làm cả bốn bước)

1. **Pha `tam-dung` và khe trống**, bằng đúng các lệnh và câu «đạt khi» của bước 1 và 2 ở trên, trừ lệnh mở lại pha: khi đang lùi thì chờ tới khi khe trống.
2. **Lùi từng máy.** Lệnh làm bốn việc, theo thứ tự:
   - Đưa chợ về thẻ v3.10.0 (cần mạng). Chợ còn ở 3.11.0 thì phiên đang mở tự chép 3.11.0 về lại bộ đệm ngay sau khi lùi. `DỪNG: chưa đưa được
     chợ về …` nghĩa là chưa đổi gì: xem mạng rồi chạy lại đúng lệnh ấy. Chợ dùng chung cho mọi kho trên máy; `nang` tự đưa chợ lên lại.
   - Dựng lại 3.10.0 từ bản sao lưu nếu thư mục ấy mất hay lệch.
   - Đưa mọi bản ghi cao hơn 3.10.0 trong sổ cài về như lúc sao lưu; bản ghi nào lúc ấy đã cao hơn 3.10.0, chưa có, hay trỏ thư mục đã mất thì
     về 3.10.0.
   - Dời mọi bản cao hơn 3.10.0 khỏi bộ đệm sang `~/.claude/sao-luu-ht79` (không xoá).

   Phiên khác ghi sổ cài đúng lúc ấy thì lệnh đọc lại rồi làm lại, không đè. `DỪNG: sổ cài bị phiên khác ghi liên tục …`, hay `DỪNG: chưa đúng bản
   3.10.0 …` ngay sau khi lùi: chạy lại đúng lệnh ấy.

   Bản 3.10.0 trong bộ đệm và bản sao lưu cùng hỏng thì lệnh dừng, chưa đổi chợ, sổ và bộ đệm. Dòng cuối phải là
   `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.10.0`.

   M5, đạt khi dòng cuối như trên:

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - lui' < ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py
   ```

   Mac mini, đạt khi dòng cuối như trên. Ở máy này, bản ghi cấp user và kho kit `delivery-loop` vốn đã ở 3.11.0 trước khi nâng, nên cũng bị đưa về
   3.10.0; lệnh in tên chúng ở các dòng `kéo theo`. Phiên đang mở ở kho kit phải mở lại:

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py lui
   ```

   Phiên đang mở nạp lại gói trong vài giây sau lệnh ấy. Chờ 10 giây rồi **kiểm cả hai máy**, dòng cuối của mỗi lệnh vẫn phải như trên:

   ```bash
   python3 ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py kiem 3.10.0
   ```

   ```bash
   ssh -o BatchMode=yes m5 'export PATH="$HOME/.local/bin:/opt/homebrew/bin:$PATH"; python3 - kiem 3.10.0' < ~/dev/onehub-invest/_acceptance/nang-kit-3-11-0/may/kit-may.py
   ```

   Ra `bộ dò chọn <gói> 3.11.0` nghĩa là một phiên vừa mở ở nơi chưa ghim v3.10.0 và đưa 3.11.0 về: chạy lại `lui` ở máy ấy. `lui` dời thư mục gói,
   nên chỉ chạy khi pha là `tam-dung` và khe trống; đã mở pha rồi thì làm lại từ bước 1.
3. **Lõi của đợt về 3.10.0.** Đạt khi lệnh cuối in `3.10.0`:

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.10.0/scripts/dieu-phoi.mjs dung
   ```

   ```bash
   cd ~/dev/onehub-invest && node ~/.claude/plugins/cache/delivery-loop/dispatch/3.10.0/scripts/dieu-phoi.mjs chay
   ```

   ```bash
   jq -r .phien_ban ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/loi/PHIEN-BAN.json
   ```

4. **Mở lại phiên các dãy**, thao tác tay như bước 7 của khoảng ngừng, rồi làm theo thứ tự:
   - Mở lại đủ các phiên. Phần lớn worktree còn ghim v3.11.0, nên việc mở phiên có thể đưa 3.11.0 về.
   - Chạy lại hai lệnh kiểm của bước 2. Máy nào đỏ thì chạy lại `lui` ở máy ấy; pha vẫn đang `tam-dung`.
   - Bảo từng phiên vừa mở gọi `/feature-loop:feature-loop` như bước 7 của khoảng ngừng. Đạt khi dòng «Base directory for this skill» có `/3.10.0/`. Phiên nào ra `/3.11.0/` thì mở lại phiên ấy
     rồi kiểm lại.
   - Nhắn mọi dãy ba điều, giữ tới khi xong phần B: lệnh kit gọi bằng đường `/3.10.0/` viết đủ; `s4-args.mjs` và `repin-lane.mjs` kèm thêm
     `--ag-root ~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`, vì thiếu cờ ấy thì chúng tự tìm bản cao nhất; không mở thêm phiên mới.

   Script khởi làn viết tay đã sửa sang 3.11.0 thì đổi số về 3.10.0. Đạt khi lệnh sau không in tệp nào:

   ```bash
   grep -ls 'delivery-loop.*3\.11\.0\|/3\.11\.0/' ~/.local/share/onehub/cham/*/*.sh
   ```

   Rồi mở pha. Đạt khi lệnh in `dang-chay`:

   ```bash
   cd ~/dev/onehub-invest && node .acceptance-runs/dieu-phoi-msd-nam-vong/loi/dieu-phoi.mjs pha dang-chay --phien local_657d8128-751a-4e81-94ea-4d628c7134b3 --ly-do "HT79 đã lùi về 3.10.0" && jq -r .pha ~/dev/onehub-invest/.acceptance-runs/dieu-phoi-msd-nam-vong/dieu-khien.json
   ```

### Phần B — lùi hẳn (đúng thứ tự này)

1. **Đổi ghim của kho về v3.10.0.** Dãy P1 mở một hàng riêng có hồ sơ; PR chỉ đổi `ref` của chợ `delivery-loop` trong `.claude/settings.json`. Mạnh ký,
   giám sát gộp rồi kéo `main` về checkout chính như bước 4 của khoảng ngừng. Giữ nguyên lớp CI 3.11.0 (cho cùng phán quyết với 3.10.0), hồ sơ
   HT79 và tệp này. Đạt khi lệnh in `v3.10.0`:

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

3. **Dọn thư mục 3.11.0.** Giám sát làm lại bước 1 phần A (pha `tam-dung`, khe trống trên cả hai máy), rồi chạy lại hai lệnh `lui` của bước 2 phần A, M5
   rồi Mac mini, cùng câu «đạt khi».
4. **Kiểm.** Giám sát mở một phiên mới ở một worktree vừa lấy `main` trên mỗi máy có phiên, chờ 10 giây, rồi chạy lại hai lệnh kiểm của bước 2 phần A. Đạt khi
   dòng cuối của cả hai là `ĐẠT kiểm: bộ dò và mọi bản ghi của onehub-invest ở 3.10.0`. Khi ấy bỏ ba điều đã nhắn ở bước 4 phần A và mở lại pha bằng lệnh
   cuối của bước ấy.

Từ lúc lùi, `scripts/don-hex-tho.test.mjs`, `scripts/design-floor/*.test.mjs` và `check-lo-trinh.sh` không thấy gói 3.11.0; ai chấm các hồ sơ đó thì đặt
`ACCEPTANCE_GATE_KIT` và `AG` trỏ `~/.claude/plugins/cache/delivery-loop/acceptance-gate/3.10.0`. Không đặt thì một ca của `don-hex-tho` tự bỏ mà không báo đỏ.

Bản sao lưu giữ tới khi đợt đóng.

## Ước thời gian

- Chờ khe trống: 231 lượt M5 dài hơn 5 phút của đợt có trung vị 13 phút, 90% dưới 97 phút, dài nhất 203 phút.
- Bước 3 đến 7: khoảng 15 phút. Nâng M5 khoảng 20 giây (5 lệnh), Mac mini khoảng 4 phút (85 lệnh, ngoại suy từ lượt diễn).
- Bước 8: khoảng 15 phút nếu chọn lượt ngắn; 100–150 phút nếu là làn trọn như HT73 hay BT5 ngày 22/12.
- Lùi: lệnh `lui` dưới một phút mỗi máy ở lượt diễn.
