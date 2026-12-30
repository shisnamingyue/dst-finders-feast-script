# 内置浏览器操作示例

通过 cua_repl 选择已有 iab 活动标签。首次调用遵循工具初始化规则。没有现成标签时，获授权后可用以下调用打开活动页。

```js
let tab = await cua.createBrowserTab('iab', 'https://findersfeast.klei.com/', {visible:false})
```

先看页面。地图可能只在画面中显示。打开卷轴后只读取可见原文。使用工具的原生点击和滚动，操作后查看最新状态。只读查询仅用于已看到的页面元素。

```js
await tab.getScreenshot()
```

确认地图节点后，用截图中的视口坐标 x、y 查对应物件。地图坐标由视口位置加滚动量得到，窗口尺寸变化后重新取图。不要直接把地图坐标拿来点击。

```js
const targetAt = (x,y) => tab.playwright.evaluate(([x,y]) =>
  Array.from(document.querySelectorAll('.dynamic-element')).flatMap(el => {
    const r = el.getBoundingClientRect()
    if (x < r.left || x >= r.right || y < r.top || y >= r.bottom) return []
    const hash = getComputedStyle(el).backgroundImage.match(/static\/([A-F0-9]{8})/)?.[1]
    return [{hash, left: Math.round(r.x + scrollX), top: Math.round(r.y + scrollY)}]
  }), [x,y])
```

仅在当前截图中确认目标唯一、可见且未被遮挡后，用 `await tab.click([x,y])` 点一次，再用 `await tab.getAXState({emit:false})` 和目标变化或局部截图确认结果。每次滚动后重新定位。加载中不继续，超时不补点。

## 2026-12-30 实例

[威尔逊s 第 29 天](https://www.bilibili.com/video/BV1DV2zzfENW) 的卷轴提到「吃顿怪物大餐」。先点南侧钟楼旁的小沃比，再逐块投喂钟楼左侧、东南雪地边缘、高脚鸟下方、东北树林、西北姜饼屋前、温蒂篝火旁的怪物肉。点沃比后外观可能不变，点肉后看沃比移动和剩余数量。6 块清零后桌上出现 B841BC02。当天没有点礼盒，直接在交易页核实 Festive Fir Hat。仅作已验证案例，其他日期重新核对。

## 完成后

```js
let tx = await cua.createBrowserTab('iab', 'https://accounts.klei.com/account/transactions', {visible:false})
```

已有交易标签时复用并按需刷新。等记录渲染，只摘取相关交易的 UTC 日期、类型、名称或数量。
