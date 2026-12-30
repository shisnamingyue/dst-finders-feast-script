# 饥荒《寻宝盛宴》一键解谜脚本

[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-orange.svg)](LICENSE)

[活动地图](https://findersfeast.klei.com/) · [脚本全文](./finders-feast.js) · [Klei 交易记录](https://accounts.klei.com/account/transactions)

## 快速开始

**浏览器控制台运行**

1. 用桌面浏览器登录 Klei，打开活动地图。如果已加载旧版脚本，先刷新页面。
2. 按 `F12` 打开 **Console（控制台）**，复制 [finders-feast.js](./finders-feast.js) 全文，粘贴并回车。看到 `26.12.30 已加载` 即可运行。
3. 输入 `auto()` 并回车，保持活动页在前台。脚本读完卷轴后自动解谜，完成后停止。需要提前停止时输入 `stop()`。

只想手动解谜，直接查下表。想逐步执行，见[分步与命令](#分步与命令)。

## 2026 年谜题与奖励

谜题原文取自[科雷官方简体中文卷轴](https://github.com/kleientertainment/FindersFeastLocale/blob/main/zh-CN/strings.po)。解谜完成后奖励自动到账，左上角的礼盒仅作提示。到账情况可在 [Klei 交易记录](https://accounts.klei.com/account/transactions) 中查看。

**12 月 2 日至 30 日合计**　2,400 科雷点数 · 1,350 线轴 · 24 款皮肤

<details>
<summary>Show more · 查看全部 24 款皮肤</summary>

| 日期 | 皮肤 |
| --- | --- |
| 12-02 | 糖果木甲（Gift-Wrapped Wood Armor） |
| 12-03 | 圣诞大礼包（Yule Lug） |
| 12-04 | 槲寄镖（Missiletoe） |
| 12-05 | 节庆刷子（Festive Brush） |
| 12-07 | 拐杖糖营火（Candy Cane Campfire） |
| 12-08 | 礼尚往来制图桌（Gift-Mapping Station） |
| 12-09 | 节庆绒毛猫帽（Festive Fluff Cat Cap） |
| 12-10 | 姜饼留声机（Gingerbread Gramophone） |
| 12-12 | 节日潘趣茶几（Holiday Punch Table） |
| 12-13 | 节庆壁炉（Festive Fireplace） |
| 12-14 | 薄荷金园艺锄（Pepperminted Garden Hoe） |
| 12-15 | 薄荷金斧头（Pepperminted Axe） |
| 12-17 | 薄荷金鹤嘴锄（Pepperminted Pickaxe） |
| 12-18 | 薄荷金干草叉（Pepperminted Pitchfork） |
| 12-19 | 薄荷金铲子（Pepperminted Shovel） |
| 12-20 | 糖霜冰箱（Frosted Ice Box） |
| 12-22 | 节庆小木牌（Festive Mini Sign） |
| 12-23 | 巨型姜饼猪屋（Giant Gingerbread Pig House） |
| 12-24 | 迷你树盆栽（Potted Mini Tree） |
| 12-25 | 猛冲者鞍具（Dasher Saddle） |
| 12-27 | 节庆王座鞍具（Holiday Throne Saddle） |
| 12-28 | 拐杖糖火炬（Candy Cane Torch） |
| 12-29 | 冬青果贝雷帽（Holly Berry Tammie） |
| 12-30 | 节庆冷杉帽（Festive Fir Hat） |

</details>

| 日期 | 谜题 | 谜题原文 | 实际操作 | 奖励 |
| --- | --- | --- | --- | --- |
| 12-02 | 沙滩木箱 | 碎木片，木板条！<br>这箱子派头真大！<br>相信你找得到，<br>沙滩上到处都是它！ | 逐个敲碎沙滩上的 11 个木箱，每箱通常点 2～7 下。 | 糖果木甲（Gift-Wrapped Wood Armor） |
| 12-03 | 浆果丛 | 圆溜溜的小球球<br>藏在叶间绿油油<br>摘起来很轻松，<br>数一数，共十六！ | 点遍 16 丛浆果，每丛采一次。 | 圣诞大礼包（Yule Lug） |
| 12-04 | 高脚鸟蛋 | 躺在地上冷冰冰，<br>一碰就碎得小心。<br>快送它们回到家，<br>妈妈在高处瞪眼睛！ | 先点鸟蛋，再点空窝，逐枚送回。 | 槲寄镖（Missiletoe） |
| 12-05 | 兔子 | 长耳朵的小毛贼！<br>偷吃萝卜填满肚！<br>想保住地里的根，<br>快送它们回洞里住！ | 各点一下 9 只兔子，让它们回洞。 | 节庆刷子（Festive Brush） |
| 12-06 | 姜饼屋 | 甜甜蜜蜜小屋子，<br>软糖多得数不清！<br>做客可别失礼，<br>每扇门要敲三声！ | 连点姜饼屋的门 3 下。 | 600 科雷点数（600 Klei Points） |
| 12-07 | 金矿 | 噢，闪闪发光的石头，<br>采下来真是美妙！<br>不过动工之前，<br>得先把工具找到！ | 捡起镐子，敲遍 10 处金矿。镐子失效就重新捡。 | 拐杖糖营火（Candy Cane Campfire） |
| 12-08 | 圆木与树桩 | 这里头黑漆漆<br>它曾高高耸立<br>请找出我藏在哪儿，<br>它倒下后横躺在地。 | 每处圆木或树桩连点 3 下，找出藏起来的蜘蛛。 | 礼尚往来制图桌（Gift-Mapping Station） |
| 12-09 | 雪球桶 | 这仗没法打，<br>弹药远远不够！<br>快把弹药全找来，<br>就是那冰凉的圆球！ | 各点一下 9 个雪球桶，收起雪球。 | 节庆绒毛猫帽（Festive Fluff Cat Cap） |
| 12-10 | 猪屋 | 屋里黑得看不清，<br>摇摇晃晃木板房。<br>咱们把它们点亮，<br>换来一片感谢声！ | 各点一下 7 间猪屋，点亮窗户。 | 姜饼留声机（Gingerbread Gramophone） |
| 12-11 | 蜂窝 | 分工有序又香甜！<br>橙黑相间有翅膀！<br>每个大蜂窝那里，<br>都凑两只来歌唱！ | 5 个蜂窝各点 2 下，每窝放出 2 只蜜蜂。 | 675 线轴（675 Spools） |
| 12-12 | 鱼人 | 沼泽味最冲的家伙，<br>满身鱼鳍还咬人！<br>咱们来整理整理，<br>让它们齐齐站直身！ | 逐只点 6 只鱼人，直到它们全部站直。 | 节日潘趣茶几（Holiday Punch Table） |
| 12-13 | 睡着的猎犬 | 鼻子湿漉漉，<br>獠牙尖又尖。<br>就找那几只，<br>伴着摇篮曲入眠！ | 只点睡着的 6 只猎犬，每只点一下。 | 节庆壁炉（Festive Fireplace） |
| 12-14 | 火堆 | 烤点零嘴香喷喷，<br>烟熏味儿暖心窝。<br>是时候全部点亮，<br>挨个给它戳一戳！ | 点亮 8 处熄灭的火堆。 | 薄荷金园艺锄（Pepperminted Garden Hoe） |
| 12-15 | 蘑菇 | 菇里菇怪的小屋！<br>里头塞得满满当当！<br>咱们多采一些，<br>凑满一打喜洋洋！ | 采完 12 处蘑菇，留下残茬。 | 薄荷金斧头（Pepperminted Axe） |
| 12-16 | 叫醒熊獾 | 一身乱毛瞌睡虫，<br>趴在地上冬眠中。<br>快把大野兽叫醒，<br>来上一声轰隆隆！ | 收集椰子、绳子和火药，点科学机器，再点椰子炸弹。 | 600 科雷点数（600 Klei Points） |
| 12-17 | 草垛救小牛 | 平原上面来闲逛，<br>逛得人人直分神。<br>快来帮忙找一找，<br>小牛脱困要帮忙！ | 逐个连点 3 堆草垛，小牛钻出来就换下一堆。 | 薄荷金鹤嘴锄（Pepperminted Pickaxe） |
| 12-18 | 针叶林树人 | 咱们又大又吓人，<br>针叶林里好朋友！<br>看看谁能把咱找，<br>绿色丛中藏得好！ | 找出针叶林里的 3 只树人，逐只点到现出原形。 | 薄荷金干草叉（Pepperminted Pitchfork） |
| 12-19 | 沼泽泡泡鱼人 | 那些泡泡是个啥？<br>底下藏着大惊吓！<br>快来沼泽走一趟，<br>让咱上来透口气！ | 逐个点 9 处泡泡。鱼人探头就换下一处，遇到触手等它缩回再点。 | 薄荷金铲子（Pepperminted Shovel） |
| 12-20 | 绿虫与乌鸦 | 我们肚子有点饿，<br>一群乌鸦满天过！<br>去找我们爱吃的，<br>地上散着一大堆 | 逐只连点 3 只绿虫，乌鸦飞来就换下一只。 | 糖霜冰箱（Frosted Ice Box） |
| 12-21 | 五个沙堆 | 工具快快收集齐！<br>这片地形不牢固。<br>建起堡垒高又大，<br>一场雨来全融化！ | 点上方沙滩的 5 个沙堆中心，直到都变成城堡。 | 675 线轴（675 Spools） |
| 12-22 | 独眼鹿 | 你觉得能找到我？<br>满身鹿角一只眼？<br>我藏得可真是妙，<br>有胆就来瞧一瞧！ | 点地图右侧红树后露出的眼睛。 | 节庆小木牌（Festive Mini Sign） |
| 12-23 | 训练器械 | 每日训练没着落，<br>少了它我可受不住。<br>找齐壶铃、实心球、哑铃，<br>我就又生龙活虎！ | 点右上草地的壶铃、沼泽大池右下岸的实心球和红桌下的哑铃。 | 巨型姜饼猪屋（Giant Gingerbread Pig House） |
| 12-24 | 五根木棒 | 比平时乖顺多了。<br>地上插着根根木棒。<br>我的宝贝能让它们更亮，<br>“咔哒”一声，火苗就旺！ | 每次先拿右下角的打火机，再点一根木棒，共点亮 5 根。 | 迷你树盆栽（Potted Mini Tree） |
| 12-25 | 抓鹅人换位 | 追只野鹅满场忙！<br>我会不停换地方！<br>被找到六回就累瘫，<br>我就落到地面上。 | 点最上方松树旁的鹅人，跟着它换位再点 6 次。 | 猛冲者鞍具（Dasher Saddle） |
| 12-26 | 斧头砍树 | 先别急着刀斧入库！<br>这趟差事得找几把才行。<br>砍光那片褐色树丛，<br>只为这一个幽灵。 | 捡斧头，砍上方偏左的褐色树丛。每砍一棵重新捡斧头，共砍 6 棵。 | 1200 科雷点数（1200 Klei Points） |
| 12-27 | 拼装 WX-78 | 照着说明书来探索！<br>噢，那可真是壮观！<br>从底到顶依次找，<br>两只手可以互换！ | 先点雪地上方的腿、右上野猪旁的躯干，再点右上蛛网和右下池塘边的双手（顺序不限），最后点左上倒木后的头。 | 节庆王座鞍具（Holiday Throne Saddle） |
| 12-28 | 吹起 11 个气球 | 我们个个泄了气，<br>都想好好透透气。<br>可别给我们充太满，<br>不然“砰”！千万留意！ | 逐个吹起 11 个气球。每点一下等画面更新，气球鼓起就停。 | 拐杖糖火炬（Candy Cane Torch） |
| 12-29 | 蜘蛛女王 | 一切为了女王陛下！<br>井井有条好安排！<br>替她凑齐一打孩子，<br>再把她本尊点出来！ | 左下单独的巢点 3 次，上方三巢从左到右分别点 3、3、2 次，再点蜘蛛女王。 | 冬青果贝雷帽（Holly Berry Tammie） |
| 12-30 | 投喂沃比 | 几份吓人的零嘴！<br>多喂她一些吧！<br>吃顿怪物大餐，<br>她就会长得好大！ | 先点南边钟楼旁的小沃比，再点 6 块怪物肉。按钟楼左侧、东南雪地边缘、高脚鸟下方、东北树林、西北姜饼屋前、温蒂篝火旁的顺序投喂，每次等沃比移动后再继续。 | 节庆冷杉帽（Festive Fir Hat） |

## 分步与命令

**分两步运行**　先输入 `await refreshHint()` 查看当天卷轴，确认题目后再输入 `await solveToday()`。解谜完成后脚本会停止，不会点击左上角的提示或桌上的礼盒。

| 操作 | 命令 | 说明 |
| --- | --- | --- |
| 查看步骤 | `list()` | 显示步骤编号和名称 |
| 执行一步 | `next()` | 执行当前步骤，成功后移到下一步 |
| 指定步骤 | `jumpTo(n)` | `jumpTo(1)` 选读卷轴，`jumpTo(2)` 选解谜，再用 `next()` 执行 |
| 继续运行 | `auto()` | 从当前步骤运行到解谜完成 |
| 停止运行 | `stop()` | 中止后续操作 |

<details>
<summary>查看卷轴与排查问题</summary>

| 命令 | 用途 |
| --- | --- |
| `check()` | 检查脚本运行环境 |
| `refreshHint()` | 重新打开卷轴，读取当前谜题 |
| `nextHint()` | 翻到下一条提示 |
| `closeScroll()` | 关闭卷轴 |
| `scan()` | 按类别查看地图物件 |
| `mapDiff(true)` | 记录当前地图，作为比较起点 |
| `mapDiff()` | 查看物件贴图、位置和数量的变化 |

排查新题时，先运行 `mapDiff(true)`，手动点一次目标，等画面更新后再运行 `mapDiff()`。正数表示新增，负数表示减少。

</details>

<details>
<summary>按谜题调用命令</summary>

通常只需运行 `solveToday()`。按题目单独执行前，先核对当天卷轴。

| 谜题 | 查看进度 | 执行解谜 |
| --- | --- | --- |
| 训练器械（仅限未开始时） | — | `dailyTraining()` |
| 抓鹅人换位 | `gooseState()` | `gooseSwap()` |
| 斧头砍树 | `hatchetState()` | `hatchetCopse()` |
| 拼装 WX-78 | `wxState()` | `wxAssemble()` |
| 吹起 11 个气球 | `balloonState()` | `balloonSolve()` |
| 蜘蛛女王 | `spiderState()` | `spiderSolve()` |
| 投喂沃比 | `wobyState()` | `wobySolve()` |

| 谜题 | 命令 | 谜题 | 命令 |
| --- | --- | --- | --- |
| 沙滩木箱 | `crates()` | 浆果丛 | `berries()` |
| 针叶林树人 | `treeguards()` | 沼泽泡泡鱼人 | `marshmerms()` |
| 绿虫与乌鸦 | `crowbugs()` | 五个沙堆 | `sandcastles()` |
| 独眼鹿 | `deerclops()` | 五根木棒 | `firesticks()` |

</details>

## 常见问题

**刷新页面后命令失效怎么办？**

重新粘贴脚本，运行 `refreshHint()` 确认当前谜题。换题时间以卷轴为准。

**礼盒还在，怎么确认奖励已经到账？**

查看 [Klei 交易记录](https://accounts.klei.com/account/transactions) 中的物品解锁或点数、线轴变动。记录按 UTC 日期显示。

## 许可

本项目采用 [MITNC](LICENSE) 协议，请保留作者署名 `moon`（© 2026）。
