import {projects,schema,pythonFile} from "./lab-data.js";
import {renderCourse} from "./course-ui.js?v=5";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
export function renderLab(root, store) {
  const data=store.data;
  data.records ||= {}; data.days ||= {}; data.drafts ||= {};
  let current=null, filter="全部", worker=null, timer=null;
  const record=id=>data.records[id] ||= {checks:[],evidence:"",done:false,sqlPassed:false};
  const save=()=>store.save();
  function daily() {
    const day=today();
    if(!data.days[day]) {
      const tracks=["SQL","Python","计算机基础","数据工程"];
      const ids=[];
      for(const track of tracks) {
        const p=projects.find(p=>p.track===track&&!data.records[p.id]?.done);
        if(p)ids.push(p.id);
        if(ids.length===3)break;
      }
      data.days[day]=ids;save();
    }
    return data.days[day].map(id=>projects.find(p=>p.id===id)).filter(Boolean);
  }
  const done=p=>!!data.records[p.id]?.done;
  function card(p) {
    return '<article class="panel lab-card"><div class="lab-tags"><span class="pill">'+esc(p.track)+'</span><span class="pill">'+esc(p.level)+'</span></div>'+
      '<h3>'+esc(p.title)+'</h3><p class="subtle">'+esc(p.goal)+'</p><div class="lab-footer"><span>'+p.minutes+' 分钟 · '+(done(p)?"已完成":"待完成")+'</span><button class="btn outline" data-lab="open" data-id="'+p.id+'">进入项目</button></div></article>';
  }
  function overview() {
    current=null;
    const day=daily(), total=projects.filter(done).length;
    root.innerHTML='<div class="lab-banner"><div><span class="eyebrow">实践学习计划</span><h2>每天动手做项目</h2><p>从 SQL、Python 到计算机基础，完成可展示的实践成果。</p></div><div class="lab-count"><strong>'+total+'/'+projects.length+'</strong><small>项目已完成</small></div></div>'+
      '<div class="panel-head"><h2>今日任务 · '+today()+'</h2><span class="pill">'+day.filter(done).length+'/'+day.length+'</span></div>'+
      (day.length?'<div class="lab-grid">'+day.map(card).join("")+'</div>':'<p class="subtle">今日暂无推荐任务，可从下方项目库复习。</p>')+
      '<div class="panel-head lab-section"><h2>项目库</h2></div><div class="lab-filters">'+["全部","SQL","Python","计算机基础","数据工程"].map(t=>'<button class="tab '+(filter===t?"active":"")+'" data-lab="filter" data-id="'+t+'">'+t+'</button>').join("")+'</div>'+
      '<div class="lab-grid">'+projects.filter(p=>filter==="全部"||p.track===filter).map(card).join("")+'</div>';
    const legacy=document.createElement("details");
    legacy.className="lab-section";
    legacy.innerHTML="<summary>展开原有单项练习</summary>";
    while(root.firstChild) legacy.append(root.firstChild);
    const course=document.createElement("div");root.append(course,legacy);
    renderCourse(course,data,save);
  }
  function detail(id) {
    const p=projects.find(x=>x.id===id);if(!p)return overview();
    current=id;const r=record(id);
    const sql=p.track==="SQL", py=p.track==="Python";
    root.innerHTML='<button class="btn outline" data-lab="back">← 返回实践中心</button>'+
      '<section class="panel lab-detail"><div class="lab-tags"><span class="pill">'+esc(p.track)+'</span><span class="pill">'+esc(p.level)+'</span></div><h2>'+esc(p.title)+'</h2><p class="subtle">'+esc(p.goal)+'</p>'+
      '<h3>动手清单</h3>'+p.steps.map((s,i)=>'<label class="lab-check"><input type="checkbox" data-step="'+i+'" '+(r.checks[i]?"checked":"")+'> '+esc(s)+'</label>').join("")+
      (sql?'<h3>SQL 实验室</h3><p class="hint">SQLite 内置练习数据。输入查询后运行，系统按结果及顺序验收。</p>'+
        '<details><summary>查看表结构与数据</summary><pre>'+esc(schema.replaceAll(";",";\n"))+'</pre></details>'+
        '<textarea class="field code-field" id="lab-code" rows="7" spellcheck="false">'+esc(data.drafts[id]||"SELECT * FROM orders LIMIT 5;")+'</textarea>'+
        '<div class="actions"><button class="btn primary" data-lab="run">运行并验收</button></div><div id="lab-output" role="status"></div>':
        py?'<h3>Python 实验</h3><p class="hint">下载练习文件，在电脑上实现函数并运行 python '+p.id+'.py。测试通过后勾选清单。</p><button class="btn primary" data-lab="download">下载练习代码</button>':
        '<h3>操作命令</h3><pre>'+esc(p.starter)+'</pre><p class="hint">在本地终端逐步执行。Windows 可使用 WSL 或按实际环境调整命令。</p>')+
      '<details class="lab-section"><summary>提示与参考方案</summary><p class="subtle">'+esc(p.hint||"先实现并运行测试，再查看参考。")+'</p><pre>'+esc(p.solution)+'</pre></details>'+
      '<h3>成果记录</h3><p class="hint">填写 GitHub 作品链接、运行结果或验收笔记，供日后整理实习作品集。</p>'+
      '<textarea class="field" id="lab-evidence" rows="3" placeholder="例如：仓库链接、测试输出、遇到的问题">'+esc(r.evidence)+'</textarea>'+
      '<div class="actions"><button class="btn primary" data-lab="complete">'+(r.done?"标为未完成":"完成项目")+'</button></div><p id="lab-status" class="hint" role="status">'+(r.done?"项目已完成":r.sqlPassed?"SQL 已通过验收":"")+'</p></section>';
    root.querySelector("#lab-code")?.addEventListener("input",e=>{data.drafts[id]=e.target.value;r.sqlPassed=false;save();});
    root.querySelector("#lab-evidence").addEventListener("input",e=>{r.evidence=e.target.value;save();});
    root.querySelectorAll("[data-step]").forEach(el=>el.addEventListener("change",()=>{r.checks[Number(el.dataset.step)]=el.checked;save();}));
  }
  function run() {
    const p=projects.find(x=>x.id===current), id=current, out=root.querySelector("#lab-output");
    if(!p||!out)return;
    const query=root.querySelector("#lab-code").value;
    if(worker)worker.terminate();clearTimeout(timer);
    out.textContent="正在运行…";
    try {
      worker=new Worker(new URL("./sql-runner.js",import.meta.url));
      timer=setTimeout(()=>{worker?.terminate();worker=null;out.textContent="查询超时，请简化查询。";},8000);
      worker.onmessage=e=>{
        clearTimeout(timer);worker?.terminate();worker=null;
        const v=e.data;if(current!==id)return;
        record(id).sqlPassed=!!v.passed;save();
        out.innerHTML=v.error?'<p class="error">'+esc(v.error)+'</p>':
          '<p class="hint">'+(v.passed?"验收通过":"查询可运行，结果尚未符合要求")+'</p><pre>'+esc(JSON.stringify({列:v.columns,数据:v.rows},null,2))+'</pre>';
      };
      worker.onerror=()=>{clearTimeout(timer);worker?.terminate();worker=null;out.textContent="运行组件加载失败，请联网刷新后重试。";};
      worker.postMessage({schema,query,reference:p.solution});
    } catch {clearTimeout(timer);out.textContent="浏览器无法启动 SQL 实验室。";}
  }
  root.addEventListener("click",e=>{
    const el=e.target.closest("[data-lab]");if(!el)return;
    const action=el.dataset.lab,id=el.dataset.id;
    if(action==="back"){worker?.terminate();clearTimeout(timer);overview();}
    if(action==="filter"){filter=id;overview();}
    if(action==="open"){detail(id);root.scrollIntoView({block:"start"});}
    if(action==="run")run();
    if(action==="download"){
      const p=projects.find(x=>x.id===current), url=URL.createObjectURL(new Blob([pythonFile(p)],{type:"text/x-python"}));
      const a=document.createElement("a");a.href=url;a.download=p.id+".py";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    if(action==="complete"){
      const p=projects.find(x=>x.id===current),r=record(current),status=root.querySelector("#lab-status");
      if(r.done){r.done=false;save();detail(current);return;}
      if(!p.steps.every((_,i)=>r.checks[i])||!r.evidence.trim()){status.textContent="请完成清单并填写成果记录。";return;}
      if(p.track==="SQL"&&!r.sqlPassed){status.textContent="请先运行 SQL 并通过验收。";return;}
      r.done=true;save();detail(current);
    }
  });
  overview();
}
