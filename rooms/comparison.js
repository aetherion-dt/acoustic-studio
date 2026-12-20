"use strict";
// Compare like quantities. The decay proxy is a ratio of mean powers,
// not a conversion between the phone reading and an absolute RT.
const Comparison=(()=>{
 const metrics={
   tail_db:{ko:"간편 측정 · 후반/초반",en:"Phone · late/early",unit:"dB",lo:-150,hi:0,dp:1},
   background_dba:{ko:"배경 소음",en:"Background",unit:"dBA",lo:0,hi:150,dp:1},
   rt_s:{ko:"중역 잔향 시간",en:"Mid-band RT",unit:"s",lo:.01,hi:30,dp:2}
 };
 const has=(obj,k)=>Object.prototype.hasOwnProperty.call(obj,k);
 function prediction(room,k){
   if(k==="background_dba")return room.noise;
   if(k==="rt_s")return room.rt;
   if(k!=="tail_db"||!(room.rt>0))throw Error("metric");
   const a=6*Math.LN10/room.rt;
   const logMean=(start,duration)=>-a*start+Math.log(-Math.expm1(-a*duration)/(a*duration));
   return 10/Math.LN10*(logMean(.08,.16)-logMean(.02,.06));
 }
 function value(raw,k){
   if(!has(metrics,k))throw Error("metric");
   const text=String(raw).trim().replace("−","-").replace(",",".");
   if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(text))throw Error("number");
   const n=Number(text),m=metrics[k];
   if(!Number.isFinite(n)||n<m.lo||n>m.hi)throw Error("range");
   return n;
 }
 function split(line,sep){
   const cells=[];let field="",quoted=false,end=false;
   for(let i=0;i<line.length;i++){
     const ch=line[i];
     if(quoted){
       if(ch!=='"')field+=ch;
       else if(line[i+1]==='"'){field+='"';i++}
       else{quoted=false;end=true}
     }else if(ch===sep){cells.push(field.trim());field="";end=false}
     else if(ch==='"'&&!field.trim()&&!end){field="";quoted=true}
     else if(ch==='"'||(end&&ch.trim()))throw Error("csv");
     else field+=ch;
   }
   if(quoted)throw Error("csv");
   cells.push(field.trim());return cells;
 }
 function fail(code,details={}){
   throw Object.assign(Error(code),details);
 }
 function instant(raw){
   // Require an explicit offset. Date.parse alone normalizes e.g. 30 February.
   const match=/^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/.exec(raw);
   const ms=Date.parse(raw);
   if(!match||!Number.isFinite(ms)||new Date(match[1]+"T00:00:00Z").toISOString().slice(0,10)!==match[1])fail("time");
   return ms;
 }
 function checkSeries(rows,prior){
   const latest=new Map(),seen=new Map();
   function remember(r,check){
     const key=[r.index,r.metric,r.source].join("/");
     const timed=r.timestamp!=null;
     const id=key+(timed?"/t"+r.timestamp:"/v"+r.value);
     if(check&&seen.has(id))fail(timed?"duplicateTime":"duplicateRow",{line:r.line,firstLine:seen.get(id)});
     seen.set(id,check?r.line:null);
     if(!timed)return;
     const last=latest.get(key);
     if(check&&r.timestamp<last)fail("reverse",{line:r.line});
     latest.set(key,Math.max(last??-Infinity,r.timestamp));
   }
   for(const r of prior)remember(r,false);
   for(const r of rows)remember(r,true);
 }
 function parse(text,rooms,prior=[]){
   if(text.length>131072)fail("size");
   const lines=text.replace(/^\uFEFF/,"").split(/\r\n?|\n/);
   const sep=lines[0].includes(";")?";":",";
   const required=["room","metric","value","source"],allowed=[...required,"timestamp","unit"];
   let head;
   try{head=split(lines[0],sep).map(v=>v.toLowerCase())}catch{fail("csv",{line:1})}
   const missing=required.filter(k=>!head.includes(k));
   if(missing.length)fail("header",{line:1,fields:missing.join(", ")});
   if(head.some(k=>!allowed.includes(k))||new Set(head).size!==head.length)fail("columns",{line:1});
   const rows=[],unitLines=new Map();
   for(let i=1;i<lines.length;i++){
     if(!lines[i].trim())continue;
     try{
       if(rows.length>=100)fail("size");
       const cells=split(lines[i],sep);
       if(cells.length!==head.length)fail("count",{expected:head.length,actual:cells.length});
       const get=k=>cells[head.indexOf(k)];
       const blank=head.filter(k=>!get(k));
       if(blank.length)fail("blank",{fields:blank.join(", ")});
       const index=rooms.findIndex(r=>r.name===get("room"));
       if(index<0)fail("room");
       const metric=get("metric").toLowerCase(),source=get("source").toLowerCase();
       if(source!=="synthetic"&&source!=="user")fail("source");
       if(!has(metrics,metric))fail("metric");
       const expected=metrics[metric].unit;
       const actual=get("unit");
       if(actual!==undefined){
         if(actual!==expected)fail("unit",{metric,expected,actual,firstLine:unitLines.get(metric)});
         if(!unitLines.has(metric))unitLines.set(metric,i+1);
       }
       if(/[a-zA-Z%가-힣]/.test(get("value")))fail("suffix",{expected});
       const row={index,metric,value:value(get("value"),metric),source,line:i+1};
       if(head.includes("timestamp"))row.timestamp=instant(get("timestamp"));
       rows.push(row);
     }catch(err){err.line=i+1;throw err}
   }
   if(!rows.length)fail("empty");
   checkSeries(rows,prior);
   return rows.map(({line,...r})=>r);
 }
 function compare(room,entry){
   const expected=prediction(room,entry.metric);
   return {expected,delta:entry.value-expected};
 }
 return {metrics,prediction,value,parse,compare};
})();
if(typeof module!=="undefined")module.exports=Comparison;
