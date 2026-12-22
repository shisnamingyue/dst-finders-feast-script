[![License: MITNC-1.0](https://img.shields.io/badge/License-MITNC--1.0-red.svg)](https://github.com/the-shop/mitnc/blob/main/LICENSE)

# 饥荒《寻宝盛宴》一键解密脚本

登录后打开[活动页](https://findersfeast.klei.com/)，在浏览器控制台粘贴脚本并输入 `auto()`，它会自动读取当天提示、完成解谜并点开礼物盒领奖。

**直达：** [活动页](https://findersfeast.klei.com/) · [脚本全文](https://github.com/shisnamingyue/dst-finders-feast-script/blob/main/finders-feast.js) · [Klei 交易记录](https://accounts.klei.com/account/transactions)

## 三步运行

1. 用桌面浏览器登录 Klei，打开活动页。
2. 按 `F12`，切到 **Console（控制台）**；打开[脚本全文](https://github.com/shisnamingyue/dst-finders-feast-script/blob/main/finders-feast.js)复制全部内容，粘贴进控制台回车，看到 `v10 已加载`。
3. 输入 `auto()` 回车。日志出现 `全流程结束` 后，到 [Klei 交易记录](https://accounts.klei.com/account/transactions)确认新奖励到账。

## 每日谜题与奖励

日期按活动日历倒序，今天在最上面；到账晚于活动日的已在奖励栏注明。

| 日期 | 谜题 | 实际操作 | 奖励 |
| --- | --- | --- | --- |
| **2026-12-22** | **独眼鹿** `deerclops-hint` | 在右侧树林找红树后只露出眼珠和鹿角的鹿，其他独眼黑怪、双角小牛别点。对露出的眼珠只点 1 次；目标消失或换型、同类清零就完成。 | 节庆小木牌（小木牌皮肤；交易页：`Festive Mini Sign`） |
| 2026-12-21 | 五个沙堆 `sandcastles-hint` | 到上方沙滩，对 5 个沙堆各点 1 次内部位置，点中心不中。每个沙堆变成小城堡；5 处全筑起即完成，可中途续做。 | 通过探索获取线轴 +675（675 线轴） |
| 2026-12-20 | 绿虫与乌鸦 `crows-hint` | 地上 3 只绿虫，逐只原地连点，旁边飞来乌鸦就停；分别点了 4、8、7 下，每只最多 15 下。3 只旁边都有乌鸦即完成。 | 糖霜冰箱（`Frosted Ice Box`，冰箱皮肤） |
| 2026-12-19 | 沼泽泡泡鱼人 `marshmerms-hint` | 对沼泽泡泡点 1 下，露出探头鱼人就停；先冒出触手就在同位置再点 1 下收回重试，每个泡泡最多 6 次。9 只都探头、桌上出现礼盒即完成。 | 薄荷金铲子（`Pepperminted Shovel`，黄金铲子皮肤） |
| 2026-12-18 | 针叶林树人 `treeguards-hint` | 针叶林里混着 3 只伪装成树的树人，逐只点到样子变化、现出原形；靠边的只点露出的部分，3 只全找到即完成。 | 薄荷金干草叉（`Pepperminted Pitchfork`，黄金草叉皮肤） |
| 2026-12-17 | 草垛救小牛 `beefalo-hint` | 找到 3 堆草垛，每堆原地连点到钻出小牛；每堆要点的次数不同，见到小牛就换下一堆。3 只全部出来即完成。 | 薄荷金鹤嘴锄（`Pepperminted Pickaxe`，黄金镐子皮肤） |
| 2026-12-16 | 叫醒熊獾 `bearger-hint` | 依次点椰子、绳子、火药各 1 下收齐，点科学机器合成椰子炸弹，再点新炸弹 1 下。熊獾醒来、桌上出现礼盒即完成。 | 600 科雷点数（交易页：剧情互动 +600） |
| 2026-12-15 | 蘑菇 `mushrooms-hint` | 找到 12 处蘑菇，单朵 6 处、双朵 6 处；每处点 1 下采走，变成残茬即采到。12 处全采完即完成。 | 薄荷金斧头（`Pepperminted Axe`） |
| 2026-12-14 | 火堆 `campfires-hint` | 找到 8 处熄灭的火堆，每个点 1 下点燃，由暗变亮；8 处全点燃即完成。 | 薄荷金园艺锄（`Pepperminted Garden Hoe`） |
| 2026-12-13 | 睡着的猎犬 `sleepinghounds-hint` | 找到 6 只睡着的猎犬，每只点 1 下。只点闭眼趴着的狗；6 只全点完即完成。 | 节庆壁炉（`Festive Fireplace`，石头火坑皮肤） |
| 2026-12-12 | 鱼人 `standingmerms-hint` | 找到 6 只鱼人，每只点 1 下换一档姿势：趴 → 蹲 → 站，点一次换一档。6 只全部站直即完成。 | 节日潘趣茶几（`Holiday Punch Table`） |
| 2026-12-11 | 蜂窝 `beehives-hint` | 找到 5 个蜂窝，每个点两下凑够 2 只蜜蜂。每处蜂旁正好 2 只、5 处全凑齐即完成。 | 675 线轴（视频标题写“675 科雷点数”；交易页实际为“通过探索获取线轴 +675”） |
| 2026-12-10 | 猪屋 `pighouses-hint` | 找到 7 间猪屋，每间点 1 下点亮窗户，贴图由暗变亮；7 间全亮即完成。 | 姜饼留声机（`Gingerbread Gramophone`） |
| 2026-12-09 | 雪球桶 `snowballs-hint` | 找到 9 个雪球桶，每个点 1 下收走雪球；9 桶全收完即完成。 | 节庆绒毛猫帽（`Festive Fluff Cat Cap`；本账号 12-10 到账） |
| 2026-12-08 | 圆木与树桩 `spiderlogs-hint` | 找到藏蜘蛛的圆木或树桩，每根连点三下，贴图变化即找出蜘蛛；全部处理完即完成。 | 礼尚往来制图桌（`Gift-Mapping Station`；本账号 12-09 到账） |
| 2026-12-07 | 金矿 `goldveins-hint` | 找到 10 处金矿，先捡镐再逐处敲；镐有耐久，敲不动就回去重捡。10 处全敲完即完成。 | 拐杖糖营火（`Candy Cane Campfire`；本账号 12-08 到账） |
| 2026-12-06 | 姜饼屋 `gingerbread-hint` | 找到姜饼屋，对着门的位置连点三下，点屋身不算；屋子样子变化就换下一间，全部打开即完成。 | 600 科雷点数（交易页：剧情互动 +600；本账号 12-07 到账） |
| 2026-12-05 | 兔子 `rabbitholes-hint` | 找到 9 只兔子，每只点 1 下，它会自己钻回洞里；9 只全钻回去即完成。 | 节庆刷子（`Festive Brush`，刷子皮肤；本账号 12-06 到账） |
| 2026-12-04 | 高脚鸟蛋 `tallbirdeggs-hint` | 先点地上的蛋捡起，再点空窝放下；逐枚送回，所有蛋都归窝即完成。 | 槲寄镖（回旋镖皮肤；本账号记录写作 `Mistletoe`，12-04 到账） |
| 2026-12-03 | 浆果丛 `pickableberries-hint` | 全图找到 16 丛浆果，每丛点 1 下采走；16 丛全采完即完成。 | `Yule Lug`（圣诞大礼包，背包皮肤） |
| 2026-12-02 | 沙滩木箱 `beachcrates-hint` | 在沙滩找到 11 个木箱，逐个连续点到碎，每个通常 2～7 下；11 个全碎即完成。 | `Gift-Wrapped Wood Armor`（木甲，视频称“糖果木甲”；本账号 12-03 到账） |

日期与奖励名称对照[威尔逊s 的寻宝盛宴合集](https://www.bilibili.com/video/BV15bSPzCEkH)标题及本账号 Klei 到账记录。脚本按当天提示识别玩法；部分旧题只按当时规则编写，补做未逐题验证，页面改版后可能失效。

<details>
<summary>常见问题（点击展开）</summary>

- **页面能切走吗？** 保持桌面浏览器前台。可拖成独立小窗，被其他窗口遮挡通常没事；别最小化，也别切到同一窗口的其他标签页。
- **何时换题？** 页面按美西时间换日，对应北京时间 16:00。页面自己刷新后脚本会消失，重新粘贴运行即可，已点掉的目标不用重复点。
- **怎样算成功？** 日志以 `[寻宝盛宴]` 开头，三步都完成会显示 `全流程结束`。`claim()` 返回 `true` 只表示找到礼盒并派发了点击，奖励是否到账仍看 Klei 交易记录；交易记录按 UTC 显示日期。
- **中途失败怎么办？** 没见过的题会全扫，可能要几分钟，也可能失败。当天提示没读到时先 `refreshHint()` 再 `auto()`；已经到账的奖励不用再领。脚本默认跟随当前提示，自动补做往期未经验证。

</details>

<details>
<summary>进阶：分步运行与命令（点击展开）</summary>

想稳一点可以分步：先 `refreshHint()` 看当天提示，再 `solveToday()`；确认目标消失或日志明确完成后，最后才 `claim()`。奖励每天只能领一次，已到账就不用再领。

- **流程：** `auto()` 全自动；`next()` 走下一步；`list()` 看有哪几步；`jumpTo(n)` 跳到第 n 步（1～3），再用 `next()`；`stop()` 紧急停止。
- **辅助：** `check()` 检查视口、页面可见性和物件计数；`scan()` 列出场景物件分组；`sweep()` 全扫未知题，`sweep(n)` 只试前 n 个候选；`refreshHint()` 重新读提示；`nextHint()` 翻下一条；`closeScroll()` 关卷轴。
- **直调玩法：** `crates()` 木箱、`berries()` 浆果丛、`treeguards()` 树人、`marshmerms()` 泡泡鱼人、`crowbugs()` 绿虫乌鸦、`sandcastles()` 沙堆、`deerclops()` 独眼鹿。它们不判断今天是不是这道题，已领奖后不要重复运行。

</details>

## 许可

本项目采用 [MIT + NO CLAUDE License (MITNC-1.0)](https://github.com/the-shop/mitnc)，版权署名 `moon`，完整条款见本仓库 [LICENSE](LICENSE)。

Anthropic, PBC 及其关联方不在许可范围内；其他个人和实体可按 MIT 风格条款使用、分发、修改和销售，分发时须保留版权与许可声明，并继续受排除条款约束。该许可属 source-available 自定义许可，SPDX 标识为 `LicenseRef-MITNC-1.0`。

仅供学习交流，使用风险自担。
