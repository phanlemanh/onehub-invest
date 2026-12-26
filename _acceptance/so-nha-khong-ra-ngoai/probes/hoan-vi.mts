/** PB43: quét mọi thứ tự ghép số nhà, tên đường, tổ, phường, thành phố, lời tả với ba kiểu ngăn cách; in số ô sai theo nhóm. Không chạm DB, không có ngưỡng: số ghi ở luot-cham-2.md. */
const f=((m:any)=>m.tenDuong)(await import(new URL("../../../data-api/src/lib/ten-duong.ts", import.meta.url).href));
const TEN=["Lê Lợi","Đường số 9","đường 30/4","Bàu Cát 4","D2","Đường Phan Văn Hớn"], SO=["871","871/64","số 871","871A","hẻm 871","hẻm 871/64","lô A871"];
const PHU:Record<string,string>={to:"Tổ 5",ph:"Phường 5",kp:"Khu phố 3",q:"Quận 3",tp:"Vũng Tàu",tinh:"Bình Dương",ta:"Mặt tiền"};
const perm=(a:string[]):string[][]=>a.length<2?[a]:a.flatMap((x,i)=>perm([...a.slice(0,i),...a.slice(i+1)]).map(p=>[x,...p]));
const keys=Object.keys(PHU), tap:string[][]=[[]]; for(const a of keys){tap.push([a]);for(const b of keys)if(a<b)tap.push([a,b]);}
let n=0;const g=new Map<string,{n:number,vd:string}>();let bo=0;
for(const t of tap)for(const p of perm(["T","X",...t]))for(const [sn,sep] of [["cách"," "],["phẩy",", "],["gạch"," - "]] as const)for(const ten of TEN)for(const x of SO){
  if(p.indexOf("ta")>=0&&p[p.indexOf("ta")+1]!=="T"&&p[p.indexOf("ta")+1]!=="X")continue;
  const o=p.map(k=>k==="T"?ten:k==="X"?x:PHU[k]).join(sep), r=f(o); n++;
  const it=p.indexOf("T"), ix=p.indexOf("X"); const tran=/^871A?$/.test(x);
  if(tran&&ix===it+1&&sn!=="phẩy"){bo++;continue;} // số trần sau tên: giữ theo phạm vi
  let l=""; if(r===null)l="trống"; else if(!r.toLowerCase().includes(ten.toLowerCase()))l="mất tên"; else if(/871|64/.test(r))l="còn số";
  if(l){const k=`${l} | ${sn} | ${p.join(" ")} `;const e=g.get(k);if(e)e.n++;else g.set(k,{n:1,vd:`${o} => ${r}`});}
}
let s=0;const l1=new Map<string,number>();for(const [k,e] of g){s+=e.n;const a=k.split(" | ")[0]+" "+k.split(" | ")[1];l1.set(a,(l1.get(a)??0)+e.n)}
console.log(n,"ô; bỏ",bo,"; sai",s,[...l1]);
for(const [k,e] of [...g].sort((a,b)=>b[1].n-a[1].n).slice(0,+(process.env.N??45)))console.log(e.n,k," vd ",e.vd);
