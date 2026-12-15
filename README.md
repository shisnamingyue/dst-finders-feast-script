# 饥荒《寻宝盛宴》活动一键解谜脚本

2026 冬季的网页活动 [寻宝盛宴](https://findersfeast.klei.com/)，12 月 1 日开始，每天一条提示，页面开到次年 2 月底，错过的天可以补。脚本把每天的操作自动点完。

## 怎么用

1. 浏览器登录 Klei 账号，打开活动页
2. 按 F12 打开开发者工具，切到 Console
3. 把 `finders-feast.js` 全文复制，粘进控制台，回车
4. 输入 `auto()` 回车

日志停在「全流程结束」就是跑完了。奖励去 [Klei 交易记录](https://accounts.klei.com/account/transactions) 看。

## 注意

- 换天要刷新：活动按美西时间 0 点换题（北京时间 16:00），刷新页面后重新点卷轴才会显示新提示，不刷新会一直停在昨天的题上
- 页面要保持前台。可以拖成独立小窗口挂着，被别的窗口挡住没关系，但不要最小化，也不要切到同窗口的其它标签页，后台会限制计时
- 页面自己刷新后脚本会丢失，重新粘贴再跑一次。已经点掉的东西不会重复点
- 当天目标如果没见过，脚本会挨个试探场景里的物件，耗时几分钟，日志会滚动打印进度
- 活动页改版后脚本可能失效

## 命令

| 命令 | 作用 |
| --- | --- |
| `auto()` | 全自动：刷新提示 → 清当天目标 → 点礼物盒 |
| `next()` | 只走一步 |
| `list()` | 看有哪几步 |
| `jumpTo(n)` | 跳到第 n 步 |
| `stop()` | 紧急停止 |
| `check()` | 环境自检（视口、是否后台、物件计数） |
| `refreshHint()` | 关卷轴再打开，刷新当天提示 |
| `claim()` | 点礼物图标回圣诞桌，再点今日礼物盒 |
| `sweep()` | 只跑全扫（挨个试场景物件） |
| `scan()` | 列出场景里的物件分组 |

## 已适配的玩法

脚本按提示标识（HintKey）自动选打法，下表是已经跑通过的：

| 提示标识 | 目标 | 怎么点 |
| --- | --- | --- |
| `beachcrates-hint` | 沙滩木箱 ×11 | 每个点到碎（2~7 下） |
| `pickableberries-hint` | 浆果丛 ×16 | 每个点一下 |
| `tallbirdeggs-hint` | 高脚鸟蛋 → 空窝 | 先点蛋捡起，再点空窝放下 |
| `rabbitholes-hint` | 兔子 | 每个点一下，兔子自己钻回洞 |
| `gingerbread-hint` | 姜饼屋的门 | 对着门的位置连点三下（点屋身不算） |
| `goldveins-hint` | 金矿 ×10 | 先捡镐子，再敲矿；镐子有耐久，敲不动就回去重捡 |
| `spiderlogs-hint` | 圆木/树桩 | 每根连点三下，蜘蛛藏在里面 |
| `snowballs-hint` | 雪球桶 ×9 | 每个点一下，雪球进包 |
| `pighouses-hint` | 猪屋 ×7 | 每间点一下点亮窗户，贴图从暗版换成亮版 |
| `beehives-hint` | 蜂窝 ×5 | 每个蜂窝点两下，凑够 2 只蜜蜂；蜂窝有 `C79C01B0` 和 `D7ACB8A2` 两种贴图 |
| `standingmerms-hint` | 鱼人 ×6 | 点一下换一档贴图：趴（`F4B92939`）→ 蹲（`886D26E1`）→ 站（`A123E099`），点到全部站立 |
| `sleepinghounds-hint` | 睡着的猎犬 ×6 | 每个点一下，狗保持趴着不动；HintKey 抓不到时用提示文首句「鼻子湿漉漉」认目标 |
| `campfires-hint` | 火堆 ×8 | 每个点一下，熄灭版 `C7BC4703` 换成点燃版 `64FEC2E3`；HintKey 抓不到时用提示文首句「烤点零嘴」认目标 |
| `mushrooms-hint` | 蘑菇 ×12（单朵 `E28341E0` ×6、双朵 `9F8EB8B7` ×6） | 每个点一下采走，贴图变成残茬 `D08E961A`；HintKey 抓不到时用提示文首句「菇里菇怪」认目标 |

遇到表里没有的日子，`auto()` 会走全扫；也可以先 `refreshHint()` 看提示，再对照场景判断。

## 到账记录（按 Klei 交易记录核对）

活动给的不一定是皮肤，有些天是科雷点数：

| 日期 | 到账 |
| --- | --- |
| 12 月 3 日 | Gift-Wrapped Wood Armor（木甲）、Yule Lug |
| 12 月 4 日 | Mistletoe |
| 12 月 6 日 | Festive Brush |
| 12 月 7 日 | 剧情互动 +600 科雷点数 |
| 12 月 8 日 | Candy Cane Campfire |
| 12 月 9 日 | Gift-Mapping Station |
| 12 月 10 日 | Gingerbread Gramophone |
| 12 月 10 日 | Festive Fluff Cat Cap |
| 12 月 11 日 | 通过探索获取线轴 +675 |
| 12 月 12 日 | Holiday Punch Table |
| 12 月 13 日 | Festive Fireplace（火坑皮肤） |
| 12 月 14 日 | Pepperminted Garden Hoe（园艺锄皮肤） |
| 12 月 15 日 | Pepperminted Axe（斧头皮肤） |

## 原理

活动页是服务端状态机：点击发 `POST /Clickamajob`，带页面编号和面板百分比坐标，服务器做像素命中测试后回推新的 `DynamicElements`。页面里的物件都设了 `pointer-events: none`，所以直接 `.click()` 没用，脚本是把完整指针事件链派发到 `.panel-background` 上，让页面自己去发请求。

## 免责

仅供学习交流，使用风险自担。
