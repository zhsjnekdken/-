export const demo = {
  id: "demo-management",
  title: "管理学原理 · 示例教材",
  kind: "示例",
  created: 0,
  text: `管理学基础
管理是指组织通过计划、组织、领导和控制等活动协调资源，实现既定目标的过程。
计划是指确定组织目标并制定实现目标的行动方案的过程。
组织是指将任务、人员和资源进行合理配置的管理活动。
领导是指通过影响和激励成员来实现共同目标的过程。
控制是指对实际绩效进行检查并采取纠正措施的管理活动。
决策是指在多个可行方案中选择合适方案的过程。
目标管理是指上下级共同设定目标并依据目标完成情况进行评价的方法。
组织结构是指组织内部各部门之间的分工与协作关系。
激励是指通过满足成员需要来调动其积极性的过程。
沟通是指信息在发送者与接收者之间传递和理解的过程。
授权是指上级将一定的权限交给下级并明确责任的行为。
反馈是指将执行结果传回管理者以便调整行动的信息过程。
管理幅度是指一名管理者直接管理的下属人数。
管理层次是指组织从最高管理者到基层管理者的等级划分。`
};

const stop = new Set("这个 那个 一个 一种 以及 通过 进行 可以 需要 应该 不能 其中 因为 所以 但是 如果 对于 关于 主要 基本 重要 一般 不同 具有 方面 过程 方法 情况 组织 管理 实现 之间 这些 那些 它们 我们 他们 是指 由于 根据".split(" "));
const escapeRE = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function shuffle(a, random) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
export function generateQuestions(book, random = Math.random) {
  const text = book.text.replace(/\r/g, "").replace(/[\t ]+/g, " ");
  const sentences = text.split(/[。！？!?；;\n]+|\.(?=\s+[A-Z])/).map(s => s.trim().replace(/^\s*[\d一二三四五六七八九十]+[、.．)）]\s*/, "")).filter(s => s.length >= 10 && s.length <= 190);
  const terms = new Map();
  const definitions = [];
  for (const [position,sentence] of sentences.entries()) {
    const m = sentence.match(/^([\p{Script=Han}A-Za-z][\p{Script=Han}A-Za-z0-9·（）() -]{1,15}?)(?:是指|指的是|指|定义为|是)(.{6,})$/u);
    const en = sentence.match(/^([A-Za-z][A-Za-z -]{1,35}?)\s+(?:is defined as|refers to|means|is an?|is the)\s+(.{6,})$/i);
    if (en || (m && !/[的是了在的]$/.test(m[1]))) {
      const term = (en || m)[1].trim();
      if (!stop.has(term)) {
        terms.set(term, (terms.get(term) || 0) + 5);
        definitions.push({term, sentence, position});
      }
    }
  }
  if (typeof Intl.Segmenter === "function") {
    const segmenter = new Intl.Segmenter("zh", {granularity:"word"});
    for (const s of sentences) for (const part of segmenter.segment(s)) {
      const word = part.segment.trim();
      if (part.isWordLike && word.length >= 2 && word.length <= 12 && !stop.has(word) && !/^\d+$/.test(word))
        terms.set(word, (terms.get(word) || 0) + 1);
    }
  }
  const pool = [...terms].sort((a,b) => b[1]-a[1]).slice(0,80).map(x => x[0]);
  const candidates = [];
  const seen = new Set();
  const definedTerms = [...new Set(definitions.map(d=>d.term))];
  const add = (sentence, term, isDefinition, position) => {
    if (seen.has(sentence) || !sentence.includes(term)) return;
    const eligible = t => t !== term && !term.includes(t) && !t.includes(term) && !sentence.includes(t);
    const preferred = isDefinition ? shuffle(definedTerms.filter(eligible),random) : [];
    const distractors = [...preferred,...shuffle(pool.filter(t=>eligible(t)&&!preferred.includes(t)),random)].slice(0,3);
    if (distractors.length < 2) return;
    const options = shuffle([term, ...distractors], random);
    const prompt = isDefinition ? "根据教材，哪个概念符合以下描述？“" + sentence.slice(sentence.indexOf(term)+term.length).replace(/^\s*(是指|指的是|指|定义为|是|is defined as|refers to|means|is an?|is the)\s*/i,"").replace(/\.$/,"") + "”" : sentence.replace(new RegExp(escapeRE(term)), "【　　】");
    candidates.push({prompt, options, answer: term, source: /[。.!?]$/.test(sentence)?sentence:sentence+"。", type: isDefinition ? "概念选择" : "知识填空", bookId: book.id, position, importance:(terms.get(term)||0)+(isDefinition?12:0)});
    seen.add(sentence);
  };
  for (const d of definitions) add(d.sentence, d.term, true, d.position);
  for (const [position,sentence] of sentences.entries()) {
    const term = pool.find(t => sentence.includes(t) && t.length >= 2);
    if (term) add(sentence, term, false, position);
  }
  // Select important concepts across the whole book, including later chapters.
  const limit=100, buckets=Array.from({length:Math.min(12,Math.max(1,Math.ceil(sentences.length/25)))},()=>[]);
  for (const q of candidates) buckets[Math.min(buckets.length-1,Math.floor(q.position/Math.max(1,sentences.length)*buckets.length))].push(q);
  for (const bucket of buckets) bucket.sort((a,b)=>b.importance-a.importance || a.position-b.position);
  const chosen=[];
  for(let i=0;chosen.length<limit && buckets.some(b=>i<b.length);i++) for(const bucket of buckets) if(bucket[i]&&chosen.length<limit) chosen.push(bucket[i]);
  return shuffle(chosen,random).map((q,i)=>({id:book.id+":"+i,prompt:q.prompt,options:q.options,answer:q.answer,source:q.source,type:q.type,bookId:q.bookId}));
}

