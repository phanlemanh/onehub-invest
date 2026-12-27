#!/usr/bin/env bash
# E12 (AC-10): lùi là bỏ cột, giữ được qua lượt xếp hạng kế; áp lại thì mã nhóm về như cũ. Xoá trắng cột không giữ được.
. "$(dirname "$0")/khung.sh"
v ap $M189 || dung "không áp được 189"
xep mot; v chup "$X/mot.json"; dat "chưa gom — phép lùi không đo được gì" man --co-gom
v ap $L189 || dung "không áp được tệp lùi"
dat "lùi xong màn vẫn gom hoặc lỗi" man --moi-tin-mot-dong
xep sau-lui; dat "lượt xếp hạng sau khi lùi làm màn gom lại" man --moi-tin-mot-dong
v ap $M189 && v ap $M189 || dung "không áp lại được 189"
xep lai; v chup "$X/lai.json"; dat "áp lại mà mã nhóm khác lần đầu" v so-nhom "$X/mot.json" "$X/lai.json"
v xoa-trang || dung "không xoá trắng được cột"
dat "xoá trắng cột mà màn vẫn gom" man --moi-tin-mot-dong
xep sau-trang
do_ghim "xoá trắng cột thay cho tệp lùi" "số dòng [0-9]+ khác số tin [0-9]+" man --moi-tin-mot-dong
ket "lui"
