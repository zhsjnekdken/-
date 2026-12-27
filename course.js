export const stages=[
  ["工程基础","Python · Git · Linux","智能日志分析","解析日志，统计错误并提交可复现的仓库。","解释异常处理与测试。","用字典统计错误类型。"],
  ["SQL 与数据准备","SQL · MySQL · 数据建模","电商销售分析","分析千条订单，输出销售趋势、地区和商品报告。","区分订单金额和商品销量的统计口径。","编写按地区汇总销售额的 SQL。"],
  ["数据分析与机器学习","Pandas · NumPy · scikit-learn","用户流失预测","清洗用户特征，划分训练测试集，评估分类模型。","解释数据泄漏并比较基线模型。","用 Pandas 统计缺失值比例。"],
  ["分布式存储","Hadoop · HDFS · MapReduce","分布式日志统计","设计 HDFS 目录并实现按日期统计日志的任务。","解释分块、复制和 MapReduce 的数据流。","实现本地词频映射与归并。"],
  ["分布式计算","Spark · PySpark","推荐数据特征处理","使用 Spark DataFrame 构建用户商品交互特征。","检查分区、宽依赖和执行计划。","用 DataFrame 按用户聚合事件。"],
  ["数据仓库","Hive · ETL · 维度建模","电商离线数仓","设计事实表与维度表，完成分层 ETL 和质量检查。","解释事实表粒度和维度关联。","编写每日增量汇总 SQL。"],
  ["实时数据","Kafka · Flink · 流处理","实时异常订单检测","消费订单事件，按时间窗口检测异常并输出告警。","比较事件时间与处理时间。","实现本地事件窗口聚合。"],
  ["AI 数据与治理","数据质量 · Embedding · 向量检索","知识库数据管道","清理文档、分块并建立可追溯的检索索引。","检查分块质量和检索召回。","实现词频向量相似度基线。"],
  ["大模型应用","RAG · API · Docker","知识库问答系统","构建带来源引用的检索问答服务，评估回答质量。","区分检索失败与生成失败。","实现检索结果的引用编号。"],
  ["AI 工程综合","Agent · 评估 · MLOps","智能数据分析助手","组合受限查询、数据质量检查和报告生成，整理实习作品。","设计工具权限、评估集和运行监控。","为工具调用编写失败测试。"]
].map(([title,stack,project,goal,ai,basic],i)=>({id:"route"+(i+1),title,stack,project,goal,ai,basic,number:i+1}));
export const milestones=[
  ["理解业务","写出业务目标、数据字段、指标口径和预期产物。"],
  ["准备数据","检查字段类型、缺失值和重复值，记录处理规则。"],
  ["实现核心功能","根据项目目标实现处理流程，保留可复现的运行命令。"],
  ["验证与分析","编写测试或质量检查，解释结果及局限。"],
  ["交付作品","整理代码、数据说明、报告和 README，记录复盘。"]
];
export function dataset() {
  const rows=["order_id,product,category,price,quantity,ordered_at,region,user_id,status"];
  const products=[["耳机","数码",129],["键盘","数码",199],["咖啡","食品",38],["水杯","日用",49],["台灯","日用",89],["茶叶","食品",68]];
  const regions=["北京","上海","成都","广州","杭州"];
  for(let i=0;i<1000;i++) {
    const p=products[(i*17+Math.floor(i/7))%products.length];
    const day=String(i%28+1).padStart(2,"0"),month=String(Math.floor(i/28)%12+1).padStart(2,"0");
    rows.push([i+1,p[0],p[1],p[2],i%5+1,"2025-"+month+"-"+day,regions[i%5],i%120+1,i%19===0?"cancelled":"paid"].join(","));
  }
  return rows.join("\n")+"\n";
}
export function projectFiles(s) {
  const readme="# "+s.project+"\n\n## 目标\n"+s.goal+"\n\n## 技术栈\n"+s.stack+
    "\n\n## 阶段任务\n"+milestones.map((m,i)=>(i+1)+". "+m[0]+"："+m[1]).join("\n")+
    "\n\n## AI 学习\n"+s.ai+"\n\n## 基础练习\n"+s.basic+
    "\n\n## 交付\n提交源码、测试、分析报告和运行说明。订单数据为模拟数据，其他主题请构造对应输入。\n";
  const files={"README.md":readme,"data/orders.csv":dataset(),
    "src/main.py":"# TODO: 根据项目目标实现流程\n\ndef main():\n    raise NotImplementedError('请实现项目流程')\n\nif __name__ == '__main__':\n    main()\n",
    "tests/test_project.py":"import unittest\n\nclass ProjectTests(unittest.TestCase):\n    def test_requirements(self):\n        self.fail('TODO: 为项目编写测试')\n\nif __name__ == '__main__':\n    unittest.main()\n",
    "report.md":"# 项目报告\n\n## 指标与假设\n\n## 实验结果\n\n## 局限与改进\n"};
  if(s.number===2) files["src/analysis.py"]='import pandas as pd\nimport matplotlib.pyplot as plt\nimport sqlite3\n\ndf = pd.read_csv("data/orders.csv")\n# TODO: 检查缺失、重复、异常价格，筛选 paid 订单\n# TODO: 计算销售额、商品销量、地区排名和月度趋势\n# TODO: 用 SQLite 核对汇总结果，绘制每日趋势\n';
  if(s.number===3) {
    files["src/train.py"]='import pandas as pd\nfrom sklearn.model_selection import train_test_split\nfrom sklearn.dummy import DummyClassifier\nfrom sklearn.metrics import classification_report\n\ndf = pd.read_csv("data/orders.csv")\n# TODO: 定义预测时点与标签，避免使用未来信息\n# TODO: 构建用户特征，划分训练和测试数据，与基线比较\n';
    files["requirements.txt"]="pandas\nscikit-learn\n";
  }
  if(s.number===5) files["src/spark_job.py"]='from pyspark.sql import SparkSession, functions as F\n\nspark = SparkSession.builder.master("local[*]").appName("feature-lab").getOrCreate()\norders = spark.read.option("header", True).option("inferSchema", True).csv("data/orders.csv")\n# TODO: 构建用户级特征，检查 explain()，输出 Parquet\nspark.stop()\n';
  if(s.number===8||s.number===9) {
    files["data/knowledge.txt"]="订单服务负责接收订单。\n支付服务负责处理付款状态。\n数据平台每天检查订单完整性。\n";
    files["src/retrieve.py"]='from pathlib import Path\nfrom sklearn.feature_extraction.text import TfidfVectorizer\nfrom sklearn.metrics.pairwise import cosine_similarity\n\ndocs = Path("data/knowledge.txt").read_text(encoding="utf-8").splitlines()\nv = TfidfVectorizer(analyzer="char", ngram_range=(1,2))\nmatrix = v.fit_transform(docs)\nscores = cosine_similarity(v.transform(["订单完整性由谁检查"]), matrix)[0]\n# TODO: 返回排名和来源，构建评估集；生成环节可接入模型\n';
    files["requirements.txt"]="scikit-learn\n";
  }
  if(s.number===7) files["src/stream.py"]='import csv\nfrom collections import defaultdict\n\ntotals = defaultdict(float)\nwith open("data/orders.csv", encoding="utf-8") as f:\n    for row in csv.DictReader(f):\n        # TODO: 按日期模拟窗口，过滤取消订单并检测异常\n        pass\n';
  return files;
}
export const tasks=[
  ["定义日志格式与异常类型","编写日志解析器和计数器","测试空行、坏格式及异常处理","用 Git 分支提交并写运行说明"],
  ["检查订单字段、重复值和状态","计算已支付金额与商品销量","用 SQL 核对地区与月份汇总","绘制每日趋势，写运营建议与 README"],
  ["定义预测时点与流失标签","构建历史特征并划分训练测试集","训练基线与分类模型，计算指标","分析误判、泄漏风险并写报告"],
  ["设计 HDFS 输入输出目录与副本策略","实现日志映射和按日期归并","验证空输入和异常行","记录集群运行步骤及结果"],
  ["读取订单并检查分区与字段","构建用户商品交互特征","检查执行计划并比较分区","输出 Parquet 和运行说明"],
  ["定义事实表粒度和维度","实现分层 ETL 与增量汇总","检查主键、空值和金额一致性","整理数据血缘和 README"],
  ["定义订单事件与窗口口径","实现窗口聚合和异常规则","测试乱序及迟到事件","记录 Kafka/Flink 部署与监控方案"],
  ["清理文档并设计分块规则","构建检索索引并保存来源","建立查询集并测量召回","分析失败案例并改进分块"],
  ["构建带来源的文档检索","设计问答接口及无答案处理","编写评估集，检查引用与忠实度","整理 Docker 部署与运行说明"],
  ["定义助手工具与权限边界","实现只读查询和质量检查","测试错误输入与工具失败","整理评估报告、监控和作品集"]
];
export const briefs=[
  ["运维团队收到一批服务日志，需要定位错误集中在哪些服务。","输入日志、错误统计表、测试和 README。","坏行可追踪；统计总数与有效行一致。"],
  ["你负责一家网店的销售分析，运营希望了解商品和地区表现。","清洗数据、SQL 查询、趋势图、分析报告和 README。","金额按单价乘数量计算；取消订单不计入；核对商品销量、地区和月份汇总。"],
  ["运营希望提前识别可能流失的用户，设计一个可解释的预测流程。","特征表、训练脚本、评估报告和测试。","划分训练测试集；对比基线；报告精确率、召回率及数据泄漏风险。"],
  ["日志量增长，需要设计可扩展的按日错误统计流程。","映射与归并脚本、HDFS 目录设计和运行说明。","样例结果与本地统计一致；说明副本和失败重试。"],
  ["推荐团队需要从订单事件构建用户商品特征。","PySpark 作业、Parquet 输出、执行计划和说明。","核对聚合粒度；比较分区设置；记录执行计划。"],
  ["分析团队需要统一订单指标和可追溯的数据仓库。","分层表结构、ETL SQL、质量检查和血缘说明。","明确事实粒度；检查主键唯一性和汇总金额。"],
  ["风控团队需要从持续到达的订单事件中发现异常。","事件样例、窗口聚合、告警输出和测试。","覆盖乱序、重复与迟到事件；说明窗口和告警阈值。"],
  ["企业知识库需要可追溯的文档分块与检索数据。","分块数据、索引、查询评估集和召回报告。","保留来源编号；测量查询召回；分析失败样例。"],
  ["员工需要查询内部知识，回答应有依据并处理无答案情况。","检索问答 API、引用、评估集和部署说明。","回答附来源；无依据时明确拒答；记录检索与回答质量。"],
  ["分析助手需要安全地查询数据并生成可复现报告。","只读工具、输入校验、评估报告、监控设计和 README。","限制工具权限；测试失败场景；记录调用和评估结果。"]
];
export const questions=[
  ["如何解析日志中的时间、级别和服务名？","哪个服务的 ERROR 次数最多？","遇到格式错误或空行如何处理？","如何用测试和 README 证明脚本可复现？"],
  ["筛选已支付订单后，总销售额是多少？","按购买数量统计，哪个商品最畅销？","哪个地区和哪个月份的销售额最高？","每天的销售趋势如何变化？","哪些商品销量较低，你如何解释？","如何用 SQL 核对汇总结果？","根据分析，你会建议运营优先推广哪些商品？"],
  ["如何定义预测时点与流失标签？","哪些历史特征可能造成数据泄漏？","基线模型与分类模型的精确率和召回率各是多少？","哪些误判值得进一步分析？"],
  ["怎样设计 HDFS 输入输出目录和副本策略？","Mapper 应输出哪些键值对？","如何按日期归并并处理坏行？","本地统计与集群输出是否一致？"],
  ["用户商品交互特征的粒度是什么？","如何用 Spark 聚合用户行为？","执行计划中哪些步骤发生数据交换？","调整分区后结果和耗时如何变化？"],
  ["订单事实表的粒度与维度键是什么？","如何设计分层 ETL 和每日增量？","重复键和空值如何检测？","汇总金额如何与源数据对账？"],
  ["怎样定义事件时间和窗口？","什么条件触发异常订单告警？","迟到或重复事件如何处理？","如何验证窗口结果并监控延迟？"],
  ["文档应如何分块并保留来源？","如何构建检索索引？","在评估查询集上的召回率是多少？","哪些查询失败，怎样改进？"],
  ["如何为问题检索相关文档？","如何让回答引用来源并处理无答案？","如何分别评估检索和回答质量？","怎样部署并复现接口测试？"],
  ["助手可以调用哪些只读工具？","如何校验参数并处理失败？","评估集如何覆盖正确与错误场景？","如何记录运行指标与成本？"]
];
function crc32(bytes) {
  let c=0xffffffff;
  for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}
  return (c^0xffffffff)>>>0;
}
export function zipFiles(files) {
  const enc=new TextEncoder(), locals=[], central=[];let offset=0,size=0;
  for(const [name,content] of Object.entries(files)) {
    const n=enc.encode(name), b=enc.encode(content), crc=crc32(b);
    const l=new Uint8Array(30+n.length),v=new DataView(l.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);
    v.setUint32(14,crc,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);l.set(n,30);
    const c=new Uint8Array(46+n.length),w=new DataView(c.buffer);
    w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);
    w.setUint32(16,crc,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);c.set(n,46);
    locals.push(l,b);central.push(c);offset+=l.length+b.length;size+=c.length;
  }
  const end=new Uint8Array(22),e=new DataView(end.buffer);
  e.setUint32(0,0x06054b50,true);e.setUint16(8,central.length,true);e.setUint16(10,central.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);
  return new Blob([...locals,...central,end],{type:"application/zip"});
}
