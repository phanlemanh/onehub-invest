#!/bin/bash
# Chạy thử áp 141 + lui-141 trên Supabase giả lập dựng từ pg_dump --schema-only của cloud (PB13, hồ sơ áp cloud).
# Chạy trên M5. Đối số: $1 = thư mục có cloud-schema.sql, 141_khach_api.sql, lui-141.sql. Ra: in PASS/FAIL + số.
set -uo pipefail
D=$1
export PATH=/opt/homebrew/bin:$HOME/.local/bin:/usr/local/bin:$PATH
IMG=public.ecr.aws/supabase/postgres:17.6.1.158
RIMG=public.ecr.aws/supabase/postgrest:v14.16
NET=acc-pb13-net; DB=acc-pb13-db; REST=acc-pb13-rest; PORT=54398
PW=simpass-$RANDOM$RANDOM; SECRET=$(openssl rand -hex 32)
NFAIL=0
now() { perl -MTime::HiRes=time -e "printf q(%.3f), time"; }
pass() { echo "PASS $*"; }
fail() { echo "FAIL $*"; NFAIL=$((NFAIL+1)); }
cleanup() { docker rm -f "$REST" "$DB" >/dev/null 2>&1; docker network rm "$NET" >/dev/null 2>&1; }
trap cleanup EXIT; cleanup
echo "bat_dau $(date -u +%FT%TZ) tai $(sysctl -n vm.loadavg)"
docker network create "$NET" >/dev/null
docker run -d --rm --name "$DB" --network "$NET" -e POSTGRES_PASSWORD="$PW" "$IMG" >/dev/null || { echo "FAIL không chạy được $IMG"; exit 1; }
sq() { local u="${U:-postgres}"; docker exec -i -e PGPASSWORD="$PW" "$DB" psql -U "$u" -h localhost -d postgres -X -At -v ON_ERROR_STOP=1 "$@"; }
for i in $(seq 1 60); do sq -c "SELECT 1 FROM pg_roles WHERE rolname='authenticator'" 2>/dev/null | grep -q 1 && break; sleep 2; done
sq -c "SELECT 1" >/dev/null 2>&1 || { echo "FAIL Postgres giả lập không lên"; exit 1; }
echo "pg: $(sq -c 'SHOW server_version')"

# Dựng lại cloud: PostGIS ở public do supabase_admin làm chủ, role sync_swap, default privileges của postgres như cloud (037 đã gỡ anon).
U=supabase_admin sq -q -c "CREATE EXTENSION IF NOT EXISTS postgis SCHEMA public" -c "ALTER ROLE authenticator WITH PASSWORD '$PW'" \
  -c "DO \$\$BEGIN IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='sync_swap') THEN CREATE ROLE sync_swap LOGIN; END IF; END\$\$" >/dev/null
sq -q -c "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated" \
      -c "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated" \
      -c "ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated" >/dev/null
grep -v -E '^\\(un)?restrict ' "$D/cloud-schema.sql" > "$D/cloud-schema.nr.sql"
NERR=$(docker exec -i -e PGPASSWORD="$PW" "$DB" psql -U supabase_admin -h localhost -d postgres -X -q < "$D/cloud-schema.nr.sql" 2>&1 | grep -c '^psql:.*ERROR' || true)
echo "khoi_phuc: loi=$NERR (CREATE SCHEMA public đã có là 1 lỗi đúng)"
docker exec -i -e PGPASSWORD="$PW" "$DB" psql -U supabase_admin -h localhost -d postgres -X -q < "$D/cloud-schema.nr.sql" 2>&1 | grep '^psql:.*ERROR' | head -5 | sed 's/^/  /'
NBANG=$(sq -c "SELECT count(*) FROM pg_tables WHERE schemaname='public'")
echo "bang_public=$NBANG (dump: $(grep -c '^CREATE TABLE' "$D/cloud-schema.sql"))"

GR="SELECT grantee||':'||table_name||':'||privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' AND table_name NOT IN ('api_clients','api_agreements','api_keys','api_usage_daily') ORDER BY 1"
GALL="SELECT grantee||':'||table_name||':'||privilege_type FROM information_schema.role_table_grants WHERE table_schema='public' ORDER BY 1"
H_KHAC_TRUOC=$(sq -c "$GR" | md5sum | cut -c1-12); H_ALL_TRUOC=$(sq -c "$GALL" | md5sum | cut -c1-12)
ROLE_TRUOC=$(sq -c "SELECT count(*) FROM pg_roles WHERE rolname='onehub_data_api'")
echo "truoc: role onehub_data_api=$ROLE_TRUOC, quyen_bang_khac md5=$H_KHAC_TRUOC, quyen_tat_ca md5=$H_ALL_TRUOC"

