#!/bin/bash
# chay.sh — HT73: đưa DB máy thu lên lại sau khi máy khởi động lại đột ngột. Hồ sơ: _acceptance/db-tu-len-sau-khoi-dong/.
#
# launchd chạy tệp này một lần lúc đăng nhập (nhãn com.oneinvest.colima-tu-len). Máy sập để lại ba tệp số tiến trình của Lima; số cũ rơi
# vào một chương trình lạ thì Lima tưởng máy ảo còn sống và colima không lên. Tệp này dời các tệp ấy đi rồi gọi lại tác vụ colima.
#
# Mỗi nhịp xét theo thứ tự, gặp dòng nào khớp thì dừng ở đó:
#   1. container DB chạy liền 60 giây                    → xong, thoát 0. Chưa đủ 60 giây thì chờ: Docker bật cùng máy ảo nên DB lên sớm,
#      rồi colima ghi lại cấu hình và khởi động lại Docker một lần nữa (đo trên M5 21/12).
#   2. máy ảo còn sống (có tiến trình limactl hostagent) → chờ. KHÔNG dời tệp, KHÔNG gọi colima: dời lúc này thì Lima tưởng máy ảo đã
#      dừng và có thể bật máy ảo thứ hai ghi cùng đĩa DB.
#   3. colima đang khởi động                             → chờ
#   4. còn lại                                           → dời tệp số cũ, gọi lại tác vụ colima
# Quá 10 phút hoặc đủ 5 lượt colima chạy thật mà DB chưa lên → thoát 1. Tệp này không gửi tín hiệu tới tiến trình nào.
#
# Nạp làm thư viện (cai.sh dùng chung hàm): CTL_CHI_NAP=1 source chay.sh
set -u

CTL_NHAN_COLIMA="${CTL_NHAN_COLIMA:-sh.brew.colima}"
CTL_LIMA_HOME="${CTL_LIMA_HOME:-$HOME/.colima/_lima}"
CTL_MAY_AO="${CTL_MAY_AO:-colima}"
CTL_CONTAINER="${CTL_CONTAINER:-one-invest-db}"
CTL_DOCKER_HOST="${CTL_DOCKER_HOST:-unix://$HOME/.colima/default/docker.sock}"
CTL_LUU="${CTL_LUU:-$HOME/.oneinvest/colima-tu-len}"
CTL_HAN="${CTL_HAN:-600}"            # giây, tổng thời gian thử
CTL_SO_LUOT="${CTL_SO_LUOT:-5}"      # số lượt colima chạy thật
CTL_CACH="${CTL_CACH:-30}"           # giây giữa hai lần gọi; launchd tự chặn dưới 10 giây
CTL_CHO_DAU="${CTL_CHO_DAU:-15}"     # giây đầu nhường tác vụ colima tự chạy lúc đăng nhập
CTL_NHIP="${CTL_NHIP:-5}"
CTL_ON_DINH="${CTL_ON_DINH:-60}"    # giây container phải chạy liền mới coi là xong
CTL_MIEN="gui/$(id -u)"

TEP_VZ="$CTL_LIMA_HOME/$CTL_MAY_AO/vz.pid"
TEP_USERNET="$CTL_LIMA_HOME/_networks/user-v2/usernet_user-v2.pid"
TEP_HA="$CTL_LIMA_HOME/$CTL_MAY_AO/ha.pid"

ghi() { echo "$(date '+%Y-%m-%d %H:%M:%S') $*"; }
bay_gio() { date +%s; }
# Chạy lệnh có hạn giây (macOS không có `timeout`). docker và colima viết bằng Go, bỏ qua SIGALRM, nên không dùng
# alarm rồi exec: chạy lệnh ở tiến trình con, quá hạn thì gửi TERM, 5 giây sau KILL. Quá hạn thoát 142; còn lại giữ mã của lệnh.
co_han() {
  perl -MPOSIX=:sys_wait_h -e '
    my $han = shift; my $con = fork; defined $con or exit 127;
    unless ($con) { exec @ARGV or exit 127 }
    $SIG{ALRM} = sub {
      kill "TERM", $con;
      for (1 .. 50) { exit 142 if waitpid($con, WNOHANG) == $con; select undef, undef, undef, 0.1 }
      kill "KILL", $con; waitpid $con, 0; exit 142;
    };
    alarm $han; waitpid $con, 0; alarm 0;
    exit($? & 127 ? 128 + ($? & 127) : $? >> 8)' "$@"
}
# GNU trước, BSD sau: `stat -f` của GNU có nghĩa khác.
gio_ghi() { stat -c %Y "$1" 2>/dev/null || stat -f %m "$1" 2>/dev/null; }
gio_khoi_dong() { sysctl -n kern.boottime | sed -n 's/^{ sec = \([0-9]*\),.*/\1/p'; }

tien_trinh() { ps -axww -o pid=,command=; }
may_ao_song() { tien_trinh | grep -F "limactl hostagent " | grep -qF -- " $TEP_HA "; }
dang_khoi_dong() { tien_trinh | grep -qE '(^|[ /])(colima|limactl) ([^ ]+ )*start( |$)'; }
la_limactl() { # $1 = số tiến trình
  tien_trinh | awk -v p="$1" '$1 == p' | grep -q limactl
}

# Khoá cấp ngoài cùng của `launchctl print`; rỗng khi nhãn chưa nạp.
tac_vu() { launchctl print "$CTL_MIEN/$1" 2>/dev/null | sed -n "s/^	$2 = //p" | head -1; }
da_nap() { launchctl print "$CTL_MIEN/$1" >/dev/null 2>&1; }

