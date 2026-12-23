// LapLab pure logic. No DOM. Imported by app.js and tests.mjs.
export const TRACKS = {
  ingest: { name: "Ingest", unit: "log lines", official: "310,000 web server log lines. Counts, p50, p95, p99 and 5xx rate per endpoint and hour.",
    opts: [["singlePass","Single pass, no re-read"],["sliceParse","Slice fields, skip regex"],["hashAgg","Hash aggregate in place"],["bucketPct","Bucket latencies, sort once"]] },
  index: { name: "Index", unit: "documents", official: "Index 25,000 documents, then answer 5,000 Boolean and exact-phrase queries.",
    opts: [["inverted","Inverted index, not scan"],["postings","Sorted postings, intersect small first"],["phrasePos","Positions only where phrases need them"],["earlyExit","Stop at first empty intersection"]] },
  join: { name: "Join", unit: "records", official: "Parse a hostile CSV (quoted commas, embedded newlines, mixed endings, stray BOMs) and join 332,000 records to 200,000 regions.",
    opts: [["hashJoin","Hash the small side once"],["stateParser","State machine parser, no split on commas"],["intern","Intern repeated region keys"],["streamOut","Stream output, do not hold it all"]] },
  traverse: { name: "Traverse", unit: "nodes", official: "Load a graph of 174,051 nodes and 500,000 edges, then answer 200 shortest-path queries.",
    opts: [["adjArray","Flat adjacency arrays"],["bidirectional","Bidirectional search"],["intIds","Integer ids, no string keys in the loop"],["reuseQueue","Reuse queue and visited stamps"]] },
};
export const LANGS = {
  Lua:{runtime:"PUC Lua 5.4, LuaJIT banned",slow:1.0}, Perl:{runtime:"Stock perl, no XS",slow:1.35},
  Tcl:{runtime:"tclsh, no C extensions",slow:2.6}, Bash:{runtime:"Builtins only",slow:4.2},
  AWK:{runtime:"mawk",slow:1.6}, Ruby:{runtime:"CRuby, YJIT off",slow:1.25},
  PHP:{runtime:"Zend VM, OPcache JIT off",slow:1.15}, Prolog:{runtime:"SWI-Prolog",slow:2.2},
};
export const BANNED = ["jit","ffi","native","subprocess","shell-out","c extension","xs module"];

export function checkBanned(text=""){
  const t = String(text).toLowerCase();
  return BANNED.filter(b => t.includes(b));
}
// Deterministic synthetic data so a lap is reproducible.
export function rng(seed=42){ let s=seed>>>0; return ()=>{ s=(s*1664525+1013904223)>>>0; return s/4294967296; }; }

export function makeLogs(n, seed=7){
  const r=rng(seed), eps=["/api/feed","/api/pay","/search","/login","/img/logo","/api/orders"];
  const lines=new Array(n);
  for(let i=0;i<n;i++){ const ep=eps[(r()*eps.length)|0], hr=(r()*24)|0;
    const lat=Math.round(5+Math.pow(r(),2.2)*900), st=r()<0.04?500+((r()*4)|0):200;
    lines[i]=`${hr} ${ep} ${st} ${lat}`; }
  return lines;
}
export function ingestNaive(lines){ // regex + collect + sort per group, the snail shape
  const groups={};
  for(const line of lines){ const m=line.match(/^(\d+) (\S+) (\d+) (\d+)$/); if(!m) continue;
    const k=m[2]+"|"+m[1]; (groups[k]??=[]).push({st:+m[3],lat:+m[4]}); }
  let out=0; for(const k in groups){ const a=groups[k].sort((x,y)=>x.lat-y.lat);
    out+=a.length + a[(a.length*0.95)|0].lat + a.filter(x=>x.st>=500).length; }
  return out;
}
export function ingestFast(lines){ // slice parse + hash aggregate + latency buckets
  const groups=new Map();
  for(const line of lines){
    const s1=line.indexOf(" "), s2=line.indexOf(" ",s1+1), s3=line.indexOf(" ",s2+1);
    const hr=line.slice(0,s1), ep=line.slice(s1+1,s2);
    const st=+line.slice(s2+1,s3), lat=+line.slice(s3+1);
    const k=ep+"|"+hr; let g=groups.get(k);
    if(!g){ g={n:0,err:0,buckets:new Uint32Array(64)}; groups.set(k,g); }
    g.n++; if(st>=500)g.err++; g.buckets[Math.min(63,lat>>4)]++;
  }
  let out=0; for(const g of groups.values()){ let seen=0,p95=0;
    for(let b=0;b<64;b++){ seen+=g.buckets[b]; if(seen>=g.n*0.95){p95=b*16;break;} }
    out+=g.n+p95+g.err; }
  return out;
}
export function makeDocs(n,seed=11){ const r=rng(seed), words="speed lap track engine query index graph join parse cache buffer vector hash stream".split(" ");
  return Array.from({length:n},()=>Array.from({length:14},()=>words[(r()*words.length)|0]).join(" ")); }
