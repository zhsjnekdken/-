export const schema = "CREATE TABLE customers(id INTEGER PRIMARY KEY, city TEXT);"+
  "CREATE TABLE orders(id INTEGER PRIMARY KEY, customer_id INTEGER, ordered_at TEXT, amount REAL, status TEXT);"+
  "CREATE TABLE events(user_id INTEGER, event TEXT, day TEXT);"+
  "INSERT INTO customers VALUES (1,'北京'),(2,'上海'),(3,'北京'),(4,'成都'),(5,'上海');"+
  "INSERT INTO orders VALUES (1,1,'2025-01-01',120,'paid'),(2,2,'2025-01-01',80,'paid'),(3,1,'2025-01-02',60,'paid'),(4,3,'2025-01-02',200,'paid'),(5,2,'2025-01-03',50,'cancelled'),(6,4,'2025-01-03',90,'paid'),(7,3,'2025-01-03',40,'paid'),(8,1,'2025-01-03',70,'paid');"+
  "INSERT INTO events VALUES (1,'view','2025-01-01'),(1,'buy','2025-01-01'),(2,'view','2025-01-01'),(1,'view','2025-01-02'),(3,'view','2025-01-02'),(3,'buy','2025-01-02'),(2,'view','2025-01-03');";
const sql=(id,title,level,goal,steps,solution,hint)=>({id,title,level,track:"SQL",minutes:35,goal,steps,solution,hint});
const py=(id,title,level,goal,steps,starter,tests,solution)=>({id,title,level,track:"Python",minutes:50,goal,steps,starter,tests,solution});
const manual=(id,title,track,level,goal,steps,starter,solution)=>({id,title,level,track,minutes:60,goal,steps,starter,solution});
export const projects = [
  sql("s1","订单筛选与排序","入门","输出已支付订单的编号和金额，按金额降序排列。",
    ["查看 orders 表字段","编写筛选和排序查询","核对取消订单是否被排除"],
    "SELECT id, amount FROM orders WHERE status='paid' ORDER BY amount DESC",
    "使用 WHERE 筛选状态，ORDER BY 指定排序方向。"),
  sql("s2","每日营收报表","入门","按日期统计已支付订单的总金额和订单数，按日期升序。",
    ["确定营收口径只包含 paid","按日期聚合金额和数量","核对每天的订单数"],
    "SELECT ordered_at,SUM(amount),COUNT(*) FROM orders WHERE status='paid' GROUP BY ordered_at ORDER BY ordered_at","先过滤，再 GROUP BY。"),
  sql("s3","城市销售分析","进阶","统计各城市已支付订单总金额，按金额降序，金额相同按城市升序。",
    ["通过 customer_id 关联客户","按城市聚合金额","检查连接是否重复计数"],
    "SELECT c.city,SUM(o.amount) FROM customers c JOIN orders o ON c.id=o.customer_id WHERE o.status='paid' GROUP BY c.city ORDER BY SUM(o.amount) DESC,c.city","使用 JOIN、SUM 和 GROUP BY。"),
  sql("s4","客户复购识别","进阶","找出已支付订单数至少为 2 的客户，输出客户编号和订单数，按编号升序。",
    ["确定复购口径","使用 HAVING 筛选聚合结果","核对客户编号和订单数"],
    "SELECT customer_id,COUNT(*) FROM orders WHERE status='paid' GROUP BY customer_id HAVING COUNT(*)>=2 ORDER BY customer_id","HAVING 在分组后过滤。"),
  sql("s5","未购买客户排查","进阶","找出没有任何已支付订单的客户编号，按编号升序。",
    ["保留所有客户","识别没有匹配支付订单的客户","检查取消订单的处理"],
    "SELECT c.id FROM customers c LEFT JOIN orders o ON c.id=o.customer_id AND o.status='paid' WHERE o.id IS NULL ORDER BY c.id","在 LEFT JOIN 的 ON 条件中限制支付状态。"),
  sql("s6","客户消费排名","进阶","按客户汇总已支付金额，用 DENSE_RANK 得到排名，输出客户编号、金额、排名，按排名和编号升序。",
    ["先汇总客户金额","使用窗口函数计算排名","核对同额排名规则"],
    "WITH t AS (SELECT customer_id,SUM(amount) total FROM orders WHERE status='paid' GROUP BY customer_id) SELECT customer_id,total,DENSE_RANK() OVER(ORDER BY total DESC) FROM t ORDER BY 3,1","用 CTE 汇总，再调用 DENSE_RANK。"),
  sql("s7","每日活跃用户","入门","统计每天产生 view 事件的去重用户数，输出日期和人数，按日期升序。",
    ["识别活跃事件口径","对用户去重","核对每日人数"],
    "SELECT day,COUNT(DISTINCT user_id) FROM events WHERE event='view' GROUP BY day ORDER BY day","COUNT(DISTINCT user_id) 可以去重。"),
  sql("s8","累计营收趋势","进阶","按日期输出每日已支付金额和截至当天累计金额，按日期升序。",
    ["建立每日营收 CTE","使用窗口求累计值","检查第一天和最后一天"],
    "WITH d AS (SELECT ordered_at day,SUM(amount) total FROM orders WHERE status='paid' GROUP BY ordered_at) SELECT day,total,SUM(total) OVER(ORDER BY day) FROM d ORDER BY day","在每日汇总结果上计算 SUM 窗口。"),
  py("p1","CSV 数据清洗","入门","实现 clean_rows(rows)，去掉姓名两端空格，跳过年龄非整数或不在 0–120 的行，返回姓名和整数年龄的字典列表。",
    ["构造包含脏数据的样例","实现清洗函数","运行 unittest 并保存输出"],
    "def clean_rows(rows):\n    # TODO\n    raise NotImplementedError\n",
    "self.assertEqual(clean_rows([{'name':' 李 ','age':'20'},{'name':'王','age':'x'}]), [{'name':'李','age':20}])\n        self.assertEqual(clean_rows([{'name':'赵','age':'121'}]), [])",
    "def clean_rows(rows):\n    out = []\n    for row in rows:\n        try:\n            age = int(row['age'])\n            if 0 <= age <= 120:\n                out.append({'name': row['name'].strip(), 'age': age})\n        except (ValueError, KeyError, TypeError):\n            continue\n    return out\n"),
  py("p2","日志频次统计","入门","实现 count_paths(lines)，统计每行第一个空格前的路径，返回路径到次数的字典，忽略空行。",
    ["准备日志样例","实现路径计数","运行测试检查空行"],
    "def count_paths(lines):\n    # TODO\n    raise NotImplementedError\n",
    "self.assertEqual(count_paths(['/a 200','/a 404','/b 200','']), {'/a':2,'/b':1})\n        self.assertEqual(count_paths([]), {})",
    "def count_paths(lines):\n    counts = {}\n    for line in lines:\n        if line.strip():\n            path = line.split()[0]\n            counts[path] = counts.get(path, 0) + 1\n    return counts\n"),
  py("p3","增量数据去重","进阶","实现 dedupe(records)，按 id 去重，保留每个 id 最后出现的记录，按 id 升序返回列表。",
    ["定义去重规则","实现去重函数","测试重复记录与空输入"],
    "def dedupe(records):\n    # TODO\n    raise NotImplementedError\n",
    "self.assertEqual(dedupe([{'id':2,'v':'a'},{'id':1,'v':'b'},{'id':2,'v':'c'}]), [{'id':1,'v':'b'},{'id':2,'v':'c'}])\n        self.assertEqual(dedupe([]), [])",
    "def dedupe(records):\n    latest = {r['id']: r for r in records}\n    return [latest[k] for k in sorted(latest)]\n"),
  py("p4","滑动窗口监控","进阶","实现 rolling_mean(values, k)，返回每个完整窗口的平均值，k 小于 1 时抛 ValueError。",
    ["明确窗口边界","实现滚动平均","测试窗口大于数据长度的情况"],
    "def rolling_mean(values, k):\n    # TODO\n    raise NotImplementedError\n",
    "self.assertEqual(rolling_mean([1,2,3,4], 2), [1.5,2.5,3.5])\n        self.assertEqual(rolling_mean([1], 2), [])\n        with self.assertRaises(ValueError): rolling_mean([], 0)",
    "def rolling_mean(values, k):\n    if k < 1: raise ValueError('k must be positive')\n    return [sum(values[i:i+k])/k for i in range(len(values)-k+1)]\n")
];
export function pythonFile(p,solution=false) {
  return "import unittest\n\n"+(solution?p.solution:p.starter)+"\n\nclass ProjectTests(unittest.TestCase):\n    def test_requirements(self):\n        "+p.tests+"\n\nif __name__ == '__main__':\n    unittest.main()\n";
}
projects.push(
  {id:"c1",title:"Linux 日志排查",track:"计算机基础",level:"入门",minutes:45,
   goal:"用命令行创建日志样例并统计错误行。",
   steps:["创建包含两行 ERROR 的日志","用 grep 和 wc 统计错误数","将命令与结果写入 README"],
   starter:"mkdir -p lab-logs\ncd lab-logs\nprintf 'INFO start\\nERROR timeout\\nERROR retry\\n' > app.log\ngrep ERROR app.log | wc -l",
   solution:"结果应为 2。管道将筛选结果传给计数命令。"},
  {id:"c2",title:"Git 分支与合并",track:"计算机基础",level:"入门",minutes:45,
   goal:"创建本地仓库，在分支修改 README 后合并。",
   steps:["创建仓库并提交 README","创建 feature 分支并修改文件","合并后检查 git log"],
   starter:"mkdir git-lab && cd git-lab\ngit init -b main\necho '# Data Lab' > README.md\ngit add README.md\ngit commit -m 'Initial README'\ngit switch -c feature\n# 修改 README 后提交，切回 main 合并",
   solution:"验收时应看到初始提交和分支合并后的修改。"},
  {id:"c3",title:"HTTP 接口排查",track:"计算机基础",level:"进阶",minutes:45,
   goal:"分析公开测试接口的状态码、响应头和 JSON。",
   steps:["请求正常资源并记录状态码","请求不存在的资源","说明超时和 404 的排查方法"],
   starter:"curl -i --max-time 10 https://jsonplaceholder.typicode.com/posts/1\ncurl -i --max-time 10 https://jsonplaceholder.typicode.com/posts/999999",
   solution:"检查正常响应和 404 的区别。接口可用性取决于网络。"},
  {id:"c4",title:"数据流水线作品集",track:"数据工程",level:"进阶",minutes:90,
   goal:"将 CSV 清洗、聚合和测试组织成可复现的小项目。",
   steps:["创建 data、src、tests 目录","用 Python 清洗 CSV 并写入 SQLite","运行测试并编写项目 README"],
   starter:"mkdir -p pipeline/data pipeline/src pipeline/tests\ncd pipeline\npython -m venv .venv\n# 在 src 中实现清洗与 SQLite 写入\n# 在 tests 中验证行数与金额汇总",
   solution:"README 应包含输入样例、运行命令、数据口径和测试结果。"},
  {id:"c5",title:"PySpark 聚合实验",track:"数据工程",level:"进阶",minutes:90,
   goal:"用本地 PySpark 读取订单 CSV，按城市汇总金额。",
   steps:["安装兼容的 Java 和 PySpark 并检查版本","读取订单 CSV 并按城市聚合","保存结果与环境版本说明"],
   starter:"python -m venv .venv\n# 激活虚拟环境后安装 PySpark，并配置兼容的 Java\npython -m pip install pyspark\npython -c \"import pyspark; print(pyspark.__version__)\"",
   solution:"验收应包含输入数据、聚合结果和可复现的环境版本。"}
);
