import assert from "node:assert";
import * as L from "./logic.mjs";
import {readFileSync} from "node:fs";
let n=0; const ok=(name,fn)=>{fn();n++;console.log("ok -",name);};

ok("index and join fast shapes match naive answers",()=>{
  const docs=L.makeDocs(300); assert.equal(L.indexFast(docs,[["speed","lap"],["graph","join"]]),
    L.indexNaive(docs,[["speed","lap"],["graph","join"]]));
  const regions=Array.from({length:500},(_,i)=>"region-"+i);
  const records=["region-1","region-999","region-499","nope"];
  assert.equal(L.joinFast(records,regions),L.joinNaive(records,regions));});
ok("bidirectional BFS matches naive BFS distances",()=>{
  const adj=L.makeGraph(600,1800);
  for(const [a,b] of [[0,599],[12,340],[77,78],[5,5]])
    assert.equal(L.bfsFast(adj,a,b),L.bfsNaive(adj,a,b));});
ok("ingest counts agree within bucket tolerance",()=>{
  const lines=L.makeLogs(20000), a=L.ingestNaive(lines), b=L.ingestFast(lines);
  assert.ok(Math.abs(a-b)/a<0.02,`naive ${a} fast ${b}`);});
ok("seeded data is reproducible",()=>assert.deepEqual(L.makeLogs(50),L.makeLogs(50)));
ok("banned approach language is flagged",()=>{
  assert.deepEqual(L.checkBanned("use LuaJIT with FFI"),["jit","ffi"]);
  assert.deepEqual(L.checkBanned("hash once, stream output"),[]);});
ok("score model stays inside 0 to 100 and 200 mph",()=>{
  for(const s of [1,2,8,80]){const r=L.scoreLap({speedup:s,optCount:4,codeBytes:1200});
    assert.ok(r.total>=0&&r.total<=100&&r.mph<=200);}});
ok("grand chelem needs four languages",()=>{
  assert.equal(L.grandChelem(["Lua","Perl","AWK","Tcl"]),true);
  assert.equal(L.grandChelem(["Lua","Lua","AWK","Tcl"]),false);});
ok("yaml draft carries the prep warning",()=>{
  const y=L.yamlSnippet({picks:{ingest:"Lua"}});
  assert.match(y,/Prep draft only/); assert.match(y,/ingest: lua/);});
ok("page has hamburger, proof and honest prep wording, no em dash",()=>{
  const html=readFileSync(new URL("./index.html",import.meta.url),"utf8");
  assert.match(html,/menuBtn/); assert.match(html,/Proof of functionality/);
  assert.match(html,/Not an entry/); assert.ok(!html.includes("—"));});
console.log(`\n${n} tests passed`);
