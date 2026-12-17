# Đếm chuỗi `urn:onehub:upi:` trong DB máy thu (chỉ SELECT, 2026-12-14 ~03:17Z)

Kết nối: `docker exec one-invest-db psql postgresql://127.0.0.1:5432/oneinvest (tài khoản oneinvest)`, mỗi lệnh `SET statement_timeout='60s'; SET default_transaction_read_only=on`. Helper: q.sh. Quét rộng: gen.sql → cols.txt (2531 cột) → scan.sql (361 bảng, một lượt quét/bảng, 12 s).

## Tóm tắt
| chỗ | dòng | prefix cũ | ghi chú |
|---|---|---|---|
| public.buildings.upi (text, NOT NULL, UNIQUE) | 938 | 938 | 100% `urn:onehub:upi:1:VN:VN-xx:bld_…`; 8 vùng (HN 640, SG 194, 66 80, 21 10, DN 9, 13 2, 23 2, 56 1); đều active |
| public.field_assertions.value (field=universal_property_id) | 3 843 176 | 79 132 | 137+57+54 giá trị khác nhau; live 77 674, đã rút 1 458; mọi giá trị có trong buildings |
| public.field_assertions.value_key (GENERATED lower(btrim(value))) | 3 843 176 | 79 132 | bản chữ thường, tự sinh lại |
| public.sale_offer_records.field_provenance (jsonb) | 212 034 | 5 424 dòng / 5 591 chuỗi | khoá `universal_property_id.goi_y[].v`, nguồn S03, 151 giá trị khác nhau |
| field_assertions.evidence (jsonb, >2M nên ngoài quét rộng) | 3 843 176 | 0 | quét riêng đủ bảng |
| units.sub_id / field_assertions universal_property_sub_id | 325 579 / 17 067 | 0 / 0 | SubId không mang tiền tố |
| View offer_building.upi | 7 330 | 5 191 | suy từ field_assertions + buildings |
| View offer_registry_link.universal_property_id | 31 024 | 5 195 | sub_id khác null 936 |
| View registry_buildings.universal_property_id | 938 | 938 | = buildings.upi |
| View offer_unit | – | – | định nghĩa nhắc upi (không đếm) |
| Matview | 0 | – | không có matview nào |
| Schema khác (sync_stage, cron, ~25 schema thử au12_/on22_/ct_/qv_…) | – | 0 | không có chỗ trúng |
Bỏ qua: stg_calendar (11.3M dòng, 5 cột text, không cột UPI).

## Ràng buộc
- CHECK `buildings_upi_khuon`: `upi ~ '^urn:onehub:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$'`
- CHECK `buildings_upi_khop_khoa`: `upi = 'urn:onehub:upi:1:VN:' || iso_region || ':' || building_key`
- UNIQUE `buildings_upi_key` (btree upi) — index duy nhất trên cột UPI.
- Không có FK nào trên cột UPI; không domain; không hàm nào chứa chữ `onehub`; không default/index biểu thức chứa `onehub`.
- Liên kết logic thay FK: trigger `field_assertions_vat_the_082` (BEFORE INSERT) đòi `EXISTS buildings WHERE upi = NEW.value AND status='active'` cho field universal_property_id; sub_id phải `^stk_…:(\*|tầng)$`.
- View offer_building join `buildings b ON b.upi = f.value` (so khớp chuỗi).

## Trigger chặn sửa tại chỗ
- buildings/stacks/units: `vat_the_chi_them` BEFORE UPDATE/DELETE/TRUNCATE — chỉ đổi được status, merged_into (UPDATE upi bị từ chối).
- field_assertions: `field_assertions_guard` — chỉ thêm; UPDATE chỉ được rút (retracted_at + lý do) hoặc điền observed_at; không đổi value. Thêm 9 trigger BEFORE INSERT (_dai_154, _gia_tri_061/095/113/169/170, _node_162, _vat_the_082), `_no_truncate`.
- sale_offer_records: `sale_offer_records_chieu_view_170` (BEFORE INSERT/UPDATE OF field_provenance), history_doi_gia, history_doi_trang_thai, history_tin_moi — không chặn sửa field_provenance.