gio_utc() { # ISO UTC → giây; rỗng khi sai khuôn
  perl -MTime::Local -e 'shift =~ /^(\d+)-(\d+)-(\d+)T(\d+):(\d+):(\d+)/ and print timegm($6, $5, $4, $3, $2 - 1, $1)' "$1"
}
# Số giây container DB đã chạy liền; rỗng khi Docker không trả lời hay container không chạy.
db_tuoi() {
  local ra luc
  ra=$(co_han 10 docker -H "$CTL_DOCKER_HOST" inspect -f '{{.State.Running}} {{.State.StartedAt}}' "$CTL_CONTAINER" 2>/dev/null)
  case "$ra" in "true "*) ;; *) return 1 ;; esac
  luc=$(gio_utc "${ra#true }"); [ -n "$luc" ] && echo $(($(bay_gio) - luc))
}
db_len() { [ -n "$(db_tuoi)" ]; }

# Dời tệp số. $1 = cu: chỉ tệp ghi trước giờ khởi động máy · het: mọi tệp (đường lùi của cai.sh, khi máy ảo đã tắt hẳn).
# Số đang thuộc limactl thì không dời, dù tệp cũ hay mới.
doi_tep_so() {
  local che_do="$1" moc tep so dich
  moc=$(gio_khoi_dong)
  if [ -z "$moc" ]; then ghi "không đọc được giờ khởi động máy, không dời tệp nào"; return 1; fi
  mkdir -p "$CTL_LUU" || return 1
  for tep in "$TEP_VZ" "$TEP_USERNET" "$TEP_HA"; do
    [ -f "$tep" ] || continue
    if [ "$che_do" = cu ] && [ "$(gio_ghi "$tep")" -ge "$moc" ]; then continue; fi
    so=$(tr -cd '0-9' < "$tep")
    if [ -n "$so" ] && la_limactl "$so"; then continue; fi
    dich="$CTL_LUU/$(basename "$tep").$(bay_gio)"
    mv "$tep" "$dich" || return 1
    # colima có thể vừa ghi lại đúng tệp này giữa lúc soát và lúc dời: trả về chỗ cũ.
    if [ "$che_do" = cu ] && [ "$(gio_ghi "$dich")" -ge "$moc" ]; then
      [ -e "$tep" ] || mv "$dich" "$tep"
      ghi "tệp $(basename "$tep") vừa được ghi lại, trả về chỗ cũ"
      continue
    fi
    ghi "đã dời $(basename "$tep") (số $so) sang $dich"
  done
}

chinh() {
  local dau truoc="" luc_goi="" moc_luot luot nay qua tuoi
  dau=$(bay_gio); moc_luot=$(tac_vu "$CTL_NHAN_COLIMA" runs); moc_luot=${moc_luot:-0}
  # Chỉ ghi khi trạng thái đổi, để log ngắn.
  doi_trang_thai() { [ "$1" = "$truoc" ] || { ghi "$1"; truoc="$1"; }; }
  while :; do
    nay=$(bay_gio); qua=$((nay - dau))
    tuoi=$(db_tuoi)
    if [ -n "$tuoi" ] && [ "$tuoi" -ge "$CTL_ON_DINH" ]; then
      if [ -z "$truoc" ]; then ghi "DB đang chạy, không làm gì"; else ghi "xong: DB chạy liền $tuoi giây, tác vụ này mất $qua giây"; fi
      return 0
    fi
    if [ "$qua" -ge "$CTL_HAN" ]; then ghi "THÔI: quá $CTL_HAN giây mà DB chưa lên, cần người xem"; return 1; fi
    if [ -n "$tuoi" ]; then
      doi_trang_thai "DB vừa lên: chờ đủ $CTL_ON_DINH giây"
    elif may_ao_song; then
      doi_trang_thai "máy ảo đang sống, DB chưa lên: chờ"
    elif [ -n "$(tac_vu "$CTL_NHAN_COLIMA" pid)" ] || dang_khoi_dong; then
      doi_trang_thai "colima đang khởi động: chờ"
    elif [ "$qua" -lt "$CTL_CHO_DAU" ]; then
      doi_trang_thai "máy ảo chưa chạy: chờ launchd gọi colima"
    elif ! da_nap "$CTL_NHAN_COLIMA"; then
      doi_trang_thai "tác vụ $CTL_NHAN_COLIMA chưa nạp: chờ"
    else
      luot=$(tac_vu "$CTL_NHAN_COLIMA" runs); luot=$((${luot:-0} - moc_luot))
      if [ "$luot" -ge "$CTL_SO_LUOT" ]; then ghi "THÔI: colima đã chạy lại $luot lượt mà DB chưa lên, cần người xem"; return 1; fi
      if [ -z "$luc_goi" ] || [ $((nay - luc_goi)) -ge "$CTL_CACH" ]; then
        doi_tep_so cu
        ghi "gọi lại colima, đã có $luot lượt (lần cuối thoát $(tac_vu "$CTL_NHAN_COLIMA" 'last exit code'))"
        co_han 20 launchctl kickstart "$CTL_MIEN/$CTL_NHAN_COLIMA" || ghi "launchctl kickstart lỗi"
        luc_goi=$nay; truoc="đã gọi"
      fi
    fi
    sleep "$CTL_NHIP"
  done
}

[ -n "${CTL_CHI_NAP:-}" ] || { chinh; exit $?; }
