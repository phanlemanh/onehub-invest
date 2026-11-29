-- dem-phu-ca.sql — bảng phủ ca DV5 (phuong-khong-trai-du-an): tin S03 theo dự án × quan hệ khu vực ↔ tỉnh dự án × nguồn × phường kế thừa.
-- Chỉ đọc. Chạy: PGOPTIONS='-c default_transaction_read_only=on' psql "$DATABASE_URL" -At -F '|' -f dem-phu-ca.sql
with b as (
 select o.offer_id, o.area_id, o.phuong_raw, oa.region_type ort,
   coalesce(case when oa.region_type='market' then oa.id end, oa.parent_id) oprov,
   p.status pst,
   (select array_agg(distinct coalesce(case when a.region_type='market' then a.id end, a.parent_id)) from areas a where a.id=any(n.area_ids)) pprov,
   (select array_agg(distinct a.id) from areas a where a.id=any(n.area_ids) and a.region_type='submarket') pward,
   o.field_provenance->'area_id' fp,
   (select count(distinct fa.value) from field_assertions fa join areas aw on aw.id=fa.value and aw.region_type='submarket'
     where fa.subject_key = any(offer_subject_keys(r.source, r.originating_system_key, r.post_ids)) and fa.retracted_at is null
       and fa.field='area_id' and fa.method='registry_inherit') n_ke
 from sale_offers o join sale_offer_records r using(offer_id)
 left join offer_project p on p.offer_id=o.offer_id
 left join asset_nodes n on n.id=p.project_node_id
 left join areas oa on oa.id=o.area_id
 where o.source='S03'),
c as (select *,
  case when pst is null then 'khong_du_an' when pst='xung_dot' then 'xung_dot'
       when pprov is null then 'du_an_khong_vung'
       when area_id is null then 'trong'
       when not (oprov = any(pprov)) then 'khac_tinh'
       when ort='market' then 'tinh_dung'
       when cardinality(pward)=1 and area_id<>pward[1] then 'khac_phuong_cung_tinh'
       when area_id = any(pward) then 'dung_phuong'
       else 'phuong_cung_tinh_du_an_nhieu_phuong' end quan_he,
  case when fp->>'nguon'='du-an' then 'ke_thua_da_ap' when phuong_raw is not null then 'chu_bai'
       when ort='market' then 'tinh_nhom' when area_id is null then 'trong' else 'khac' end nguon_g
 from b)
select quan_he, nguon_g, coalesce(ort,'-') ort, n_ke, count(*) from c group by 1,2,3,4 order by 1,2,3,4;
