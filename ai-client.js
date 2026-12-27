const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function renderAI(root) {
  let config=null,status=null,working=false,message="",selected=null;
  try {config=JSON.parse(sessionStorage.getItem("zhixu-ai-connection")||"null");}catch{}
  function draw() {
    const list=status?.projects||[];
    if(selected!==null && list[selected]) {
      const p=list[selected];
      root.innerHTML='<section class="panel lab-detail"><button class="btn outline" data-ai="back">← 返回每日项目</button><h2>'+esc(p.title)+'</h2>'+
        '<h3>我要学习的技术</h3><ul>'+p.technologies.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ul>'+
        '<h3>我需要回答的问题</h3><ol>'+p.questions.map(t=>'<li>'+esc(t)+'</li>').join("")+'</ol></section>';
      return;
    }
    root.innerHTML='<section class="panel course-today"><div class="panel-head"><h2>AI 每日项目</h2><span class="pill">'+(status?.enabled?"生成已开启":"未开启")+'</span></div>'+
      '<p class="subtle">连接服务后，每天按学习路线生成一个项目。暂停后保留已有项目。</p>'+
      '<details class="lab-section" '+(!config?"open":"")+'><summary>连接设置</summary>'+
      '<label class="label">Worker 服务地址</label><input class="field" id="ai-url" type="url" placeholder="https://xxx.workers.dev" value="'+esc(config?.url||"")+'">'+
      '<label class="label">访问令牌</label><input class="field" id="ai-token" type="password" autocomplete="off" placeholder="Worker 的 ACCESS_TOKEN" value="'+esc(config?.token||"")+'">'+
      '<div class="actions"><button class="btn primary" data-ai="connect">连接</button><button class="btn outline" data-ai="forget">清除本次连接</button></div>'+
      '<p class="hint">令牌仅保存在当前浏览器会话。OpenAI API 密钥应放在 Worker 服务端。</p></details>'+
      (status?'<div class="actions"><button class="btn primary" data-ai="'+(status.enabled?"disable":"enable")+'">'+(status.enabled?"暂停每日生成":"开启每日生成")+'</button>'+
        '<button class="btn outline" data-ai="generate" '+(!status.enabled?"disabled":"")+'>生成今日项目</button></div>':"")+
      '<p class="hint" role="status">'+esc(working?"正在请求…":message)+'</p>'+
      list.map((p,i)=>'<div class="material-row"><div class="row-info"><h3>'+esc(p.title)+'</h3><p>'+esc(p.date)+'</p></div><button class="btn outline" data-ai="open" data-index="'+i+'">查看项目</button></div>').join("")+'</section>';
  }
  async function request(action) {
    if(!config||working)return;
    working=true;message="";draw();
    try {
      const r=await fetch(config.url,{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+config.token},body:JSON.stringify({action}),signal:AbortSignal.timeout(90000)});
      const body=await r.json();if(!r.ok)throw new Error(body.error||"连接失败");
      status=body;message="连接成功。";
    } catch(e){message=e.message||"连接失败，请检查服务设置。";}
    finally{working=false;draw();}
  }
  root.addEventListener("click",e=>{
    const el=e.target.closest("[data-ai]");if(!el)return;
    const a=el.dataset.ai;
    if(a==="open"){selected=Number(el.dataset.index);draw();root.scrollIntoView({block:"start"});}
    else if(a==="back"){selected=null;draw();}
    else if(a==="forget"){sessionStorage.removeItem("zhixu-ai-connection");config=null;status=null;message="已清除本次连接。";draw();}
    else if(a==="connect"){
      try {
        const url=new URL(root.querySelector("#ai-url").value.trim()), token=root.querySelector("#ai-token").value.trim();
        if(url.protocol!=="https:"||token.length<32)throw 0;
        config={url:url.href,token};sessionStorage.setItem("zhixu-ai-connection",JSON.stringify(config));request("status");
      } catch {root.querySelector('[role="status"]').textContent="请填写 HTTPS 地址和至少 32 位访问令牌。";}
    } else if(["enable","disable","generate"].includes(a))request(a);
  });
  draw();if(config)request("status");
}