export async function readDocument(file, progress = () => {}) {
  if (file.size > 100 * 1024 * 1024) throw new Error("文件不能超过 100 MB。");
  const ext = file.name.split(".").pop().toLowerCase();
  if (["txt","md","markdown"].includes(ext)) return await file.text();
  if (ext === "pdf") {
    const pdfjs = await import("./pdf.mjs");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("./pdf.worker.mjs", import.meta.url).href;
    const {PackedCMapFactory,PackedFontFactory} = await import("./pdf-assets.js");
    const doc = await pdfjs.getDocument({data: new Uint8Array(await file.arrayBuffer()), CMapReaderFactory:PackedCMapFactory, cMapPacked:true, StandardFontDataFactory:PackedFontFactory, useWorkerFetch:false, isEvalSupported:false}).promise;
    try {
      const pages = [];
      for (let n=1; n<=doc.numPages; n++) {
        progress("正在解析 PDF，第 " + n + " / " + doc.numPages + " 页");
        const page = await doc.getPage(n);
        const content = await page.getTextContent();
        let text="", lastY=null, lastHeight=0;
        for(const item of content.items) {
          if(typeof item.str!=="string") continue;
          const y=item.transform?.[5], h=Math.abs(item.height||0);
          if(lastY!==null && y!==undefined && Math.abs(y-lastY)>Math.max(h,lastHeight,1)*1.8) text+="\n";
          text+=item.str+(item.hasEOL?" ":" ");
          if(y!==undefined) lastY=y;
          if(h) lastHeight=h;
        }
        pages.push(text.replace(/([\p{Script=Han}]) +(?=[\p{Script=Han}])/gu,"$1"));
      }
      return pages.join("\n");
    } finally { await doc.destroy(); }
  }
  if (ext === "docx") return await readDocx(await file.arrayBuffer());
  throw new Error("请选择 PDF、DOCX、TXT 或 Markdown 文件。");
}
async function readDocx(buffer) {
  const view = new DataView(buffer), bytes = new Uint8Array(buffer);
  let end = -1;
  for (let i=bytes.length-22; i>=Math.max(0,bytes.length-65557); i--) {
    if (view.getUint32(i,true) === 0x06054b50) { end=i; break; }
  }
  if (end < 0) throw new Error("无法读取 Word 文件，请确认文件为 DOCX 格式。");
  let pos = view.getUint32(end+16,true);
  const count = view.getUint16(end+10,true);
  for (let n=0;n<count && pos+46<=bytes.length;n++) {
    if (view.getUint32(pos,true)!==0x02014b50) break;
    const method=view.getUint16(pos+10,true), size=view.getUint32(pos+20,true);
    const nameLen=view.getUint16(pos+28,true), extra=view.getUint16(pos+30,true), comment=view.getUint16(pos+32,true);
    const local=view.getUint32(pos+42,true);
    const name=new TextDecoder().decode(bytes.slice(pos+46,pos+46+nameLen));
    if (name==="word/document.xml") {
      const start=local+30+view.getUint16(local+26,true)+view.getUint16(local+28,true);
      let data=bytes.slice(start,start+size);
      if (method===8) {
        const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        data=new Uint8Array(await new Response(stream).arrayBuffer());
      } else if (method!==0) throw new Error("暂不支持此 Word 压缩格式。");
      const xml=new DOMParser().parseFromString(new TextDecoder().decode(data),"application/xml");
      return [...xml.getElementsByTagName("w:p")].map(p => [...p.getElementsByTagName("w:t")].map(t=>t.textContent).join("")).join("\n");
    }
    pos+=46+nameLen+extra+comment;
  }
  throw new Error("Word 文件中未找到正文。");
}
