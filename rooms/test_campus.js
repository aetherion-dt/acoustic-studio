const assert=require("node:assert/strict"),c=require("./campus");
const start=performance.now(),db=c.build();
console.log("Build ms",Math.round(performance.now()-start));
for(const [key,size] of Object.entries({seats:12000,rooms:600,zones:1800,floors:100})){
 const rows=db[key];
 assert.equal(rows.length,size);
 assert.equal(new Set(rows.map(r=>r.id)).size,size);
 assert(rows.every((r,i)=>r.low<r.level&&r.level<r.high&&(!i||r.level>=rows[i-1].level)));
}
for(const [building,n] of Object.entries({A:20,B:32,C:48})){
 for(let i=1;i<=n;i++){
  const rows=c.find(db.seats,building,i,"");
  assert.equal(rows.length,120);
  const expected=10*Math.log10(rows.reduce((sum,r)=>sum+10**(r.level/10),0)/120);
  assert(Math.abs(expected-c.find(db.floors,building,i,"")[0].level)<1e-9);
  assert.equal(c.find(db.zones,building,i,"").length,18);
  assert.equal(c.find(db.rooms,building,i,"").length,6);
 }
 assert.equal(c.find(db.seats,building,n+1,"").length,0);
}
const times=[];
for(let i=0;i<500;i++){
 const t=performance.now();
 assert.equal(c.find(db.seats,"",""," c48-z01-03 ").length,1);
 times.push(performance.now()-t);
}
console.log("500 searches p95 ms",times.sort((a,b)=>a-b)[474].toFixed(3));
