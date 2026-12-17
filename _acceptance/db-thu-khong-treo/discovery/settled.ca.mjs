import {before,after,test} from "node:test"; import pg from "pg";
import {taoDbThu,xoaDbThu} from "./pipeline/scripts/db-thu-dbv.mjs";
const db={};const TEN=k=>`oneinvest_dbv_x_${k}`;
async function moDb(k){const u=await taoDbThu(TEN(k));const c=new pg.Client({connectionString:u});await c.connect();db[k]=c;}
const K=["a","b","c","d","e","f"];
before(async()=>{try{const r=await Promise.allSettled(K.map(k=>moDb(k)));const h=r.find(x=>x.status==="rejected");if(h)throw h.reason;}catch(e){console.log("LOI",e.code,(e.errors??[e]).map(x=>x.message).join(" | "));throw e;}});
after(async()=>{for(const [k,c] of Object.entries(db)){await c.end().catch(()=>{});await xoaDbThu(TEN(k));}});
test("ca",()=>{});
