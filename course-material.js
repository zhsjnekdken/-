import {dataset,projectFiles,stages,tasks,briefs} from "./course.js";
export function materials(s) {
  const files=projectFiles(s);
  files["README.md"]+="# 具体任务\n"+tasks[s.number-1].map((t,i)=>(i+1)+". "+t).join("\n")+
    "\n\n## 验收\n逐项记录输入、输出、边界情况和复现命令。检查报告是否与数据一致。\n";
  files["README.md"]+="\n## 项目背景\n"+briefs[s.number-1][0]+"\n\n## 交付成果\n"+briefs[s.number-1][1]+"\n\n## 验收标准\n"+briefs[s.number-1][2]+"\n";
  if(s.number===2) {
    files["requirements.txt"]="pandas\nmatplotlib\n";
    files["src/analysis.py"]+='\n# 实现后将图保存到 reports/daily_sales.png，并解释异常日期。\n';
  }
  if(s.number===3) {
    const rows=["user_id,prior_orders,prior_spend,days_since_last,churn_next_30d"];
    for(let i=1;i<=500;i++) {
      const recency=(i*17)%60, count=(i*7)%15+1;
      rows.push([i,count,count*45+(i%7)*9,recency,recency>35?1:0].join(","));
    }
    files["data/churn.csv"]=rows.join("\n")+"\n";
    files["src/train.py"]='import pandas as pd\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.metrics import classification_report\n\ndf = pd.read_csv("data/churn.csv")\nX = df.drop(columns=["user_id", "churn_next_30d"])\ny = df["churn_next_30d"]\n# TODO: stratified split, train baseline and classifier, compare metrics\n';
    files["README.md"]+="\n流失标签为合成示例规则，仅用于学习流程，真实项目需按时间窗口定义标签。\n";
  }
  if(s.number===4) {
    files["data/log.txt"]="2025-01-01 ERROR timeout\n2025-01-01 INFO start\n2025-01-02 ERROR retry\n";
    files["src/map.py"]="# TODO: 输出 日期\\t错误数 的键值对\n";
    files["src/reduce.py"]="# TODO: 从标准输入读取排序后的键值对并归并\n";
  }
  if(s.number===6) files["sql/warehouse.sql"]="-- TODO: 定义订单事实表和商品维度表\n-- TODO: 编写每日汇总与重复键检查\n";
  if(s.number===7) files["data/events.jsonl"]='{"id":1,"time":"2025-01-01T10:00:00","amount":120}\n{"id":2,"time":"2025-01-01T10:01:00","amount":9000}\n';
  if(s.number===8||s.number===9||s.number===10) {
    files["data/knowledge.txt"]="订单服务负责接收订单。\n支付服务负责处理付款状态。\n数据平台每天检查订单完整性。\n";
    files["data/evaluation.jsonl"]='{"query":"谁检查订单完整性","source":2}\n{"query":"谁处理付款","source":1}\n';
    files["requirements.txt"]="scikit-learn\n";
    files["src/retrieve.py"]='from pathlib import Path\nfrom sklearn.feature_extraction.text import TfidfVectorizer\nfrom sklearn.metrics.pairwise import cosine_similarity\n\ndocs = Path("data/knowledge.txt").read_text(encoding="utf-8").splitlines()\nv = TfidfVectorizer(analyzer="char", ngram_range=(1,2))\nmatrix = v.fit_transform(docs)\nscores = cosine_similarity(v.transform(["谁检查订单完整性"]), matrix)[0]\n# TODO: 返回排名和来源，评估召回；再接入 embedding 或生成模型\n';
  }
  if(s.number===9) files["Dockerfile"]="# TODO: 选择基础镜像、安装依赖并启动问答 API\n";
  if(s.number===10) files["src/tools.py"]="# TODO: 实现只读查询工具、参数校验和失败处理\n";
  return files;
}
