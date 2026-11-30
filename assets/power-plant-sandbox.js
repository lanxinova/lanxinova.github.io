/*
 * 数智化电厂 · 交互式工程故障与口径演练台
 * 纯本地确定性逻辑推演，无外部依赖，直接对应各仓库已合并源码规则与契约用例。
 */
(function () {
  'use strict';

  const tabs = document.querySelectorAll('[data-sandbox-tab]');
  const panels = document.querySelectorAll('[data-sandbox-panel]');
  if (!tabs.length) return;

  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-sandbox-tab');
      tabs.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      panels.forEach((p) => {
        const show = p.getAttribute('data-sandbox-panel') === target;
        p.hidden = !show;
      });
    });
  });

  // ========== 演练 01：Transactional Outbox + 严格身份 ACK + 原子收据 ==========
  const outboxState = {
    outboxStatus: 'EMPTY',
    payloadSummary: '尚未生成重大缺陷联动消息',
    ackCount: 0,
    receiptKey: '—',
    hazardNo: '—',
    hazardCount: 0,
    lastHttp: '等待操作',
    log: ['[就绪] 选择上方按钮，观察弱网丢回执或篡改载荷时的跨库状态变化。']
  };

  function renderOutbox() {
    const el = document.getElementById('sb-outbox-view');
    if (!el) return;
    const danger = outboxState.hazardCount > 1 || outboxState.lastHttp.includes('409');
    el.innerHTML = `
      <div class="sb-arch-row">
        <div class="sb-node">
          <span class="sb-node-label">equipment-inspection · 发送端事务</span>
          <strong>Outbox 状态：<code>${outboxState.outboxStatus}</code></strong>
          <small>${outboxState.payloadSummary}</small>
        </div>
        <div class="sb-arrow-col">
          <span class="sb-badge ${danger ? 'is-warn' : 'is-ok'}">${outboxState.lastHttp}</span>
          <span class="sb-wire">─── HTTP 投递 / 回执核验 ───▶</span>
          <small>已投递尝试：${outboxState.ackCount} 次</small>
        </div>
        <div class="sb-node">
          <span class="sb-node-label">plant-safety · 接收端原子事务</span>
          <strong>隐患单数：<code>${outboxState.hazardCount}</code>（单号：${outboxState.hazardNo}）</strong>
          <small>收据指纹：${outboxState.receiptKey}</small>
        </div>
      </div>
      <div class="sb-log">${outboxState.log.map((line) => `<div>${line}</div>`).join('')}</div>
    `;
  }

  document.querySelectorAll('[data-outbox-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-outbox-act');
      if (act === 'reset') {
        outboxState.outboxStatus = 'EMPTY';
        outboxState.payloadSummary = '尚未生成重大缺陷联动消息';
        outboxState.ackCount = 0;
        outboxState.receiptKey = '—';
        outboxState.hazardNo = '—';
        outboxState.hazardCount = 0;
        outboxState.lastHttp = '等待操作';
        outboxState.log = ['[已重置] 发送端 Outbox 与接收端收据账本均已清空。'];
      } else if (act === 'drop-ack') {
        outboxState.ackCount += 1;
        outboxState.outboxStatus = 'PENDING_RETRY (快照已冻结)';
        outboxState.payloadSummary = 'source_id=DEF-2026-088 · #1给水泵轴承温度高 (sha256: 9c41…e2)';
        outboxState.receiptKey = 'DEF-2026-088 (sha256: 9c41…e2)';
        outboxState.hazardNo = 'HZ-20261130-001';
        outboxState.hazardCount = 1;
        outboxState.lastHttp = '网络超时 · 首次 ACK 丢失';
        outboxState.log.unshift(
          '[1] 设备端同事务写入缺陷 + safety_outbox 不可变快照；安全端原子写入隐患 HZ-20261130-001 与收据，但回执在网络层丢失，发送端保持 PENDING_RETRY。'
        );
      } else if (act === 'retry-ok') {
        outboxState.ackCount += 1;
        outboxState.outboxStatus = 'DELIVERED (严格身份 ACK 通过)';
        outboxState.payloadSummary = 'source_id=DEF-2026-088 · 重放原不可变消息 (sha256: 9c41…e2)';
        outboxState.receiptKey = 'DEF-2026-088 (sha256: 9c41…e2 · 命中已有收据)';
        outboxState.hazardNo = 'HZ-20261130-001';
        outboxState.hazardCount = 1;
        outboxState.lastHttp = 'HTTP 200 · 幂等回执匹配';
        outboxState.log.unshift(
          '[2] 发送端重放原消息快照 → 安全端命中唯一收据且指纹一致，直接返回原隐患 HZ-20261130-001（隐患总数仍为 1，零重复入账！）。'
        );
      } else if (act === 'conflict-409') {
        outboxState.ackCount += 1;
        outboxState.receiptKey = 'DEF-2026-088 (原指纹 9c41…e2 != 新指纹 f08a…19)';
        outboxState.hazardNo = 'HZ-20261130-001 (原记录保护未覆盖)';
        if (outboxState.hazardCount === 0) outboxState.hazardCount = 1;
        outboxState.outboxStatus = 'CONFLICT_BLOCKED (需人工复核)';
        outboxState.lastHttp = 'HTTP 409 Conflict · 内容冲突';
        outboxState.log.unshift(
          '[3] 拦截异常：相同来源单号 DEF-2026-088 携带不同等级/描述再次投递，安全端收据比对指纹不一致，返回 409 拒绝静默覆盖！'
        );
      } else if (act === 'naive-dup') {
        outboxState.ackCount += 2;
        outboxState.outboxStatus = '无 Outbox（直接裸调接口重试）';
        outboxState.payloadSummary = '客户端超时后再次 POST 新请求';
        outboxState.receiptKey = '无收据表保护';
        outboxState.hazardNo = 'HZ-001, HZ-002 (重复挂账！)';
        outboxState.hazardCount = 2;
        outboxState.lastHttp = '脏数据风险 · 重复生成 2 张隐患单';
        outboxState.log.unshift(
          '[对比反例] 若不设 Outbox 与接收端原子收据，首次超时后客户端重试会直接插入第 2 张重复隐患单，导致现场重复派工与统计失真。'
        );
      }
      outboxState.log = outboxState.log.slice(0, 4);
      renderOutbox();
    });
  });
  renderOutbox();

  // ========== 演练 02：煤场盘点并发出入库快照保护 ==========
  const yardState = {
    bookTonnes: 100.0,
    movementVersion: 10,
    sheetSnapshotBook: null,
    sheetSnapshotVer: null,
    statusText: '堆区 DQ-001 当前账面 100.000 t（流水版本 v10）',
    badgeClass: 'is-ok',
    log: ['[就绪] 按顺序点击 ① → ② → ③ → ④，复现“盘点期间拉煤出场”并发冲突与重盘保护。']
  };

  function renderYard() {
    const el = document.getElementById('sb-yard-view');
    if (!el) return;
    el.innerHTML = `
      <div class="sb-metrics-grid">
        <div class="sb-metric-box">
          <span>堆区实时账面库存</span>
          <strong>${yardState.bookTonnes.toFixed(3)} <small>t</small></strong>
          <small>当前库存流水版本：v${yardState.movementVersion}</small>
        </div>
        <div class="sb-metric-box">
          <span>待审盘点单绑定快照</span>
          <strong>${yardState.sheetSnapshotBook !== null ? yardState.sheetSnapshotBook.toFixed(3) + ' <small>t</small>' : '未创建'}</strong>
          <small>${yardState.sheetSnapshotVer !== null ? '绑定基准版本：v' + yardState.sheetSnapshotVer : '等待发起盘点'}</small>
        </div>
        <div class="sb-metric-box">
          <span>并发校验裁定</span>
          <strong class="sb-inline-status ${yardState.badgeClass}">${yardState.statusText}</strong>
          <small>最小计量单位：0.001 t（千分吨整数守恒）</small>
        </div>
      </div>
      <div class="sb-log">${yardState.log.map((line) => `<div>${line}</div>`).join('')}</div>
    `;
  }

  document.querySelectorAll('[data-yard-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const act = btn.getAttribute('data-yard-act');
      if (act === 'reset') {
        yardState.bookTonnes = 100.0;
        yardState.movementVersion = 10;
        yardState.sheetSnapshotBook = null;
        yardState.sheetSnapshotVer = null;
        yardState.statusText = '已重置：账面 100.000 t（v10）';
        yardState.badgeClass = 'is-ok';
        yardState.log = ['[已重置] 堆区 DQ-001 恢复初始两批次合计 100.000 t。'];
      } else if (act === 'open-sheet') {
        yardState.sheetSnapshotBook = yardState.bookTonnes;
        yardState.sheetSnapshotVer = yardState.movementVersion;
        yardState.statusText = `盘点单已建（锁定基准 ${yardState.bookTonnes.toFixed(3)} t / v${yardState.movementVersion}）`;
        yardState.badgeClass = 'is-ok';
        yardState.log.unshift(
          `[1] 操作员提交盘点申请，记录当时账面快照 ${yardState.bookTonnes.toFixed(3)} t 与流水版本 v${yardState.movementVersion}。`
        );
      } else if (act === 'concurrent-out') {
        yardState.bookTonnes = Math.max(0, +(yardState.bookTonnes - 12.5).toFixed(3));
        yardState.movementVersion += 1;
        yardState.statusText = `发生并发 FIFO 出场 -12.500 t → 实时账面 ${yardState.bookTonnes.toFixed(3)} t（v${yardState.movementVersion}）`;
        yardState.badgeClass = 'is-warn';
        yardState.log.unshift(
          `[2] 主管审批盘点前，现场拉走 12.500 t 燃煤入炉，库存流水推进到 v${yardState.movementVersion}（即便先入后出回到原吨数，流水版本同样递增！）。`
        );
      } else if (act === 'approve-stale') {
        if (yardState.sheetSnapshotVer === null) {
          yardState.statusText = '请先点击 ① 创建盘点单';
          yardState.badgeClass = 'is-warn';
        } else if (yardState.sheetSnapshotVer !== yardState.movementVersion) {
          yardState.statusText = 'HTTP 409 拦截：盘点基准已过期，禁止覆盖期间出入库！';
          yardState.badgeClass = 'is-warn';
          yardState.log.unshift(
            `[3] 审批拦截（409）：盘点单基准 v${yardState.sheetSnapshotVer} != 当前流水 v${yardState.movementVersion}。若放行旧实测 99.000 t，将凭空吞掉刚刚出场的 12.500 t 煤！`
          );
        } else {
          yardState.bookTonnes = 99.0;
          yardState.movementVersion += 1;
          yardState.statusText = '无并发变动，盘点调差通过（99.000 t）';
          yardState.badgeClass = 'is-ok';
          yardState.log.unshift('[3] 期间无库存流水变动，按批次千分吨整数比例完成调差。');
        }
      } else if (act === 'recount-ok') {
        yardState.sheetSnapshotBook = yardState.bookTonnes;
        yardState.sheetSnapshotVer = yardState.movementVersion;
        const recounted = +(yardState.bookTonnes - 1.0).toFixed(3);
        yardState.bookTonnes = recounted;
        yardState.movementVersion += 1;
        yardState.sheetSnapshotVer = yardState.movementVersion;
        yardState.statusText = `HTTP 200 重盘通过：基于最新快照调差至 ${recounted.toFixed(3)} t`;
        yardState.badgeClass = 'is-ok';
        yardState.log.unshift(
          `[4] 重新盘点并按最新快照提交实测 ${recounted.toFixed(3)} t，千分吨整数分摊差额 -1.000 t，FIFO 顺序与并发出场记录完整保留。`
        );
      }
      yardState.log = yardState.log.slice(0, 4);
      renderYard();
    });
  });
  renderYard();

  // ========== 演练 03：配煤“原煤吨价假象” vs 7000 kcal/kg 标煤单价算账 ==========
  const ratioSlider = document.getElementById('sb-blend-ratio');
  const lowPriceInput = document.getElementById('sb-low-price');
  const blendView = document.getElementById('sb-blend-view');

  function renderBlend() {
    if (!ratioSlider || !lowPriceInput || !blendView) return;
    const lowPct = Number(ratioSlider.value);
    const lowPrice = Number(lowPriceInput.value);
    const totalTonnes = 100;
    const highTonnes = 100 - lowPct;
    const lowTonnes = lowPct;

    // 批次1（高卡煤）：Qnet,ar = 5500 kcal/kg, St,d = 1.0%, Mt = 10% => St,ar = 0.90%, 单价 660 元/t
    // 批次2（低卡煤）：Qnet,ar = 4000 kcal/kg, St,d = 1.6%, Mt = 15% => St,ar = 1.36%, 单价 lowPrice 元/t
    const highPrice = 660;
    const planACost = totalTonnes * highPrice;
    const planAHeat = totalTonnes * 5500;
    const planAStdPrice = (planACost * 7000) / planAHeat; // 840.00

    const planBCost = highTonnes * highPrice + lowTonnes * lowPrice;
    const planBHeat = highTonnes * 5500 + lowTonnes * 4000;
    const planBKcal = planBHeat / totalTonnes;
    const planBSulfurAr = (highTonnes * 0.9 + lowTonnes * 1.36) / totalTonnes;
    const planBRawPrice = planBCost / totalTonnes;
    const planBStdPrice = (planBCost * 7000) / planBHeat;
    const planBGj = (planBHeat * 4.1868) / 1000;
    const planBGjPrice = planBCost / planBGj;

    const rawDiff = planBRawPrice - highPrice;
    const stdDiff = planBStdPrice - planAStdPrice;
    // 6% 基准氧净烟气 SO2 折算：k_S = 0.85, V_gy = 5.5 Nm3/kg, FGD = 98.8%, 限值 35 mg/Nm3
    const planASo2 = (200 * 0.9 * 0.85 * (100 - 98.8)) / 5.5;
    const planBSo2 = (200 * planBSulfurAr * 0.85 * (100 - 98.8)) / 5.5;
    const illusion = rawDiff < -0.005 && stdDiff > 0.005;
    const feasible = planBKcal >= 4500 && planBSulfurAr <= 1.25 && planBStdPrice <= 860 && planBSo2 <= 35.0;

    document.getElementById('sb-blend-ratio-val').textContent = `${lowPct}%（低卡煤 ${lowTonnes}t + 高卡煤 ${highTonnes}t）`;
    document.getElementById('sb-low-price-val').textContent = `¥${lowPrice}/t`;

    blendView.innerHTML = `
      <div class="sb-metrics-grid">
        <div class="sb-metric-box">
          <span>方案 A（100t 纯高卡基准 · 5500 kcal/kg）</span>
          <strong>¥${planAStdPrice.toFixed(2)} <small>/ tce（标煤）</small></strong>
          <small>原煤 ¥660.00/t · 收到基硫 0.90% · 净烟气 SO₂ ${planASo2.toFixed(2)} mg/Nm³</small>
        </div>
        <div class="sb-metric-box">
          <span>方案 B（掺烧 ${lowPct}% 低卡煤 · ${planBKcal.toFixed(0)} kcal/kg）</span>
          <strong class="${stdDiff > 0 ? 'sb-inline-status is-warn' : 'sb-inline-status is-ok'}">
            ¥${planBStdPrice.toFixed(2)} <small>/ tce（${stdDiff >= 0 ? '+' : ''}${stdDiff.toFixed(2)}）</small>
          </strong>
          <small>原煤 ¥${planBRawPrice.toFixed(2)}/t（${rawDiff >= 0 ? '+' : ''}${rawDiff.toFixed(2)}）· 净烟气 SO₂ ${planBSo2.toFixed(2)} / 35 mg/Nm³</small>
        </div>
        <div class="sb-metric-box">
          <span>四维综合判定（≤860元/tce, ≥4500kcal, SO₂≤35）</span>
          <strong class="sb-inline-status ${feasible ? 'is-ok' : 'is-warn'}">${feasible ? '满足全部约束' : '触发约束拦截'}</strong>
          <small>${illusion ? '⚠️ 原煤吨价假象：吨煤看似省钱，实则标煤更贵' + (planBSo2 > 35 ? '且净烟气 SO₂ 超标！' : '！') : (planBSo2 > 35 ? '⚠️ 预计 6% 基准氧净烟气 SO₂ 超 35 mg/Nm³ 超低排放限值！' : '按 7000 kcal/kg 标煤与 6% 基准氧 FGD 物料衡算同步校核')}</small>
        </div>
      </div>
    `;
  }

  if (ratioSlider && lowPriceInput) {
    ratioSlider.addEventListener('input', renderBlend);
    lowPriceInput.addEventListener('input', renderBlend);
    renderBlend();
  }

  // ========== 演练 04：化学监督按采样 UTC 日期冻结规则版本 ==========
  const chemView = document.getElementById('sb-chem-view');
  let chemMode = 'old-sample';

  function renderChem() {
    if (!chemView) return;
    const map = {
      'old-sample': {
        title: '历史水样 S-20260615（采样 UTC 日期：2026-06-15 · 主蒸汽 Na⁺ = 4.2 µg/L）',
        rule: '命中并冻结 Rule v1（2026-01-01 生效：标准 ≤5.0，预警 >5.0，异常 >10.0 µg/L）',
        verdict: '判定：NORMAL（合格）· 即使 10 月发布更严的 v2 新规，6 月历史台账仍永久绑定 v1，绝不篡改历史结论！',
        cls: 'is-ok'
      },
      'new-sample': {
        title: '新规后水样 S-20261120（采样 UTC 日期：2026-11-20 · 主蒸汽 Na⁺ = 4.2 µg/L）',
        rule: '命中并冻结 Rule v2（2026-10-01 生效收严：标准 ≤3.0，预警 >3.0，异常 >8.0 µg/L）',
        verdict: '判定：WARNING（预警，偏离标准但未达正式异常立案线）· 同一读数按采样日期匹配生效版本。',
        cls: 'is-warn'
      },
      'rev-conflict': {
        title: '正式异常单 ABN-019 并发审批（当前数据库 revision = 3，状态 = REPORTED）',
        rule: '复核人 A 携带旧 revision = 2 提交批准请求，或化验员角色越权调用批准接口',
        verdict: 'HTTP 409 / 403 拦截：要求角色匹配且 revision 精确一致，状态流转与审计记录在同一数据库事务原子落盘。',
        cls: 'is-warn'
      }
    };
    const cur = map[chemMode];
    chemView.innerHTML = `
      <div class="sb-chem-card">
        <div class="sb-chem-title">${cur.title}</div>
        <p class="sb-chem-rule"><strong>版本匹配：</strong>${cur.rule}</p>
        <p class="sb-inline-status ${cur.cls}">${cur.verdict}</p>
      </div>
    `;
  }

  document.querySelectorAll('[data-chem-act]').forEach((btn) => {
    btn.addEventListener('click', () => {
      chemMode = btn.getAttribute('data-chem-act');
      document.querySelectorAll('[data-chem-act]').forEach((b) => b.classList.toggle('is-active', b === btn));
      renderChem();
    });
  });
  renderChem();
})();
