// ============================================================
// 饥荒《寻宝盛宴》解谜脚本
// 活动页：https://findersfeast.klei.com/
// ------------------------------------------------------------
// 用法
//   1. 登录 Klei 账号，打开活动页
//   2. 在活动页按 Ctrl+Shift+K（Firefox）或 Ctrl+Shift+J（Chrome、Edge）打开网页控制台
//   3. 全选本文件内容复制，粘进控制台，回车加载
//   4. 输入 auto() 回车，等日志停在「解谜完成」
//
// auto() 
//   ① 关闭再打开桌上的卷轴，取当天提示
//   ② 清掉当天目标：认识的日子按贴图直接清，没见过的日子自动逐个试探
//      场景里的物件，谁有反应就点到它不再变化
//   解谜完成后停止，奖励自动到账。
//
// 常用指令
//   auto()     自动
//   next()     走一步
//   list()     查看步骤
//   jumpTo(n)  跳到第 n 步
//   stop()     紧急停止
//   check()    环境自检
//   sweep()    
//   scan()     列出物件分组
//
// 使用注意
//   · 页面需保持在前台。可以拖成独立小窗口挂着，被其他窗口遮挡没关系，
//     但不要最小化，也不要切到同一窗口的其他标签页，否则浏览器会限制计时
//   · 页面若自行刷新，脚本会消失，重新粘贴再运行即可；已点掉的目标不会重复点
//   · 全扫模式耗时较长，日志会滚动打印进度
//   · 活动页改版后脚本可能失效
//
// SPDX-License-Identifier: LicenseRef-MITNC-1.0
// Copyright (c) 2026 moon
// ============================================================

