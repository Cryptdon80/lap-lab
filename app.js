import * as L from "./logic.mjs";
const $=id=>document.getElementById(id);
const menuBtn=$("menuBtn"),menu=$("menu");
menuBtn.onclick=()=>{const open=menu.classList.toggle("open");menuBtn.classList.toggle("open",open);
  menuBtn.setAttribute("aria-expanded",open);menuBtn.setAttribute("aria-label",open?"Close menu":"Open menu");menu.setAttribute("aria-hidden",!open);};
menu.querySelectorAll("a").forEach(a=>a.onclick=()=>menuBtn.click());
const tilt=$("tilt");
addEventListener("pointermove",e=>{const x=e.clientX/innerWidth-.5,y=e.clientY/innerHeight-.5;
  tilt.style.transform=`rotateY(${x*16}deg) rotateX(${-y*13}deg)`;});
document.querySelectorAll(".panel,.hero").forEach(el=>{el.classList.add("reveal");
  new IntersectionObserver(([e])=>e.isIntersecting&&el.classList.add("in")).observe(el);});

for(const [k,t] of Object.entries(L.TRACKS)) $("track").insertAdjacentHTML("beforeend",`<option value="${k}">${t.name}</option>`);
for(const name of Object.keys(L.LANGS)) $("lang").insertAdjacentHTML("beforeend",`<option>${name}</option>`);
$("trackGrid").innerHTML=Object.entries(L.TRACKS).map(([k,t])=>
  `<button class="card trackCard" data-track="${k}"><b>${t.name}</b><p>${t.official}</p></button>`).join("");
document.querySelectorAll(".trackCard").forEach(c=>c.onclick=()=>{$("track").value=c.dataset.track;sync();$("lab").scrollIntoView({behavior:"smooth"});});
const picks={ingest:"Lua",index:"Perl",join:"AWK",traverse:"Tcl"};
$("picks").innerHTML=Object.keys(L.TRACKS).map(k=>
  `<label>${L.TRACKS[k].name}<select data-pick="${k}">${Object.keys(L.LANGS).map(n=>`<option ${n===picks[k]?"selected":""}>${n}</option>`).join("")}</select></label>`).join("");
document.querySelectorAll("[data-pick]").forEach(s=>s.onchange=()=>{picks[s.dataset.pick]=s.value;syncPicks();});
function syncPicks(){const four=L.grandChelem(Object.values(picks));
  $("chelem").textContent=four?"Grand Chelem shape: four tracks, four languages, the 10% bonus shape. Confirm it survives the real specs."
    :`${new Set(Object.values(picks)).size} languages across four tracks. Four different languages is the bonus shape.`;
  $("yaml").textContent=L.yamlSnippet({picks});}
$("copyYaml").onclick=async e=>{await navigator.clipboard.writeText($("yaml").textContent);e.target.textContent="Copied";setTimeout(()=>e.target.textContent="Copy draft config",1600);};

function sync(){const t=L.TRACKS[$("track").value];
  $("trackInfo").textContent=t.official;
  $("langInfo").textContent=`Pinned runtime: ${L.LANGS[$("lang").value].runtime}. No JIT, no FFI, no native modules, no subprocesses.`;
  $("opts").innerHTML=t.opts.map(([id,label])=>`<label class="opt"><input type="checkbox" value="${id}" checked>${label}</label>`).join("");
  document.querySelectorAll(".trackCard").forEach(c=>c.classList.toggle("active",c.dataset.track===$("track").value));
  scaleLabel();}
function scaleLabel(){const s=+$("scale").value;
  const sizes={ingest:s*8000,index:s*900,join:s*6000,traverse:s*1400};
  $("scaleOut").textContent=`${sizes[$("track").value].toLocaleString()} ${L.TRACKS[$("track").value].unit} in this browser lap`;}
$("track").onchange=sync;$("lang").onchange=sync;$("scale").oninput=scaleLabel;
$("notes").oninput=()=>{const hits=L.checkBanned($("notes").value);
  $("banWarn").textContent=hits.length?`Banned in this race: ${hits.join(", ")}. The speed has to come from the code.`:"";};

