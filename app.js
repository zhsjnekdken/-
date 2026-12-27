import {demo, readDocument} from "./engine.js";
import {generateQuality as generateQuestions} from "./quality.js?v=3";
import {renderLab} from "./lab.js?v=6";

const paths = {
  book:'<path d="M3 5.5c3.5-1 6.5-.5 9 2 2.5-2.5 5.5-3 9-2v13c-3.5-1-6.5-.5-9 2-2.5-2.5-5.5-3-9-2z"/><path d="M12 7.5v13"/>',
  home:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  pen:'<path d="m14 5 5 5M4 20l4.5-1 12-12a2 2 0 0 0-5-5l-12 12z"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  check:'<path d="m5 12 4 4L19 6"/>',
  chart:'<path d="M4 20h16M7 16v-5m5 5V5m5 11V8"/>',
  flag:'<path d="M5 21V4m0 1c5-4 9 4 14 0v10c-5 4-9-4-14 0"/>',
  upload:'<path d="M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4"/>',
  arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron:'<path d="m9 6 6 6-6 6"/>',
  spark:'<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  file:'<path d="M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h7"/>',
  trash:'<path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6"/>',
  play:'<path d="m8 4 12 8-12 8z"/>',
  refresh:'<path d="M20 8a8 8 0 1 0 0 8M20 3v5h-5"/>',
  search:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6"/>'
};
const icon = (name,size=20) => '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||"")+'</svg>';
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const $ = s => document.querySelector(s);
const uid = () => globalThis.crypto?.randomUUID?.() || Date.now()+"-"+Math.random().toString(36).slice(2);
const key = "zhixu-review-v1";
function initial() {
  return {books:[{...demo,questions:generateQuestions(demo)}], attempts:[], wrong:{}};
}
let state=initial(), database=null;
function validState(s) {
  return s && Array.isArray(s.books) && Array.isArray(s.attempts) && s.wrong && typeof s.wrong==="object" &&
    s.books.every(b=>typeof b.id==="string" && typeof b.title==="string" && typeof b.text==="string" && Array.isArray(b.questions) &&
      b.questions.every(q=>typeof q.id==="string" && typeof q.prompt==="string" && typeof q.answer==="string" && typeof q.source==="string" &&
        typeof q.type==="string" && q.bookId===b.id && Array.isArray(q.options) && q.options.every(o=>typeof o==="string") && q.options.includes(q.answer))) &&
    s.attempts.every(a=>typeof a.questionId==="string" && typeof a.at==="number" && typeof a.correct==="boolean");
}
async function loadState() {
  try {
    database=await new Promise((resolve,reject)=>{
      const request=indexedDB.open("zhixu-study",1);
      request.onupgradeneeded=()=>request.result.createObjectStore("data");
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error("存储被占用"));
    });
    const saved=await new Promise((resolve,reject)=>{
      const request=database.transaction("data","readonly").objectStore("data").get(key);
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error);
    });
    if(validState(saved)) state=saved;
    else {
      try {const old=JSON.parse(localStorage.getItem(key)); if(validState(old)) state=old;} catch {}
    }
  } catch {
    database=null;
    try {const saved=JSON.parse(localStorage.getItem(key)); if(validState(saved)) state=saved;} catch {}
  }
  for(const b of state.books) if(b.qualityVersion!==3) upgradeBook(b);
  save(); navigate("home");
}
function upgradeBook(b) {
  const next=generateQuestions(b);
  const active=new Set(next.map(q=>q.id));
  const old=[...(b.legacyQuestions||[]),...b.questions].filter(q=>!active.has(q.id));
  b.legacyQuestions=[...new Map(old.map(q=>[q.id,q])).values()];
  b.questions=next; b.qualityVersion=3;
}
function save() {
  try {
    if(database) {
      const tx=database.transaction("data","readwrite");
      tx.objectStore("data").put(state,key);
      tx.onerror=()=>toast("保存失败，请检查浏览器存储空间。");
    } else localStorage.setItem(key,JSON.stringify(state));
  }
  catch { toast("浏览器存储空间不足，本次更改可能无法保留。"); }
}
let page="home", quiz=null, selectedBook="all", importMode="file", pendingFile=null, busy=false, toastTimer;
let search="";
const navItems=[["home","工作台","home"],["lab","实践项目","pen"],["books","教材库","layers"],["practice","练习","target"],["mistakes","错题本","flag"]];
function toast(msg) {
  const el=$("#toast"); el.textContent=msg; el.classList.add("show");
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove("show"),3500);
}
function brand() {
  return '<div class="brand"><div class="brand-mark">'+icon("book",26)+'</div><div><div class="brand-name">知序复习台</div><div class="brand-sub">STUDY DESK</div></div></div>';
}
function nav() {
  return navItems.map(([id,label,i])=>'<button class="nav-btn '+((page===id||(page==="detail"&&id==="books")||(page==="quiz"&&id==="practice"))?"active":"")+'" data-action="nav" data-id="'+id+'">'+icon(i)+'<span>'+label+'</span></button>').join("");
}
function shell(content) {
  const title=navItems.find(n=>n[0]===page)?.[1] || (page==="detail"?"教材详情":"练习");
  $("#app").innerHTML='<div class="shell"><aside class="sidebar">'+brand()+'<div class="nav-label">学习空间</div><nav class="nav">'+nav()+'</nav><div class="sidebar-bottom"><div class="side-icon">'+icon("spark",19)+'</div><strong>随时复习</strong><p>教材和练习记录保存在当前浏览器中。</p></div></aside><main class="main"><div class="mobile-header">'+brand()+'<span class="top-tag"><span class="dot"></span>学习空间</span></div><div class="topbar"><div class="crumb">'+icon("home",16)+icon("chevron",14)+'<b>'+title+'</b></div><div class="top-tag"><span class="dot"></span>个人学习空间</div></div>'+content+'</main><nav class="mobile-nav">'+nav()+'</nav></div>';
}
function head(title,sub) {return '<div class="page-head"><h1>'+title+'</h1><p>'+sub+'</p></div>'}
function heroArt() {
  return `<svg class="hero-art" viewBox="0 0 330 260" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs><linearGradient id="a" x2="1" y2="1"><stop stop-color="#e6dcff"/><stop offset="1" stop-color="#a88bff"/></linearGradient><linearGradient id="b" x2="1" y2="1"><stop stop-color="#9e83ff"/><stop offset="1" stop-color="#7047e4"/></linearGradient></defs>
  <g fill="none" stroke="#d8c9ff" opacity=".28"><ellipse cx="170" cy="130" rx="145" ry="92" transform="rotate(-20 170 130)"/><ellipse cx="170" cy="130" rx="115" ry="68" transform="rotate(-20 170 130)"/><path d="M24 210 310 55" stroke-dasharray="3 7"/></g>
  <g transform="translate(50 35) rotate(-9 110 105)">
  <path d="m18 145 114-32 80 35-116 36z" fill="#38258c" opacity=".4"/>
  <path d="m15 131 114-34 81 35-115 36z" fill="#b8a5ff"/><path d="m15 131 80 37v13l-80-36z" fill="#7959e8"/><path d="m95 168 115-36v14l-115 35z" fill="#e4dcff"/><path d="m101 173 101-31" stroke="#b7a3ed"/>
  <path d="m22 103 114-34 80 35-115 36z" fill="url(#b)"/><path d="m22 103 79 37v15l-79-37z" fill="#5936c7"/><path d="m101 140 115-36v14l-115 37z" fill="#f1ebff"/><path d="m107 145 102-32" stroke="#c1b2ee"/>
  <path d="m13 72 116-35 82 35-116 37z" fill="url(#a)"/><path d="m13 72 82 37v15L13 87z" fill="#a58cf4"/><path d="m95 109 116-37v15L95 124z" fill="#f4efff"/><path d="m101 114 103-33" stroke="#c5b4f2"/>
  <path d="m48 70 62-19 47 20-64 20z" fill="#fff" opacity=".28"/>
  <path d="m135 42 13-4 34 15-14 5v25l-12-5-1 8-1-32z" fill="#ffce91"/>
  </g><g fill="#e5d9ff"><path d="m271 38 3 10 10 3-10 3-3 10-3-10-10-3 10-3z"/><path d="m46 75 2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/><circle cx="281" cy="181" r="3"/><circle cx="77" cy="222" r="2"/></g></svg>`;
}
function row(book) {
  return '<div class="material-row"><div class="tile-icon lav">'+icon("book",25)+'</div><div class="row-info"><h3>'+esc(book.title)+'</h3><p>'+book.questions.length+' 道练习题 · '+esc(book.kind)+'</p></div><button class="icon-btn" aria-label="查看教材" data-action="detail" data-id="'+esc(book.id)+'">'+icon("chevron",18)+'</button></div>';
}
function home() {
  const wrong=Object.keys(state.wrong).length;
  const total=state.attempts.length;
  const stats=[["book","lav",state.books.length,"已导入教材","books"],["chart","mint",total,"累计答题","practice"],["flag","peach",wrong,"待复习错题","mistakes"]];
  shell(head("期末复习工作台","整理教材，练习重点，把知识一点点记牢。")+
    '<section class="hero"><div class="hero-copy"><span class="eyebrow">'+icon("spark",13)+' 教材驱动练习</span><h2>把教材变成练习</h2><p>导入课本内容，自动整理知识填空题，随时检验掌握情况。</p><div class="actions"><button class="btn white" data-action="import">'+icon("upload",17)+' 导入教材</button><button class="btn ghost" data-action="demo">'+icon("play",16)+' 体验示例</button></div></div>'+heroArt()+'</section>'+
    '<div class="stats">'+stats.map(([i,c,n,l,id])=>'<button class="stat" data-action="nav" data-id="'+id+'"><span class="stat-icon '+c+'">'+icon(i,22)+'</span><span><strong>'+n+'</strong><small>'+l+'</small></span></button>').join("")+'</div>'+
    '<div class="dashboard-grid"><section class="panel"><div class="panel-head"><h2>最近教材</h2><button class="link-btn" data-action="nav" data-id="books">查看全部 '+icon("arrow",15)+'</button></div>'+
    (state.books.length?[...state.books].sort((a,b)=>b.created-a.created).slice(0,3).map(row).join(""):'<div class="empty">还没有教材，先导入一本吧。</div>')+
    '</section><section class="panel practice-card"><div class="panel-head"><h2>实践学习</h2></div><div class="practice-symbol">'+icon("pen",29)+'</div><h3>每日项目任务</h3><p>动手练习 SQL、Python 和计算机基础，记录作品成果。</p><button class="btn primary full" data-action="nav" data-id="lab">进入实践中心 '+icon("arrow",17)+'</button></section></div>');
}
function books() {
  const filtered=state.books.filter(b=>b.title.toLowerCase().includes(search.toLowerCase()));
  shell(head("教材库","管理已导入的教材，查看题库并开始练习。")+
    '<div class="toolbar"><input class="field" id="book-search" placeholder="搜索教材名称" value="'+esc(search)+'" aria-label="搜索教材"><button class="btn primary" data-action="import">'+icon("plus",17)+' 导入教材</button></div>'+
    (filtered.length?'<div class="list-grid">'+[...filtered].sort((a,b)=>b.created-a.created).map(b=>'<section class="panel book-card"><div class="book-top"><div class="tile-icon lav">'+icon("book",25)+'</div><button class="btn delete-btn" data-action="delete" data-id="'+esc(b.id)+'">'+icon("trash",16)+' 删除教材</button></div><h3>'+esc(b.title)+'</h3><p class="subtle">'+b.questions.length+' 道题 · '+b.text.length.toLocaleString()+' 字符</p><div class="actions"><button class="btn primary" data-action="start-book" data-id="'+esc(b.id)+'">'+icon("play",15)+' 练习</button><button class="btn outline" data-action="detail" data-id="'+esc(b.id)+'">查看题库</button></div></section>').join("")+'</div>':'<div class="panel empty">没有找到教材。</div>')+
    '<section class="panel backup-panel"><h2 class="section-title">学习数据备份</h2><p class="subtle">导出备份后，可在手机或其他浏览器的教材库中恢复。</p><div class="actions"><button class="btn outline" data-action="export">导出备份</button><button class="btn outline" data-action="restore">导入备份</button><input type="file" id="restore-input" accept=".json,application/json" hidden></div></section>');
}
function detail(id) {
  const b=state.books.find(x=>x.id===id);
  if(!b) return navigate("books");
  page="detail";
  shell(head(esc(b.title),"题库依据教材原文自动生成，可逐题检查。")+
    '<div class="toolbar"><button class="btn outline" data-action="nav" data-id="books">返回教材库</button><div class="actions" style="margin:0"><button class="btn outline danger" data-action="delete" data-id="'+esc(id)+'">'+icon("trash",16)+' 删除</button><button class="btn primary" data-action="start-book" data-id="'+esc(id)+'">'+icon("play",16)+' 开始练习</button></div></div>'+
    '<section class="panel"><div class="panel-head"><h2>题库 · '+b.questions.length+' 题</h2></div><p class="subtle">重点等级为复习建议，依据见每题详情。</p><div class="actions"><button class="btn outline" data-action="scope" data-id="'+esc(id)+'">设置老师划定范围</button><button class="btn outline" data-action="research" data-id="'+esc(id)+'">核对教材来源</button><button class="btn outline" data-action="online" data-id="'+esc(id)+'">在线查找残句</button></div>'+
    b.questions.map((q,i)=>'<details class="question-preview"><summary><span class="pill">'+esc(q.level||"旧版")+'</span> '+(i+1)+'. '+esc(q.prompt)+'</summary><div class="explain"><b>答案</b> '+esc(q.answer)+metadata(q)+'<blockquote>'+esc(q.source)+'</blockquote></div></details>').join("")+'</section>');
}
function metadata(q) {
  if(!q.level) return '<p class="hint">旧版题目，依据需重新核对。</p>';
  let link="";
  try {const u=new URL(q.sourceUrl);if(["https:","http:"].includes(u.protocol)) link='<p><a href="'+esc(u.href)+'" target="_blank" rel="noopener noreferrer">查看外部来源 ↗</a></p>';} catch {}
  return '<div class="question-meta"><p><b>知识点</b> '+esc(q.knowledge)+' · '+esc(q.section)+'</p><p><b>重点建议</b> '+esc(q.priority)+' · '+esc((q.reasons||[]).join("、"))+'</p><p><b>题型</b> '+esc(q.type)+' · '+esc(q.level)+(q.extension?' · 延伸变式':'')+'</p><p>'+esc(q.explanation)+'</p>'+link+'</div>';
}
function scopeDialog(id, research=false) {
  const b=state.books.find(x=>x.id===id); if(!b) return;
  const url="https://www.bing.com/search?q="+encodeURIComponent(b.title+" 教材 版次 ISBN");
  modal('<div class="modal-head"><h2 id="modal-title">'+(research?"核对教材来源":"教师划定范围")+'</h2><button class="icon-btn" data-action="close">'+icon("close")+'</button></div>'+
    (research?'<p class="subtle">请核对书名、版次、页码。搜索结果可能来自不同版本。</p><p class="actions"><a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">搜索教材版本 ↗</a></p><p class="hint">补充你已核对的完整知识点及来源链接。补充内容将用于重新出题。</p><label class="label">来源网址</label><input class="field" id="source-url" type="url" placeholder="https://"><label class="label">已核对的完整知识点</label><textarea class="field" id="source-text" rows="4"></textarea>':
    '<p class="subtle">输入老师划定的章节名或知识点，按换行或逗号分隔。匹配内容优先评级。</p><label class="label">考试范围</label><textarea class="field" id="scope-text" rows="5">'+esc(b.scope||"")+'</textarea>')+
    '<div class="actions"><button class="btn primary" data-action="'+(research?"save-source":"save-scope")+'" data-id="'+esc(id)+'">保存并重新出题</button></div><p class="hint">旧题与已有错题记录会保留。</p><div class="error" id="scope-error"></div>');
}
function researchConfig() {
  try {return JSON.parse(localStorage.getItem("zhixu-research-config")||"null");} catch {return null;}
}
function fragments(b) {
  return [...new Set(b.text.split(/[\n。！？]+/).map(s=>s.trim()).filter(s=>
    s.length>=10 && s.length<=150 && (/^[\p{Script=Han}][，、；：,]/u.test(s)||/^(而|并且|以及|但是|的)/.test(s))
  ))].slice(0,5);
}
function onlineDialog(id) {
  const b=state.books.find(x=>x.id===id); if(!b)return;
  const config=researchConfig(), parts=fragments(b);
  modal('<div class="modal-head"><h2 id="modal-title">在线查找残句</h2><button class="icon-btn" data-action="close">'+icon("close")+'</button></div>'+
    '<p class="subtle">联网时会将最多 5 条可疑片段发送到你配置的检索服务，查找相关资料。来源与版本需要核对。</p>'+
    '<label class="label">检索服务地址（HTTPS）</label><input class="field" id="research-endpoint" type="url" placeholder="https://…workers.dev" value="'+esc(config?.endpoint||"")+'">'+
    '<label class="label"><input id="research-consent" type="checkbox" '+(config?.auto?"checked":"")+'> 导入新教材时自动检索残句</label>'+
    '<p class="hint">需先部署检索服务。未配置时可使用「核对教材来源」手动搜索。</p>'+
    '<div class="actions"><button class="btn primary" data-action="run-online" data-id="'+esc(id)+'">保存设置并查找</button></div><div class="error" id="online-error"></div>');
}
async function runOnline(id, endpoint, auto=false) {
  const b=state.books.find(x=>x.id===id); if(!b)return;
  const parts=fragments(b);
  if(!parts.length) return toast("未检测到符合规则的可疑片段。");
  modal('<div class="modal-head"><h2 id="modal-title">在线查找中</h2></div><p class="subtle">正在检索相关资料，请稍候。</p>');
  const hits=[];
  for(const part of parts) {
    try {
      const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:(b.title+" "+part.slice(-100)).slice(0,180)}),signal:AbortSignal.timeout(15000)});
      if(!r.ok) throw new Error("检索服务返回 "+r.status);
      const data=await r.json();
      for(const item of (data.results||[]).slice(0,3)) {
        const text=new DOMParser().parseFromString(item.description||"","text/html").body.textContent||"";
        let u; try {u=new URL(item.url);if(!["https:","http:"].includes(u.protocol))continue;}catch{continue;}
        hits.push({part,title:item.title||u.hostname,url:u.href,text});
      }
    } catch(e) {
      modal('<div class="modal-head"><h2 id="modal-title">检索失败</h2><button class="icon-btn" data-action="close">'+icon("close")+'</button></div><p class="error">'+esc(e.message)+'</p><p class="hint">检查服务地址、密钥和跨域设置。</p>');return;
    }
  }
  const grams=s=>new Set((s.replace(/[^\p{Script=Han}A-Za-z0-9]/gu,"").match(/.{2}/gu)||[]));
  const additions=[];
  for(const part of parts) {
    const a=grams(part);
    const candidates=hits.filter(h=>h.part===part).flatMap(h=>
      (h.text.match(/[^。！？!?]+[。！？!?]/g)||[]).filter(s=>s.length>=12&&s.length<=240).map(s=>{
        const g=grams(s), overlap=[...a].filter(x=>g.has(x)).length/Math.max(1,a.size);
        return {text:s.trim(),url:h.url,overlap};
      })).sort((x,y)=>y.overlap-x.overlap);
    if(candidates[0]?.overlap>=0.55 && !/[的了和与或及是为主][。.!?]$/.test(candidates[0].text))
      additions.push({text:candidates[0].text,url:candidates[0].url});
  }
  if(additions.length) {
    b.notes=[...new Map([...(b.notes||[]),...additions].map(n=>[n.text,n])).values()];
    upgradeBook(b); save();
  }
  modal('<div class="modal-head"><h2 id="modal-title">相关资料候选</h2><button class="icon-btn" data-action="close">'+icon("close")+'</button></div>'+
    '<p class="subtle">已自动加入 '+additions.length+' 条高匹配补充资料，作为外部参考保留来源。以下摘要可继续核对。</p>'+
    hits.map((h,i)=>'<div class="question-preview"><p class="hint">片段 '+esc(h.part)+'</p><a href="'+esc(h.url)+'" target="_blank" rel="noopener noreferrer">'+esc(h.title)+'</a><p>'+esc(h.text)+'</p><button class="btn outline" data-action="use-hit" data-index="'+i+'">核对并补充</button></div>').join("")+
    (!hits.length?'<p class="empty">未找到相关资料。</p>':""));
  onlineHits={id,hits};
}
let onlineHits=null;
function editHit(i) {
  const h=onlineHits?.hits[i];if(!h)return;
  modal('<div class="modal-head"><h2 id="modal-title">核对补充内容</h2><button class="icon-btn" data-action="close">'+icon("close")+'</button></div>'+
    '<p class="subtle">打开来源核对后，填写一条完整知识点。它将作为有来源的补充资料生成题目。</p><p class="actions"><a href="'+esc(h.url)+'" target="_blank" rel="noopener noreferrer">打开来源 ↗</a></p>'+
    '<textarea class="field" id="hit-text" rows="5" maxlength="240">'+esc(h.text.slice(0,240))+'</textarea><div class="actions"><button class="btn primary" data-action="save-hit" data-index="'+i+'">保存补充</button></div><div class="error" id="hit-error"></div>');
}
function practice() {
  const choices=[["all","全部教材",state.books.reduce((n,b)=>n+b.questions.length,0)],...state.books.map(b=>[b.id,b.title,b.questions.length])];
  shell(head("练习中心","选择教材，进行一轮知识填空练习。")+
    '<section class="panel question-wrap"><div class="panel-head"><h2>选择题库</h2></div><div class="choice-list">'+choices.map(([id,t,n])=>'<button class="choice-book '+(selectedBook===id?"selected":"")+'" data-action="choose" data-id="'+esc(id)+'">'+icon("book",21)+'<span class="row-info">'+esc(t)+'</span><span class="pill">'+n+' 题</span></button>').join("")+'</div>'+
    '<label class="label" for="count">本轮题数</label><select id="count" class="field"><option value="5">5 题</option><option value="10" selected>10 题</option><option value="20">20 题</option><option value="all">全部题目</option></select>'+
    '<label class="label"><input type="checkbox" id="include-extension" checked> 包含进阶与延伸题</label><p class="hint">优先按基础 50%、提高 30%、进阶 20% 抽题；题量不足时用其他题补足。</p>'+
    '<button class="btn primary full" style="margin-top:17px" data-action="start">'+icon("play",17)+' 开始练习</button></section>');
}
function mistakes() {
  const qs=reviewQuestions().filter(q=>state.wrong[q.id]);
  shell(head("错题本","答错的题目会收集在这里，重新答对后自动移出。")+
    '<section class="panel"><div class="panel-head"><h2>待复习 · '+qs.length+' 题</h2>'+(qs.length?'<button class="btn primary" data-action="start-wrong">'+icon("refresh",16)+' 重练错题</button>':'')+'</div>'+
    (qs.length?qs.map((q,i)=>'<details class="question-preview"><summary>'+(i+1)+'. '+esc(q.prompt)+'</summary><div class="explain"><b>答案</b> '+esc(q.answer)+'<blockquote>'+esc(q.source)+'</blockquote></div></details>').join(""):'<div class="empty">暂时没有错题。完成练习后可在这里复习。</div>')+'</section>');
}
function allQuestions() {return state.books.flatMap(b=>b.questions);}
function reviewQuestions() {return state.books.flatMap(b=>[...b.questions,...(b.legacyQuestions||[])]);}
function navigate(id) {
  page=id; quiz=null; closeModal();
  if(id==="home") home(); else if(id==="lab") lab(); else if(id==="books") books(); else if(id==="practice") practice(); else if(id==="mistakes") mistakes();
  window.scrollTo(0,0);
}
function lab() {
  shell(head("实践项目","面向大数据专业的动手学习与实习作品积累。")+'<div id="lab-root"></div>');
  state.lab ||= {};
  renderLab($("#lab-root"),{data:state.lab,save});
}
function shuffled(a) {
  const b=[...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];} return b;
}
function startQuiz(qs,count) {
  if(!qs.length) return toast("没有可用题目，请先导入包含完整句子的教材。");
  let items=shuffled(qs);
  if(count!=="all"&&items.some(q=>q.level)) {
    const n=Math.min(Number(count),items.length), quotas=[Math.round(n*.5),Math.round(n*.3)];
    quotas.push(n-quotas[0]-quotas[1]);
    const picked=["基础","提高","进阶"].flatMap((level,i)=>items.filter(q=>q.level===level).slice(0,quotas[i]));
    const ids=new Set(picked.map(q=>q.id));
    items=shuffled([...picked,...items.filter(q=>!ids.has(q.id)).slice(0,n-picked.length)]);
  } else if(count!=="all") items=items.slice(0,Number(count));
  quiz={items,index:0,selected:null,correct:0};
  page="quiz"; closeModal(); renderQuiz(); window.scrollTo(0,0);
}
function renderQuiz() {
  if(!quiz) return navigate("practice");
  if(quiz.index>=quiz.items.length) {
    shell(head("练习完成","查看本轮练习结果。")+'<section class="panel question-wrap"><div class="practice-symbol">'+icon("check",28)+'</div><h2>本轮正确率</h2><div class="score">'+Math.round(100*quiz.correct/quiz.items.length)+'%</div><p class="subtle">答对 '+quiz.correct+' / '+quiz.items.length+' 题</p><div class="actions"><button class="btn primary" data-action="nav" data-id="practice">继续练习</button><button class="btn outline" data-action="nav" data-id="mistakes">查看错题</button></div></section>');
    return;
  }
  const q=quiz.items[quiz.index], answered=quiz.selected!==null;
  const book=state.books.find(b=>b.id===q.bookId);
  shell(head("知识练习",esc(book?.title||"教材题库"))+
    '<section class="panel question-wrap"><div class="quiz-meta"><span>第 '+(quiz.index+1)+' / '+quiz.items.length+' 题</span><span class="pill">'+esc(q.level||"旧版")+' · '+esc(q.type)+(q.extension?' · 延伸':'')+'</span></div><div class="progress-track"><div class="progress-fill" style="width:'+((quiz.index+(answered?1:0))/quiz.items.length*100)+'%"></div></div>'+
    '<h2 class="question-title">'+esc(q.prompt)+(/[。！？?!.]$/.test(q.prompt)?"":"。")+'</h2>'+
    q.options.map((o,i)=>'<button class="option '+(answered?(o===q.answer?"correct":o===quiz.selected?"wrong":""):"")+'" data-action="answer" data-index="'+i+'" '+(answered?"disabled":"")+'><span class="letter">'+String.fromCharCode(65+i)+'</span>'+esc(o)+'</button>').join("")+
    (answered?'<div class="explain"><b>'+(quiz.selected===q.answer?"回答正确":"回答错误，正确答案为 "+esc(q.answer))+'</b>'+metadata(q)+'<blockquote>'+esc(q.source)+'</blockquote></div><button class="btn primary full" style="margin-top:16px" data-action="next">'+(quiz.index+1===quiz.items.length?"查看结果":"下一题")+' '+icon("arrow",16)+'</button>':'')+
    '<button class="link-btn" style="margin-top:16px" data-action="exit">结束本轮</button></section>');
}
function answer(i) {
  if(!quiz||quiz.selected!==null) return;
  const q=quiz.items[quiz.index]; if(!q||!q.options[i]) return;
  quiz.selected=q.options[i]; const ok=quiz.selected===q.answer;
  if(ok){quiz.correct++;delete state.wrong[q.id];} else state.wrong[q.id]=true;
  state.attempts.push({questionId:q.id,correct:ok,at:Date.now()}); save(); renderQuiz();
}
function closeModal() {
  $("#modal-root").innerHTML="";
  busy=false;
}
function modal(content) {
  $("#modal-root").innerHTML='<div class="overlay"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">'+content+'</section></div>';
  $(".modal button")?.focus();
}
function importDialog() {
  importMode="file"; pendingFile=null; renderImport();
}
function renderImport() {
  modal('<div class="modal-head"><h2 id="modal-title">导入教材</h2><button class="icon-btn" data-action="close" aria-label="关闭">'+icon("close")+'</button></div>'+
    '<p class="subtle">上传教材或粘贴正文，在当前浏览器中生成练习题。</p>'+
    '<div class="tabs"><button class="tab '+(importMode==="file"?"active":"")+'" data-action="mode" data-id="file">上传文件</button><button class="tab '+(importMode==="text"?"active":"")+'" data-action="mode" data-id="text">粘贴内容</button></div>'+
    '<form id="import-form">'+
    (importMode==="file"?'<label class="drop" id="drop" for="file-input">'+icon("upload",27)+'<b id="file-label">'+esc(pendingFile?.name||"选择文件或拖到这里")+'</b><small>PDF、DOCX、TXT、Markdown · 最大 100 MB</small></label><input class="sr-only" type="file" id="file-input" accept=".pdf,.docx,.txt,.md,.markdown">':
    '<label class="label" for="paste-text">教材正文</label><textarea class="field" id="paste-text" rows="8" placeholder="粘贴章节内容，尽量包含完整的知识点句子" required></textarea>')+
    '<label class="label" for="book-title">教材名称</label><input class="field" id="book-title" maxlength="100" placeholder="例如：微观经济学 第三章" required>'+
    '<p class="hint">扫描版 PDF 需要先进行文字识别。自动生成的题目建议在题库中核对。</p><div id="import-error" class="error" role="alert"></div>'+
    '<button class="btn primary full" style="margin-top:16px" type="submit" id="import-submit">'+icon("spark",17)+' 生成题库</button></form>');
  const drop=$("#drop");
  if(drop){
    for(const event of ["dragenter","dragover"]) drop.addEventListener(event,e=>{e.preventDefault();drop.classList.add("over");});
    for(const event of ["dragleave","drop"]) drop.addEventListener(event,e=>{e.preventDefault();drop.classList.remove("over");});
    drop.addEventListener("drop",e=>{if(e.dataTransfer.files[0]) selectFile(e.dataTransfer.files[0]);});
  }
}
function selectFile(file) {
  pendingFile=file; $("#file-label").textContent=file.name;
  if(!$("#book-title").value) $("#book-title").value=file.name.replace(/\.[^.]+$/,"");
}
async function importBook() {
  if(busy) return;
  const title=$("#book-title").value.trim(), err=$("#import-error"), submit=$("#import-submit");
  if(!title) {err.textContent="请输入教材名称。";return;}
  if(importMode==="file"&&!pendingFile) {err.textContent="请先选择文件。";return;}
  busy=true; submit.disabled=true; err.textContent=""; submit.textContent="正在处理…";
  try {
    const text=(importMode==="file"?await readDocument(pendingFile,msg=>{if($("#import-submit")) $("#import-submit").textContent=msg;}):$("#paste-text").value).trim();
    if(text.length<30) throw new Error("未读取到足够的正文，请提供至少 30 个字符的可复制文字。");
    const book={id:uid(),title,kind:importMode==="file"?pendingFile.name.split(".").pop().toUpperCase():"粘贴",created:Date.now(),text,qualityVersion:3};
    book.questions=generateQuestions(book);
    if(!book.questions.length) throw new Error("未能提取足够的知识点，请导入包含多个完整句子的章节。");
    state.books.push(book); save(); closeModal(); page="detail"; detail(book.id); window.scrollTo(0,0);
    toast("已生成 "+book.questions.length+" 道练习题。");
    const config=researchConfig();
    if(config?.auto&&config.endpoint) runOnline(book.id,config.endpoint,true);
  } catch(e) {
    if($("#import-error")) $("#import-error").textContent=e.message||"解析失败，请检查文件格式。";
    if($("#import-submit")) {$("#import-submit").disabled=false;$("#import-submit").textContent="生成题库";}
    busy=false;
  }
}
function deleteBook(id) {
  const b=state.books.find(x=>x.id===id); if(!b) return;
  if(!confirm("删除「"+b.title+"」及其题库和错题记录？此操作无法撤销。")) return;
  const ids=new Set([...b.questions,...(b.legacyQuestions||[])].map(q=>q.id));
  state.books=state.books.filter(x=>x.id!==id);
  for(const qid of ids) delete state.wrong[qid];
  state.attempts=state.attempts.filter(a=>!ids.has(a.questionId));
  if(selectedBook===id) selectedBook="all";
  save(); navigate("books"); toast("教材已删除。");
}
function exportBackup() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(state)],{type:"application/json"}));
  const a=document.createElement("a"); a.href=url; a.download="知序复习台-备份-"+new Date().toISOString().slice(0,10)+".json"; a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function restoreBackup(file) {
  try {
    if(file.size>100*1024*1024) throw new Error("备份文件不能超过 100 MB。");
    const incoming=JSON.parse(await file.text());
    if(!validState(incoming)) throw new Error("备份格式不正确。");
    if(!confirm("将备份中的教材和记录合并到当前学习空间？")) return;
    const existing=new Set(state.books.map(b=>b.id));
    const added=incoming.books.filter(b=>!existing.has(b.id) && (existing.add(b.id),true));
    const addedIds=new Set(added.flatMap(b=>b.questions.map(q=>q.id)));
    state.books.push(...added);
    state.attempts.push(...incoming.attempts.filter(a=>addedIds.has(a.questionId)));
    if(incoming.lab) {
      state.lab ||= {};
      for(const group of ["records","days","drafts"]) state.lab[group]={...(incoming.lab[group]||{}),...(state.lab[group]||{})};
      if(incoming.lab.course && !state.lab.course) state.lab.course=incoming.lab.course;
    }
    for(const id of addedIds) if(incoming.wrong[id]) state.wrong[id]=true;
    save(); books(); toast("已合并 "+added.length+" 本教材。已有教材保留当前记录。");
  } catch(e) {toast(e.message||"无法读取备份。");}
}
document.addEventListener("click",e=>{
  const el=e.target.closest("[data-action]"); if(!el) {if(e.target.classList.contains("overlay")&&!busy) closeModal();return;}
  const action=el.dataset.action, id=el.dataset.id;
  switch(action) {
    case "nav": navigate(id); break;
    case "import": importDialog(); break;
    case "close": if(!busy) closeModal(); break;
    case "mode": if(!busy){importMode=id;renderImport();} break;
    case "detail": detail(id); window.scrollTo(0,0); break;
    case "delete": deleteBook(id); break;
    case "scope": scopeDialog(id); break;
    case "research": scopeDialog(id,true); break;
    case "online": onlineDialog(id); break;
    case "run-online": {
      const value=$("#research-endpoint").value.trim();
      try {const u=new URL(value);if(u.protocol!=="https:")throw 0;
        localStorage.setItem("zhixu-research-config",JSON.stringify({endpoint:u.href,auto:$("#research-consent").checked}));
        runOnline(id,u.href);
      } catch {$("#online-error").textContent="请输入有效的 HTTPS 检索服务地址。";}
      break;
    }
    case "use-hit": editHit(Number(el.dataset.index)); break;
    case "save-hit": {
      const h=onlineHits?.hits[Number(el.dataset.index)], b=state.books.find(x=>x.id===onlineHits?.id), text=$("#hit-text").value.trim();
      if(!h||!b)break;
      if(text.length<12||!/[。.!?]$/.test(text)){$("#hit-error").textContent="请填写以标点结尾的完整知识点。";break;}
      b.notes=[...(b.notes||[]),{text,url:h.url}];upgradeBook(b);save();closeModal();detail(b.id);toast("补充资料已保存。");break;
    }
    case "save-scope": case "save-source": {
      const b=state.books.find(x=>x.id===id); if(!b) break;
      if(action==="save-scope") b.scope=$("#scope-text").value.trim();
      else {
        const url=$("#source-url").value.trim(), text=$("#source-text").value.trim();
        try {const u=new URL(url);if(!["https:","http:"].includes(u.protocol)||text.length<12||text.length>240||!/[。.!?]$/.test(text)) throw 0;}
        catch {$("#scope-error").textContent="请填写有效的网址和一条完整知识点（12–240 字，以句号等结尾）。";break;}
        b.notes=[...(b.notes||[]),{url,text}];
      }
      upgradeBook(b); save(); closeModal(); detail(id); toast("题库已更新。"); break;
    }
    case "export": exportBackup(); break;
    case "restore": $("#restore-input").click(); break;
    case "demo": {const b=state.books.find(x=>x.id===demo.id); if(b) startQuiz(b.questions,"5"); else toast("示例教材已删除，请从教材库导入内容。"); break;}
    case "choose": selectedBook=id; practice(); break;
    case "start": {const count=$("#count").value; let qs=selectedBook==="all"?allQuestions():state.books.find(b=>b.id===selectedBook)?.questions||[];if(!$("#include-extension").checked) qs=qs.filter(q=>q.level!=="进阶"&&!q.extension);startQuiz(qs,count);break;}
    case "start-book": startQuiz(state.books.find(b=>b.id===id)?.questions||[],"10"); break;
    case "start-wrong": startQuiz(reviewQuestions().filter(q=>state.wrong[q.id]),"all"); break;
    case "answer": answer(Number(el.dataset.index)); break;
    case "next": if(quiz&&quiz.selected!==null){quiz.index++;quiz.selected=null;renderQuiz();window.scrollTo(0,0);} break;
    case "exit": navigate("practice"); break;
  }
});
document.addEventListener("change",e=>{
  if(e.target.id==="file-input"&&e.target.files[0]) selectFile(e.target.files[0]);
  if(e.target.id==="restore-input"&&e.target.files[0]) {restoreBackup(e.target.files[0]);e.target.value="";}
});
document.addEventListener("submit",e=>{if(e.target.id==="import-form"){e.preventDefault();importBook();}});
document.addEventListener("input",e=>{
  if(e.target.id==="book-search") {
    const pos=e.target.selectionStart; search=e.target.value; books();
    const input=$("#book-search"); input.focus();input.setSelectionRange(pos,pos);
  }
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!busy) closeModal();
  if(e.key==="Tab"&&$(".modal")){
    const els=[...document.querySelectorAll(".modal button:not(:disabled), .modal input:not(:disabled), .modal textarea:not(:disabled), .modal select:not(:disabled)")];
    if(!els.length) return;
    if(e.shiftKey&&document.activeElement===els[0]){e.preventDefault();els.at(-1).focus();}
    else if(!e.shiftKey&&document.activeElement===els.at(-1)){e.preventDefault();els[0].focus();}
  }
});
loadState();
if("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("./sw.js").catch(()=>{});
}