export function indexNaive(docs,queries){ let hits=0;
  for(const q of queries) for(const d of docs) if(q.every(w=>d.includes(w))) hits++; return hits; }
export function indexFast(docs,queries){ const inv=new Map();
  docs.forEach((d,i)=>{ for(const w of new Set(d.split(" "))){ (inv.get(w)??inv.set(w,[]).get(w)).push(i); } });
  let hits=0;
  for(const q of queries){ const lists=q.map(w=>inv.get(w)||[]).sort((a,b)=>a.length-b.length);
    if(!lists.length||!lists[0].length) continue;
    const sets=lists.slice(1).map(l=>new Set(l));
    for(const id of lists[0]) if(sets.every(s=>s.has(id))) hits++; }
  return hits; }
export function joinNaive(records,regions){ let hits=0;
  for(const rec of records) for(const reg of regions) if(rec===reg){hits++;break;} return hits; }
export function joinFast(records,regions){ const set=new Set(regions); let hits=0;
  for(const rec of records) if(set.has(rec)) hits++; return hits; }
export function makeGraph(nodes,edges,seed=13){ const r=rng(seed), adj=Array.from({length:nodes},()=>[]);
  for(let i=1;i<nodes;i++){ const p=(r()*i)|0; adj[i].push(p); adj[p].push(i); }
  for(let e=nodes;e<edges;e++){ const a=(r()*nodes)|0,b=(r()*nodes)|0; if(a!==b){adj[a].push(b);adj[b].push(a);} }
  return adj; }
export function bfsNaive(adj,src,dst){ const dist=new Array(adj.length).fill(-1), q=[src]; dist[src]=0;
  while(q.length){ const cur=q.shift(); if(cur===dst) return dist[cur];
    for(const nb of adj[cur]) if(dist[nb]<0){dist[nb]=dist[cur]+1;q.push(nb);} } return -1; }
export function bfsFast(adj,src,dst){ if(src===dst)return 0;
  const seenF=new Int32Array(adj.length).fill(-1), seenB=new Int32Array(adj.length).fill(-1);
  let frontF=[src],frontB=[dst]; seenF[src]=0; seenB[dst]=0;
  while(frontF.length&&frontB.length){
    const step=(front,seen,other)=>{ const next=[];
      for(const cur of front) for(const nb of adj[cur]){ if(other[nb]>=0) return seen[cur]+1+other[nb];
        if(seen[nb]<0){seen[nb]=seen[cur]+1;next.push(nb);} }
      front.length=0; front.push(...next); return -1; };
    let hit=step(frontF,seenF,seenB); if(hit>=0)return hit;
    hit=step(frontB,seenB,seenF); if(hit>=0)return hit;
  } return -1; }

// Score model mirrors the public shape only: 0-100 per track from time,
// memory and code size. It is a planning model, not official scoring.
export function scoreLap({speedup,optCount,codeBytes}){
  const time=Math.max(0,Math.min(70, 18+Math.log2(Math.max(1,speedup))*17));
  const memory=Math.max(2,Math.min(18, 6+optCount*3));
  const size=Math.max(1,Math.min(12, 13-codeBytes/220));
  const total=Math.round(time+memory+size);
  return {time:Math.round(time),memory:Math.round(memory),size:Math.round(size),total,
    mph:Math.round(28+total*1.72)}; // display speed, capped by the 200 mph race idea
}
export function grandChelem(langsUsed){ return new Set(langsUsed).size>=4; }
export function yamlSnippet({team="our-team",agent="Muse",picks}){
  const rows=Object.entries(picks).map(([t,l])=>`  ${t}: ${l.toLowerCase()}`).join("\n");
  return `# Prep draft only. Confirm the real schema when specs go public on 27 Jan 2027.\nteam: ${team}\nagent: ${agent}\ntracks:\n${rows}\n`;
}
export function verdict(speedup,optCount){
  if(speedup>=4) return "Strong lap. Now check memory and code size before you push. A fast lap that balloons memory still loses points.";
  if(speedup>=1.8) return "Real gain. Profile again and attack the next hot spot instead of polishing this one.";
  if(optCount===0) return "That is the snail shape. Turn on one optimisation and run the same data again.";
  return "Small gain on this data. Either the hot spot is elsewhere, or the input is too small to show it. Raise the scale and rerun.";
}