## Toà vs căn
- buildings 938 dòng, 938 tiền tố cũ (UPI cấp toà, không SubId).
- units 325 579: 297 283 sub_id dạng `stk:tầng`, 28 296 sub_id = unit_key; không dòng nào chứa `urn:`. UPI cấp căn không được lưu dạng chuỗi ghép — chỉ ghép trong view.
- Bảng sổ migration: không có (không bảng *migration*/version). Suy từ đối tượng: 170 (trigger *_170) và 171 (nhánh Subdivision/Complex trong _vat_the_082) đã áp; tệp mới nhất trong kho là 171.

---
# Lệnh và đầu ra thô

## s1-cols.txt
```
SET
SET
 table_schema |     table_name      |        column_name        | data_type | table_type 
--------------+---------------------+---------------------------+-----------+------------
 public       | buildings           | upi                       | text      | BASE TABLE
 public       | offer_building      | upi                       | text      | VIEW
 public       | offer_registry_link | universal_property_id     | text      | VIEW
 public       | offer_registry_link | universal_property_sub_id | text      | VIEW
 public       | registry_buildings  | universal_property_id     | text      | VIEW
(5 rows)

```

## s1-counts.txt
```
SET
SET
Timing is on.
      col      |  n  | old | other | active | regions 
---------------+-----+-----+-------+--------+---------
 buildings.upi | 938 | 938 |     0 |    938 |       8
(1 row)

Time: 1.447 ms
       pfx        | count 
------------------+-------
 urn:onehub:upi:1 |   938
(1 row)

Time: 0.501 ms
 iso_region | status | count 
------------+--------+-------
 VN-13      | active |     2
 VN-21      | active |    10
 VN-23      | active |     2
 VN-56      | active |     1
 VN-66      | active |    80
 VN-DN      | active |     9
 VN-HN      | active |   640
 VN-SG      | active |   194
(8 rows)

Time: 0.255 ms
 units  | with_stack | sub_has_urn 
--------+------------+-------------
 325579 |     297283 |           0
(1 row)

Time: 25.147 ms
 stacks 
--------
  14940
(1 row)

Time: 2.616 ms
 offer_building_rows | old  
---------------------+------
                7330 | 5191
(1 row)

Time: 1097.155 ms (00:01.097)
```

## s2-sizes.txt
(bỏ khỏi bản trong kho: danh sách kích thước mọi bảng mang tên bảng nguồn; bản đầy đủ ở máy, không cần cho bảng phủ ca)

## s2-fa.txt
```
SET
SET
Timing is on.
         field         |      rule_id       | live | count | dist |                            ex                            
-----------------------+--------------------+------+-------+------+----------------------------------------------------------
 universal_property_id | ghep-toa-cot       | t    | 74787 |  137 | urn:onehub:upi:1:VN:VN-HN:bld_01M6XQYGS4XE4XYEMZDQPV6ERA
 universal_property_id | ghep-toa-cot-chuan | t    |  2180 |   57 | urn:onehub:upi:1:VN:VN-HN:bld_01M6XQYGS9501G2XQ5YS2BB6F1
 universal_property_id | ghep-toa-cot       | f    |  1410 |   55 | urn:onehub:upi:1:VN:VN-HN:bld_01M6XQYGS9501G2XQ5YS2BB6F1
 universal_property_id | ghep-toa-chu-model | t    |   707 |   54 | urn:onehub:upi:1:VN:VN-HN:bld_01M6XQYGS5951HJR9QC3V9QX1M
 universal_property_id | ghep-toa-cot-chuan | f    |    42 |    5 | urn:onehub:upi:1:VN:VN-HN:bld_01M7CQJNGJSG760GRT5B40F8NV
 universal_property_id | ghep-toa-chu-model | f    |     6 |    3 | urn:onehub:upi:1:VN:VN-HN:bld_01M6XQYGS9FAHZWVDSETBAN29F
(6 rows)

Time: 191.411 ms
 diff  | vk_only 
-------+---------
 79132 |       0
(1 row)

Time: 153.101 ms
 fa_upi_not_in_buildings 
-------------------------
                       0
(1 row)

Time: 145.569 ms
       pfx        | colons | count 
------------------+--------+-------
 urn:onehub:upi:1 |      6 | 79132
(1 row)

Time: 148.649 ms
```