function bench(fn){const t0=performance.now();const out=fn();return{ms:Math.max(.01,performance.now()-t0),out};}
let lastReport="";
$("run").onclick=()=>{
  const track=$("track").value,s=+$("scale").value,optCount=document.querySelectorAll("#opts input:checked").length;
  let naive,fast,detail="";
  if(track==="ingest"){const lines=L.makeLogs(s*8000);naive=bench(()=>L.ingestNaive(lines));fast=bench(()=>L.ingestFast(lines));
    detail=`${lines.length.toLocaleString()} seeded log lines, per endpoint and hour aggregates.`;}
  if(track==="index"){const docs=L.makeDocs(s*900),r=L.rng(3),words="speed lap track engine query index graph join parse cache".split(" ");
    const queries=Array.from({length:260},()=>[words[(r()*words.length)|0],words[(r()*words.length)|0]]);
    naive=bench(()=>L.indexNaive(docs,queries));fast=bench(()=>L.indexFast(docs,queries));
    detail=`${docs.length.toLocaleString()} documents, 260 two word queries, index build included in the fast time.`;}
  if(track==="join"){const regions=Array.from({length:s*3000},(_,i)=>"region-"+i),r=L.rng(5);
    const records=Array.from({length:s*6000},()=>"region-"+((r()*s*3600)|0));
    naive=bench(()=>L.joinNaive(records,regions));fast=bench(()=>L.joinFast(records,regions));
    detail=`${records.length.toLocaleString()} records joined to ${regions.length.toLocaleString()} regions. CSV parsing is not in this lap.`;}
  if(track==="traverse"){const adj=L.makeGraph(s*1400,s*4200),r=L.rng(9);
    const pairs=Array.from({length:26},()=>[((r()*adj.length)|0),((r()*adj.length)|0)]);
    naive=bench(()=>pairs.reduce((a,[x,y])=>a+L.bfsNaive(adj,x,y),0));
    fast=bench(()=>pairs.reduce((a,[x,y])=>a+L.bfsFast(adj,x,y),0));
    detail=`${adj.length.toLocaleString()} nodes, 26 shortest path queries. Graph load is not in this lap.`;}
  // Fewer optimisations selected means the modelled shape keeps part of the snail cost.
  const totalOpts=L.TRACKS[track].opts.length, frac=optCount/totalOpts;
  const modelFastMs=fast.ms+(naive.ms-fast.ms)*(1-frac);
  const speedup=naive.ms/Math.max(.01,modelFastMs);
  const agree=track==="ingest"?"Bucketed p95 can differ slightly from exact sort, by design."
    :(naive.out===fast.out?"Both shapes returned the same answer.":"Answers differ. Treat this lap as failed and investigate.");
  const score=L.scoreLap({speedup,optCount,codeBytes:900+optCount*260});
  $("times").innerHTML=`<p><span>Snail shape</span><b>${naive.ms.toFixed(1)} ms</b></p>
    <p><span>Optimised shape, measured</span><b>${fast.ms.toFixed(1)} ms</b></p>
    <p><span>Modelled with ${optCount} of ${totalOpts} optimisations</span><b>${modelFastMs.toFixed(1)} ms</b></p>
    <p><span>Speedup on this data</span><b>${speedup.toFixed(2)}x</b></p><p class="note">${detail} ${agree}</p>`;
  const maxMs=Math.max(naive.ms,modelFastMs);
  $("sectorBars").innerHTML=
    `<div class="rowBar"><span>Snail shape</span><div class="track"><div class="fill snail"></div></div><b>${naive.ms.toFixed(1)} ms</b></div>`+
    `<div class="rowBar"><span>Your shape</span><div class="track"><div class="fill fast"></div></div><b>${modelFastMs.toFixed(1)} ms</b></div>`;
  requestAnimationFrame(()=>{const f=$("sectorBars").querySelectorAll(".fill");
    f[0].style.width=Math.max(4,naive.ms/maxMs*100)+"%";
    f[1].style.width=Math.max(4,modelFastMs/maxMs*100)+"%";});
  $("verdict").textContent=L.verdict(speedup,optCount);
  $("mph").textContent=score.mph;$("heroMph").textContent=score.mph+" mph";
  $("heroLap").textContent=`${L.TRACKS[track].name} in ${$("lang").value}, ${speedup.toFixed(2)}x on synthetic data`;
  $("heroBar").style.width=Math.min(100,score.mph/2)+"%";
  $("arc").style.strokeDashoffset=164-(164*Math.min(1,score.mph/200));
  $("scoreTotal").textContent=score.total+" / 100";
  for(const [bar,val,v,max] of [["sTime","sTimeV",score.time,70],["sMem","sMemV",score.memory,18],["sSize","sSizeV",score.size,12]]){
    $(bar).style.width=(v/max*100)+"%";$(val).textContent=v+" / "+max;}
  const li=document.createElement("li");
  li.textContent=`${L.TRACKS[track].name} · ${$("lang").value} · ${optCount}/${totalOpts} optimisations · ${speedup.toFixed(2)}x · score ${score.total}`;
  const hist=$("history");if(hist.querySelector(".note"))hist.innerHTML="";hist.prepend(li);
  try{const saved=JSON.parse(localStorage.getItem("laplab-laps")||"[]");
    saved.unshift(li.textContent);localStorage.setItem("laplab-laps",JSON.stringify(saved.slice(0,12)));
    const best=Math.max(score.total,+(localStorage.getItem("laplab-best")||0));
    localStorage.setItem("laplab-best",best);
    const bb=$("bestBadge");bb.hidden=false;bb.textContent="Best score on this device: "+best+" / 100";
  }catch(e){}
  lastReport=`LapLab lap report (prep, synthetic data, browser timing)\nTrack: ${L.TRACKS[track].name}\nLanguage plan: ${$("lang").value} (${L.LANGS[$("lang").value].runtime})\nSnail: ${naive.ms.toFixed(1)} ms. Optimised measured: ${fast.ms.toFixed(1)} ms. Modelled: ${modelFastMs.toFixed(1)} ms. Speedup ${speedup.toFixed(2)}x.\nScore model: ${score.total}/100, ${score.mph} mph. Not official timing. Confirm specs on 27 Jan 2027.`;
};
$("exportBtn").onclick=async e=>{if(!lastReport){$("verdict").textContent="Run a lap first. There is nothing honest to copy yet.";return;}
  await navigator.clipboard.writeText(lastReport);e.target.textContent="Copied";setTimeout(()=>e.target.textContent="Copy lap report",1600);};
try{const saved=JSON.parse(localStorage.getItem("laplab-laps")||"[]");
  if(saved.length){$("history").innerHTML=saved.map(t=>`<li>${t.replace(/[<>&]/g,"")}</li>`).join("");}
  const best=+(localStorage.getItem("laplab-best")||0);
  if(best){const bb=$("bestBadge");bb.hidden=false;bb.textContent="Best score on this device: "+best+" / 100";}
}catch(e){}
sync();syncPicks();
if(new URLSearchParams(location.search).has("lap")) $("run").click();