(function () {
  'use strict';

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const log = (...a) => console.log('%c[寻宝盛宴]', 'color:#c0392b;font-weight:bold', ...a);
  const ok = (...a) => console.log('%c[寻宝盛宴]', 'color:#27ae60;font-weight:bold', ...a);
  const warn = (...a) => console.warn('%c[寻宝盛宴]', 'color:#e67e22;font-weight:bold', ...a);

  // ---------------------------------------------------------------- 配置
  const CFG = {
    settle: 2500,            // 等服务器刷新 DOM 的上限
    maxClicks: 16,           // 单物件上限（木箱实际 2~7 下）
    balloonSettle: 6000,     // 气球点击后 body.loading 的上限
    balloonMaxClicks: 24,    // 单只气球上限（实测有一只超过 10 次）
  };

  // 提示标识 → 目标物件贴图哈希。每天新增时在这里加一行即可（HintKey 跑 refreshHint() 会打印）
  const HANDLERS = {
    'beachcrates-hint':     { hash: '594DB595', label: '沙滩木箱' },
    'pickableberries-hint': { hash: 'DC2CEB0F', label: '浆果丛' },
    'rabbitholes-hint':     { hash: 'EB3DE215', label: '兔子' },
    'sleepinghounds-hint':  { hash: '92F59F5D', label: '睡着的猎犬' },   // 第 14 天
  };

  // 站点有时不回 HintKey（第 14 天就是这样），只能靠提示文首句认目标
  const HINTTEXT = [
    { match: '碎木片', key: 'beachcrates-hint' },
    { match: '圆溜溜的小球球', key: 'pickableberries-hint' },
    { match: '妈妈在高处', key: 'tallbirdeggs-hint' },
    { match: '长耳朵的小毛贼', key: 'rabbitholes-hint' },
    { match: '甜甜蜜蜜小屋子', key: 'gingerbread-hint' },
    { match: '闪闪发光的石头', key: 'goldveins-hint' },
    { match: '横躺在地', key: 'spiderlogs-hint' },
    { match: '弹药远远不够', key: 'snowballs-hint' },
    { match: '木板房', key: 'pighouses-hint' },
    { match: '每个大蜂窝', key: 'beehives-hint' },
    { match: '齐齐站直身', key: 'standingmerms-hint' },
    { match: '满身鹿角', key: 'deerclops-hint' },
    { match: '我们肚子有点饿', key: 'crows-hint' },
    { match: '工具快快收集齐', key: 'sandcastles-hint' },
    { match: '那些泡泡', key: 'marshmerms-hint' },
    { match: '平原上面', key: 'beefalo-hint' },
    { match: '又大又吓人', key: 'treeguards-hint' },
    { match: '鼻子湿漉漉', key: 'sleepinghounds-hint' },
    { match: '烤点零嘴', key: 'campfires-hint' },
    { match: '菇里菇怪', key: 'mushrooms-hint' },
    { match: '一身乱毛', key: 'bearger-hint' },
    { match: '我的宝贝能让它们更亮', key: 'firesticks-hint' },   // 第 24 天
    { match: '泄了气', key: 'balloons-hint' },                  // 第 27 天
  ];

  // ---------------------------------------------------------------- 中断熔断
  let running = true;
  function checkStop() { if (!running) { const e = new Error('INTERRUPTED'); e.isStop = true; throw e; } }

  // ---------------------------------------------------------------- 基础
  const hashOf = el => (el.getAttribute('style') || '').match(/static\/([A-Z0-9]{8})/)?.[1] || '';
  const pool = () => [...document.querySelectorAll('.dynamic-element')];
  const byHash = p => pool().filter(e => hashOf(e).startsWith(p));
  const hintLines = () => [...document.querySelectorAll('#scroll-line-container .scroll-line')].map(e => e.textContent).join(' / ');

  // clickAt 在浏览器坐标派发完整点击链，落到 .panel-background，由页面自己发 /Clickamajob
  function clickAt(cx, cy) {
    const stack = document.elementsFromPoint(cx, cy) || [];
    const target = stack.find(e => e.classList && (e.classList.contains('dynamic-element') || e.classList.contains('panel-background')))
      || document.querySelector('.panel-background');
    if (!target) return false;
    const o = { bubbles: true, cancelable: true, clientX: cx, clientY: cy, view: window, button: 0, pointerId: 1, isPrimary: true, pointerType: 'mouse' };
    target.dispatchEvent(new PointerEvent('pointerdown', { ...o, buttons: 1 }));
    target.dispatchEvent(new MouseEvent('mousedown', { ...o, buttons: 1 }));
    target.dispatchEvent(new PointerEvent('pointerup', { ...o, buttons: 0 }));
    target.dispatchEvent(new MouseEvent('mouseup', { ...o, buttons: 0 }));
    target.dispatchEvent(new MouseEvent('click', { ...o, buttons: 0 }));
    return true;
  }

  // clickElement 强制即时定位，避免平滑滚动未结束时按旧坐标点击。
  async function clickElement(el, fx = 0.5, fy = 0.5, shouldStop = null) {
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    await sleep(120);
    if (shouldStop && shouldStop()) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    return clickAt(r.x + r.width * fx, r.y + r.height * fy);
  }

  // waitReady 等页面的 loading 类出现再消失，避免抢在服务器回包前继续点
  async function waitReady(appear = 400, timeout = CFG.settle) {
    const t0 = Date.now();
    while (!document.body.classList.contains('loading') && Date.now() - t0 < appear) await sleep(40);
    while (document.body.classList.contains('loading') && Date.now() - t0 < timeout) await sleep(40);
  }

  async function waitFor(fn, timeout = CFG.settle, step = 80) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) { if (fn()) return true; await sleep(step); }
    return !!fn();
  }

  // ---------------------------------------------------------------- 提示
  // hookScroll 截获卷轴渲染请求，拿到服务器给的 HintKey / HintText（比读文字可靠）
  let lastHint = null;
  const hookOwner = {};
  // 注意：引擎模块是 const 声明，挂在全局词法环境而不是 window 属性上，
  // 所以必须用裸标识符取，不能写 window.findersfeast2026Scroll
  function scrollModule() {
    try {
      if (typeof findersfeast2026Scroll !== 'undefined') return findersfeast2026Scroll;
    } catch (e) { /* 未定义 */ }
    return window.findersfeast2026Scroll || null;
  }
  function hookScroll() {
    const mod = scrollModule();
    if (!mod) return false;
    if (mod.__ffHookOwner === hookOwner) return true;
    // 重贴新版时在旧包装外再包一层，让两份脚本各自的闭包都能收到 HintKey
    const prev = mod.render;
    mod.render = function (req) { lastHint = req; return prev.apply(this, arguments); };
    mod.__ffHookOwner = hookOwner;
    mod.__ffHooked = true;
    return true;
  }
  const currentHintKey = () => (lastHint && lastHint.HintKey) || '';

  // closeScroll 关掉卷轴面板；卷轴开着会盖住地图，点地图会打到卷轴上
  async function closeScroll() {
    const p = document.getElementById('openscroll');
    if (!p || p.dataset.visible !== 'true') return false;
    if (typeof window.onClickClose !== 'function') return false;
    window.onClickClose({ currentTarget: document.querySelector('.panel-background') });
    const closed = await waitFor(() => (document.getElementById('openscroll') || {}).dataset?.visible !== 'true', 2500);
    if (!closed) return false;
    // 后台标签的隐藏动画可能不 finish，模块不会把 display 改回 none；直接收尾，避免卷轴遮罩挡住后续点击
    p.style.display = 'none';
    p.getAnimations().forEach(animation => animation.cancel());
    return true;
  }

  // refreshHint 关卷轴再打开，刷新当天提示
  async function refreshHint() {
    hookScroll();
    await closeScroll();
    const sc = document.getElementById('scroll');
    if (!sc) { warn('找不到纸卷 #scroll，页面可能没加载完'); return ''; }
    lastHint = null;
    await clickElement(sc);
    await waitReady(500, 6000);
    if (document.body.classList.contains('loading')) return false;
    if (!await waitFor(() => document.getElementById('openscroll')?.dataset?.visible === 'true' && hintLines().length > 0, 4000)) return false;
    await sleep(500);
    const key = currentHintKey();
    log('当天提示' + (key ? '（' + key + '）' : '') + '：' + hintLines());
    if (!key) warn('没抓到 HintKey，只能按文字判断');
    return key || hintLines();
  }

  async function nextHint() {
    const btn = document.getElementById('arrow-right');
    if (!btn || btn.style.display === 'none' || btn.disabled) { log('已是最后一条提示：' + hintLines()); return; }
    const before = hintLines();
    btn.click();
    await waitFor(() => hintLines() !== before && hintLines().length > 0);
    log('提示翻页' + (currentHintKey() ? '（' + currentHintKey() + '）' : '') + '：' + hintLines());
  }

  // ---------------------------------------------------------------- 清目标
  // hitUntilChanged 反复点到贴图变化，返回实际点击次数（-1 表示到上限仍未变化）
  async function hitUntilChanged(el, clicker = clickElement) {
    const id = el.id, start = hashOf(el);
    for (let n = 1; n <= CFG.maxClicks; n++) {
      checkStop();
      const cur = document.getElementById(id);
      if (!cur) return n - 1;
      await clicker(cur);
      await waitReady();
      const done = await waitFor(() => { const now = document.getElementById(id); return !now || hashOf(now) !== start; }, 1200);
      if (done) return n;
    }
    return -1;
  }

  async function clearAll(prefix, label) {
    await closeScroll();
    const skip = new Set();
    let guard = 0;
    const total = byHash(prefix).length;
    if (!total) { log(label + '：当前没有待处理对象'); return 0; }
    log(label + '：待处理 ' + total + ' 个');
    while (guard++ < 120) {
      checkStop();
      const el = byHash(prefix).find(e => !skip.has(e.id));
      if (!el) break;
      const n = await hitUntilChanged(el);
      if (n < 0) { skip.add(el.id); warn(label + ' ' + el.id + ' 点 ' + CFG.maxClicks + ' 下未变化，跳过'); }
      else log(label + ' 清掉一个（' + n + ' 下），剩 ' + byHash(prefix).length);
      await sleep(120);
    }
    const left = byHash(prefix).length;
    if (left) warn(label + ' 还剩 ' + left + ' 个（可能被遮挡或点空）'); else ok(label + ' 全部完成');
    return left;
  }

  const crates = () => clearAll(HANDLERS['beachcrates-hint'].hash, '沙滩木箱');
  const berries = () => clearAll(HANDLERS['pickableberries-hint'].hash, '浆果丛');

  // 树人伪装在普通针叶树里：右上、右下各一棵 31F616EC，正左一棵 4F76BC72（2026-12-18）
  const TREEGUARDS = {
    'treeguards-hint': { hashes: ['31F616EC', '4F76BC72'], label: '针叶林树人' },
  };

  // 边缘物件有一截在视口外，取矩形与视口的可见交集中心，避开被裁掉的部位
  async function clickVisiblePart(el) {
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    await sleep(160);
    const r = el.getBoundingClientRect();
    const pad = 8;
    const left = Math.max(r.left, pad), right = Math.min(r.right, innerWidth - pad);
    const top = Math.max(r.top, pad), bottom = Math.min(r.bottom, innerHeight - pad);
    if (right - left < 2 || bottom - top < 2) return false;
    return clickAt((left + right) / 2, (top + bottom) / 2);
  }

  async function tapTreeguards(cfg) {
    await closeScroll();
    const isTarget = e => cfg.hashes.includes(hashOf(e));
    const initial = pool().filter(isTarget);
    if (!initial.length) { log(cfg.label + '：当前没有待处理目标'); return 0; }
    log(cfg.label + '：待处理 ' + initial.length + ' 棵');
    let cleared = 0;
    for (const el of initial) {
      checkStop();
      if (sweepFinished()) return 0;
      if (!await clickVisiblePart(el)) return initial.length - cleared;
      await waitReady(500, 6000);
      if (document.body.classList.contains('loading')) return initial.length - cleared;
      cleared++;
      log(cfg.label + ' 已拜访 ' + cleared + ' 棵');
      await sleep(120);
    }
    if (sweepFinished()) return 0;
    const left = pool().filter(isTarget).length;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 棵待处理');
    else ok(cfg.label + ' 全部处理（' + cleared + ' 棵）');
    return left;
  }

  // ---------------------------------------------------------------- 扫描
  const RESERVED = ['table', 'candle', 'inkpot', 'quill', 'scroll', 'book', 'gift-tab'];

  function snapshot() {
    const m = new Map();
    for (const e of pool()) m.set(e.id, hashOf(e));
    return m;
  }

  function diffCount(a, b) {
    let n = 0;
    for (const [id, h] of b) if (!a.has(id) || a.get(id) !== h) n++;
    for (const [id] of a) if (!b.has(id)) n++;
    return n;
  }

  // animating 有物件正在被"敲"，引擎会挂 squish/nudge 动画，这是命中信号
  function animating() {
    return pool().some(e => {
      try { return e.getAnimations().some(a => a.id === 'squish' || a.id === 'nudge'); }
      catch (err) { return false; }
    });
  }

  // sweepFinished 只读判断礼盒是否已出现，避免把它或后续物件当作试点目标。
  function sweepFinished() {
    const panel = document.getElementById('opengift');
    if (panel && panel.getBoundingClientRect().width > 0 && getComputedStyle(panel).visibility !== 'hidden') return true;
    const table = document.getElementById('table')?.getBoundingClientRect();
    const gifts = [GOOSE_SWAP.ready.gift.hash, HATCHET_COPSE.gift, BALLOONS.oldGift, BALLOONS.gift.hash, SPIDER.gift[0], WOBY.gift, WANDA.gift];
    return pool().some(el => {
      if (RESERVED.includes(el.id)) return false;
      if (gifts.includes(hashOf(el))) return true;
      if (!table || !table.width || !table.height) return false;
      const r = el.getBoundingClientRect();
      const x = r.x + r.width / 2, y = r.y + r.height / 2;
      return r.width > 0 && r.height > 0 && x >= table.x && x <= table.right &&
        y >= table.y - table.height * 0.5 && y <= table.bottom;
    });
  }

  // sweep 遇到完成提示立即停止。
  async function sweep(limit = 0) {
    await closeScroll();
    const t0 = Date.now();
    let ids = pool().map(e => e.id).filter(id => !RESERVED.includes(id));
    if (limit) ids = ids.slice(0, limit);
    log('全扫开始：候选 ' + ids.length + ' 个，每个最多试 3 下，没反应的跳过');
    let hits = 0, clicks = 0;
    scanLoop: for (let i = 0; i < ids.length; i++) {
      checkStop();
      const id = ids[i];
      let el = document.getElementById(id);
      if (!el) continue;
      let responded = false;
      for (let probe = 0; probe < 3 && !responded; probe++) {
        if (sweepFinished()) break scanLoop;
        const before = snapshot();
        if (!await clickElement(el, 0.5, 0.5, sweepFinished)) {
          if (sweepFinished()) break scanLoop;
          break;
        }
        clicks++;
        const anim = animating();
        await waitReady(300, 1400);
        if (sweepFinished()) break scanLoop;
        responded = anim || diffCount(before, snapshot()) > 0;
        el = document.getElementById(id);
        if (!el) break;
      }
      if (!responded) continue;
      hits++;
      log('有反应：' + id + '（扫到第 ' + (i + 1) + '/' + ids.length + ' 个）');
      for (let k = 0; k < 12; k++) {
        checkStop();
        el = document.getElementById(id);
        if (!el) break;
        if (sweepFinished()) break scanLoop;
        const before = snapshot();
        if (!await clickElement(el, 0.5, 0.5, sweepFinished)) {
          if (sweepFinished()) break scanLoop;
          break;
        }
        clicks++;
        const anim = animating();
        await waitReady(300, 1400);
        if (sweepFinished()) break scanLoop;
        if (!(anim || diffCount(before, snapshot()) > 0)) break;
      }
      log(id + ' 处理完毕');
    }
    const secs = Math.round((Date.now() - t0) / 1000);
    ok('全扫结束：有反应 ' + hits + ' 个，共点击 ' + clicks + ' 次，用时 ' + secs + ' 秒');
    return { hits, clicks, secs, completed: sweepFinished() };
  }

  // 升级任务：同一只生物点一次换一档贴图，点到最终形态（第 13 天鱼人：趴→蹲→站）
  const UPGRADE = {
    'standingmerms-hint': { stages: ['F4B92939', '886D26E1'], final: 'A123E099', label: '鱼人' },
  };

  // standUp 循环点还没到最终形态的对象
  async function standUp(cfg) {
    await closeScroll();
    let clicks = 0;
    for (let guard = 0; guard < 40; guard++) {
      checkStop();
      const el = pool().find(e => cfg.stages.includes(hashOf(e)));
      if (!el) break;
      await clickElement(el);
      await waitReady(300, 1500);
      await sleep(900);
      clicks++;
      log(cfg.label + ' 点击 ' + clicks + ' 次，剩 ' + pool().filter(e => cfg.stages.includes(hashOf(e))).length);
    }
    const left = pool().filter(e => cfg.stages.includes(hashOf(e))).length;
    const done = cfg.final ? byHash(cfg.final).length : 0;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 只没点完'); else ok(cfg.label + ' 全部到位（' + done + ' 只）');
    return clicks;
  }

  // 配对任务：每个蜂窝旁凑两只蜜蜂，判定按最近蜂窝归属（第 12 天）
  const BEES = {
    'beehives-hint': { hives: ['C79C01B0', 'D7ACB8A2'], bee: '8F19039C', want: 2, label: '蜂窝' },
  };

  // pairBees 反复点数量不对的蜂窝，直到每个蜂窝旁都有 want 只蜜蜂
  async function pairBees(cfg) {
    await closeScroll();
    const pct = el => {
      const s = el.getAttribute('style') || '';
      const x = parseFloat((s.match(/left:\s*([\d.]+)%/) || [])[1]);
      const y = parseFloat((s.match(/top:\s*([\d.]+)%/) || [])[1]);
      return { x, y };
    };
    const survey = () => {
      const hives = pool().filter(e => cfg.hives.includes(hashOf(e))).map(e => ({ id: e.id, p: pct(e) }));
      const bees = pool().filter(e => hashOf(e) === cfg.bee).map(e => pct(e));
      const counts = hives.map(() => 0);
      for (const b of bees) {
        let bi = 0, bd = 1e9;
        hives.forEach((h, i) => { const d = Math.hypot(b.x - h.p.x, b.y - h.p.y); if (d < bd) { bd = d; bi = i; } });
        counts[bi]++;
      }
      return { hives, counts };
    };
    const spots = [[0.45, 0.55], [0.3, 0.42], [0.5, 0.5], [0.55, 0.35]];
    let si = 0;
    for (let guard = 0; guard < 60; guard++) {
      checkStop();
      const { hives, counts } = survey();
      if (!hives.length) break;
      if (counts.every(n => n === cfg.want)) { ok(cfg.label + ' 全部凑齐（' + hives.length + ' 个）'); return hives.length; }
      const idx = counts.findIndex(n => n !== cfg.want);
      const el = document.getElementById(hives[idx].id);
      if (!el) { warn(cfg.label + '：蜂窝 ' + hives[idx].id + ' 不见了'); return 0; }
      const s = spots[si % spots.length];
      si++;
      await clickElement(el, s[0], s[1]);
      await waitReady(300, 1500);
      await sleep(700);
      log(cfg.label + ' ' + counts.join('/'));
    }
    warn(cfg.label + ' 没凑齐：' + survey().counts.join('/'));
    return 0;
  }

  // 点灯任务：猪屋/小屋点一下亮灯，贴图从暗版换成亮版（第 11 天）
  const LIGHTUP = {
    'pighouses-hint': { dark: ['1BDBCB37'], lit: '27E4923A', label: '猪屋' },
    'campfires-hint': { dark: ['C7BC4703'], lit: '64FEC2E3', label: '火堆' },   // 第 15 天
  };

  // lightUp 逐个点没点亮的屋，直到场景里只剩亮版
  async function lightUp(cfg) {
    await closeScroll();
    let done = 0;
    for (let guard = 0; guard < 40; guard++) {
      checkStop();
      const el = pool().find(e => cfg.dark.includes(hashOf(e)));
      if (!el) break;
      await clickElement(el);
      await waitReady(300, 1500);
      await sleep(700);
      done++;
    }
    const left = pool().filter(e => cfg.dark.includes(hashOf(e))).length;
    const lit = cfg.lit ? byHash(cfg.lit).length : 0;
    if (left) warn(cfg.label + ' 还有 ' + left + ' 间没亮'); else ok(cfg.label + ' 全部点亮（' + (lit || done) + ' 间）');
    return done;
  }

  // 收雪球任务：把装满雪球的桶逐个点一下，雪球进包（第 10 天）
  const SNOWBALLS = {
    'snowballs-hint': { buckets: ['24C94383'], label: '雪球桶' },
  };

  // collectSnow 逐个点桶，直到场景里没有桶
  async function collectSnow(cfg) {
    await closeScroll();
    let done = 0;
    for (let guard = 0; guard < 40; guard++) {
      checkStop();
      const el = pool().find(e => cfg.buckets.includes(hashOf(e)));
      if (!el) break;
      await clickElement(el, 0.5, 0.35);
      await waitReady(300, 1500);
      await sleep(700);
      done++;
    }
    const left = pool().filter(e => cfg.buckets.includes(hashOf(e))).length;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 个'); else ok(cfg.label + ' 全部收完（' + done + ' 个）');
    return done;
  }

  // 采蘑菇任务：地图上单朵 E28341E0 和双朵 9F8EB8B7 两种棕色蘑菇，逐个点一下采走（第 16 天）
  const MUSHROOMS = {
    'mushrooms-hint': { hashes: ['9F8EB8B7', 'E28341E0'], label: '蘑菇' },
  };

  // pickMushrooms 逐个点未采的蘑菇，贴图变成残茬 D08E961A 才算采到
  async function pickMushrooms(cfg) {
    await closeScroll();
    let done = 0;
    for (let guard = 0; guard < 40; guard++) {
      checkStop();
      const el = pool().find(e => cfg.hashes.includes(hashOf(e)));
      if (!el) break;
      const id = el.id, before = hashOf(el);
      await clickElement(el);
      await waitReady(300, 1500);
      await waitFor(() => { const now = document.getElementById(id); return !now || hashOf(now) !== before; }, 1500);
      await sleep(350);
      const now = document.getElementById(id);
      if (!now || hashOf(now) === before) { warn(cfg.label + ' ' + id + ' 点了没反应，停下'); break; }
      done++;
      log(cfg.label + ' 采到第 ' + done + ' 个');
    }
    const left = pool().filter(e => cfg.hashes.includes(hashOf(e))).length;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 个'); else ok(cfg.label + ' 全部采完（' + done + ' 个）');
    return done;
  }

  // 草垛救小牛：地图上的土黄草垛每只连点到贴图变成小牛即停（2026-12-17，第 16 期）
  const BEEFALO = {
    'beefalo-hint': { hay: 'E17848BF', calf: 'BE779703', label: '草垛救小牛' },
  };

  // freeCalves 复用逐次读到贴图变化即停的点击循环；结束后核对草垛清零且小牛数量到齐
  async function freeCalves(cfg) {
    await closeScroll();
    const total = byHash(cfg.hay).length;
    if (!total) {
      const calves = byHash(cfg.calf).length;
      if (calves) { ok(cfg.label + '：草垛已清，已有 ' + calves + ' 只小牛'); return calves; }
      warn(cfg.label + '：找不到草垛 ' + cfg.hay + ' 或小牛 ' + cfg.calf + '，停下');
      return 0;
    }
    log(cfg.label + '：待解救 ' + total + ' 只');
    const left = await clearAll(cfg.hay, cfg.label);
    const calves = byHash(cfg.calf).length;
    if (!left && calves >= total) { ok(cfg.label + ' 已救出 ' + calves + ' 只小牛'); return calves; }
    if (!left) warn(cfg.label + '：草垛已清但只见 ' + calves + ' 只小牛，核对页面');
    return calves;
  }

  // 熊獾任务：收集椰子、绳子、火药，点科学机器合成椰子炸弹，点炸弹惊醒熊獾（2026-12-16，第 15 期）
  // 科学机器本身的贴图不变，以新出现的炸弹贴图为制作成功判据；炸弹引爆后消失，桌上出现礼物盒
  const BEARGER = {
    'bearger-hint': {
      materials: ['131F78F6', 'B05D443C', 'B8AE8A65'],
      machine: '0B8A5FAC',
      bomb: '85F5C2B4',
      label: '熊獾',
    },
  };

  // wakeBearger 先收齐三种材料，再制作并引爆炸弹；每步以旧元素贴图变化或炸弹出现/消失验证
  async function wakeBearger(cfg) {
    await closeScroll();
    for (const h of cfg.materials) {
      checkStop();
      const el = byHash(h)[0];
      if (!el) { warn(cfg.label + ' 找不到材料 ' + h + '，停下'); return false; }
      const id = el.id;
      await clickElement(el);
      await waitReady(300, 1800);
      const got = await waitFor(() => { const now = document.getElementById(id); return !now || hashOf(now) !== h; }, 1800);
      await sleep(350);
      const now = document.getElementById(id);
      if (!got || (now && hashOf(now) === h)) { warn(cfg.label + ' 材料 ' + h + ' 点了没反应，停下'); return false; }
      log('收集 ' + h + (now ? ' → ' + hashOf(now) : ''));
    }
    if (!byHash(cfg.bomb).length) {
      const machine = byHash(cfg.machine)[0];
      if (!machine) { warn(cfg.label + ' 找不到科学机器，停下'); return false; }
      await clickElement(machine);
      await waitReady(300, 2500);
      const made = await waitFor(() => byHash(cfg.bomb).length > 0, 5000);
      await sleep(350);
      if (!made) { warn(cfg.label + ' 点了科学机器但椰子炸弹没有出现，停下'); return false; }
      log('科学机器制作出椰子炸弹 ' + cfg.bomb);
    }
    const bomb = byHash(cfg.bomb)[0];
    await clickElement(bomb);
    await waitReady(300, 4000);
    const blasted = await waitFor(() => !byHash(cfg.bomb).length, 6000);
    await sleep(500);
    if (!blasted) { warn(cfg.label + ' 炸弹点了没消失，停下'); return false; }
    ok(cfg.label + ' 被椰子炸弹惊醒，谜题已解锁');
    return true;
  }

  // 树桩任务：把地图上的圆木/树桩逐个连点三下，蜘蛛藏在里面（第 9 天）
  const LOGS = {
    'spiderlogs-hint': { hashes: ['B18AA679', '62DEE3DC', '2BE35C88'], knocks: 3, label: '圆木/树桩' },
  };

  // knockLogs 对每根圆木连点 N 下，不判断贴图变化（命中计数在服务器侧）
  async function knockLogs(cfg) {
    await closeScroll();
    let done = 0;
    for (const h of cfg.hashes) {
      const list = byHash(h);
      for (const e of list) {
        checkStop();
        const id = e.id;
        for (let k = 0; k < cfg.knocks; k++) {
          checkStop();
          if (sweepFinished()) return true;
          const cur = document.getElementById(id);
          if (!cur) break;
          await clickElement(cur);
          await waitReady(300, 1500);
          await sleep(600);
        }
        done++;
        log(cfg.label + ' 处理 ' + done);
      }
    }
    ok(cfg.label + ' 全部敲过（' + done + ' 根）');
    return done;
  }

  // 采矿任务：先捡镐子，再敲金矿；镐子有耐久，停了就在原地重新捡（第 8 天）
  const MINING = {
    'goldveins-hint': { tool: '07F3DD65', rocks: ['3B46838A', 'BF417195', 'E9B5E512'], label: '金矿' },
  };

  // mineAll 循环：有镐子就敲矿，敲不动就回去捡镐子，直到没有金矿
  async function mineAll(cfg) {
    await closeScroll();
    let broken = 0, repicked = 0;
    const tools = byHash(cfg.tool);
    if (tools.length > 1) return false;
    if (tools.length && cfg.rocks.some(h => byHash(h).length)) {
      checkStop();
      if (!await clickElement(tools[0]) || !await waitFor(() => !byHash(cfg.tool).length, 6000)) return false;
    }
    for (let guard = 0; guard < 80; guard++) {
      checkStop();
      const rocks = pool().filter(e => cfg.rocks.includes(hashOf(e)));
      if (!rocks.length) break;
      const rock = rocks[0];
      const id = rock.id;
      let moved = false;
      for (let k = 0; k < 24; k++) {
        checkStop();
        const cur = document.getElementById(id);
        if (!cur) { moved = true; break; }
        if (byHash(cfg.tool).length) break;
        const before = hashOf(cur);
        await clickElement(cur);
        await waitReady(300, 1400);
        await sleep(600);
        const now = document.getElementById(id);
        if (!now || hashOf(now) !== before) { moved = true; break; }
      }
      if (moved) { broken++; log(cfg.label + ' 敲开 ' + broken + ' 个，剩 ' + (pool().filter(e => cfg.rocks.includes(hashOf(e))).length)); continue; }
      const tool = pool().find(e => hashOf(e) === cfg.tool);
      if (tool) { await clickElement(tool); await waitReady(300, 1600); await sleep(700); repicked++; log('重新捡起镐子（第 ' + repicked + ' 次）'); continue; }
      warn(cfg.label + '：敲不动也没找到镐子，停下'); break;
    }
    const left = pool().filter(e => cfg.rocks.includes(hashOf(e))).length;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 个'); else ok(cfg.label + ' 全部采完（' + broken + ' 个）');
    return left ? false : broken;
  }

  // 多敲任务：同一物件连点 N 下才生效（第 6 天：姜饼屋的门敲三下才开）
  const KNOCKS = {
    'gingerbread-hint': {
      houses: ['47D8181A', '126B0595', 'E3F1BFFA', '1DAADB20'],
      spots: [[0.49, 0.85], [0.45, 0.8], [0.55, 0.8], [0.5, 0.9]],
      knocks: 3,
      label: '姜饼屋的门',
    },
  };

  // knockAll 每栋屋子连敲三下；门的位置因贴图而异，失败就换下一个落点
  async function knockAll(cfg) {
    await closeScroll();
    let done = 0;
    for (let guard = 0; guard < 40; guard++) {
      checkStop();
      const house = byHash(cfg.houses[0])[0]
        || pool().find(e => cfg.houses.includes(hashOf(e)));
      if (!house) break;
      house.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      await sleep(300);
      const r = house.getBoundingClientRect();
      const start = hashOf(house);
      const id = house.id;
      let opened = false;
      for (const s of cfg.spots) {
        for (let k = 0; k < cfg.knocks; k++) {
          checkStop();
          await clickAt(r.x + r.width * s[0], r.y + r.height * s[1]);
          await waitReady(300, 1500);
          await sleep(500);
        }
        const cur = document.getElementById(id);
        if (!cur || hashOf(cur) !== start) { opened = true; break; }
      }
      if (!opened) { warn(cfg.label + '：' + id + ' 敲不开，跳过'); break; }
      done++;
      log(cfg.label + ' 打开 ' + done + ' 扇');
    }
    if (done) ok(cfg.label + ' 共打开 ' + done + ' 扇'); else warn(cfg.label + ' 没有可敲的门');
    return done;
  }

  // 两步任务：把东西从 A 挪到 B（第 3 天就是把蛋捡起来放进空窝）
  const PAIRS = {
    'tallbirdeggs-hint': { pick: 'B95A3769', place: '8583FA9A', label: '高脚鸟蛋 → 空窝' },
  };

  // deliverPair 先点物件拿起来，再点 250px 外的空位放下
  async function deliverPair(cfg) {
    await closeScroll();
    let done = 0;
    for (let round = 0; round < 40; round++) {
      checkStop();
      const items = byHash(cfg.pick);
      if (!items.length || !byHash(cfg.place).length) break;
      const item = items[0];
      item.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      await sleep(250);
      const ir = item.getBoundingClientRect();
      const ix = ir.x + ir.width / 2, iy = ir.y + ir.height / 2;
      await clickAt(ix, iy);
      await waitReady(300, 1600);
      await sleep(600);
      if (byHash(cfg.pick).length === items.length) { warn(cfg.label + '：第 ' + (round + 1) + ' 个没拿起来'); continue; }
      const slot = byHash(cfg.place).find(n => {
        const r = n.getBoundingClientRect();
        return Math.hypot(r.x + r.width / 2 - ix, r.y + r.height / 2 - iy) > 250;
      }) || byHash(cfg.place)[0];
      if (!slot) break;
      slot.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
      await sleep(250);
      const sr = slot.getBoundingClientRect();
      await clickAt(sr.x + sr.width / 2, sr.y + sr.height / 2);
      await waitReady(300, 1800);
      await sleep(600);
      done++;
      log(cfg.label + ' 完成 ' + done + ' 组，剩余 ' + byHash(cfg.pick).length);
    }
    const left = byHash(cfg.pick).length;
    if (left) warn(cfg.label + ' 还剩 ' + left + ' 个'); else ok(cfg.label + ' 全部送回去（' + done + ' 组）');
    return done;
  }

  // 沼泽泡泡任务：点破泡泡会露出窥视鱼人；若先冒出触手，再点原址收回泡泡后重试（2026-12-19）
  const MARSHMERMS = {
    'marshmerms-hint': {
      bubbles: ['32A547B3', '9C4351ED'],
      peeks: ['8825544C', '38E82EC2', '41B848CB'],
      total: 9,
      attempts: 6,
      label: '沼泽泡泡鱼人',
    },
  };

  // clearMarshmerms 每次只点一个泡泡；只保留窥视鱼人，未知触手原址点回后重试，有界止损且失败返回 false
  async function clearMarshmerms(cfg) {
    await closeScroll();
    const countPeek = () => pool().filter(e => cfg.peeks.includes(hashOf(e))).length;
    const countBubble = () => pool().filter(e => cfg.bubbles.includes(hashOf(e))).length;
    if (!countBubble()) {
      if (countPeek() >= cfg.total) { ok(cfg.label + '：' + countPeek() + ' 只已探头，谜题已解锁'); return true; }
      warn(cfg.label + '：没有泡泡可点，但只数到 ' + countPeek() + ' 只窥视鱼人，停下');
      return false;
    }
    log(cfg.label + '：待点破 ' + countBubble() + ' 个泡泡，已有 ' + countPeek() + ' 只探头');
    for (let guard = 0; guard < cfg.total * (cfg.attempts + 1) + 5; guard++) {
      checkStop();
      const el = pool().find(e => cfg.bubbles.includes(hashOf(e)));
      if (!el) break;
      const id = el.id;
      let peek = '';
      for (let n = 1; n <= cfg.attempts; n++) {
        checkStop();
        const cur = document.getElementById(id);
        if (!cur) { warn(cfg.label + ' ' + id + ' 不见了，停下'); return false; }
        const before = hashOf(cur);
        if (!cfg.bubbles.includes(before)) break;
        await clickElement(cur);
        await waitReady(300, 1800);
        const moved = await waitFor(() => { const now = document.getElementById(id); return !now || hashOf(now) !== before; }, 1800);
        await sleep(250);
        const now = document.getElementById(id);
        if (!moved || !now) { warn(cfg.label + ' ' + id + ' 点了没变化，停下'); return false; }
        const after = hashOf(now);
        if (cfg.peeks.includes(after)) { peek = after; break; }
        warn(cfg.label + ' ' + id + ' 冒出触手 ' + after + '，再点一下收回泡泡');
        await clickElement(now);
        await waitReady(300, 1800);
        const back = await waitFor(() => { const again = document.getElementById(id); return !again || cfg.bubbles.includes(hashOf(again)); }, 1800);
        await sleep(250);
        const again = document.getElementById(id);
        if (!back || !again) { warn(cfg.label + ' ' + id + ' 的触手没退回泡泡，停下'); return false; }
        log(cfg.label + ' 触手已收回（第 ' + n + ' 次尝试），重新点泡泡');
      }
      if (!peek) { warn(cfg.label + ' ' + id + ' 试 ' + cfg.attempts + ' 次仍未出鱼人，停下'); return false; }
      log(cfg.label + ' ' + id + ' → ' + peek + '（剩 ' + countBubble() + ' 个泡泡）');
      await sleep(160);
    }
    const left = countBubble(), got = countPeek();
    if (!left && got >= cfg.total) { ok(cfg.label + '：' + got + ' 只全部探头，谜题已解锁'); return true; }
    warn(cfg.label + '：仍剩 ' + left + ' 个泡泡，窥视鱼人 ' + got + '/' + cfg.total + '，未确认解锁');
    return false;
  }

  // 绿虫与乌鸦（2026-12-20）：连点原地绿虫，完成时虫体不变、旁边飞来乌鸦；按中心距判断每只是否完成
  const CROWBUGS = {
    'crows-hint': {
      bug: '78440BC0',
      crows: ['A7CA0AB7', 'D7CEE284', 'D49076E1'],
      total: 3,
      attempts: 15,
      near: 6,
      label: '地上绿虫子',
    },
  };

  const pctCenter = el => [
    (parseFloat(el.style.left) || 0) + (parseFloat(el.style.width) || 0) / 2,
    (parseFloat(el.style.top) || 0) + (parseFloat(el.style.height) || 0) / 2,
  ];

  function bugHasCrows(el, cfg) {
    const [bx, by] = pctCenter(el);
    return pool().some(crow => cfg.crows.includes(hashOf(crow)) && Math.hypot(pctCenter(crow)[0] - bx, pctCenter(crow)[1] - by) < cfg.near);
  }

  // clearCrowBugs 每只虫点到邻近出现乌鸦即换下一只；无响应或到上限返回 false
  async function clearCrowBugs(cfg) {
    await closeScroll();
    const bugs = () => pool().filter(el => hashOf(el) === cfg.bug);
    const pending = () => bugs().filter(el => !bugHasCrows(el, cfg));
    const flock = () => pool().filter(el => cfg.crows.includes(hashOf(el))).length;
    const all = bugs();
    if (all.length < cfg.total) {
      warn(cfg.label + '：只找到 ' + all.length + '/' + cfg.total + ' 只绿虫，未确认完成');
      return false;
    }
    if (!pending().length) {
      ok(cfg.label + '：' + all.length + ' 只旁边都已有乌鸦（' + flock() + ' 只），任务完成');
      return true;
    }
    log(cfg.label + '：' + all.length + ' 只绿虫，已完成 ' + (all.length - pending().length) + ' 只，乌鸦 ' + flock() + ' 只');
    for (let guard = 0; guard < all.length; guard++) {
      checkStop();
      const next = pending()[0];
      if (!next) break;
      const id = next.id;
      let clicks = 0, arrived = false;
      for (let n = 1; n <= cfg.attempts; n++) {
        checkStop();
        const cur = document.getElementById(id);
        if (!cur || hashOf(cur) !== cfg.bug) { warn(cfg.label + ' ' + id + ' 不在或贴图已变，停下'); return false; }
        if (bugHasCrows(cur, cfg)) { arrived = true; break; }
        await clickElement(cur);
        clicks++;
        await waitReady(300, 1800);
        const now = await waitFor(() => { const el = document.getElementById(id); return !!el && bugHasCrows(el, cfg); }, 900, 80);
        if (now) { arrived = true; break; }
        await sleep(120);
      }
      if (!arrived) { warn(cfg.label + ' ' + id + ' 连点 ' + clicks + ' 次仍无乌鸦，停下'); return false; }
      log(cfg.label + ' ' + id + ' 点了 ' + clicks + ' 下，旁边出现乌鸦（当前 ' + flock() + ' 只）');
      await sleep(160);
    }
    const left = pending().length;
    if (!left) { ok(cfg.label + '：' + bugs().length + ' 只全部完成，乌鸦 ' + flock() + ' 只'); return true; }
    warn(cfg.label + '：还有 ' + left + ' 只绿虫旁没有乌鸦，未确认解锁');
    return false;
  }

  // 沙滩沙堡（2026-12-21）：上方沙滩五个沙堆 D4339709×2、91B211EF×3。命中要求点在贴图内部，贴图中心会落空
  // 实测命中点相对元素左上：D4339709 (+61.5,+39.5)px，91B211EF (+72.4,+45.1)px（元素 134×72）；被点元素保留原 ID，贴图改成 F8E73FDF 或 5AF75677
  const SANDCASTLES = {
    'sandcastles-hint': {
      holes: ['D4339709', '91B211EF'],
      built: ['F8E73FDF', '5AF75677', 'A3A8BEEF'],
      spots: {
        D4339709: { fx: 61.5 / 134, fy: 39.5 / 72 },
        '91B211EF': { fx: 72.4 / 134, fy: 45.1 / 72 },
      },
      total: 5,
      label: '上方沙滩的五个沙堆',
    },
  };

  // buildSandcastles 每个沙堆只点一次已实测的局部命中点；五处原沙堆都换掉才返回 true
  async function buildSandcastles(cfg) {
    await closeScroll();
    const isHole = el => cfg.holes.includes(hashOf(el));
    const isBuilt = el => cfg.built.includes(hashOf(el));
    const survey = () => {
      const all = pool();
      return { holes: all.filter(isHole), built: all.filter(isBuilt) };
    };
    const start = survey();
    if (start.holes.length + start.built.length !== cfg.total) {
      warn(cfg.label + '：找到 ' + (start.holes.length + start.built.length) + '/' + cfg.total + ' 个沙堆或已筑城堡，未确认完成');
      return false;
    }
    if (!start.holes.length) {
      if (start.built.length === cfg.total) { ok(cfg.label + '：' + start.built.length + ' 个城堡都已完成'); return true; }
      warn(cfg.label + '：没有待处理沙堆，但只有 ' + start.built.length + '/' + cfg.total + ' 个城堡，未确认完成');
      return false;
    }
    log(cfg.label + '：待处理 ' + start.holes.length + ' 个，已完成 ' + start.built.length + ' 个');
    const buckets = byHash('0C32E5CF');
    if (buckets.length > 1) return false;
    if (buckets.length) {
      checkStop();
      if (!await clickElement(buckets[0])) return false;
      await waitReady(500, 6000);
      if (document.body.classList.contains('loading')) return false;
    }
    for (const item of start.holes) {
      checkStop();
      const id = item.id;
      const holeHash = hashOf(item);
      const spot = cfg.spots[holeHash];
      if (!spot) { warn(cfg.label + '：' + holeHash + ' 没有实测落点，停下'); return false; }
      const cur = document.getElementById(id);
      if (!cur || !isHole(cur)) { warn(cfg.label + ' ' + id + ' 不在或贴图已变，停下'); return false; }
      const sent = await clickElement(cur, spot.fx, spot.fy);
      if (!sent) { warn(cfg.label + ' ' + id + ' 点击未派发，停下'); return false; }
      await waitReady(300, 1800);
      const changed = await waitFor(() => {
        const now = document.getElementById(id);
        return !now || !isHole(now);
      }, 1800, 80);
      if (!changed) { warn(cfg.label + ' ' + id + '（' + holeHash + '）点一次后仍是沙堆，停下'); return false; }
      const now = document.getElementById(id);
      log(cfg.label + ' ' + id + ' 已筑起城堡' + (now ? '（' + hashOf(now) + '）' : ''));
      await sleep(160);
    }
    const end = survey();
    if (!end.holes.length && end.built.length === cfg.total) {
      ok(cfg.label + '：' + end.built.length + ' 个沙堆全部筑起城堡，任务完成');
      return true;
    }
    warn(cfg.label + '：仍有 ' + end.holes.length + ' 个沙堆、' + end.built.length + '/' + cfg.total + ' 个城堡，未确认解锁');
    return false;
  }

  // 独眼鹿只有右侧树林这一只；整张 498×474 贴图里眼珠中心约为 (225,269)，避开右侧树丛遮挡
  const DEERCLOPS = {
    'deerclops-hint': {
      hashes: ['445EB89F'],
      spots: {
        '445EB89F': { fx: 225 / 498, fy: 269 / 474 },
      },
      total: 1,
      label: '右侧树林里的独眼鹿',
    },
  };

  // tapDeerclops 点一次可见眼珠；原贴图消失或换型才算完成，点空立即停下
  async function tapDeerclops(cfg) {
    await closeScroll();
    const isTarget = el => cfg.hashes.includes(hashOf(el));
    const found = pool().filter(isTarget);
    if (found.length !== cfg.total) {
      warn(cfg.label + '：找到 ' + found.length + '/' + cfg.total + ' 只目标，未确认状态');
      return false;
    }
    const item = found[0];
    const id = item.id;
    const targetHash = hashOf(item);
    const spot = cfg.spots[targetHash];
    if (!spot) { warn(cfg.label + '：' + targetHash + ' 没有实测落点，停下'); return false; }
    log(cfg.label + '：找到 ' + id + '（' + targetHash + '），点击可见眼珠一次');
    const sent = await clickElement(item, spot.fx, spot.fy);
    if (!sent) { warn(cfg.label + '：点击未派发，停下'); return false; }
    await waitReady(300, 1800);
    const changed = await waitFor(() => {
      const now = document.getElementById(id);
      return !now || !isTarget(now);
    }, 2400, 80);
    if (!changed) { warn(cfg.label + '：点一次后独眼鹿仍在原处，未确认完成，停止重试'); return false; }
    const left = pool().filter(isTarget).length;
    if (left === 0) { ok(cfg.label + '：独眼鹿已消失，任务完成'); return true; }
    warn(cfg.label + '：目标已响应但场上还剩 ' + left + ' 只，未确认完成');
    return false;
  }

  // 每日训练（2026-12-23）：三件器材排在整张地图的固定落点，各点一次即消失。
  // sx/sy 把原生滚动条滑块行程归一化：实拍包围盒竖滑块顶端 139~872（行程 733）、
  // 横滑块左端 39~1067（行程 1028）。fx/fy 是 1584×1019 视口内的实拍落点比例。
  // 证据：12-23 哑铃/实心球/壶铃的点击前、点击后截图（CUA attachments）；只用于尚未点过的页面。
  const DAILY_TRAINING = {
    label: '每日训练',
    targets: [
      {
        label: '哑铃', sx: 503 / 1028, sy: 372 / 733, fx: 765 / 1584, fy: 926 / 1019,
        where: '红桌正下方雪地与草地交界的黑色哑铃',
      },
      {
        label: '实心球', sx: 584 / 1028, sy: 194 / 733, fx: 808 / 1584, fy: 836 / 1019,
        where: '大沼泽池右下岸、横木左边小池右上的棕色缝线球',
      },
      {
        label: '壶铃', sx: 1021 / 1028, sy: 194 / 733, fx: 982 / 1584, fy: 380 / 1019,
        where: '右上草地兔子与野猪之间的黑色带把壶铃',
      },
    ],
  };

  // 每件只派发一次完整指针链；快照有变化才换下一件，点空/无响应立即停，绝不连点。
  async function trainDaily(cfg) {
    await closeScroll();
    for (const t of cfg.targets) {
      checkStop();
      const root = document.scrollingElement || document.documentElement;
      const maxX = Math.max(0, root.scrollWidth - root.clientWidth);
      const maxY = Math.max(0, root.scrollHeight - root.clientHeight);
      window.scrollTo({ left: Math.round(maxX * t.sx), top: Math.round(maxY * t.sy), behavior: 'instant' });
      await sleep(260);
      const px = Math.round(innerWidth * t.fx), py = Math.round(innerHeight * t.fy);
      if (px <= 0 || py <= 0 || px >= innerWidth || py >= innerHeight) {
        warn(cfg.label + ' ' + t.label + '：换算落点 ' + px + ',' + py + ' 不在视口，停下');
        return false;
      }
      const before = snapshot();
      log(cfg.label + ' ' + t.label + '（' + t.where + '）：点一次 ' + px + ',' + py);
      const sent = clickAt(px, py);
      if (!sent) { warn(cfg.label + ' ' + t.label + '：点击未派发，停下'); return false; }
      await waitReady(300, 1800);
      const changed = await waitFor(() => diffCount(before, snapshot()) > 0, 1800, 80);
      if (!changed) { warn(cfg.label + ' ' + t.label + '：点一次无响应，停止重试'); return false; }
      log(cfg.label + ' ' + t.label + '已响应（只点一次）');
      await sleep(180);
    }
    ok(cfg.label + '：三件器材均已单点并得到响应');
    return true;
  }

  // 五根木棒（2026-12-24）：先取右下打火机，再逐根点木棒；每次点火消耗打火机，五根全亮才出礼盒
  // 完成态哈希与坐标来自当天解谜后的真实 DOM；初始木棒/打火机贴图未单独抓到，按可交互 DOM 的百分比落点查找
  const FIRESTICKS = {
    'firesticks-hint': {
      label: '打火机点五根木棒',
      lighter: [0.9708, 0.6728],
      lit: ['2F5CD30F', '37A9CCF3', '0A319AB4'],
      targets: [
        { hash: '2F5CD30F', x: 0.0804375, y: 0.31875, label: '左上' },
        { hash: '0A319AB4', x: 0.1274375, y: 0.34575, label: '左上第二根' },
        { hash: '37A9CCF3', x: 0.5974375, y: 0.24275, label: '上中' },
        { hash: '37A9CCF3', x: 0.3474375, y: 0.68275, label: '下左' },
        { hash: '2F5CD30F', x: 0.5974375, y: 0.72575, label: '下右' },
      ],
    },
  };

  // 从行内 style 读元素在面板里的百分比矩形，不依赖当前缩放或滚动位置
  function pctBox(el) {
    const s = (el && el.getAttribute && el.getAttribute('style')) || '';
    const num = k => {
      const m = s.match(new RegExp('(?:^|;)\\s*' + k + ':\\s*([\\d.]+)%'));
      return m ? parseFloat(m[1]) / 100 : NaN;
    };
    const box = { left: num('left'), top: num('top'), width: num('width'), height: num('height') };
    if (![box.left, box.top, box.width, box.height].every(Number.isFinite) || box.width <= 0 || box.height <= 0) return null;
    box.right = box.left + box.width;
    box.bottom = box.top + box.height;
    return box;
  }

  function interactiveNow(el) {
    if (!el) return false;
    const s = (el.getAttribute && el.getAttribute('style')) || '';
    if (/pointer-events:\s*all/.test(s)) return true;
    if (/pointer-events:\s*none/.test(s)) return false;
    try { return getComputedStyle(el).pointerEvents !== 'none'; } catch (e) { return false; }
  }

  // findInteractiveNear 在指定百分比落点附近选可交互元素，跳过已点亮贴图和指定元素
  function findInteractiveNear(nx, ny, skipHashes) {
    let best = null;
    for (const el of pool()) {
      if (!interactiveNow(el) || skipHashes.includes(hashOf(el))) continue;
      const b = pctBox(el);
      if (!b) continue;
      const dx = Math.max(b.left - nx, 0, nx - b.right);
      const dy = Math.max(b.top - ny, 0, ny - b.bottom);
      if (dx > 0.018 || dy > 0.018) continue;
      const d = Math.hypot(b.left + b.width / 2 - nx, b.top + b.height / 2 - ny);
      if (!best || d < best.d) best = { el, box: b, d };
    }
    return best;
  }

  const litTorchAt = (cfg, t) => pool().find(el => {
    if (hashOf(el) !== t.hash) return false;
    const b = pctBox(el);
    return !!b && Math.hypot(b.left + b.width / 2 - t.x, b.top + b.height / 2 - t.y) < 0.012;
  });

  async function igniteSticks(cfg) {
    await closeScroll();
    const leftTargets = () => cfg.targets.filter(t => !litTorchAt(cfg, t));
    if (!leftTargets().length) {
      ok(cfg.label + '：五根木棒已全部点燃，无需重复操作');
      return true;
    }
    let held = false;
    for (let guard = 0; guard < cfg.targets.length + 1; guard++) {
      checkStop();
      const left = leftTargets();
      if (!left.length) {
        ok(cfg.label + '：五根木棒全部点燃，桌上应已出现礼物盒');
        return true;
      }
      if (!held) {
        const pick = findInteractiveNear(cfg.lighter[0], cfg.lighter[1], cfg.lit);
        if (!pick) { warn(cfg.label + '：右下没找到可交互的打火机，未点亮 ' + left.length + ' 根，停手'); return false; }
        const id = pick.el.id, before = hashOf(pick.el);
        const fx = Math.min(0.8, Math.max(0.2, (cfg.lighter[0] - pick.box.left) / pick.box.width));
        const fy = Math.min(0.8, Math.max(0.2, (cfg.lighter[1] - pick.box.top) / pick.box.height));
        log(cfg.label + '：点打火机 ' + id + '（' + before + '）');
        const sent = await clickElement(pick.el, fx, fy);
        if (!sent) { warn(cfg.label + '：打火机点击未派发，停手'); return false; }
        await waitReady(300, 1800);
        const picked = await waitFor(() => {
          const now = document.getElementById(id);
          return !now || hashOf(now) !== before || !interactiveNow(now);
        }, 1800, 80);
        if (!picked) { warn(cfg.label + '：点打火机后原物件未消失或变化，未确认拿到，停手'); return false; }
        held = true;
        log(cfg.label + '：已拿到打火机');
      }
      const t = left[0];
      const stick = findInteractiveNear(t.x, t.y, cfg.lit);
      if (!stick) { warn(cfg.label + '：' + t.label + '没找到可交互木棒，停手'); return false; }
      const sid = stick.el.id, sb = pctBox(stick.el);
      const fx = Math.min(0.8, Math.max(0.2, (t.x - sb.left) / sb.width));
      const fy = Math.min(0.8, Math.max(0.2, (t.y - sb.top) / sb.height));
      log(cfg.label + '：用打火机点' + t.label + '木棒 ' + sid + '（' + hashOf(stick.el) + '）');
      const sent = await clickElement(stick.el, fx, fy);
      if (!sent) { warn(cfg.label + '：' + t.label + '木棒点击未派发，停手'); return false; }
      held = false;
      await waitReady(300, 1800);
      const lit = await waitFor(() => !!litTorchAt(cfg, t), 2400, 80);
      if (!lit) { warn(cfg.label + '：' + t.label + '点后未出现已点燃贴图 ' + t.hash + '，未确认成功，停止重试'); return false; }
      ok(cfg.label + '：' + t.label + '已点燃（' + leftTargets().length + ' 根未完成）');
    }
    warn(cfg.label + '：循环上限内仍未确认全部点燃');
    return false;
  }

  // ---------------------------------------------------------------- 12-25 换位鹅人
  // 状态来自实机 Console 前后对照：E65B8A7B 点后换为 0DFA9B9C，随后同一贴图依次换到六个位置；
  // 第七次点击后鹅人消失，烛台点亮、伍迪和新礼盒出现。位置与贴图均按观察值匹配，不猜图。
  const GOOSE_SWAP = {
    label: '松树旁的鹅人',
    hintKey: 'woodie-hint',
    settle: 7000,
    stable: 300,
    states: [
      { hash: 'E65B8A7B', left: 61.1, top: 18.2 },
      { hash: '0DFA9B9C', left: 55.4, top: 24.4 },
      { hash: '0DFA9B9C', left: 58.1, top: 33.4 },
      { hash: '0DFA9B9C', left: 71.7, top: 36.5 },
      { hash: '0DFA9B9C', left: 51.3, top: 45.3 },
      { hash: '0DFA9B9C', left: 39.7, top: 57.4 },
      { hash: '0DFA9B9C', left: 47.4, top: 69.4 },
    ],
    ready: {
      candle: { hash: 'B0C07555', left: 50.6, top: 47.45 },
      gift: { hash: '96E74EF1', left: 47.6, top: 47.3 },
      woody: { hash: '7D2A2130', left: 52, top: 59.5 },
    },
  };
  const gooseRuntime = { busy: false };

  // gooseAt 判断贴图哈希和面板百分比位置是否与实机记录一致
  function gooseAt(el, spec) {
    if (!el || hashOf(el) !== spec.hash) return false;
    const b = pctBox(el);
    return !!b && Math.abs(b.left * 100 - spec.left) <= 0.06 && Math.abs(b.top * 100 - spec.top) <= 0.06;
  }

  // gooseSurvey 只读少量已知贴图，返回当前可恢复的换位阶段或完成形态
  function gooseSurvey() {
    const known = new Set(GOOSE_SWAP.states.map(s => s.hash));
    const birds = pool().filter(e => known.has(hashOf(e))).map(e => ({ id: e.id, el: e, hash: hashOf(e), box: pctBox(e) }));
    let stage = -1;
    if (birds.length === 1) stage = GOOSE_SWAP.states.findIndex(s => gooseAt(birds[0].el, s));
    const parts = {};
    for (const [name, spec] of Object.entries(GOOSE_SWAP.ready)) {
      const hits = pool().filter(e => gooseAt(e, spec));
      parts[name] = hits.length === 1 ? hits[0] : null;
      parts[name + 'Count'] = hits.length;
    }
    const gift = parts.gift, woody = parts.woody, candle = parts.candle;
    if (birds.length === 1 && stage >= 0) return { kind: 'stage', stage, bird: birds[0], gift, woody, candle };
    if (birds.length === 0 && gift && woody && candle) return { kind: 'ready', stage: GOOSE_SWAP.states.length, gift, woody, candle };
    if (birds.length === 0 && !gift && woody && candle) return { kind: 'done-no-gift', stage: GOOSE_SWAP.states.length, gift: null, woody, candle };
    if (birds.length === 0 && (woody || candle || parts.giftCount || parts.woodyCount || parts.candleCount)) return { kind: 'incomplete', stage: -1, gift, woody, candle };
    return { kind: birds.length > 1 ? 'ambiguous' : 'unknown', stage: -1, birds, gift, woody, candle };
  }

  // gooseArtifactsPresent 用今日独有的贴图识别页面
  function gooseArtifactsPresent() {
    const marks = new Set(['E65B8A7B', '0DFA9B9C', GOOSE_SWAP.ready.candle.hash, GOOSE_SWAP.ready.gift.hash, GOOSE_SWAP.ready.woody.hash]);
    return pool().some(e => marks.has(hashOf(e)));
  }

  // gooseExpected 检查状态是否正好是点击后的下一形态
  function gooseExpected(s, next) {
    return next < GOOSE_SWAP.states.length ? s.kind === 'stage' && s.stage === next : s.kind === 'ready';
  }

  // gooseSwap 从当前可辨识阶段继续，每次点击后必须确认下一位置；无变化或未知排列立刻停手
  async function gooseSwap() {
    const cfg = GOOSE_SWAP;
    if (gooseRuntime.busy) { warn('鹅人流程正在运行，先等本次确认结束'); return { ok: false, status: 'busy', clicks: 0 }; }
    gooseRuntime.busy = true;
    let clicks = 0;
    try {
      await closeScroll();
      await waitReady(300, cfg.settle);
      let state = gooseSurvey();
      if (state.kind === 'ready') {
        log('页面已是完成形态，不再点击');
        return { ok: true, status: 'ready-unverified', clicks: 0, accepted: state.stage };
      }
      if (state.kind === 'done-no-gift') {
        log('页面已完成且桌面没有新礼盒，不再点击');
        return { ok: true, status: 'already-done', clicks: 0, accepted: state.stage };
      }
      if (state.kind !== 'stage') { warn('鹅人排列无法唯一识别（' + state.kind + '），未点击'); return { ok: false, status: state.kind, clicks }; }
      if (state.stage > 0) log('识别到部分进度：已换位 ' + state.stage + '/7 次，从当前位置继续');
      while (state.kind === 'stage') {
        checkStop();
        const before = state, next = before.stage + 1;
        const el = document.getElementById(before.bird.id);
        if (!el || !gooseAt(el, cfg.states[before.stage])) { warn('鹅人节点或位置在点击前已变化，停手'); return { ok: false, status: 'unexpected', clicks, accepted: before.stage }; }
        const sent = await clickElement(el);
        clicks++;
        log('点击' + (before.stage === 0 ? '松树旁的初始鹅人' : '已刷新鹅人') + '（已完成 ' + before.stage + '/7）');
        if (!sent) { warn('鹅人点击未派发，停手且不重试'); return { ok: false, status: 'dispatch-failed', clicks, accepted: before.stage }; }
        await waitFor(() => {
          if (document.body.classList.contains('loading')) return false;
          return gooseExpected(gooseSurvey(), next);
        }, cfg.settle, 80);
        await sleep(cfg.stable);
        const after = gooseSurvey();
        if (!gooseExpected(after, next)) {
          const same = after.kind === 'stage' && after.stage === before.stage;
          warn('第 ' + (before.stage + 1) + ' 次点击后' + (same ? '无变化' : '未到预期换位（' + after.kind + '）') + '，已停手，不补点');
          return { ok: false, status: same ? 'no-change' : 'unexpected', clicks, accepted: before.stage };
        }
        if (next < cfg.states.length) {
          const pos = cfg.states[next];
          ok('第 ' + next + '/7 次确认：' + pos.hash + ' 换到 ' + pos.left + '%,' + pos.top + '%');
        }
        state = after;
      }
      ok('7 次全部确认：伍迪在火堆旁，新礼盒在桌上');
      return { ok: true, status: 'ready', clicks, accepted: 7 };
    } finally { gooseRuntime.busy = false; }
  }

  // ---------------------------------------------------------------- 12-26 斧头砍褐色树丛
  // 实机 12 次正常点击的响应：先取 3F54EECD 斧头（点后消失即手持），再点褐色树丛。
  // 每次挥中，服务端将一棵 7556D61F 换为 F6127831 树桩、同 id 斧头刷新到新位置；六棵后斧头不再刷新，
  // 烛台点亮、桌上出现唯一礼盒 410000200（6A4DC8C8），页面脚本调用 Gift.play 播放动画。
  // 树冠与已有树桩/其他目标重叠时，点击中心可能砍到同片另一棵；以树数减一、树桩数加一验收，不绑定被点 id。
  const HATCHET_COPSE = {
    label: '斧头砍褐色树丛',
    hintKey: 'wendy-hint',
    settle: 5000,
    poll: 80,
    axe: '3F54EECD',
    tree: '7556D61F',
    stump: 'F6127831',
    trees: 6,
    litCandle: 'B0C07555',
    gift: '6A4DC8C8',
    // 五次砍倒后斧头刷新位置（百分比左上角）；仅作日志/离线回放依据，运行时不靠坐标猜。
    axeSpawns: [[9, 42.2], [81.3, 29], [30, 76], [61.4, 72.4], [81.3, 29], [9, 42.2]],
  };
  const hatchetRuntime = { busy: false, observedCompletion: false, axePicks: 0, chops: 0, clicks: 0 };

  // hatchetSurvey 只读页面现有节点，按实机贴图和计数分类；新页面不通过坐标或 id 猜目标。
  function hatchetSurvey() {
    const all = pool(), cfg = HATCHET_COPSE;
    const axe = [], trees = [], stumps = [], gifts = [];
    let lit = false;
    for (const e of all) {
      switch (hashOf(e)) {
        case cfg.axe: axe.push(e); break;
        case cfg.tree: trees.push(e); break;
        case cfg.stump: stumps.push(e); break;
        case cfg.gift: gifts.push(e); break;
        case cfg.litCandle: lit = true; break;
      }
    }
    const gift = gifts.length === 1 ? gifts[0] : null;
    let kind = 'unknown';
    if (trees.length === 0 && stumps.length === cfg.trees && axe.length === 0 && gifts.length === 1 && lit) kind = 'ready';
    else if (trees.length === 0 && stumps.length === cfg.trees && axe.length === 0 && gifts.length === 0 && lit) kind = 'done-no-gift';
    else if (trees.length >= 1 && trees.length <= cfg.trees && trees.length + stumps.length === cfg.trees && axe.length <= 1) kind = 'active';
    else if (axe.length > 1 || trees.length + stumps.length > cfg.trees || trees.length > cfg.trees || stumps.length > cfg.trees || gifts.length > 1) kind = 'ambiguous';
    return { kind, axe, trees, stumps, gifts, gift, lit };
  }

  // hatchetArtifactsPresent 认出今日页面独有贴图。
  function hatchetArtifactsPresent() {
    const marks = new Set([HATCHET_COPSE.axe, HATCHET_COPSE.tree, HATCHET_COPSE.stump, HATCHET_COPSE.gift]);
    return pool().some(e => marks.has(hashOf(e)));
  }

  function hatchetSummary(s) { return { kind: s.kind, axe: s.axe.length, trees: s.trees.length, stumps: s.stumps.length, gifts: s.gifts.length, lit: s.lit }; }

  // hatchetCopse 逐轮取斧、挥砍并等服务器形态验收；任一轮未确认就停手，绝不盲目补点。
  async function hatchetCopse() {
    const cfg = HATCHET_COPSE, rt = hatchetRuntime;
    if (rt.busy) { warn('斧头流程正在运行，先等本次确认结束'); return { ok: false, status: 'busy', chops: rt.chops }; }
    if (rt.observedCompletion) { log('本页已确认砍完六棵；不重复操作'); return { ok: true, status: 'already-solved', chops: rt.chops }; }
    rt.busy = true;
    try {
      await closeScroll();
      await waitReady(300, cfg.settle);
      let s = hatchetSurvey();
      if (s.kind === 'ready') { log('页面已是完成形态，不再点击'); return { ok: true, status: 'ready-unverified', chops: 0 }; }
      if (s.kind === 'done-no-gift') { log('页面六棵已倒且没有新礼盒，不再点击'); return { ok: true, status: 'already-done', chops: 0 }; }
      if (s.kind !== 'active') { warn('斧头任务形态无法识别（' + s.kind + '），未点击：' + JSON.stringify(hatchetSummary(s))); return { ok: false, status: s.kind, chops: 0 }; }
      if (s.stumps.length > 0) log('识别到部分进度：已倒 ' + s.stumps.length + '/6 棵，从当前页面继续');
      while (s.kind === 'active' && s.trees.length > 0) {
        checkStop();
        if (s.axe.length === 1) {
          const axeEl = s.axe[0], axeId = axeEl.id;
          const sentAxe = await clickElement(axeEl); rt.clicks++;
          if (!sentAxe) { warn('斧头点击未派发，停手且不重试'); return { ok: false, status: 'axe-dispatch-failed', chops: rt.chops }; }
          const took = await waitFor(() => { const q = hatchetSurvey(); return q.kind !== 'ambiguous' && q.axe.length === 0; }, cfg.settle, cfg.poll);
          s = hatchetSurvey();
          if (!took || s.axe.length !== 0 || s.kind === 'ambiguous') { warn('点斧头后未确认拿起（可能服务器未回包或页面改版），停手且不补点'); return { ok: false, status: 'axe-not-taken', chops: rt.chops }; }
          rt.axePicks++;
          log('拿起第 ' + rt.axePicks + ' 把斧头（' + axeId + '，斧头已从地图消失）');
        } else if (s.axe.length !== 0) { warn('斧头数量异常，停手'); return { ok: false, status: 'ambiguous-axe', chops: rt.chops }; }
        if (s.kind !== 'active' || s.trees.length === 0) break;
        const beforeTrees = s.trees.length, beforeStumps = s.stumps.length;
        const target = s.trees[0];
        const sentTree = await clickElement(target); rt.clicks++;
        if (!sentTree) { warn('褐色树点击未派发，停手且不重试'); return { ok: false, status: 'tree-dispatch-failed', chops: rt.chops }; }
        await waitFor(() => { const q = hatchetSurvey(); return q.kind === 'ready' || q.kind === 'done-no-gift' || q.kind === 'ambiguous' || (q.kind === 'active' && q.trees.length === beforeTrees - 1 && q.stumps.length === beforeStumps + 1); }, cfg.settle, cfg.poll);
        s = hatchetSurvey();
        const fell = s.trees.length === beforeTrees - 1 && s.stumps.length === beforeStumps + 1;
        if (s.kind === 'ambiguous' || !fell) { warn('点击褐色树后未确认倒下一棵（树 ' + beforeTrees + '→' + s.trees.length + '，桩 ' + beforeStumps + '→' + s.stumps.length + '），停手且不补点'); return { ok: false, status: 'chop-unconfirmed', chops: rt.chops }; }
        rt.chops++;
        ok('第 ' + rt.chops + '/6 棵倒下：树 ' + s.trees.length + ' / 桩 ' + s.stumps.length + ' / 斧头 ' + s.axe.length);
        if (s.kind === 'ready' || s.kind === 'done-no-gift') break;
      }
      s = hatchetSurvey();
      if (s.kind !== 'ready' || !s.gift) { warn('六轮结束但未达到实机完成形态：' + JSON.stringify(hatchetSummary(s))); return { ok: false, status: 'incomplete', chops: rt.chops }; }
      rt.observedCompletion = true;
      ok('完成形态已确认：六棵树桩、无斧头、烛台点亮、桌上唯一礼盒');
      return { ok: true, status: 'ready', chops: rt.chops, axePicks: rt.axePicks };
    } finally { rt.busy = false; }
  }

  window.hatchetCopse = hatchetCopse;
  window.hatchetState = hatchetSurvey;
  // 12-27 WX-78。图片名末七位与4000×4000地图左上角坐标来自当日实测。
  const WX_PARTS = [
    ['双腿', '95FC147', 2360, 1640],
    ['躯干', '2D66EF6', 3660, 992],
    ['手', 'FCEE278', 2920, 1024],
    ['手', '03B9703', 3708, 2584],
    ['头部', '924B42F', 1520, 1008],
  ];
  const wx = { active: false, busy: false };

  // wxSurvey 只认原图、原位。位掩码按双腿、躯干、两只手、头部排列。
  function wxSurvey() {
    const map = document.getElementById('openmap');
    const parts = Array(5).fill(null), gifts = [];
    let mask = 0, invalid = false;
    if (!map) return { mask, parts, gifts, invalid: true };
    const m = map.getBoundingClientRect();
    if (!m.width || !m.height) return { mask, parts, gifts, invalid: true };
    for (const el of map.querySelectorAll('.dynamic-element')) {
      if (['table', 'scroll', 'book', 'candle', 'inkpot', 'quill'].includes(el.id)) continue;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const x = (r.x - m.x) * 4000 / m.width, y = (r.y - m.y) * 4000 / m.height;
      const w = r.width * 4000 / m.width, h = r.height * 4000 / m.height;
      // 实测带蝴蝶结的机器人礼盒宽66，覆盖桌面点(1940,1950)。
      if (Math.abs(w - 66) <= 1 && x < 1940 && x + w > 1940 && y < 1950 && y + h > 1950) gifts.push(el);
      const image = getComputedStyle(el).backgroundImage || '';
      const i = WX_PARTS.findIndex(p => image.endsWith(p[1] + '")'));
      if (i < 0) continue;
      if (parts[i] || Math.abs(x - WX_PARTS[i][2]) > 1 || Math.abs(y - WX_PARTS[i][3]) > 1) invalid = true;
      parts[i] = el;
      mask |= 1 << i;
    }
    return { mask, parts, gifts, invalid };
  }

  function wxPresent() {
    if (wx.active) return true;
    const s = wxSurvey();
    wx.active = !!(s.mask || s.gifts.length || hintLines().includes('照着说明书来探索'));
    return wx.active;
  }

  // wxAssemble 允许任一只手先完成，每次只接受预期的单件消失。
  async function wxAssemble() {
    if (wx.busy || !wxPresent()) return false;
    wx.busy = true;
    try {
      await closeScroll();
      if (document.getElementById('openscroll')?.dataset?.visible === 'true') return false;
      let s = wxSurvey();
      while (!s.invalid && !s.gifts.length && [31, 30, 28, 24, 20, 16].includes(s.mask)) {
        checkStop();
        const i = s.parts.findIndex(Boolean);
        const next = s.mask & ~(1 << i);
        log('组装WX-78：' + WX_PARTS[i][0]);
        if (!await clickElement(s.parts[i])) return false;
        const changed = await waitFor(() => {
          checkStop();
          if (document.body.classList.contains('loading')) return false;
          const q = wxSurvey();
          return q.invalid || q.mask !== s.mask || q.gifts.length;
        }, 6000, 150);
        s = wxSurvey();
        if (!changed || s.invalid || s.mask !== next || (next && s.gifts.length)) break;
        if (!next) {
          await waitFor(() => wxSurvey().gifts.length > 0, 4000, 150);
          s = wxSurvey();
          if (!s.invalid && !s.mask && s.gifts.length === 1) return true;
          break;
        }
      }
      warn('零件或礼盒状态未确认，已停止。若已完成，请查Klei交易记录。');
      return false;
    } finally { wx.busy = false; }
  }

  // ---------------------------------------------------------------- 12-28 气球堆
  // 实机：11 个瘪气球前缀 62B605D0，每只都要多次点击；点后等 body.loading 结束，仍瘪继续同一只，
  // 变 A8199B7D 立刻停手；另有浮动 D650719A 只作完成标志，绝不点击。
  const BALLOONS = {
    label: '吹起11个气球',
    deflatedPrefix: '62B605D0',
    inflated: 'A8199B7D',
    floater: 'D650719A',
    count: 11,
    oldGift: '681C6A28',
    candle: 'B0C07555',
    wes: '0D41C80C',
    gift: { hash: '3E523DE7', left: 47.6, top: 47.3 },
  };
  const balloonRuntime = { busy: false, observedCompletion: false, clicks: 0, completed: 0 };

  function balloonMap() { return document.getElementById('openmap'); }

  function balloonEls() {
    const map = balloonMap();
    return map && typeof map.querySelectorAll === 'function' ? [...map.querySelectorAll('.dynamic-element')] : [];
  }

  // balloonGiftAt 只认今日新礼盒的贴图和实机百分比位置，旧机器人礼盒 681C6A28 不在此列。
  function balloonGiftAt(el) {
    const b = pctBox(el);
    return !!b && Math.abs(b.left * 100 - BALLOONS.gift.left) <= 0.12 && Math.abs(b.top * 100 - BALLOONS.gift.top) <= 0.12;
  }

  // balloonScan 只读 #openmap 内的动态元素；每个完成气球对应 1 个 A8199B7D + 1 个 D650719A。
  function balloonScan() {
    const map = balloonMap();
    const all = balloonEls();
    const deflated = [], inflated = [], floaters = [], gifts = [], oldGifts = [], candles = [], wes = [];
    for (const el of all) {
      const h = hashOf(el);
      if (h.startsWith(BALLOONS.deflatedPrefix)) deflated.push(el);
      else if (h === BALLOONS.inflated) inflated.push(el);
      else if (h === BALLOONS.floater) floaters.push(el);
      else if (h === BALLOONS.gift.hash) gifts.push(el);
      else if (h === BALLOONS.oldGift) oldGifts.push(el);
      else if (h === BALLOONS.candle) candles.push(el);
      else if (h === BALLOONS.wes) wes.push(el);
    }
    const gift = gifts.length === 1 && balloonGiftAt(gifts[0]) ? gifts[0] : null;
    const candle = candles.length === 1 ? candles[0] : null;
    const wesEl = wes.length === 1 ? wes[0] : null;
    const pairsOk = !!map && inflated.length === floaters.length && inflated.length + deflated.length === BALLOONS.count;
    let kind = 'unknown';
    if (!map) kind = 'invalid-map';
    else if (!pairsOk || gifts.length > 1) kind = 'ambiguous';
    else if (deflated.length > 0) kind = gifts.length ? 'ambiguous' : 'active';
    else if (deflated.length === 0 && inflated.length === BALLOONS.count && floaters.length === BALLOONS.count) {
      if (gifts.length === 1 && gift && candle && wesEl) kind = 'ready';
      else if (gifts.length === 0 && candle && wesEl) kind = 'done-no-gift';
      else kind = 'incomplete';
    }
    return { kind, map, deflated, inflated, floaters, gifts, gift, oldGifts, candles, candle, wes, wesEl };
  }

  // balloonPresent 必须在 wxPresent 前判断；残留的旧机器人礼盒 681C6A28 本身不算气球标记。
  function balloonPresent() {
    if (balloonEls().some(e => {
      const h = hashOf(e);
      return h.startsWith(BALLOONS.deflatedPrefix) || h === BALLOONS.inflated || h === BALLOONS.floater || h === BALLOONS.gift.hash;
    })) return true;
    const text = hintLines();
    return text.includes('泄了气') || text.includes('充太满');
  }

  function balloonSurvey() {
    const s = balloonScan();
    return {
      kind: s.kind,
      deflated: s.deflated.length,
      inflated: s.inflated.length,
      floaters: s.floaters.length,
      gifts: s.gifts.length,
      oldGifts: s.oldGifts.length,
      candles: s.candles.length,
      wes: s.wes.length,
      giftId: s.gift ? s.gift.id : null,
      observedCompletion: balloonRuntime.observedCompletion,
      clicks: balloonRuntime.clicks,
      completed: balloonRuntime.completed,
    };
  }

  // isMapPanel 只认当前 #openmap 内的 .panel-background；实机动态元素 pointer-events:none，最上层命中的是它。
  function isMapPanel(e) {
    if (!e || !e.classList || !e.classList.contains('panel-background')) return false;
    const map = balloonMap();
    if (!map) return false;
    if (typeof map.contains === 'function') return map.contains(e);
    if (typeof e.closest === 'function') return e.closest('#openmap') === map;
    return false;
  }

  // solveBalloons 允许部分进度续跑；每只点后必须等 body.loading 结束，超时、异常或 stop 立即停手。
  async function solveBalloons() {
    const rt = balloonRuntime, maxPer = CFG.balloonMaxClicks;
    if (rt.busy) { warn('气球流程正在运行，先等本次确认结束'); return { ok: false, status: 'busy', clicks: rt.clicks, completed: rt.completed }; }
    if (rt.observedCompletion) { log('本页已确认11个气球全部吹起；不重复操作'); return { ok: true, status: 'already-solved', clicks: rt.clicks, completed: rt.completed }; }
    rt.busy = true;
    try {
      await closeScroll();
      if (document.getElementById('openscroll')?.dataset?.visible === 'true') {
        warn('卷轴未关闭，气球点击会落空，停手'); return { ok: false, status: 'scroll-open', clicks: rt.clicks, completed: rt.completed };
      }
      if (!(await waitFor(() => !document.body.classList.contains('loading'), CFG.balloonSettle, 60))) {
        warn('页面持续 loading，未点击'); return { ok: false, status: 'loading-timeout', clicks: rt.clicks, completed: rt.completed };
      }
      let state = balloonScan();
      if (state.kind === 'ready') {
        log('页面已是完成形态，不再点击');
        return { ok: true, status: 'ready-unverified', clicks: rt.clicks, completed: rt.completed };
      }
      if (state.kind === 'done-no-gift') {
        log('页面气球已完成且没有新礼盒，不再点击');
        return { ok: true, status: 'already-done', clicks: rt.clicks, completed: rt.completed };
      }
      if (state.kind !== 'active') {
        warn('气球形态无法唯一识别（' + state.kind + '），未点击：' + JSON.stringify(balloonSurvey()));
        return { ok: false, status: state.kind, clicks: rt.clicks, completed: rt.completed };
      }
      if (state.inflated.length) log('识别到部分进度：已吹起 ' + state.inflated.length + '/11 只，从当前页面继续');
      while (state.kind === 'active') {
        checkStop();
        const target = state.deflated[0];
        const id = target.id;
        const wasDeflated = state.deflated.length, wasInflated = state.inflated.length, wasFloaters = state.floaters.length;
        let attempts = 0;
        while (true) {
          checkStop();
          const cur = document.getElementById(id);
          if (!cur) { warn('气球 ' + id + ' 在点击前消失，停手'); return { ok: false, status: 'missing-target', clicks: rt.clicks, completed: rt.completed }; }
          const h = hashOf(cur);
          if (h === BALLOONS.inflated) break;
          if (!h.startsWith(BALLOONS.deflatedPrefix)) { warn('气球 ' + id + ' 变为非预期贴图 ' + h + '，停手'); return { ok: false, status: 'unexpected', clicks: rt.clicks, completed: rt.completed }; }
          if (attempts >= maxPer) { warn('气球 ' + id + ' 点满单只上限 ' + maxPer + ' 次仍未吹起，停手；已吹起 ' + state.inflated.length + '/11 只'); return { ok: false, status: 'max-clicks', clicks: rt.clicks, completed: rt.completed }; }
          if (document.body.classList.contains('loading') && !(await waitFor(() => !document.body.classList.contains('loading'), CFG.balloonSettle, 60))) {
            warn('气球 ' + id + ' 点击前页面持续 loading，停手不补点'); return { ok: false, status: 'loading-timeout', clicks: rt.clicks, completed: rt.completed };
          }
          const sent = attempts >= 6 ? await clickElement(cur, 0.45, 0.87) : await clickElement(cur);
          attempts++; rt.clicks++;
          if (!sent) { warn('气球 ' + id + ' 点击未派发，停手且不重试'); return { ok: false, status: 'dispatch-failed', clicks: rt.clicks, completed: rt.completed }; }
          const reacted = await waitFor(() => {
            if (document.body.classList.contains('loading')) return true;
            const now = document.getElementById(id);
            return !now || !hashOf(now).startsWith(BALLOONS.deflatedPrefix);
          }, 1600, 40);
          if (!reacted) { warn('气球 ' + id + ' 点击后无 loading 也无状态变化，停手'); return { ok: false, status: 'no-response', clicks: rt.clicks, completed: rt.completed }; }
          if (document.body.classList.contains('loading')) {
            const idle = await waitFor(() => !document.body.classList.contains('loading'), CFG.balloonSettle, 60);
            if (!idle) { warn('气球 ' + id + ' 点击后 body.loading 超时未结束，停手且不补点'); return { ok: false, status: 'loading-timeout', clicks: rt.clicks, completed: rt.completed }; }
          }
          await sleep(120);
          if (document.body.classList.contains('loading')) {
            const idleAgain = await waitFor(() => !document.body.classList.contains('loading'), CFG.balloonSettle, 60);
            if (!idleAgain) { warn('气球 ' + id + ' 点击后 body.loading 超时未结束，停手且不补点'); return { ok: false, status: 'loading-timeout', clicks: rt.clicks, completed: rt.completed }; }
          }
          const now = document.getElementById(id);
          if (!now) { warn('气球 ' + id + ' 点击后消失，状态异常，停手'); return { ok: false, status: 'missing-target', clicks: rt.clicks, completed: rt.completed }; }
          const afterHash = hashOf(now);
          if (afterHash === BALLOONS.inflated) break;
          if (afterHash.startsWith(BALLOONS.deflatedPrefix)) {
            if (attempts >= maxPer) { warn('气球 ' + id + ' 点满单只上限 ' + maxPer + ' 次仍瘪着，停手；已吹起 ' + state.inflated.length + '/11 只'); return { ok: false, status: 'max-clicks', clicks: rt.clicks, completed: rt.completed }; }
            await sleep(80);
            continue;
          }
          warn('气球 ' + id + ' 变为非预期贴图 ' + afterHash + '，停手'); return { ok: false, status: 'unexpected', clicks: rt.clicks, completed: rt.completed };
        }
        const expectedDeflated = wasDeflated - 1, expectedInflated = wasInflated + 1, expectedFloaters = wasFloaters + 1;
        const progressed = await waitFor(() => {
          const q = balloonScan();
          return q.deflated.length === expectedDeflated && q.inflated.length === expectedInflated && q.floaters.length === expectedFloaters;
        }, CFG.settle, 60);
        state = balloonScan();
        if (!progressed) { warn('气球 ' + id + ' 变 A8199B7D 后数量未按预期更新（瘪 ' + state.deflated.length + ' / 升起 ' + state.inflated.length + ' / 浮动 ' + state.floaters.length + '），停手'); return { ok: false, status: 'unexpected-progress', clicks: rt.clicks, completed: rt.completed }; }
        rt.completed++;
        log('气球 ' + id + ' 已吹起（本只 ' + attempts + ' 次，共剩 ' + state.deflated.length + ' 只瘪气球）');
        if (!state.deflated.length) {
          await waitFor(() => { const k = balloonScan().kind; return k === 'ready' || k === 'done-no-gift' || k === 'incomplete' || k === 'ambiguous'; }, CFG.balloonSettle, 60);
          state = balloonScan();
          break;
        }
        if (state.kind !== 'active') { warn('气球进度状态异常（' + state.kind + '），停手'); return { ok: false, status: state.kind, clicks: rt.clicks, completed: rt.completed }; }
        await sleep(100);
      }
      if (state.kind !== 'ready') { warn('11个气球已吹起，但完成标志不齐（' + state.kind + '）'); return { ok: false, status: state.kind, clicks: rt.clicks, completed: rt.completed }; }
      rt.observedCompletion = true;
      ok('完成形态已确认：11个A8199B7D、11个D650719A、唯一新礼盒、烛台和韦斯齐全');
      return { ok: true, status: 'ready', clicks: rt.clicks, completed: rt.completed };
    } finally { rt.busy = false; }
  }

  // SPIDER 按实机点击顺序记录贴图和地图百分比，避免把昨天残留的气球当作今日目标。
  const SPIDER = {
    nests: [['EFB307BA', 67.6, 43], ['EFB307BA', 74.1, 38.5], ['99F34074', 77, 38], ['12F29027', 80, 37]],
    queen: ['12FFD228', 76.6, 43],
    kids: [
      ['69BEA180', 67, 45.6], ['18D1772A', 63.1, 36.2], ['69BEA180', 68, 50],
      ['69BEA180', 69.8, 36.2], ['A14779D4', 71.4, 46.2], ['18D1772A', 72.2, 42],
      ['69BEA180', 74, 36], ['A14779D4', 82.5, 47.1], ['18D1772A', 72.2, 33],
      ['69BEA180', 81, 40], ['A14779D4', 84, 42],
    ],
    candle: ['D23E9F4C', 50.6, 47.45],
    lit: ['B0C07555', 50.6, 47.45],
    webber: ['6EF4E1FD', 86.3, 49.3],
    gift: ['DD097A5F', 47.6, 47.6],
  };
  const spiderRuntime = { busy: false, observed: false };

  // spiderPresent 同时支持卷轴文字与地图识别；未知提示键不猜测。
  function spiderPresent() {
    return spiderRuntime.busy || spiderRuntime.observed || hintLines().includes('凑齐一打孩子') ||
      balloonEls().some(e => [SPIDER.queen[0], SPIDER.gift[0]].includes(hashOf(e)));
  }

  // spiderScan 只接受与已验证路径一致的连续进度。
  function spiderScan() {
    const groups = new Map();
    for (const el of balloonEls()) {
      const h = hashOf(el);
      if (!groups.has(h)) groups.set(h, []);
      groups.get(h).push(el);
    }
    const group = h => groups.get(h) || [];
    const find = ([hash, x, y]) => {
      const matches = group(hash).filter(el => {
        const b = pctBox(el);
        return b && Math.abs(b.left * 100 - x) < 0.01 && Math.abs(b.top * 100 - y) < 0.01;
      });
      return matches.length === 1 ? matches[0] : null;
    };
    const countOf = specs => [...new Set(specs.map(a => a[0]))].reduce((n, h) => n + group(h).length, 0);
    const count = countOf(SPIDER.kids);
    const nests = SPIDER.nests.map(find), queen = find(SPIDER.queen);
    const valid = queen && group(SPIDER.queen[0]).length === 1 && nests.every(Boolean) &&
      countOf(SPIDER.nests) === nests.length && count <= SPIDER.kids.length &&
      SPIDER.kids.slice(0, count).every(find);
    const markers = [SPIDER.lit, SPIDER.webber, SPIDER.gift];
    let kind = 'unknown', target = null;
    if (valid && count === SPIDER.kids.length && markers.every(find) && countOf(markers) === 3 && !group(SPIDER.candle[0]).length) {
      kind = 'ready';
    } else if (valid && find(SPIDER.candle) && !countOf(markers)) {
      kind = count === SPIDER.kids.length ? 'queen' : 'nest';
      target = kind === 'queen' ? queen : nests[Math.floor(count / 3)];
    }
    return { count, kind, target };
  }

  function spiderState() {
    const { count, kind } = spiderScan();
    return { count, kind, ...spiderRuntime };
  }

  const spiderIdle = () => !document.body.classList.contains('loading') &&
    document.getElementById('openscroll')?.dataset?.visible !== 'true';

  // spiderClick 使用实测的贴图内落点，滚动后重新核对状态和遮挡。
  async function spiderClick(s) {
    const el = s.target;
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    await sleep(120);
    const now = spiderScan();
    if (!running || !spiderIdle() || now.target !== el || now.count !== s.count || now.kind !== s.kind) return false;
    const r = el.getBoundingClientRect();
    const x = r.x + r.width * (s.kind === 'queen' ? 0.42 : s.kind === 'nest' ? 0.41 : 0.5);
    const y = r.y + r.height * (s.kind === 'nest' ? [0.65, 0.64, 0.41, 0.63][Math.floor(s.count / 3)] : s.kind === 'queen' ? 0.41 : 0.5);
    const top = document.elementsFromPoint(x, y)[0];
    return r.width > 1 && r.height > 1 && (top === el || isMapPanel(top)) && clickAt(x, y);
  }

  // spiderSolve 每步只派发一次，等新增一只或女王完成标志，超时不补点。
  async function spiderSolve() {
    const rt = spiderRuntime;
    if (rt.busy || !running) return false;
    rt.busy = true;
    try {
      await closeScroll();
      if (!await waitFor(spiderIdle, 15000)) return false;
      for (let i = 0; i <= SPIDER.kids.length; i++) {
        const s = spiderScan();
        if (s.kind === 'ready') return rt.observed;
        if (!s.target || !await spiderClick(s)) return false;
        const queen = s.kind === 'queen';
        const changed = await waitFor(() => {
          if (!running) return true;
          if (!spiderIdle()) return false;
          const next = spiderScan();
          return queen ? next.kind === 'ready' : next.count !== s.count || next.kind !== s.kind;
        }, 20000, 100);
        if (!changed || !running) return false;
        const next = spiderScan();
        if (queen) {
          rt.observed = next.kind === 'ready';
          return rt.observed;
        }
        if (next.count !== s.count + 1 || !['nest', 'queen'].includes(next.kind)) return false;
        log('本题新增蜘蛛：' + next.count + '/' + SPIDER.kids.length);
      }
      return false;
    } finally { rt.busy = false; }
  }

  // WOBY 使用12月30日实测的地图百分比，顺序与投喂记录一致。
  const WOBY = {
    dog: '15480BA5', gift: 'B841BC02',
    food: [
      ['A9CE6348', 41.9, 86.6], ['AD04C3A6', 76, 80],
      ['AD04C3A6', 67.3, 55.9], ['AD04C3A6', 80.4, 26],
      ['AD04C3A6', 7, 29], ['A9CE6348', 18, 37],
    ],
  };
  let wobyBusy = false;

  // wobyScan 沃比吃完后相对肉块的贴图左上角偏移为(+24,-12)像素。
  function wobyScan() {
    const dogs = [], gifts = [], food = [];
    const at = (el, x, y) => {
      const b = pctBox(el);
      return b && Math.abs(b.left * 100 - x) < 0.01 && Math.abs(b.top * 100 - y) < 0.01;
    };
    let invalid = false;
    for (const el of balloonEls()) {
      const h = hashOf(el);
      if (h === WOBY.dog) dogs.push(el);
      else if (h === WOBY.gift) gifts.push(el);
      else if (WOBY.food.some(([hash]) => hash === h)) {
        const i = WOBY.food.findIndex(([hash, x, y]) => h === hash && at(el, x, y));
        if (i < 0 || food[i]) invalid = true;
        else food[i] = el;
      }
    }
    const remaining = food.filter(Boolean).length;
    const count = WOBY.food.length - remaining;
    const dog = dogs[0];
    const ready = !remaining && gifts.length === 1 && at(gifts[0], 47.6, 47.6);
    let kind = 'unknown';
    if (!invalid && ready) kind = 'ready';
    else if (!invalid && !gifts.length && remaining && dogs.length === 1 &&
      WOBY.food.every((_, i) => !!food[i] === (i >= count))) {
      const [, x, y] = WOBY.food[count - 1] || [];
      if (count ? at(dog, x + 0.6, y - 0.3) : at(dog, 48, 85.4)) kind = 'active';
    }
    return { kind, remaining, dog, target: food[count], present: !!(dogs.length || gifts.length || remaining >= 2) };
  }

  function wobyState() {
    const { kind, remaining } = wobyScan();
    return { kind, remaining, busy: wobyBusy };
  }

  // wobyClick 滚动后重查位置、遮挡及剩余数量，禁止补点。
  async function wobyClick(state, key) {
    const el = state[key];
    return clickElement(el, 0.5, 0.5, () => {
      const now = wobyScan();
      if (!running || !spiderIdle() || now.kind !== 'active' ||
          now.remaining !== state.remaining || now[key] !== el) return true;
      const r = el.getBoundingClientRect();
      const top = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2)[0];
      return top !== el && !isMapPanel(top);
    });
  }

  // wobySolve 点沃比只需一次，肉块逐个消失且沃比到位后才继续。
  async function wobySolve() {
    if (wobyBusy || !running) return false;
    wobyBusy = true;
    try {
      await closeScroll();
      if (!await waitFor(spiderIdle, 15000)) return false;
      let state = wobyScan();
      if (state.kind !== 'active') return false;
      if (state.remaining === WOBY.food.length) {
        if (!await wobyClick(state, 'dog')) return false;
        await waitReady(1200, 15000);
        if (!running || !spiderIdle()) return false;
        state = wobyScan();
        if (state.kind !== 'active' || state.remaining !== WOBY.food.length) return false;
      }
      while (state.remaining) {
        if (!await wobyClick(state, 'target')) return false;
        const expected = state.remaining - 1;
        const changed = await waitFor(() => {
          if (!running) return true;
          if (!spiderIdle()) return false;
          const next = wobyScan();
          return next.remaining !== state.remaining || next.kind !== 'active';
        }, 20000, 100);
        if (!changed || !running) return false;
        if (!expected) {
          await waitFor(() => !running || (spiderIdle() && wobyScan().kind === 'ready'), 5000, 100);
        }
        state = wobyScan();
        if (!running || !spiderIdle() || state.remaining !== expected ||
            state.kind !== (expected ? 'active' : 'ready')) return false;
        log('沃比还剩' + expected + '块怪物肉');
      }
      return true;
    } finally { wobyBusy = false; }
  }

  const WANDA = {
    tool: 'D0748585', watch: 'EBA6F4CF', gift: 'B84FACAF',
    slots: [[3692,2508], [3200,3680], [3776,956], [404,3216], [1664,1228]]
  };
  let wandaBusy = false;

  // wandaScan 工具包跟随进度移动，怀表按4000像素原图坐标识别。
  function wandaScan() {
    const tools = [], watches = new Map();
    let invalid = false;
    for (const el of balloonEls()) {
      const h = hashOf(el);
      if (h === WANDA.gift) return { kind: 'ready', present: true };
      if (h === WANDA.tool) tools.push(el);
      if (h !== WANDA.watch) continue;
      const b = pctBox(el);
      const i = WANDA.slots.findIndex(([x,y]) => b &&
        Math.abs(b.left * 4000 - x) < 0.5 && Math.abs(b.top * 4000 - y) < 0.5);
      if (i < 0 || watches.has(i)) invalid = true;
      watches.set(i, el);
    }
    const remaining = watches.size;
    const target = tools[0] || watches.get(Math.min(...watches.keys()));
    const kind = !invalid && tools.length <= 1 && remaining ? 'active' : 'unknown';
    return { kind, remaining, target, tool: !!tools.length, present: !!(remaining || tools.length) };
  }

  function wandaState() {
    const { kind, remaining, tool } = wandaScan();
    return { kind, remaining, tool, busy: wandaBusy };
  }

  // wandaSolve 每轮先取工具再修表，礼盒可能在第五只表之前出现。
  async function wandaSolve() {
    if (wandaBusy || !running) return false;
    wandaBusy = true;
    try {
      await closeScroll();
      if (!await waitFor(spiderIdle, 15000)) return false;
      let state = wandaScan();
      for (let step = 0; step < 10 && state.kind === 'active'; step++) {
        const el = state.target;
        if (!await clickElement(el, 0.5, 0.5, () => {
          const now = wandaScan();
          if (!running || !spiderIdle() || now.kind !== 'active' ||
              now.target !== el || now.remaining !== state.remaining) return true;
          const r = el.getBoundingClientRect();
          const top = document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2)[0];
          return top !== el && !isMapPanel(top);
        })) return false;
        const changed = await waitFor(() => {
          if (!running) return true;
          if (!spiderIdle()) return false;
          const next = wandaScan();
          return next.kind === 'ready' || (next.kind === 'active' &&
            next.tool !== state.tool && next.remaining === state.remaining - (state.tool ? 0 : 1));
        }, 20000, 100);
        if (!changed || !running || !spiderIdle()) return false;
        state = wandaScan();
      }
      return state.kind === 'ready';
    } finally { wandaBusy = false; }
  }

  // FINALE 记录1月1日实测的九人路线及4000像素地图中心坐标。
  const FINALE = [
    ['C4917051', 774, 1376, '温蒂'], ['20C6586C', 2680, 1256, '沃尔夫冈'],
    ['4B028F0F', 2487, 1303, '沃尔特'], ['0D41C80C', 2228, 2383, '韦斯'],
    ['7D2A2130', 2146, 2441, '伍迪'], ['6EF4E1FD', 3509, 2031, '韦伯'],
    ['57D1977B', 3576, 1967, 'WX-78'], ['484A16D0', 3079, 3442, '旺达'],
    ['092A5404', 3258, 3388, '薇洛'],
  ];
  let finaleBusy = false;

  // finaleScan 角色受访后仍在原地，只以桌上的当日礼盒确认完成。
  function finaleScan() {
    const elements = balloonEls();
    function at(hash, x, y) {
      const matches = elements.filter(el => hashOf(el) === hash);
      if (matches.length !== 1) return null;
      const box = pctBox(matches[0]);
      return box && Math.abs((box.left + box.right) * 2000 - x) < 2 &&
        Math.abs((box.top + box.bottom) * 2000 - y) < 2 ? matches[0] : null;
    }
    if (at('F4E6F01B', 1945, 1957)) return { kind: 'ready' };
    const targets = FINALE.map(([h, x, y]) => at(h, x, y));
    const hint = currentHintKey() === 'wilson-hint' || hintLines().includes('挨个去串个门');
    return { kind: targets.every(Boolean) && hint ? 'active' : 'unknown', targets, hint };
  }

  // finaleState 返回可定位人数，页面没有逐人拜访计数。
  function finaleState() {
    const { kind, targets } = finaleScan();
    return { kind, located: targets?.filter(Boolean).length, busy: finaleBusy };
  }

  // finaleSolve 每人只点一次，未收到加载反馈或礼盒时停止。
  async function finaleSolve() {
    if (!running || finaleBusy) return false;
    finaleBusy = true;
    try {
      const initial = finaleScan();
      if (initial.kind !== 'active') return initial.kind === 'ready';
      await closeScroll();
      if (!await waitFor(spiderIdle, 15000)) return false;
      for (const [i, [, , , name]] of FINALE.entries()) {
        const state = finaleScan();
        if (state.kind === 'ready') return true;
        const el = state.targets[i];
        if (!running || !el || !spiderIdle()) return false;
        const blocked = () => !running || !spiderIdle() || finaleScan().targets?.[i] !== el;
        if (!await clickElement(el, 0.5, 0.5, blocked)) return false;
        log('拜访 ' + name);
        if (!await waitFor(() => !running || !spiderIdle() || finaleScan().kind === 'ready', 2000, 40)) return false;
        if (!await waitFor(() => !running || spiderIdle(), 15000) || !running) return false;
      }
      return await waitFor(() => finaleScan().kind === 'ready', 5000);
    } finally { finaleBusy = false; }
  }

  // solveToday 按服务器给的 HintKey 找对应目标
  // solveToday 补题时多个任务道具共存，先按卷轴分派。
  async function solveToday() {
    const text = hintLines();
    if (text.includes('每日训练没着落')) {
      await closeScroll();
      for (const h of ['4539ECB9', 'EECE4566', 'A15F74BA']) {
        checkStop();
        const items = byHash(h);
        if (items.length !== 1 || !await clickElement(items[0])) return false;
        if (!await waitFor(() => !byHash(h).length && !document.body.classList.contains('loading'), 6000)) return false;
      }
      return true;
    }
    if (text.includes('凑齐一打孩子')) return spiderSolve();
    if (text.includes('怪物大餐')) return wobySolve();
    if (text.includes('照着说明书来探索')) return wxAssemble();
    if (text.includes('褐色树丛')) return !!(await hatchetCopse()).ok;
    if (text.includes('追只野鹅')) return !!(await gooseSwap()).ok;
    if (text.includes('泄了气')) { log('今天是气球任务：' + BALLOONS.label); return !!(await solveBalloons()).ok; }
    const match = HINTTEXT.find(x => text.includes(x.match));
    if (match) return solveByKey(match.key);
    const key = currentHintKey();
    if ([HANDLERS, LOGS, KNOCKS, PAIRS, TREEGUARDS, SNOWBALLS, MINING, UPGRADE, BEES,
      LIGHTUP, BEARGER, BEEFALO, MUSHROOMS, MARSHMERMS, CROWBUGS, FIRESTICKS,
      SANDCASTLES, DEERCLOPS].some(group => Object.hasOwn(group, key))) return solveByKey(key);
    return solveByArtifacts();
  }

  async function solveByArtifacts() {
    const finale = finaleScan();
    if (finaleBusy || finale.hint || finale.kind === 'ready') return finaleSolve();
    if (wandaBusy || hintLines().includes('肚里齿轮') || wandaScan().present) return wandaSolve();
    if (wobyBusy || hintLines().includes('怪物大餐') || wobyScan().present) return wobySolve();
    if (spiderPresent()) return spiderSolve();
    if (balloonPresent()) {
      log('今天是气球任务：' + BALLOONS.label);
      const result = await solveBalloons();
      return !!result.ok;
    }
    if (wxPresent()) return wxAssemble();
    let key = currentHintKey();
    const hint = hintLines();
    if (key === HATCHET_COPSE.hintKey || hatchetArtifactsPresent()) {
      log('今天是斧头砍褐色树丛任务：' + HATCHET_COPSE.label);
      const result = await hatchetCopse();
      return !!result.ok;
    }
    if (key === GOOSE_SWAP.hintKey || gooseArtifactsPresent()) {
      log('今天是抓鹅人换位任务：' + GOOSE_SWAP.label);
      const result = await gooseSwap();
      return result.ok ? true : false;
    }
    const fire = FIRESTICKS[key] ? key : (HINTTEXT.find(x => FIRESTICKS[x.key] && hint.includes(x.match)) || {}).key;
    if (fire) {
      log('今天是打火机点木棒任务：' + FIRESTICKS[fire].label);
      return igniteSticks(FIRESTICKS[fire]);
    }
    if (!key) {
      const hit = HINTTEXT.find(x => hint.includes(x.match));
      if (!hit) { warn('还没有提示标识，先 refreshHint()'); return false; }
      key = hit.key;
      warn('没抓到 HintKey，按提示文认成 ' + key);
    }
    return solveByKey(key);
  }

  async function solveByKey(key) {
    if (key === 'sleepinghounds-hint') {
      await closeScroll();
      for (const dog of byHash(HANDLERS[key].hash)) {
        checkStop();
        if (sweepFinished()) return true;
        if (!await clickElement(dog)) return false;
        await waitReady(500, 6000);
        if (document.body.classList.contains('loading')) return false;
      }
      return sweepFinished() || !byHash(HANDLERS[key].hash).length;
    }
    if (FIRESTICKS[key]) return igniteSticks(FIRESTICKS[key]);
    if (SANDCASTLES[key]) { log('今天是沙滩沙坑任务：' + SANDCASTLES[key].label); return buildSandcastles(SANDCASTLES[key]); }
    if (DEERCLOPS[key]) { log('今天是独眼鹿任务：' + DEERCLOPS[key].label); return tapDeerclops(DEERCLOPS[key]); }
    if (CROWBUGS[key]) { log('今天是绿虫与乌鸦任务：' + CROWBUGS[key].label); return clearCrowBugs(CROWBUGS[key]); }
    if (MARSHMERMS[key]) { log('今天是沼泽泡泡任务：' + MARSHMERMS[key].label); return clearMarshmerms(MARSHMERMS[key]); }
    if (UPGRADE[key]) { log('今天是升级任务：' + UPGRADE[key].label); return standUp(UPGRADE[key]); }
    if (BEES[key]) { log('今天是配对任务：' + BEES[key].label); return pairBees(BEES[key]); }
    if (LIGHTUP[key]) { log('今天是点灯任务：' + LIGHTUP[key].label); return lightUp(LIGHTUP[key]); }
    if (MUSHROOMS[key]) { log('今天是采蘑菇任务：' + MUSHROOMS[key].label); return pickMushrooms(MUSHROOMS[key]); }
    if (BEEFALO[key]) { log('今天是草垛救小牛任务：' + BEEFALO[key].label); return freeCalves(BEEFALO[key]); }
    if (BEARGER[key]) { log('今天是叫醒熊獾任务：' + BEARGER[key].label); return wakeBearger(BEARGER[key]); }
    if (SNOWBALLS[key]) { log('今天是收雪球任务：' + SNOWBALLS[key].label); return collectSnow(SNOWBALLS[key]); }
    if (LOGS[key]) { log('今天是树桩任务：' + LOGS[key].label); return knockLogs(LOGS[key]); }
    if (MINING[key]) { log('今天是采矿任务：' + MINING[key].label); return mineAll(MINING[key]); }
    if (KNOCKS[key]) { log('今天是多敲任务：' + KNOCKS[key].label); return knockAll(KNOCKS[key]); }
    if (PAIRS[key]) { log('今天是两步任务：' + PAIRS[key].label); return deliverPair(PAIRS[key]); }
    if (TREEGUARDS[key]) { log('今天是树人任务：' + TREEGUARDS[key].label); return (await tapTreeguards(TREEGUARDS[key])) === 0; }
    const h = HANDLERS[key];
    if (h) { log('已知目标：' + h.label + '（快通道）'); return (await clearAll(h.hash, h.label)) === 0; }
    log('未识别题目，逐个检查地图目标：' + key);
    return (await sweep()).completed;
  }

  // ---------------------------------------------------------------- 自检 / 扫描
  function check() {
    const env = {
      url: location.href,
      viewport: innerWidth + 'x' + innerHeight,
      dpr: devicePixelRatio,
      visibility: document.visibilityState,
      panel: !!document.querySelector('.panel-background'),
      page: document.body.getAttribute('page'),
      total: pool().length,
      hintKey: currentHintKey() || '(未抓到)',
      crates: byHash(HANDLERS['beachcrates-hint'].hash).length,
      berries: byHash(HANDLERS['pickableberries-hint'].hash).length,
      hatchet: hatchetSurvey().kind,
    };
    console.table(env);
    if (env.visibility !== 'visible') warn('标签页在后台，计时会被限流，请切到前台');
    if (!env.panel) warn('找不到 .panel-background，页面没加载完或已改版');
    return env;
  }

  // mapDiff 只读比较相邻两次地图快照，保留同图同位置的物件数量。
  let lastMap;
  function mapDiff(reset = false) {
    const key = currentHintKey();
    const counts = new Map();
    for (const el of pool()) {
      const style = el.getAttribute('style') || '';
      const hash = style.match(/static\/([A-Z0-9]{8})/)?.[1];
      if (!hash) continue;
      const left = style.match(/(?:^|;)\s*left:\s*([^;]+)/i)?.[1].trim() || '?';
      const top = style.match(/(?:^|;)\s*top:\s*([^;]+)/i)?.[1].trim() || '?';
      const item = JSON.stringify([hash, left, top]);
      counts.set(item, (counts.get(item) || 0) + 1);
    }
    if (!counts.size) return { key, status: 'empty', changes: [] };
    const changes = [];
    const baseline = reset || !lastMap || lastMap.key !== key;
    if (!baseline) {
      for (const item of new Set([...lastMap.counts.keys(), ...counts.keys()])) {
        const delta = (counts.get(item) || 0) - (lastMap.counts.get(item) || 0);
        const [hash, left, top] = JSON.parse(item);
        if (delta) changes.push({ hash, left, top, delta });
      }
    }
    lastMap = { key, counts };
    if (baseline) log('已记录地图，操作一次后再运行 mapDiff() 查看变化');
    else console.table(changes);
    return { key, status: baseline ? 'baseline' : 'compared', changes };
  }

  function scan() {
    const m = {};
    for (const e of pool()) {
      const hash = hashOf(e);
      m[hash] = (m[hash] || 0) + 1;
    }
    const rows = Object.entries(m).sort((a, b) => b[1] - a[1]).map(([hash, count]) => ({ hash, count }));
    console.table(rows);
    return rows;
  }

  // probe 新一天的入口：打印 HintKey + 物件分组，并给出可直接粘贴的 HANDLERS 一行
  function probe() {
    const key = currentHintKey() || '(未抓到，先跑 refreshHint)';
    const rows = scan();
    log('今天的目标标识：' + key);
    log('把下面这行加进 HANDLERS（hash 从上面的表格里挑，label 写中文名）：');
    console.log("  '" + key + "': { hash: '" + ((rows[0] && rows[0].hash) || 'XXXXXXXX') + "', label: '当天目标' },");
    return { key, rows: rows.slice(0, 12) };
  }

  // ---------------------------------------------------------------- 调度器
  const STAGES = [
    { name: '刷新当天提示（关卷轴再打开）', run: refreshHint },
    { name: '按提示清掉当天目标', run: solveToday },
  ];

  const Controller = {
    currentStage: 0,
    isRunning: false,

    list() {
      console.log('\n步骤：');
      STAGES.forEach((s, i) => console.log('  ' + (i + 1) + '. ' + s.name));
      console.log('  jumpTo(n) 空降，next() 逐步，auto() 全自动\n');
      return STAGES.map((s, i) => (i + 1) + '. ' + s.name);
    },

    async runStage(index) {
      const stage = STAGES[index];
      if (!stage) return false;
      log('▶ 第 ' + (index + 1) + '/' + STAGES.length + ' 步：' + stage.name);
      try {
        const result = await stage.run();
        if (result === false) { warn('✗ 第 ' + (index + 1) + ' 步未完成'); return false; }
        ok('✓ 第 ' + (index + 1) + ' 步完成');
        return true;
      } catch (e) {
        if (e && e.isStop) { warn('已停止'); return false; }
        warn('出错：' + (e && e.message ? e.message : e));
        return false;
      }
    },

    async next() {
      if (this.isRunning) { warn('正在跑，先 stop()'); return; }
      if (this.currentStage >= STAGES.length) { ok('所有步骤已完成'); return; }
      this.isRunning = true; running = true;
      try {
        if (await this.runStage(this.currentStage)) this.currentStage++;
        if (this.currentStage < STAGES.length) log('下一步：next() 或 auto()');
      } finally { this.isRunning = false; }
    },

    async auto() {
      if (this.isRunning) { warn('正在跑，先 stop()'); return; }
      this.isRunning = true; running = true;
      try {
        if (document.visibilityState !== 'visible') warn('标签页不在前台，建议切回来再跑');
        while (running && this.currentStage < STAGES.length) {
          if (!await this.runStage(this.currentStage)) break;
          this.currentStage++;
          if (this.currentStage < STAGES.length) await sleep(400);
        }
        if (this.currentStage >= STAGES.length) ok('解谜完成，脚本已停止');
      } finally { this.isRunning = false; }
    },

    jumpTo(n) {
      const idx = n - 1;
      if (!Number.isInteger(n) || idx < 0 || idx >= STAGES.length) { warn('编号无效，可选 1-' + STAGES.length); return; }
      this.currentStage = idx;
      log('已跳到第 ' + n + ' 步：' + STAGES[idx].name + '（输入 next() 执行）');
    },

    stop() { running = false; this.isRunning = false; warn('已急停'); },
  };

  window.list = () => Controller.list();
  window.next = () => Controller.next();
  window.auto = () => Controller.auto();
  window.jumpTo = n => Controller.jumpTo(n);
  window.stop = () => Controller.stop();
  window.check = check;
  window.scan = scan;
  window.mapDiff = mapDiff;
  window.probe = probe;
  window.refreshHint = refreshHint;
  window.closeScroll = closeScroll;
  window.nextHint = nextHint;
  window.solveToday = solveToday;
  window.sweep = sweep;
  window.crates = crates;
  window.berries = berries;
  window.treeguards = () => tapTreeguards(TREEGUARDS['treeguards-hint']);
  window.marshmerms = () => clearMarshmerms(MARSHMERMS['marshmerms-hint']);
  window.crowbugs = () => clearCrowBugs(CROWBUGS['crows-hint']);
  window.sandcastles = () => buildSandcastles(SANDCASTLES['sandcastles-hint']);
  window.deerclops = () => tapDeerclops(DEERCLOPS['deerclops-hint']);
  window.dailyTraining = () => trainDaily(DAILY_TRAINING);
  window.ffdailyTraining = DAILY_TRAINING;
  window.firesticks = () => igniteSticks(FIRESTICKS['firesticks-hint']);
  window.wxState = wxSurvey;
  window.wxAssemble = wxAssemble;
  window.gooseSwap = gooseSwap;
  window.gooseState = gooseSurvey;
  window.finaleState = finaleState;
  window.finaleSolve = finaleSolve;
  window.wandaState = wandaState;
  window.wandaSolve = wandaSolve;
  window.wobyState = wobyState;
  window.wobySolve = wobySolve;
  window.spiderState = spiderState;
  window.spiderSolve = spiderSolve;
  window.balloonState = balloonSurvey;
  window.balloonSolve = solveBalloons;
  window.ffhandlers = HANDLERS;
  window.ffcfg = CFG;
  window.fflastHint = () => lastHint;

  hookScroll();
  log('27.01.01 已加载（2027-01-02 补题修订）：auto() / next() / list() / jumpTo(n) / stop()；辅助 check() / scan() / mapDiff() / refreshHint() / solveToday()；31天最终版 finaleState() / finaleSolve()');
  if (document.visibilityState !== 'visible') warn('当前标签页在后台，请切到前台再跑');
})();
