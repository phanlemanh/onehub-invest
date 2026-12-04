// máy chủ Postgres giả: nhận mọi kết nối, trả lời tối thiểu. Tiến trình riêng.
import net from "node:net";
const m=(t,b=Buffer.alloc(0))=>{const h=Buffer.alloc(5);h.write(t);h.writeInt32BE(b.length+4,1);return Buffer.concat([h,b]);};
const R=m("R",Buffer.from([0,0,0,0])),Z=m("Z",Buffer.from("I")),C=m("C",Buffer.from("OK\0"));
let mo=0;
net.createServer(s=>{mo++;s.on("error",()=>{});s.on("close",()=>mo--);let dau=true;s.on("data",d=>{if(dau){dau=false;setTimeout(()=>s.write(Buffer.concat([R,Z])),Math.random()*6);return;}
 if(d[0]===0x51)setTimeout(()=>s.write(Buffer.concat([C,Z])),Math.random()*6);else if(d[0]===0x58)s.end();});}).listen(0,"127.0.0.1",function(){console.log(this.address().port)});
