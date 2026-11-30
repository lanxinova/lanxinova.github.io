/*
 * 个人展示站数据配置：展示真实的电厂数智化作品矩阵与技术文章（全部采用模拟业务数据）。
 */
window.SITE_DATA = {
  site: {
    brand: 'SMART POWER',
    personName: '电厂数智化探索',
    avatarText: 'SP',
    role: '电厂一线运行经历 · 信息化 · 后端与数据工程',
    heroDescription: '计算机专业背景，兼具电厂一线运行经历。围绕燃料、煤场、设备、安全、化学与能效构建 12 模块工业软件原型，专注跨服务一致性、并发账实守恒与数据血缘追溯。',
    about: '计算机类专业本科毕业，具有电厂一线运行相关经历，熟悉燃料、点检、两票隐患、水汽监督与机组能效等生产流程中的真实痛点。通过构建可独立验证的软件原型，实践事务性 Outbox、PostgreSQL 并发锁保护、工业单位/基准强契约及可解释模型降级，目标方向为电力信息化、数智化及网络安全相关岗位。',
    skills: ['Python / FastAPI', 'PostgreSQL 并发一致性', '跨服务可靠消息', '电厂燃料与能效业务', '数据血缘与安全审计', 'React / TypeScript'],
    github: 'https://github.com/lanxinova'
  },
  posts: [
    {
      slug: 'smart-power-plant',
      category: '架构复盘',
      date: '2026-12-01',
      readMinutes: 6,
      title: '数智化电厂 12 模块复盘：从台账数字化到跨系统契约闭环',
      excerpt: '为什么工业软件最怕“弱网重传建重单、旧盘点覆盖出入库、原煤吨价掩盖标煤成本”？复盘四条已验证的工程链路与边界。',
      visual: 'blue',
      visualWord: 'SMART / PLANT',
      featured: true,
      content: [
        {type: 'p', text: '发电厂的日常运转横跨买煤、运煤、化验、堆存配煤、设备巡检、安全整改、化学水汽监督与能效寻优。把表单搬到网页上只是第一步，真正的难点在于：弱网、并发、多系统异步协作和规程版本演进下，怎么保证数据算得准、对得上、追得回。'},
        {type: 'h2', text: '一、跨系统联动：用 Outbox 与原子收据替代“裸调重试”'},
        {type: 'p', text: '设备点检发现重大缺陷需要转入安全隐患闭环。项目在发送端采用同事务不可变 Outbox，在接收端采用唯一来源单号收据 + 指纹比对 + 三入口统一事务日序号：重传返回原结果，篡改内容返回 HTTP 409，并通过双独立进程丢弃首次 ACK 故障注入验证。'},
        {type: 'h2', text: '二、煤场账实守恒与同口径标煤比价'},
        {type: 'p', text: '煤场出入库与盘点统一限制千分吨整数精度，盘点单提交后若发生并发出入库即判定旧快照失效（409）。在配煤比选中，系统打通燃料采购订单单价与入厂化验（干基硫按同记录全水分折算收到基硫），同快照对比原煤吨价与 7000 kcal/kg 标准煤单价，直观揭示“低价低卡煤表面省钱、折算标煤反贵”的经营陷阱。'},
        {type: 'h2', text: '三、版本冻结与克制的智能辅助'},
        {type: 'list', items: [
          '化学监督按采样 UTC 日期匹配并冻结标准版本，流转强制校验角色与 revision 乐观锁，防止新规推翻历史合格台账。',
          '设备点检在生成任务时冻结规程版本、页码与条款快照，模板改版不影响历史复核。',
          '燃煤能效保存操作者时区声明血缘，按时间顺序 80/20 留出评估模型，不达基线自动降级，拒绝用大模型裸算物理公式。'
        ]},
        {type: 'callout', text: '工程诚实声明：全套系统为个人软件原型，使用模拟场景与虚构数据验证软件架构与故障契约，未接入真实 DCS/SIS 生产控制网，也不将模拟算例宣称为现场实测节煤收益。可前往《数智化电厂技术作品页》直接在线体验交互式故障演练台。'}
      ]
    },
    {
      slug: 'coal-blending-standard-price',
      category: '业务与算法',
      date: '2026-12-01',
      readMinutes: 4,
      title: '电厂配煤算账：为什么不能只看“每吨煤多少钱”？',
      excerpt: '从收到基/干基换算到 7000 kcal/kg 标准煤单价与 Decimal 交叉乘积比选，拆解煤场配煤模块背后的数据契约。',
      visual: 'mint',
      visualWord: 'COAL / COST',
      featured: true,
      content: [
        {type: 'p', text: '在燃煤电厂燃料管理中，520 元/吨的 4000 大卡煤和 660 元/吨的 5500 大卡煤，哪一个更划算？如果只看原煤吨价，前者每吨便宜 140 元；但折算成 7000 kcal/kg 的标准煤后，前者高达 910 元/tce，后者仅为 840 元/tce。'},
        {type: 'h2', text: '三个必须在代码里卡死的口径问题'},
        {type: 'list', items: [
          '分析基准统一：化验室硫分常为干基（St,d），入炉约束需按同次化验全水分折算收到基 St,ar = St,d × (1 - Mt/100)，基准不符直接 409 拒绝。',
          '结算口径统一：比价前必须明确处于同一含税/不含税、到厂/发运港口径，核验采购订单时自动拦截已取消订单或伪造单号。',
          '十进制精确比选：单价精确到分、煤量精确到千分吨，两方案标煤单价高低通过 cost_a × heat_b 与 cost_b × heat_a 精确交叉乘积判定，杜绝浮点中间舍入误差。'
        ]},
        {type: 'callout', text: '对应源码已集成至 lanxinova/coal-yard-management（PR #6、#7、#8），支持前端比价试算页与 PostgreSQL 隔离回归。'}
      ]
    }
  ],
  projects: [
    {
      number: '01',
      icon: '⚡',
      title: '数智化电厂 · 12 模块总览与演练台',
      subtitle: '旗舰作品集 · 交互式故障推演 · 统一进度台账',
      description: '串联燃料、煤场、点检、安全、化学、制水、环保、燃煤能效与燃机的完整工程原型，内置浏览器端一致性与标煤比价交互演练台。',
      tags: ['系统架构', '跨库契约', '交互演练台'],
      visual: 'cyan',
      status: '核心作品 · 持续迭代',
      url: 'https://github.com/lanxinova/smart-power-plant',
      domesticUrl: 'https://gitee.com/lanxinova/smart-power-plant',
      detailUrl: './power-plant.html'
    },
    {
      number: '02',
      icon: '🔥',
      title: '煤场管理与同口径配煤比价',
      subtitle: 'coal-yard-management · FastAPI + PostgreSQL + React',
      description: '严格 FIFO 出场防老煤自燃、千分吨精度盘点并发失效保护（409），打通入厂化验与采购订单单价实现 7000 大卡标煤单价算账。',
      tags: ['并发盘点 409', '标煤单价', 'PostgreSQL CI'],
      visual: 'amber',
      status: '64 项回归通过',
      url: 'https://github.com/lanxinova/coal-yard-management',
      detailUrl: './power-plant.html#sandbox'
    },
    {
      number: '03',
      icon: '🛡️',
      title: '设备点检与安全隐患可靠闭环',
      subtitle: 'equipment-inspection × plant-safety',
      description: '支持规程条款版本快照冻结、离线点检重传幂等，并通过事务性 Outbox 与接收端原子收据实现丢回执重启自愈。',
      tags: ['Transactional Outbox', '幂等收据', '双进程契约'],
      visual: 'purple',
      status: '双库契约通过',
      url: 'https://github.com/lanxinova/equipment-inspection',
      detailUrl: './power-plant.html#cases'
    },
    {
      number: '04',
      icon: '🧪',
      title: '化学监督工作台与燃煤能效评估',
      subtitle: 'chemistry-supervision × coal-unit-efficiency',
      description: '按采样 UTC 日期冻结水汽标准版本、revision 乐观锁同事务审计；能效模块保存煤质时区血缘并实施 80/20 时间留出评估与自动降级。',
      tags: ['版本冻结', '数据血缘', '可解释降级'],
      visual: 'cyan',
      status: '多模块联验通过',
      url: 'https://github.com/lanxinova/coal-unit-efficiency',
      detailUrl: './power-plant.html#cases'
    }
  ]
};