## s2-fa2.txt
```
SET
SET
Timing is on.
                          value                           |                        value_key                         
----------------------------------------------------------+----------------------------------------------------------
 urn:onehub:upi:1:VN:VN-SG:bld_01M7CQJNP9S5K2H6V55VZKEETB | urn:onehub:upi:1:vn:vn-sg:bld_01m7cqjnp9s5k2h6v55vzkeetb
 urn:onehub:upi:1:VN:VN-SG:bld_01M6XQYGS8YPWJEZEEN94GGHA0 | urn:onehub:upi:1:vn:vn-sg:bld_01m6xqygs8ypwjezeen94ggha0
(2 rows)

Time: 32.542 ms
    attname     |       format_type        |                     dflt                     | attgenerated 
----------------+--------------------------+----------------------------------------------+--------------
 id             | bigint                   | nextval('field_assertions_id_seq'::regclass) | 
 resource_name  | text                     | 'Property'::text                             | 
 subject_key    | text                     |                                              | 
 field          | text                     |                                              | 
 value          | text                     |                                              | 
 value_key      | text                     | assertion_value_key(value)                   | s
 evidence_tier  | text                     |                                              | 
 method         | text                     |                                              | 
 method_version | text                     |                                              | 
 rule_id        | text                     |                                              | 
 evidence       | jsonb                    | '{}'::jsonb                                  | 
 observed_at    | timestamp with time zone |                                              | 
 changed_by     | text                     |                                              | 
 run_id         | text                     |                                              | 
 created_at     | timestamp with time zone | clock_timestamp()                            | 
 retracted_at   | timestamp with time zone |                                              | 
 retract_reason | text                     |                                              | 
 value_low      | text                     |                                              | 
(18 rows)

Time: 0.863 ms
 sample_rows | ev_hit 
-------------+--------
      195674 |      0
(1 row)

Time: 59.010 ms
 ev_hit_upi_rows 
-----------------
               0
(1 row)

Time: 170.207 ms
```

## s2-ev.txt
```
SET
SET
Timing is on.
 ev_hit_full 
-------------
           0
(1 row)

Time: 379.606 ms
 rows_hit |  a_key  
----------+---------
     5424 | area_id
(1 row)

Time: 468.704 ms
```

## s2-sor.txt
```
SET
SET
Timing is on.
           k           | count 
-----------------------+-------
 universal_property_id |  5424
(1 row)

Time: 457.699 ms
                                                                                       v                                                                                        
--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
 {"goi_y": [{"v": "urn:onehub:upi:1:VN:VN-SG:bld_01M7CQJNR4W096TH509K2T38X3", "ids": [631448229, 631448230, 631448232, 631448233, 631448234, 631448238], "method": "e1_rule"}]}
(1 row)

Time: 0.433 ms
 source | count 
--------+-------
 S03    |  5424
(1 row)

Time: 439.174 ms
```

## s3-a.txt
```
SET
SET
Timing is on.
 n_upi_strings | dist 
---------------+------
          5591 |  151
(1 row)

Time: 102.699 ms
    tbl    |         conname         | contype |                                              def                                              
-----------+-------------------------+---------+-----------------------------------------------------------------------------------------------
 buildings | buildings_upi_khuon     | c       | CHECK ((upi ~ '^urn:onehub:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$'::text))
 buildings | buildings_upi_khop_khoa | c       | CHECK ((upi = ((('urn:onehub:upi:1:VN:'::text || iso_region) || ':'::text) || building_key)))
(2 rows)

Time: 13.560 ms
     typname      |      nspname       |                                        pg_get_constraintdef                                        
------------------+--------------------+----------------------------------------------------------------------------------------------------
 cardinal_number  | information_schema | CHECK ((VALUE >= 0))
 character_data   | information_schema | 
 sql_identifier   | information_schema | 
 time_stamp       | information_schema | 
 yes_or_no        | information_schema | CHECK (((VALUE)::text = ANY ((ARRAY['YES'::character varying, 'NO'::character varying])::text[])))
 topoelement      | topology           | CHECK (((array_upper(VALUE, 2) IS NULL) AND (array_upper(VALUE, 1) = 2)))
 topoelement      | topology           | CHECK (((VALUE)[2] > 0))
 topoelement      | topology           | CHECK ((array_lower(VALUE, 1) = 1))
 topoelementarray | topology           | CHECK (((array_upper(VALUE, 2) = 2) AND (array_upper(VALUE, 3) IS NULL)))
(9 rows)

Time: 1.643 ms
 nspname | proname | args | len 
---------+---------+------+-----
(0 rows)

Time: 10.715 ms
 adrelid | pg_get_expr 
---------+-------------
(0 rows)

Time: 2.762 ms
 schemaname |      viewname       | has_onehub 
------------+---------------------+------------
 public     | offer_building      | f
 public     | offer_registry_link | f
 public     | offer_unit          | f
 public     | registry_buildings  | f
(4 rows)

Time: 75.976 ms
 schemaname | tablename | indexname | indexdef 
------------+-----------+-----------+----------
(0 rows)

Time: 20.052 ms
```

