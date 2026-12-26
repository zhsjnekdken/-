importScripts("./sql-wasm.js");
let engine;
self.onmessage=async e=>{
  try {
    const {schema,query,reference}=e.data;
    if(!/^\s*(SELECT|WITH)\b/i.test(query)) throw new Error("请输入 SELECT 或 WITH 查询。");
    engine ||= initSqlJs({locateFile:f=>new URL(f,self.location.href).href});
    const SQL=await engine, db=new SQL.Database();
    try {
      db.run(schema);
      const actual=db.exec(query);
      const expected=db.exec(reference);
      if(actual.length!==1||expected.length!==1) throw new Error("请只提交一条返回结果的查询。");
      const normalize=r=>r.values.map(row=>row.map(v=>typeof v==="number"?Math.round(v*1e6)/1e6:v));
      const passed=actual[0].columns.length===expected[0].columns.length &&
        JSON.stringify(normalize(actual[0]))===JSON.stringify(normalize(expected[0]));
      self.postMessage({columns:actual[0].columns,rows:actual[0].values.slice(0,100),passed});
    } finally {db.close();}
  } catch(error) {self.postMessage({error:error.message||String(error)});}
};
