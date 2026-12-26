const shuffle = a => {
  a=[...a]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a;
};
const hash = s => {let h=2166136261;for(const c of s) h=Math.imul(h^c.codePointAt(0),16777619);return (h>>>0).toString(36);};
const clean = s => s.replace(/\r/g,"").replace(/[ \t]+/g," ").trim();
export function extractFacts(book) {
  const lines=clean(book.text).split("\n"), facts=[];
  let section="未识别章节", buffer="";
  const push = raw => {
    const s=raw.trim().replace(/^\s*(?:\d+|[一二三四五六七八九十]+)[、．)）]\s*/,"");
    // Require a complete sentence and reject dangling fragments.
    if(s.length<12||s.length>240||!/[。！？.!?]$/.test(s)||/[的了和与或及是为主：:，,、][。.!?]$/.test(s)||/�|\.{3}|…/.test(s)) return;
    // Extracted paragraphs can start in the middle of a word or clause.
    if(/^[\p{Script=Han}][，、；：,;:]/u.test(s) || /^(而|并且|以及|或者|但是|的|了|、|，|；|：)/.test(s)) return;
    const definition=s.match(/^([\p{Script=Han}A-Za-z][\p{Script=Han}A-Za-z0-9（）()· -]{1,15}?)(?:是指|指的是|定义为|是|指)(.{8,})[。.!?]$/u);
    const scope=(book.scope||"").split(/[\n、，,；;]+/).map(x=>x.trim()).filter(x=>x.length>=2);
    const reasons=[]; let score=0;
    if(scope.some(x=>s.includes(x)||section.includes(x))){score+=8;reasons.push("匹配教师划定范围");}
    if(/学习目标|教学目标|本章目标|掌握|重点/.test(section+" "+s)){score+=4;reasons.push("章节目标或重点提示");}
    if(definition||/[=＝]|公式|定义/.test(s)){score+=4;reasons.push("定义或公式");}
    if(/本章小结|本章总结|总结|归纳|小结/.test(section)){score+=3;reasons.push("章节总结");}
    if(/例题|例[一二三四五六七八九十\d]|举例|例如/.test(section+" "+s)){score+=2;reasons.push("教材例题");}
    if(s.length>=12) {score+=1;reasons.push("完整陈述");}
    facts.push({s,section,term:definition?.[1]?.trim(),description:definition?.[2]?.replace(/[。.!?]$/,""),score,reasons});
  };
  for(let line of lines) {
    line=line.trim().replace(/([\p{Script=Han}]) +(?=[\p{Script=Han}])/gu,"$1");
    if(!line) continue;
    if(buffer && buffer.length<=35 && !/[，,、：:]/.test(buffer) && /^.{2,16}(?:是指|指的是|定义为)/.test(line)) {
      section=buffer; buffer="";
    }
    if(/^(第[一二三四五六七八九十百\d]+[章节讲篇]|本章小结|章节总结|学习目标|教学目标|例题\s*\d*)/.test(line)&&line.length<65&&!/[。！？]/.test(line)) {
      buffer="";section=line;continue;
    }
    buffer+=line;
    const parts=buffer.match(/[^。！？!?]+[。！？!?]/g)||[];
    for(const part of parts) push(part);
    if(parts.length) buffer=buffer.slice(buffer.lastIndexOf(parts.at(-1))+parts.at(-1).length);
    if(buffer.length>240) buffer="";
  }
  const references=[...(book.notes||[])];
  if(book.text.includes("漠视对国家") && book.text.includes("集体和他人的义务与责任")) references.push({
    text:"错误的人生目的可能使人过度追逐个人私利，忽视对国家、社会、集体和他人的责任。",
    url:"https://one.ouchn.cn/szmy/docs/2025-06/50a5bcfdebba4a1ba0e3909f67dd9de8.pdf#page=4"
  });
  if(book.text.includes("党内法规体系")) references.push({
    text:"党内法规体系是中国特色社会主义法治体系的组成部分。",
    url:"https://www.moj.gov.cn/pub/sfbgw/zwgkztzl/xxxcgcxjpfzsx/fzsxllqy/202404/t20240417_497595.html"
  });
  for(const note of references) {
    const s=clean(note.text);
    if(s.length>=12&&s.length<=240&&/[。！？.!?]$/.test(s)&&!/[的了和与或及是为主：:，,、][。.!?]$/.test(s)) {
      const before=facts.length; section="人工核对的外部资料"; push(s);
      if(facts.length>before) {facts.at(-1).url=note.url;facts.at(-1).reasons.unshift("人工核对的外部资料");}
    }
  }
  return [...new Map(facts.map(f=>[f.s,f])).values()];
}
export function generateQuality(book) {
  const facts=extractFacts(book), qs=[], seen=new Set();
  const defs=facts.filter(f=>f.term&&f.description&&!/[的是了在]$/.test(f.term));
  const terms=[...new Set(defs.map(f=>f.term))];
  function add(prompt,options,answer,f,level,type,explanation,extension=false) {
    if(options.length<3||new Set(options).size!==options.length||!options.includes(answer)||seen.has(prompt)) return;
    seen.add(prompt);
    qs.push({id:book.id+":v2:"+hash(prompt),bookId:book.id,prompt,options:shuffle(options),answer,
      source:f.s,type,level,section:f.section,knowledge:f.term||f.section,
      priority:f.score>=8?"高":f.score>=4?"中":"一般",reasons:f.reasons,
      explanation,extension:extension||!!f.url,sourceUrl:f.url||""});
  }
  for(const f of defs) {
    const others=shuffle(terms.filter(t=>t!==f.term&&!t.includes(f.term)&&!f.term.includes(t))).slice(0,3);
    add("根据教材，哪个概念符合以下描述？“"+f.description+"”",[f.term,...others],f.term,f,"基础","概念选择",
      "教材对“"+f.term+"”的表述见下方原文。");
  }
  const responsibility=facts.find(f=>f.url && f.s.includes("人生目的") && f.s.includes("责任"));
  if(responsibility) add("根据补充资料，过度追逐个人私利可能导致哪种倾向？",
    ["忽视对国家、社会、集体和他人的责任","主动承担社会责任","更加重视集体利益","积极履行社会义务"],
    "忽视对国家、社会、集体和他人的责任",{...responsibility,term:"人生目的与责任"},
    "提高","应用分析","对照外部参考资料中对人生目的与责任关系的分析。",true);
  // Compare definitions with the same source evidence. Swapped pairings are explicit distractors.
  for(let i=0;i+1<defs.length;i++) {
    const a=defs[i],b=defs[i+1];
    if(a.term===b.term||a.description===b.description) continue;
    const answer=a.term+"对应“"+a.description+"”，"+b.term+"对应“"+b.description+"”";
    const swapped=a.term+"对应“"+b.description+"”，"+b.term+"对应“"+a.description+"”";
    const combined={...a,s:a.s+"\n"+b.s,reasons:[...new Set([...a.reasons,...b.reasons])],term:a.term+"、"+b.term};
    add("根据教材，以下关于“"+a.term+"”和“"+b.term+"”的对应关系哪组正确？",
      [answer,swapped,a.term+"和"+b.term+"都对应“"+a.description+"”",a.term+"和"+b.term+"都对应“"+b.description+"”"],
      answer,combined,"提高","概念辨析","逐一对照两个概念的定义，交换描述后对应关系会改变。");
    if(a.description!==b.description && !a.description.includes(b.term) && !b.description.includes(a.term)) {
      const swapA=i%3===1, swapB=i%3===2;
      const correct=swapA?"仅乙正确":swapB?"仅甲正确":"甲、乙均正确";
      add("判断以下说法。甲："+a.term+"指“"+(swapA?b.description:a.description)+"”。乙："+b.term+"指“"+(swapB?a.description:b.description)+"”。哪项判断正确？",
        ["甲、乙均正确","仅甲正确","仅乙正确","甲、乙均错误"],correct,combined,"进阶","综合判断",
        "分别核对两个概念的定义。"+(swapA?"甲的描述对应乙所提到的概念。":swapB?"乙的描述对应甲所提到的概念。":"两项均与所列原文一致。"));
    }
  }
  // Verified polynomial templates. Only activate when the imported text contains the topic.
  const math=facts.find(f=>/导数|求导|微分/.test(f.s));
  if(math) for(let n=2;n<=5;n++) for(let a=1;a<=3;a++) {
    const answer=a*n+"x^"+(n-1);
    add("设 f(x) = "+a+"x^"+n+"，则 f′(x) 等于多少？",
      [answer,(a*n)+"x^"+n,a+"x^"+(n-1),(a*n)+"x^"+(n+1)],answer,
      {...math,term:"幂函数求导"},"进阶","变式计算",
      "使用幂函数求导公式 (x^n)′ = n·x^(n−1)。系数乘以 "+n+"，指数减 1，得到 "+answer+"。",true);
  }
  const integral=facts.find(f=>/积分|原函数/.test(f.s));
  if(integral) for(let n=1;n<=4;n++) for(let a=1;a<=3;a++) {
    const k=a*(n+1), answer=String(a);
    add("计算从 0 到 1 的定积分 ∫ "+k+"x^"+n+" dx，结果为多少？",
      [answer,String(a+1),String(a+2),String(a+3)],answer,
      {...integral,term:"幂函数定积分"},"进阶","变式计算",
      "原函数为 "+a+"x^"+(n+1)+"，代入上、下限，结果为 "+a+"。",true);
  }
  const rank = { "基础":0,"提高":1,"进阶":2 };
  // Preserve coverage of all available levels before filling by priority.
  const groups=[0,1,2].map(r=>qs.filter(q=>rank[q.level]===r).sort((a,b)=>({"高":2,"中":1,"一般":0}[b.priority]-{"高":2,"中":1,"一般":0}[a.priority])));
  const result=[]; for(let i=0;result.length<150&&groups.some(g=>i<g.length);i++) for(const g of groups) if(g[i]&&result.length<150) result.push(g[i]);
  return result;
}