## s3-b.txt
```
SET
SET
Timing is on.
 conname | conrelid | confrelid | pg_get_constraintdef 
---------+----------+-----------+----------------------
(0 rows)

Time: 3.168 ms
 schemaname | tablename |     indexname     |                                  indexdef                                   
------------+-----------+-------------------+-----------------------------------------------------------------------------
 public     | buildings | buildings_upi_key | CREATE UNIQUE INDEX buildings_upi_key ON public.buildings USING btree (upi)
(1 row)

Time: 23.652 ms
        tbl         |              tgname               |                                                                                                 pg_get_triggerdef                                                                                                  
--------------------+-----------------------------------+--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
 sale_offer_records | history_doi_gia                   | CREATE TRIGGER history_doi_gia AFTER UPDATE OF price_vnd ON public.sale_offer_records FOR EACH ROW WHEN ((old.price_vnd IS DISTINCT FROM new.price_vnd)) EXECUTE FUNCTION history_doi_gia()
 sale_offer_records | history_doi_trang_thai            | CREATE TRIGGER history_doi_trang_thai AFTER UPDATE OF offer_status ON public.sale_offer_records FOR EACH ROW WHEN ((old.offer_status IS DISTINCT FROM new.offer_status)) EXECUTE FUNCTION history_doi_trang_thai()
 sale_offer_records | history_tin_moi                   | CREATE TRIGGER history_tin_moi AFTER INSERT ON public.sale_offer_records FOR EACH ROW EXECUTE FUNCTION history_tin_moi()
 sale_offer_records | sale_offer_records_chieu_view_170 | CREATE TRIGGER sale_offer_records_chieu_view_170 BEFORE INSERT OR UPDATE OF field_provenance ON public.sale_offer_records FOR EACH ROW EXECUTE FUNCTION sale_offer_records_chieu_view_170()
 field_assertions   | field_assertions_dai_154          | CREATE TRIGGER field_assertions_dai_154 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_dai_154()
 field_assertions   | field_assertions_gia_tri_061      | CREATE TRIGGER field_assertions_gia_tri_061 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_061()
 field_assertions   | field_assertions_gia_tri_095      | CREATE TRIGGER field_assertions_gia_tri_095 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_095()
 field_assertions   | field_assertions_gia_tri_113      | CREATE TRIGGER field_assertions_gia_tri_113 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_113()
 field_assertions   | field_assertions_gia_tri_169      | CREATE TRIGGER field_assertions_gia_tri_169 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_169()
 field_assertions   | field_assertions_gia_tri_170      | CREATE TRIGGER field_assertions_gia_tri_170 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_gia_tri_170()
 field_assertions   | field_assertions_guard            | CREATE TRIGGER field_assertions_guard BEFORE INSERT OR DELETE OR UPDATE ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_guard()
 field_assertions   | field_assertions_no_truncate      | CREATE TRIGGER field_assertions_no_truncate BEFORE TRUNCATE ON public.field_assertions FOR EACH STATEMENT EXECUTE FUNCTION field_assertions_no_truncate()
 field_assertions   | field_assertions_node_162         | CREATE TRIGGER field_assertions_node_162 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_node_162()
 field_assertions   | field_assertions_vat_the_082      | CREATE TRIGGER field_assertions_vat_the_082 BEFORE INSERT ON public.field_assertions FOR EACH ROW EXECUTE FUNCTION field_assertions_vat_the_082()
 buildings          | buildings_chi_them_dong           | CREATE TRIGGER buildings_chi_them_dong BEFORE DELETE OR UPDATE ON public.buildings FOR EACH ROW EXECUTE FUNCTION vat_the_chi_them()
 buildings          | buildings_chi_them_truncate       | CREATE TRIGGER buildings_chi_them_truncate BEFORE TRUNCATE ON public.buildings FOR EACH STATEMENT EXECUTE FUNCTION vat_the_chi_them()
 buildings          | buildings_gop_chk                 | CREATE TRIGGER buildings_gop_chk BEFORE INSERT OR UPDATE ON public.buildings FOR EACH ROW EXECUTE FUNCTION vat_the_gop_chk()
 stacks             | stacks_chi_them_dong              | CREATE TRIGGER stacks_chi_them_dong BEFORE DELETE OR UPDATE ON public.stacks FOR EACH ROW EXECUTE FUNCTION vat_the_chi_them()
 stacks             | stacks_chi_them_truncate          | CREATE TRIGGER stacks_chi_them_truncate BEFORE TRUNCATE ON public.stacks FOR EACH STATEMENT EXECUTE FUNCTION vat_the_chi_them()
 stacks             | stacks_gop_chk                    | CREATE TRIGGER stacks_gop_chk BEFORE INSERT OR UPDATE ON public.stacks FOR EACH ROW EXECUTE FUNCTION vat_the_gop_chk()
 units              | units_chi_them_dong               | CREATE TRIGGER units_chi_them_dong BEFORE DELETE OR UPDATE ON public.units FOR EACH ROW EXECUTE FUNCTION vat_the_chi_them()
 units              | units_chi_them_truncate           | CREATE TRIGGER units_chi_them_truncate BEFORE TRUNCATE ON public.units FOR EACH STATEMENT EXECUTE FUNCTION vat_the_chi_them()
 units              | units_gop_chk                     | CREATE TRIGGER units_gop_chk BEFORE INSERT OR UPDATE ON public.units FOR EACH ROW EXECUTE FUNCTION vat_the_gop_chk()
(23 rows)

Time: 0.769 ms
 nspname |           proname            | pg_get_function_identity_arguments 
---------+------------------------------+------------------------------------
 public  | field_assertions_vat_the_082 | 
(1 row)

Time: 5.347 ms
                                                 pg_get_functiondef                                                 
--------------------------------------------------------------------------------------------------------------------
 CREATE OR REPLACE FUNCTION public.assertion_value_key(p_value text)                                               +
  RETURNS text                                                                                                     +
  LANGUAGE sql                                                                                                     +
  IMMUTABLE                                                                                                        +
 AS $function$                                                                                                     +
   SELECT CASE WHEN btrim(p_value) ~ '^[0-9]+$' THEN (btrim(p_value)::numeric)::text ELSE lower(btrim(p_value)) END+
 $function$                                                                                                        +
 
(1 row)

Time: 0.238 ms
```

