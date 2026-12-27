# may.sh — GT19: máy nào được chạy phép đo (khung.sh và chay.sh source). Mặc định chỉ máy phát triển: khe M5 hỏng thì lớp bọc của kit chuyển lệnh
# về máy thu, lúc ấy phải dừng. Máy thu chỉ chạy khi người gọi trỏ GT19_KHOA_S4 vào tệp chu.json của khoá s4 khe chính, còn hạn, đứng tên đúng cây này.
may_duoc_chay() {
  grep -qs '^\(export \)\{0,1\}VAI=may-phat-trien' "$HOME/.config/onehub/hai-may.env" && return 0
  [ -n "${GT19_KHOA_S4:-}" ] || { echo "ĐỎ: không phải máy phát triển — không chạy"; return 2; }
  node -e 'let k = {}; try { k = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); } catch { /* tệp vắng hay hỏng: mọi vế dưới đều sai */ }
    const sai = [k.loai !== "s4" && "không phải loại s4", k.khe !== "chinh" && "không phải khe chính", k.worktree !== process.argv[2] && "không đứng tên cây này", !(Date.parse(k.han_thue_den) > Date.now()) && "không còn hạn"].filter(Boolean);
    if (sai.length) { console.log("ĐỎ: khoá máy thu " + sai.join(", ") + " — không chạy"); process.exit(2); }' "$GT19_KHOA_S4" "$(pwd -P)"
}
