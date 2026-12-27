import {stages,tasks,zipFiles,briefs} from "./course.js";
import {materials} from "./course-material.js";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const date=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");};
export function renderCourse(root,data,save) {
  data.course ||= {progress:{},days:{}};
  const c=data.course;c.progress ||= {};c.days ||= {};
  let selected=null;
  const record=id=>c.progress[id] ||= {steps:[],notes:""};
  const completed=s=>tasks[s.number-1].every((_,i)=>c.progress[s.id]?.steps?.[i]);
  function daily() {
    const day=date();
    if(!c.days[day]){
      const stage=stages.find(s=>!completed(s))||stages[0];
      const step=tasks[stage.number-1].findIndex((_,i)=>!record(stage.id).steps[i]);
      c.days[day]={stage:stage.id,step:Math.max(0,step),checks:[]};save();
    }
    return c.days[day];
  }
  function overview() {
    selected=null;
    const d=daily(),s=stages.find(x=>x.id===d.stage)||stages[0],n=stages.filter(completed).length;
    root.innerHTML='<div class="lab-banner"><div><span class="eyebrow">大数据 + AI 工程路线</span><h2>从基础到实习作品</h2><p>10 个阶段，结合项目、AI 知识和编程练习。</p></div><div class="lab-count"><strong>'+n+'/10</strong><small>阶段完成</small></div></div>'+
      '<section class="panel course-today"><div class="panel-head"><h2>今日学习 · '+date()+'</h2></div>'+
      [tasks[s.number-1][d.step],s.ai,s.basic].map((t,i)=>'<label class="lab-check"><input type="checkbox" data-course-check="'+i+'" '+(d.checks[i]?"checked":"")+'> <b>'+["主项目","AI 学习","基础练习"][i]+'</b> · '+esc(t)+'</label>').join("")+
      '<div class="actions"><button class="btn primary" data-course="open" data-id="'+s.id+'">进入主项目</button></div></section>'+
      '<div class="panel-head lab-section"><h2>阶段路线</h2></div><div class="lab-grid">'+stages.map(s=>
        '<article class="panel lab-card"><div class="lab-tags"><span class="pill">阶段 '+s.number+'</span><span class="pill">'+(completed(s)?"已完成":"学习中 / 待开始")+'</span></div>'+
        '<h3>'+esc(s.title)+'</h3><p class="subtle">'+esc(s.stack)+'</p><p>'+esc(s.project)+'</p>'+
        '<div class="lab-footer"><span>'+tasks[s.number-1].filter((_,i)=>c.progress[s.id]?.steps?.[i]).length+'/4 任务</span><button class="btn outline" data-course="open" data-id="'+s.id+'">项目详情</button></div></article>').join("")+'</div>';
    root.querySelectorAll("[data-course-check]").forEach(el=>el.onchange=()=>{d.checks[Number(el.dataset.courseCheck)]=el.checked;save();});
  }
  function detail(id) {
    const s=stages.find(x=>x.id===id);if(!s)return overview();
    selected=id;const r=record(id);
    root.innerHTML='<button class="btn outline" data-course="back">← 返回学习路线</button>'+
      '<section class="panel lab-detail"><div class="lab-tags"><span class="pill">阶段 '+s.number+'</span><span class="pill">'+esc(s.stack)+'</span></div>'+
      '<h2>'+esc(s.project)+'</h2><p class="subtle">'+esc(s.goal)+'</p>'+
      '<h3>项目背景</h3><p>'+esc(briefs[s.number-1][0])+'</p><h3>交付成果</h3><p>'+esc(briefs[s.number-1][1])+'</p>'+
      '<h3>验收标准</h3><p>'+esc(briefs[s.number-1][2])+'</p>'+
      '<div class="actions"><button class="btn primary" data-course="download">下载项目材料 ZIP</button></div>'+
      '<h3>分阶段任务</h3>'+tasks[s.number-1].map((t,i)=>'<label class="lab-check"><input type="checkbox" data-course-step="'+i+'" '+(r.steps[i]?"checked":"")+'> '+(i+1)+'. '+esc(t)+'</label>').join("")+
      '<h3>AI 学习</h3><p>'+esc(s.ai)+'</p><h3>基础练习</h3><p>'+esc(s.basic)+'</p>'+
      '<h3>交付与验收</h3><p class="subtle">检查源码、测试、报告和 README。记录运行命令、结果及局限；勾选代表你已自行验证。</p>'+
      '<textarea class="field" id="course-notes" rows="5" placeholder="填写成果链接、测试结果与复盘">'+esc(r.notes)+'</textarea>'+
      '<p class="hint">项目材料含模拟数据、任务说明与代码骨架。复杂环境需在本地或云端配置。</p></section>';
    root.querySelectorAll("[data-course-step]").forEach(el=>el.onchange=()=>{r.steps[Number(el.dataset.courseStep)]=el.checked;save();});
    root.querySelector("#course-notes").oninput=e=>{r.notes=e.target.value;save();};
  }
  root.addEventListener("click",e=>{
    const el=e.target.closest("[data-course]");if(!el)return;
    if(el.dataset.course==="back")overview();
    if(el.dataset.course==="open"){detail(el.dataset.id);root.scrollIntoView({block:"start"});}
    if(el.dataset.course==="download"){
      const s=stages.find(x=>x.id===selected);if(!s)return;
      const url=URL.createObjectURL(zipFiles(materials(s))),a=document.createElement("a");
      a.href=url;a.download=s.id+"-project.zip";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
  });
  overview();
}
