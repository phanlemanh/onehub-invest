#!/bin/bash
# Tải đúng hai ảnh Docker mà E3, E4, E6 cần, chỉ về M5. Mạnh cho phép lúc 16:36:33 ngày 27/12: hai ảnh này, trên M5, không
# phủ ảnh khác hay máy khác. Không nhận tham số. Từ chối trước khi gọi docker khi vai máy không phải M5, vì khe M5 hỏng thì
# kit chạy lại lệnh ở máy thu. In mã băm để ghi vào hồ sơ.
set -u
[ $# = 0 ] || { echo "FAIL lệnh này không nhận tham số"; exit 2; }
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1)
[ "$VAI" = may-phat-trien ] || { echo "FAIL từ chối: vai máy «${VAI:-không đọc được}», chỉ tải trên M5 (may-phat-trien)"; exit 1; }
for a in docker:28-dind alpine:3.20; do
  if docker image inspect "$a" >/dev/null 2>&1; then echo "có sẵn $a"
  else docker pull -q "$a" >/dev/null || { echo "FAIL không tải được $a"; exit 1; }; echo "đã tải $a"; fi
  docker image inspect -f "BĂM $a {{index .RepoDigests 0}} {{.Id}} {{.Architecture}}" "$a" || exit 1
done
