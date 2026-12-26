import { readFileSync } from "node:fs"; import os from "node:os"; import path from "node:path";
// thu-luat.mjs — BT33, bước phạm vi: chạy thử luật §4 của thiết kế trên nhật ký thật và trên chuỗi dựng. Chỉ đọc, không DB, không phải mã sản phẩm.
const P="../../../pipeline/so-luot-chay/";
const { docLog } = await import(P+"doc.mjs"); const { ganLuot } = await import(P+"gom.mjs"); const { MUC } = await import(P+"job-theo-lich.mjs");
const { docLich, giaiTen, logCua, tenThat } = await import(P+"lich.mjs");
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const PH=60_000, H2=2*3600_000;
function moiLuat(moi,{cuoi=null,steps,oldSteps=null,shortForms=[]}){
  const dang=[...shortForms,...(oldSteps?[oldSteps]:[])]; const dai=[steps,...dang];
  const doan=(d)=>dai.some(x=>x.length>d.length&&eq(x.slice(0,d.length),d));
  let conCu=oldSteps!==null; const bm=new Set(oldSteps?steps.filter(s=>!oldSteps.includes(s)):[]);
  let l=cuoi, n=l?.n??0;
  const no=(r)=>steps.indexOf(r.step)+1||null;
  return moi.map((r,i)=>{
    const so=no(r); const nghi=l?.endedAt&&r.startedAt?r.startedAt-l.endedAt:null;
    let mo=l===null||(nghi!==null&&nghi>H2)||(so!==null&&l.max!==null&&so<=l.max);
    if(!mo&&l.max===null) mo=l.day.includes(r.step)||(nghi!==null&&nghi>PH);          // lượt chỉ có bước lạ
    else if(!mo&&so===null&&nghi!==null){
      const ke=moi.slice(i+1).find(x=>no(x)!==null);
      const keMo=ke&&no(ke)<=l.max;
      if(nghi>PH) mo=l.ket||Boolean(keMo);
      else if(keMo){ const s=moi[i+1]; const sau=s.startedAt&&r.endedAt?s.startedAt-r.endedAt:null; mo=sau!==null&&sau<nghi; }
    }
    if(mo){ n+=1; l={n,max:null,endedAt:null,day:[],khai:[],ket:false}; }
    l.max=so??l.max; l.endedAt=r.endedAt; l.day=[...l.day,r.step]; if(so) l.khai=[...l.khai,r.step]; if(bm.has(r.step)) conCu=false;
    const k=l.khai; const khop=eq(k,steps)||shortForms.some(d=>eq(d,k))||(conCu&&oldSteps&&eq(k,oldSteps));
    l.ket=khop&&(!doan(k)||Boolean(r.dau)); l={...l};
    return {...r,n:l.n,ket:l.ket,l};
  });
}
// 1. nhật ký thật: ranh giới lượt có bằng luật hôm nay không
const lich=docLich(path.join(os.homedir(),"Library/LaunchAgents"));
for(const kh of MUC){ const b=readFileSync(logCua(kh,lich,path.join(os.homedir(),"dev/onehub-invest"))); const {rows}=docLog(b,tenThat(b,kh.job)??kh.job);
  const t=[...new Set(rows.map(r=>r.step))]; const o={steps:giaiTen(kh.steps,t),oldSteps:kh.oldSteps&&giaiTen(kh.oldSteps,t),shortForms:kh.shortForms?.map(d=>giaiTen(d,t))};
  const cu=ganLuot(rows,{cuoi:null,daCo:new Set(),...o}), m=moiLuat(rows,o); let lech=0; const rg=(x,i,f)=>i===0||f(x[i])!==f(x[i-1]);
  rows.forEach((_,i)=>{ if(rg(cu,i,r=>r.runKey)!==rg(m,i,r=>r.n)) lech++; });
  const cuoi=(ds,f)=>ds.filter((r,i)=>i===ds.length-1||f(ds[i+1])!==f(r)); const a=cuoi(cu,r=>r.runKey),c=cuoi(m,r=>r.n);
  console.log(kh.ten??kh.schedule,"dòng",rows.length,"· khác ranh giới",lech,"· khác dấu kết ở cuối lượt",a.filter((r,i)=>r.endsRun!==c[i].ket).length); }
// 2. chuỗi dựng: đồng bộ máy chủ
const cs=MUC.find(m=>m.schedule==="cloud-sync"); const A=cs.steps; const o={steps:A,shortForms:cs.shortForms};
const T0=Date.UTC(2026,11,25,3,0,0); const luot=(at,ds,hong)=>ds.map((s,i)=>({step:s,startedAt:new Date(T0+at*1000+i*1000),endedAt:new Date(T0+at*1000+i*1000+1000),ma:hong===s?1:0}));
const ra=(rows)=>{ const g=new Map(); for(const r of rows){ if(!g.has(r.n)) g.set(r.n,[]); g.get(r.n).push(r);} return [...g.values()].map(d=>d.some(r=>r.ma)?"hỏng":(new Set(d.filter(r=>A.includes(r.step)).map(r=>r.step)).size===11||d.at(-1).ket)?"xong":"dở").join(" ");};
const tungDong=(rows)=>{ let c=null; const kq=[]; for(const r of rows){ const [x]=moiLuat([r],{...o,cuoi:c}); c=x.l; kq.push(x);} return kq; };
const X="X"; const ca={
 "đủ, X đầu tốt": [...luot(0,A),...luot(900,[X,...A])],
 "đủ, X đầu hỏng rồi chạy tiếp, đủ có X": [...luot(0,A),...luot(900,[X,...A],X),...luot(1800,[X,...A])],
 "đủ, X hỏng dừng, X hỏng dừng, đủ có X (sau 75 phút)": [...luot(0,A),...luot(900,[X],X),...luot(1800,[X],X),...luot(5400,[X,...A])],
 "đủ, X hỏng dừng, đủ không X": [...luot(0,A),...luot(900,[X],X),...luot(1800,A)],
 "đủ, 13 giây, X hỏng rồi chạy tiếp": [...luot(0,A),...luot(24,[X,...A],X)],
 "đủ, 13 giây, X hỏng dừng": [...luot(0,A),...luot(24,[X],X)],
 "dở 5 bước, X đầu tốt đủ": [...luot(0,A.slice(0,5)),...luot(900,[X,...A])],
 "dở 5 bước, X hỏng dừng": [...luot(0,A.slice(0,5)),...luot(900,[X],X)],
 "X giữa, hỏng": [...luot(0,[...A.slice(0,5),X,...A.slice(5)],X)],
 "X cuối, hỏng": [...luot(0,[...A,X],X)],
 "một bước, X đầu lượt kế": [...luot(0,["sync-cloud"]),...luot(900,[X,...A])],
 "hai bước lạ đầu lượt": [...luot(0,A),...luot(900,[X,"Y",...A],"Y")],
 "một bước, 300 giây, X nối đuôi hỏng": [...luot(0,["sync-cloud"]),...luot(301,[X],X)],
};
for(const [k,v] of Object.entries(ca)) console.log(k,"→ gộp:",ra(moiLuat(v,o)),"| từng dòng:",ra(tungDong(v)),"| luật hôm nay:",ra(ganLuot(v,{cuoi:null,daCo:new Set(),...o}).map(r=>({...r,n:r.runKey,ket:r.endsRun}))));