# Ba tệp SQL của tờ áp (ap-cloud.md) chạy đúng như sẽ chạy trên cloud
TRUOC=$(sq -F'|' < "$D/cloud-141-truoc.sql" | cut -d'|' -f2-6); echo "cloud-141-truoc.sql: $TRUOC"
# Áp 141 hai lần như Management API (role postgres)
for i in 1 2; do
  t0=$(now); OUT=$(sq < "$D/141_khach_api.sql" 2>&1); rc=$?; t1=$(now)
  [ $rc = 0 ] && pass "141 lần $i exit 0 ($(perl -e "printf q(%.2f), $t1-$t0")s)" || fail "141 lần $i: $(echo "$OUT" | grep ERROR | head -1)"
  eval "M$i=\$(sq -c \"\$GALL\" | md5sum | cut -c1-12)"
done
[ "$M1" = "$M2" ] && pass "bảng quyền sau lần 1 = sau lần 2 (idempotent)" || fail "lần 2 đổi bảng quyền"
[ "$(sq -c "$GR" | md5sum | cut -c1-12)" = "$H_KHAC_TRUOC" ] && pass "quyền trên $((NBANG)) bảng cũ không đổi" || fail "141 đổi quyền bảng ngoài bốn bảng"
echo "chu_bang: $(sq -c "SELECT string_agg(tablename||'='||tableowner||'/rls='||rowsecurity::text, ' ' ORDER BY tablename) FROM pg_tables WHERE tablename LIKE 'api\_%'")"
echo "role: $(sq -c "SELECT rolname||' login='||rolcanlogin||' bypassrls='||rolbypassrls FROM pg_roles WHERE rolname IN ('onehub_data_api','postgres','service_role') ORDER BY 1" | tr '\n' ' ')"
echo "policy=$(sq -c "SELECT count(*) FROM pg_policies WHERE tablename LIKE 'api\_%'")"
echo "postgres_set_role_data_api: $(sq -c "SELECT pg_has_role('postgres','onehub_data_api','SET')") (false: role app không đóng vai data-api được; đo vai bằng supabase_admin)"
MTX="SELECT string_agg(r||'.'||t||'='||(CASE WHEN has_table_privilege(r,'public.'||t,'SELECT') THEN 'S' ELSE '-' END)||(CASE WHEN has_table_privilege(r,'public.'||t,'INSERT') THEN 'I' ELSE '-' END)||(CASE WHEN has_table_privilege(r,'public.'||t,'UPDATE') THEN 'U' ELSE '-' END)||(CASE WHEN has_table_privilege(r,'public.'||t,'DELETE') THEN 'D' ELSE '-' END), ' ' ORDER BY r,t) FROM unnest(ARRAY['anon','authenticated','onehub_data_api']) r, unnest(ARRAY['api_agreements','api_clients','api_keys','api_usage_daily']) t"
MT=$(sq -c "$MTX"); echo "ma_tran_quyen: $MT"
[ "$MT" = "anon.api_agreements=---- anon.api_clients=---- anon.api_keys=---- anon.api_usage_daily=---- authenticated.api_agreements=---- authenticated.api_clients=---- authenticated.api_keys=---- authenticated.api_usage_daily=---- onehub_data_api.api_agreements=S--- onehub_data_api.api_clients=S--- onehub_data_api.api_keys=S--- onehub_data_api.api_usage_daily=SIU-" ] && pass "ma trận quyền catalog đúng thiết kế (câu dùng lại làm lệnh kiểm sau trên cloud)" || fail "ma trận quyền lệch"
echo "quyen_bon_bang:";sq -c "SELECT grantee||': '||string_agg(table_name||'.'||privilege_type, ' ' ORDER BY table_name, privilege_type) FROM information_schema.role_table_grants WHERE table_name IN ('api_clients','api_agreements','api_keys','api_usage_daily') GROUP BY grantee ORDER BY grantee" | sed 's/^/  /'

denied() { local out u=postgres; [ "$1" = onehub_data_api ] && u=supabase_admin; out=$(U=$u sq -c "SET ROLE $1; $2" 2>&1)
  echo "$out" | grep -q "permission denied for" && pass "$1: $2 → $(echo "$out" | grep -o "permission denied for [a-z]*")" || fail "$1: $2 không bị từ chối: $(echo "$out" | head -1)"; }