## s4.txt
```
SET
SET
Timing is on.
 units  | sub_stack_floor | sub_eq_unit_key | active 
--------+-----------------+-----------------+--------
 325579 |          297283 |           28296 | 325577
(1 row)

Time: 15.536 ms
 fa_sub_id | live  | urn 
-----------+-------+-----
     17067 | 16638 |   0
(1 row)

Time: 141.547 ms
   n   | upi_nn | old  | sub_nn 
-------+--------+------+--------
 31024 |   5195 | 5195 |    936
(1 row)

Time: 4467.983 ms (00:04.468)
  n  | old 
-----+-----
 938 | 938
(1 row)

Time: 113.516 ms
 table_name 
------------
(0 rows)

Time: 2.373 ms
```

## Quét rộng (scan_out.txt)
```
SET
SET
Output format is unaligned.
ERROR:  syntax error at or near "iming"
LINE 1: iming on
        ^
public.buildings|938|upi|938|938
public.field_assertions|3843176|value|79132|79132
public.field_assertions|3843176|value_key|79132|79132
public.sale_offer_records|212034|field_provenance|0|5424
```

## Cột bị bỏ qua
```
Output format is unaligned.
Field separator is "|".
public|field_assertions|3620752|evidence|jsonb|skip_json>2M
public|stg_calendar|11288353|available|text|skip>5M
public|stg_calendar|11288353|date|text|skip>5M
public|stg_calendar|11288353|listing_id|text|skip>5M
public|stg_calendar|11288353|maximum_nights|text|skip>5M
public|stg_calendar|11288353|minimum_nights|text|skip>5M
```

## Câu lệnh quét rộng: xem scan.sql, gen.sql cùng thư mục

Câu quét nay sống ở pipeline/lib/quet-tien-to-upi.mjs (PB37 Task 2).