allowed() { local out u=postgres; [ "$1" = onehub_data_api ] && u=supabase_admin; out=$(U=$u sq -c "BEGIN; SET LOCAL ROLE $1; $2; ROLLBACK" 2>&1) && pass "$1: $2 → được" || fail "$1: $2 → $(echo "$out" | grep -m1 ERROR)"; }
for t in api_clients api_agreements api_keys api_usage_daily; do denied anon "SELECT 1 FROM $t LIMIT 1"; denied authenticated "SELECT 1 FROM $t LIMIT 1"; done
denied anon "INSERT INTO api_usage_daily(key_id, day) VALUES (gen_random_uuid(), current_date)"

# Đường app (Vercel: pooler user postgres.<ref> → role postgres) — PB16 Ngoài-10: đọc, ghi trọn chuỗi khách → thoả thuận → khoá → lượt dùng
APP="BEGIN;
INSERT INTO api_clients(id, org_name, kind, created_by) VALUES ('00000000-0000-4000-8000-000000000001','Thử áp','partner','acc');
INSERT INTO api_agreements(client_id, layers, daily_call_quota, daily_contact_quota, created_by) VALUES ('00000000-0000-4000-8000-000000000001', ARRAY['L0','L1'], 1000, 0, 'acc');
INSERT INTO api_keys(id, client_id, key_prefix, key_hash, created_by) VALUES ('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-000000000001','ohk_thu01', repeat('a',64), 'acc');
UPDATE api_clients SET status='disabled' WHERE id='00000000-0000-4000-8000-000000000001';
UPDATE api_keys SET revoked_at=now(), revoked_by='acc' WHERE id='00000000-0000-4000-8000-0000000000a1';
INSERT INTO api_usage_daily(key_id, day, calls) VALUES ('00000000-0000-4000-8000-0000000000a1', current_date, 1);
SELECT (SELECT count(*) FROM api_clients)||'/'||(SELECT count(*) FROM api_agreements)||'/'||(SELECT count(*) FROM api_keys)||'/'||(SELECT count(*) FROM api_usage_daily);
ROLLBACK;"
OUT=$(sq -c "$APP" 2>&1) && pass "postgres (role app): ghi + đọc bốn bảng trong giao dịch lùi → đếm $(echo "$OUT" | grep -E '^[0-9]+/' )" || fail "postgres (role app): $(echo "$OUT" | grep -m1 ERROR)"
[ "$(sq -c "SELECT count(*) FROM api_clients")" = 0 ] && pass "sau ROLLBACK bốn bảng rỗng" || fail "còn dòng thử"

SAU=$(sq -F'|' < "$D/cloud-141-kiem-sau.sql"); echo "cloud-141-kiem-sau.sql: $SAU"
[ "$(echo "$SAU" | cut -d'|' -f4)" = "$MT" ] && pass "kiem-sau: ma_tran = ma trận thiết kế" || fail "kiem-sau: ma_tran lệch"
[ "$(echo "$SAU" | cut -d'|' -f5)" = "$(echo "$TRUOC" | cut -d'|' -f4)" ] && pass "kiem-sau: quyen_khac_md5 = truoc" || fail "kiem-sau: quyen_khac_md5 lệch truoc"
OUT=$(sq < "$D/cloud-141-duong-app.sql" 2>&1); echo "$OUT" | grep -q 'duong-app-ok role=postgres dem=1/2/1/1' && pass "cloud-141-duong-app.sql: $(echo "$OUT" | grep -o 'duong-app-ok.*')" || fail "duong-app: $(echo "$OUT" | grep -m1 ERROR)"
[ "$(sq -F'|' < "$D/cloud-141-kiem-sau.sql" | cut -d'|' -f6)" = 0 ] && pass "sau duong-app: so_dong = 0" || fail "duong-app để lại dòng"
# Role data-api: chỉ đọc ba bảng, chỉ ghi lượt dùng
SEED="INSERT INTO api_clients(id, org_name, kind, created_by) VALUES ('00000000-0000-4000-8000-000000000002','Thử role','partner','acc'); INSERT INTO api_keys(id, client_id, key_prefix, key_hash, created_by) VALUES ('00000000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-000000000002','ohk_thu02', repeat('b',64), 'acc');"
for t in api_clients api_agreements api_keys api_usage_daily; do allowed onehub_data_api "SELECT count(*) FROM $t"; done
OUT=$(U=supabase_admin sq -c "BEGIN; $SEED SET LOCAL ROLE onehub_data_api; INSERT INTO api_usage_daily(key_id, day, calls) VALUES ('00000000-0000-4000-8000-0000000000a2', current_date, 1) ON CONFLICT (key_id, day) DO UPDATE SET calls = api_usage_daily.calls + 1; INSERT INTO api_usage_daily(key_id, day, calls) VALUES ('00000000-0000-4000-8000-0000000000a2', current_date, 1) ON CONFLICT (key_id, day) DO UPDATE SET calls = api_usage_daily.calls + 1; SELECT calls FROM api_usage_daily; ROLLBACK" 2>&1) \
  && pass "onehub_data_api: upsert lượt dùng hai lần → calls=$(echo "$OUT" | grep -E '^[0-9]+$')" || fail "onehub_data_api upsert: $(echo "$OUT" | grep -m1 ERROR)"
denied onehub_data_api "DELETE FROM api_usage_daily"
denied onehub_data_api "INSERT INTO api_clients(org_name, kind, created_by) VALUES ('x','partner','x')"
denied onehub_data_api "UPDATE api_keys SET revoked_at = now()"
for t in $(sq -c "SELECT tablename FROM pg_tables WHERE schemaname='public' AND tablename IN ('sale_offers','sellers','users','sessions') ORDER BY 1"); do denied onehub_data_api "SELECT 1 FROM $t LIMIT 1"; done

# PostgREST thật trước authenticator — lớp HTTP mà anon key đi qua
docker run -d --rm --name "$REST" --network "$NET" -p 127.0.0.1:$PORT:3000 \
  -e PGRST_DB_URI="postgres://authenticator:$PW@$DB:5432/postgres" -e PGRST_DB_SCHEMAS=public \
  -e PGRST_DB_ANON_ROLE=anon -e PGRST_JWT_SECRET="$SECRET" "$RIMG" >/dev/null || fail "không chạy được PostgREST"
jwt() { node -e 'const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url");const h=b({alg:"HS256",typ:"JWT"}),p=b({role:process.argv[1],iss:"supabase",exp:Math.floor(Date.now()/1e3)+3600});process.stdout.write(h+"."+p+"."+c.createHmac("sha256",process.argv[2]).update(h+"."+p).digest("base64url"))' "$1" "$SECRET"; }
ANON=$(jwt anon); AUTH=$(jwt authenticated); SVC=$(jwt service_role)
code() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
for i in $(seq 1 30); do [ "$(code "http://127.0.0.1:$PORT/")" = 200 ] && break; sleep 1; done
for t in api_clients api_keys api_usage_daily; do
  for k in ANON AUTH; do c=$(code "http://127.0.0.1:$PORT/$t?select=*&limit=1" -H "apikey: ${!k}" -H "Authorization: Bearer ${!k}")
    [ "$c" = 401 ] || [ "$c" = 403 ] && pass "PostgREST $k GET /$t = $c" || fail "PostgREST $k GET /$t = $c (cần 401/403)"; done
done
echo "ghi_chu: PostgREST service_role GET /api_keys = $(code "http://127.0.0.1:$PORT/api_keys?select=id&limit=1" -H "apikey: $SVC" -H "Authorization: Bearer $SVC") (service_role có quyền theo default privileges của cloud; khoá service chỉ ở máy thu)"
docker rm -f "$REST" >/dev/null 2>&1

# Lùi: lui-141 trên bốn bảng rỗng, rồi áp lại 141
t0=$(now); OUT=$(sq < "$D/lui-141.sql" 2>&1); rc=$?; t1=$(now)
[ $rc = 0 ] && pass "lui-141 exit 0 ($(perl -e "printf q(%.2f), $t1-$t0")s) $(echo "$OUT" | grep -o 'role còn dùng.*' | head -1)" || fail "lui-141: $(echo "$OUT" | grep -m1 ERROR)"
[ "$(sq -c "SELECT count(*) FROM pg_tables WHERE tablename LIKE 'api\_%'")" = 0 ] && pass "sau lùi: bốn bảng không còn" || fail "sau lùi còn bảng"
echo "sau_lui: role onehub_data_api=$(sq -c "SELECT count(*) FROM pg_roles WHERE rolname='onehub_data_api'")"
[ "$(sq -c "$GALL" | md5sum | cut -c1-12)" = "$H_ALL_TRUOC" ] && pass "sau lùi: bảng quyền public = trước áp ($H_ALL_TRUOC)" || fail "sau lùi: bảng quyền khác trước áp"
OUT=$(sq < "$D/141_khach_api.sql" 2>&1) && pass "áp lại 141 sau lùi exit 0" || fail "áp lại 141: $(echo "$OUT" | grep -m1 ERROR)"
OUT=$(sq -c "$SEED" 2>&1); OUT=$(sq < "$D/lui-141.sql" 2>&1)
echo "$OUT" | grep -q 'không lùi khi có dữ liệu' && pass "lui-141 từ chối khi bảng có dòng" || fail "lui-141 không chặn khi có dữ liệu: $(echo "$OUT" | head -1)"
echo "ket_thuc $(date -u +%FT%TZ) FAIL=$NFAIL"
exit $NFAIL
