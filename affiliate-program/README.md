# AgentKey Affiliate Program：前端交接

本目录是 AgentKey Affiliate（联盟推广）计划的静态设计稿。一共三个页面，都是纯 HTML / CSS / JS，不依赖构建工具，也不发任何网络请求。设计已经定稿，这份文档写给接手实现的前端。

> 文中路径都以本目录（`affiliate-program/`）为根。标了“待确认”的事项，设计方没有定论，需要产品或后端给出答案。

---

## 1. 三个页面

| 页面 | 入口文件 | 线上应在 | 说明 |
|---|---|---|---|
| 官网 Affiliate 介绍页 | `affiliate/index.html` | `agentkey.app` 的 Affiliates 导航项（路径待确认） | 单页长页面，按四点叙事：介绍计划 → 我们的价值观 → 阶梯佣金 → 欢迎加入 |
| 官网申请页 | `affiliate/apply/index.html` | 介绍页 “Become an Affiliate” 按钮的目标页 | 给未登录的官网访客用的申请表单 |
| Console Affiliate 页 | `console-affiliate/index.html` | `console.agentkey.app` 侧栏的 Affiliate 项（路径待确认） | 已登录用户的 Affiliate 面板：申请、审核中、批准后（链接、数据、佣金、Claim） |

### 本地打开

- 直接双击任一 `index.html` 就能看。
- Console 页的复制链接要用剪贴板 API，只在安全上下文（https 或 localhost）里可用，所以更推荐起一个静态服务：

  ```bash
  # 在 affiliate-program/ 下
  python3 -m http.server 8000
  # 打开 http://localhost:8000/affiliate/
  #     http://localhost:8000/affiliate/apply/
  #     http://localhost:8000/console-affiliate/?state=active
  ```

  用 `file://` 打开时，点 Copy link 会走降级路径：自动选中链接文字，并提示用户按 ⌘C / Ctrl+C。

### 目录结构

```
affiliate-program/
├── README.md                     本文件
├── affiliate/
│   ├── index.html                官网介绍页
│   └── apply/index.html          官网申请页
├── console-affiliate/
│   └── index.html                Console Affiliate 页
└── assets/
    ├── css/
    │   ├── site.css              官网共用：导航、footer、竖线、按钮、字体、滚动条（介绍页和申请页共用）
    │   ├── affiliate.css         介绍页专用
    │   ├── apply.css             申请页专用（含提交成功弹窗）
    │   ├── console.css           Console 外壳：侧栏、顶栏、卡片（照线上 Console 复刻）
    │   └── console-affiliate.css Console Affiliate 页专用
    ├── js/
    │   ├── site.js               官网共用：入场动效、数字滚动、减少动效判断，挂在 window.AK 上
    │   ├── affiliate.js          介绍页：佣金流动画、轮播、计算器、FAQ（依赖 site.js）
    │   ├── apply.js              申请页：表单校验、模拟提交、成功弹窗（依赖 site.js）
    │   └── console-affiliate.js  Console 页：全部状态、演示数据、申请弹窗、handle 认领、Claim 弹窗
    ├── fonts/                    Geist、Geist Mono（官网）；Inter、JetBrains Mono（Console）；本地字体文件
    ├── site/                     favicon、apple-touch-icon
    ├── footer/                   footer 的两个外部徽章
    ├── agents/                   介绍页动画里的 agent logo（Claude、Codex、Cursor、OpenClaw）
    ├── logos/                    介绍页动画里的数据源 logo
    ├── people/                   介绍页人群卡照片与 96px 小头像（来源见 people/来源.md）
    ├── platforms/                平台单色 logo 源文件（页面内联使用，来源见 platforms/README.md）
    ├── icons/                    Lucide 图标源文件（页面内联 <symbol> 使用，来源见 icons/README.md）
    ├── console/                  Console 侧栏图标、头像、品牌标，以及 chains/ 链 logo
    └── img/                      （目前没有被引用的文件，见第 9 节）
```

**共用关系**

| 页面 | 引用的 CSS 和 JS |
|---|---|
| `affiliate/index.html` | `site.css` + `affiliate.css`；`site.js` + `affiliate.js` |
| `affiliate/apply/index.html` | `site.css` + `apply.css`；`site.js` + `apply.js` |
| `console-affiliate/index.html` | `console.css` + `console-affiliate.css`；`console-affiliate.js`（不引用 `site.js`） |

- 官网两页的导航和 footer 是同一份 HTML，分别写在两个文件里。它们照搬官网首页的全局导航，导航已定稿，不要按页面定制。
- Console 页的外壳（侧栏、顶栏）照线上 Console 复刻，只用于给 Affiliate 面板提供上下文。上线时应该用 Console 现有的外壳，只接入 Affiliate 面板这部分。

---

## 2. 状态清单和评审参数

> **重要：本节所有 URL 参数、`?panel=1` 出现的状态切换条，以及演示数据都只供设计评审使用，上线前必须全部去掉。** 真实状态由接口返回。

### 2.1 官网介绍页 `affiliate/index.html`

没有参数。页面上依次是：

- Hero（佣金流动画，加四格数据 10% / up to 25% / 6 months / Monthly）
- 人群卡（`#who`）
- 价值观（`#values`）
- 四档费率（`#rates`）
- 我们提供什么（`#support`）
- 收益计算器（`#calculator`）
- FAQ（`#faq`）
- 深色加入区（`#join`）

计算器的算法：月佣金 = 人数 × 人均月消费 × 档位比例，显示值为月佣金 × 6 个月。档位按人数划分：1–50 为 10%，51–200 为 15%，201–400 为 20%，401+ 为 25%。

### 2.2 官网申请页 `affiliate/apply/index.html`

| 参数 | 作用 |
|---|---|
| `?dialog=1` | 直接打开提交成功弹窗 |

- 表单字段：`name`、`email`、`channel`（推广渠道链接）、`plan`（推广计划，最多 600 字，至少 30 字）。
- 目前点提交只是在前端模拟一段等待后弹成功框，不发请求。
- 左侧显示的示例链接是静态的 `agentkey.app/@yourname`，不带闪烁光标，这是定稿的样子。

### 2.3 Console 页 `console-affiliate/index.html`

**主状态 `?state=`**

| 值 | 状态 | 版面 |
|---|---|---|
| `apply`（默认） | 还没申请 | 营销卡片，外加 “Apply to the program” 按钮。点按钮在 Console 内打开申请弹窗，不跳转到官网申请页 |
| `review` | 申请审核中 | 横向进度条（Submitted → In review → Approved），下方是 “Once approved” 预览 |
| `empty` | 已批准，还没有任何数据 | 和 `active` 用同一套版面，所有数字为 0 |
| `active` | 已批准，有数据 | 链接控件 → Where to share it → 三张数据卡 → Available to claim 与 Commission rate → Commission earned 图表 → Recent customers → Payouts |

**叠加参数**

| 参数 | 作用 |
|---|---|
| `&data=low` | 可领余额低于 $10，Claim 按钮禁用，并显示还差多少 |
| `&data=edge` | 极端数据：很大的金额、24 字符的长 handle、很长的邮箱，用来检查排版 |
| `&pay=none` | 还没存过钱包，首次 Claim 需要填钱包 |
| `&pay=saved` | 默认值：已存钱包 |
| `&pay=proc` | 有一笔 Claim 正在处理（On its way） |
| `&pay=paid` | 上一笔 Claim 刚付完 |
| `&handle=unset` | 强制显示 handle 未认领。`empty` 默认就是未认领 |
| `&handle=set` | 强制显示 handle 已认领。`empty` 以外的状态默认是已认领 |
| `&submit=fail` | 第一次提交申请、第一次 Claim 或第一次保存钱包时模拟失败，用来看错误态 |
| `&panel=1` | 页面底部出现状态切换条，只供评审，不是产品界面的一部分 |

**页面内的交互状态（不需要参数）**

- **handle 认领**
  - 预填用户名。输入时自动转成小写。规则行一直显示。
  - 停止输入 400ms 后显示 Checking…，再出 available 或 taken。演示中 `agentkey`、`admin`、`affiliate` 会显示 taken。
  - 检查中、taken、格式错这三种情况下，Claim 按钮禁用。
  - 认领后，同一个控件变成只读，带锁图标，按钮换成 Copy link。
- **申请弹窗**：字段和官网申请页一致，邮箱预填当前账号邮箱。关闭弹窗后草稿保留。
- **Claim 弹窗**
  - 首次：下拉选链，再把地址输两遍。
  - 已存钱包：直接显示 Pay to，可以点 Change 换钱包。
  - 只存钱包：从钱包行的 Change 或 Add 进入。
  - 提交后可领余额变成 On its way，Payouts 表新增一行。

---

## 3. 产品口径

| 项目 | 内容 | 状态 |
|---|---|---|
| 四档比例 | 按付费推荐用户数（充过值的用户）：1–50 为 10%，51–200 为 15%，201–400 为 20%，401+ 为 25% 封顶 | 已定 |
| 升档方式 | 升档后新比例适用于全部佣金，不只适用于新增用户。页面上不解释算法 | 已定，细则由后端实现 |
| 佣金窗口 | 每个被推荐用户各自计算 6 个月，从该用户首次充值起算。6 个月内的充值都返佣，之后不再返 | 已定 |
| 观察期 | 佣金先观察 30 天，之后才变为可领 | 已定 |
| 起付线和结算 | 可领余额满 $10 才能 Claim，按月结算 | 已定 |
| 退款 | 被推荐用户退款对应的佣金不计 | 已定 |
| 币种 | 只用 USDT 结算。官网页面的显眼位置不写钱包、链、USDT | 已定 |
| Claim 入口 | Console 只有一个 Claim 入口。首次点击弹窗填链和地址；已存地址的用户打开时直接看到地址，可以修改；要能看到 Claim 的状态（已提交或已付） | 已定 |
| 选链 | 用下拉框选，方便之后增减链 | 交互已定；链清单待确认 |
| 地址确认 | 钱包地址输两遍，一致才能提交 | 已定；比对规则待确认（见第 4 节） |
| 推荐链接 | 格式是 `agentkey.app/@handle`，不用 `?ref=` 参数。官网和申请页展示为静态的 `agentkey.app/@yourname` | 已定 |
| handle | 默认预填用户名，认领时可以改，认领后锁定。3–24 个字符，只能用字母、数字和连字符，需要检查是否可用 | 已定；重名、保留字、用户名不合规的处理归后端 |
| 三项指标 | Registrations：通过链接注册。Active users：在 agent 上装了 AgentKey 且有 1 次成功的 API 调用。Paying users：有合格付款，从这一刻开始计佣 | 已定，对齐线上 Console |
| 处理中不能再领 | 页面按“一次只能有一笔在处理”来做：tooltip 里写 One claim at a time，处理中显示 “Claim again once it’s paid” | 待后端确认 |
| 改钱包的影响 | 页面按“改地址只影响之后的 Claim，处理中的那笔仍付到旧地址”来做（Payout wallet 弹窗底部有这句提示） | 待后端确认 |
| 普通用户的 Invite to earn | 取消；老用户的历史邀请奖励不留入口 | 已定 |

---

## 4. 待后端确认

1. **可选链清单，以及各链的地址校验规则。**
   - 页面目前放了 5 条：TRON（TRC-20）、Ethereum（ERC-20）、BNB Chain（BEP-20）、Solana（SPL）、Polygon（PoS）。
   - 前端的校验只是占位：EVM 链用 `^0x[0-9a-fA-F]{40}$`；TRON 用 `T` 开头加 33 位 Base58；Solana 用 32–44 位 Base58。
   - 都没有做校验和（checksum）检查。
   - 最终以后端支持的链和校验规则为准。
2. **Claim 规则。**
   - 有一笔在处理中时，能不能再领？
   - 修改钱包地址，是不是只影响之后的 Claim？
   - Claim 的状态有哪几种？页面目前只做了 On its way 和 Paid，有没有失败或退回？
3. **handle。**
   - 需要一个可用性检查接口（页面在停止输入 400ms 后调用）。
   - 提交时要二次查重。注意：前端目前**没有做“提交时被别人抢先占用”的失败状态**，需要补。
   - 保留字清单。
   - 首尾连字符和连续连字符是否允许：目前的正则 `^[a-z0-9-]{3,24}$` 允许 `---`、`-abc`、`abc-`。
   - 用户名本身不合规时，预填什么。
4. **“eligible payment” 的定义。**
   - Paying users 必须和档位计算用的 paying referrals 是同一个数，页面上的 Paying users 和 Commission rate 卡片里的 “N paying referrals” 直接引用的是同一个值。
5. **指标卡数量。** 线上 Console 还有第四张指标卡，设计稿只做了三张（Registrations / Active users / Paying users）。第四张是什么、要不要加，待确认。
6. **申请弹窗的邮箱预填。** 真实环境应预填当前账号的完整邮箱，页面上其他地方仍显示打码邮箱。接口要能给出完整邮箱。
7. **地址两遍的比对规则。**
   - 目前是去掉首尾空格后逐字比对。
   - EVM 地址要不要忽略大小写？还是要求两遍都符合 EIP-55 大小写校验？
8. **申请审核。** 申请的提交接口、审核结果怎么通知（页面写的是会发邮件）、被拒绝后显示什么（设计稿没有拒绝态），都待确认。

---

## 5. 给前端的技术提醒

- **校验规则有两份。**
  - 申请表的规则在 `assets/js/apply.js`（官网）和 `assets/js/console-affiliate.js` 的 `RULES`（Console 弹窗）里各写了一份，文案和规则完全一样。
  - handle 正则 `HANDLE_RE` 和链地址规则 `NETS` 也只在 `console-affiliate.js` 里。
  - 建议抽成一个共用模块，前后端共用同一份规则。
- **链清单集中在一处。**
  - `console-affiliate.js` 里的 `NETS` 对象管着链名、标准名、地址正则和 placeholder。
  - 链 logo 的映射在 `CHAIN_LOGO`。
  - 增减链只改这两处，下拉框、钱包行、Payouts 表会自动跟着变。
- **演示数据都是假的，要换成真实接口。**
  - `DATA`：typical、low、edge、empty 四套数据。
  - `REVIEW_WALLET`：演示钱包。地址格式像 TRON，但 Base58Check 校验和故意设成无效，不可能是真地址。
  - `TAKEN`：演示用的被占 handle。
  - `ACCOUNT_EMAIL`：演示账号邮箱。
  - 各处 `setTimeout` 模拟的提交延迟。
  - 所有日期（如 Dec 11, 2026）。
  - 申请页和 Console 都不发请求。
- **评审代码要删。**
  - URL 参数解析：`state`、`data`、`pay`、`handle`、`submit`、`panel`。
  - `[data-state-bar]` 状态切换条（`.state-bar`）。
  - `?dialog=1`。
- **复制链接。** 用 `navigator.clipboard.writeText`，需要安全上下文。失败时选中链接文字，并提示用户手动复制。
- **动效。**
  - `site.js` 在 `window.AK.reduce` 里读取 `prefers-reduced-motion`。各 CSS 文件把动效写在 `@media (prefers-reduced-motion:no-preference)` 里，在 `reduce` 下关掉过渡。
  - 用户开启“减少动效”时，入场动画直接显示最终状态，循环动画不播放。
  - 循环动画（佣金流、点阵、轮播）在离开视口或标签页进入后台时会暂停。
  - 用户第一次点击或按键时，会立即结束还在播放的入场动画。
  - 介绍页所有数据小方块共用同一个速度（`SPEED = 170` px/s），连线从 agent 一侧画出。
- **滚动条。** 官网和 Console 都隐藏了滚动条轨道。官网只在滚动时显示滚动条滑块，Console 内容区的滚动条完全隐藏。
- **弹窗。**
  - 打开弹窗后焦点在弹窗内循环。按 Esc 或点遮罩关闭，关闭后焦点回到打开弹窗的按钮。
  - 窄屏（≤700px）下弹窗变为几乎全屏的底部抽屉。抽屉高度跟着 visual viewport 变，所以键盘弹出时提交按钮不会被挡住。
  - Claim 弹窗里的下拉框支持 ↑ / ↓ / Home / End / Enter / Esc。下拉展开时按 Esc 只收起列表，不关弹窗。
- **可访问性。** 表单错误用 `aria-invalid` 和 `aria-live` 提示；tooltip 支持 hover 和键盘 focus，按 Esc 关闭。

### 断点

| 文件 | 断点（max-width，除非另注） |
|---|---|
| `site.css`（官网共用） | 1051–1408、1120 以下的平板段（769–1120）、769–1050（导航变两行）、768（竖线消失，移动端）、480 |
| `affiliate.css` | 1360、1300、1200、1180、1050、768、420 |
| `apply.css` | 1051–1408、1050、768 |
| `console.css` | 1100、900、700 |
| `console-affiliate.css` | 1340（1101–1340）、1280、1100、1060、900、700、440、400 |

Console 页的几个关键断点：

- **≤1060px**：handle 控件变成两行（输入框在上，按钮整宽在下）；三张数据卡改成竖排横条（标题和定义在左，数字在右）。
- **≥1080px**：三张数据卡三列并排。
- **≤700px**：弹窗变成底部抽屉。
- **≤440px**：handle 控件里的锁图标隐藏。

---

## 6. 设计 token（从 CSS 实际取值）

### 官网（`site.css`、`affiliate.css`、`apply.css`）

| token | 值 | 用途 |
|---|---|---|
| `--brand` | `#1F7480` | 品牌色：按钮、关键数字、重点短语 |
| `--brand-hover` | `#1a6370` | 主按钮 hover |
| `--cyan` | `#23BDD0` | 亮青强调，少量使用 |
| `--ink` | `#26202F` | 主文字 |
| `--muted` / `--muted-2` | `#6B7280` / `#9CA3AF` | 次要文字 |
| `--line` | `#E6E6E6` | 分割线 |
| `--hair` | `rgba(0,0,0,.08)` | 左右全局竖线 |
| `--soft` / `--warm` / `--paper` / `--pink` | `#FAFAFA` / `#faf9f6` / `#ffffff` / `#FCF3F6` | 背景 |
| `--tile-shadow` | `0 1px 2px rgba(38,32,47,.06), 0 8px 24px rgba(38,32,47,.06)` | 介绍页卡片阴影 |
| `--ease-out` | `cubic-bezier(.22,1,.36,1)` | 通用缓动 |
| `--pad-x` | 桌面 `126px` → 移动 `16px` | 页面左右内边距 |
| 字体 | `Geist`（400/500/600/700）；`--mono`：`"Geist Mono", SFMono-Regular, Consolas, monospace` | |
| 圆角 | 导航 Login 和语言选择器用胶囊（`100px` / `999px`）；介绍页卡片多为 `16px` / `20px` / `24px`；输入框 `8px` | |

### Console（`console.css`、`console-affiliate.css`）

| token | 值 | 用途 |
|---|---|---|
| `--ak-brand` | `#20808e` | Console 品牌色，和线上 Console 一致；注意和官网的 `#1F7480` 不是同一个值 |
| `--ak-brand-hover` | `#155560` | |
| `--ak-text` | `#18181b` | 主文字；黑色按钮（`.ink-btn`）的底色 |
| `--ak-text-2` / `--ak-text-3` | `#52525b` / `#a1a1aa` | 次要文字、占位符 |
| `--ak-bg` | `#fafaf9` | 浅底（handle 前缀、侧栏） |
| `--ak-border` | `#e2e2df` | 输入框边框 |
| `--ak-line` / `--ak-line-soft` | `#eaeae7` / `#f5f5f4` | 卡片边框、细分割线 |
| `--ak-mono` | `"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace` | 链接、金额以外的数据、地址 |
| 正文字体 | `Inter`（主内容区）；侧栏等外壳用 `Geist` | 和线上 Console 一致 |
| 卡片 | `border: 1px solid var(--ak-line)`；`border-radius: 12px`；底色 `#fff` | |
| 弹窗 | `max-width: 480px`；`border-radius: 12px` | |
| 控件 | 表单输入框高 `40px`，handle 框高 `46px`，选链下拉框高 `42px`（≤700 时 `44px`），圆角都是 `8px`；黑色按钮高 `40px`（handle 控件里是 `46px`），圆角 `8px` | |
| 禁用按钮 | 底色 `#d4d4d1`，白字 | |

---

## 7. 已知差异和遗留

- **其他页面的导航还是旧的。** 仓库里 `pricing/` 和 `integrations/` 页的导航还是旧版（Services、Capabilities，还有拼错的 “Intergrations”）。线上导航是 Overview / Integrations / Pricing / Blog，Affiliates 插在 Pricing 和 Blog 之间。本目录三个页面已经按新导航做好，其他页面需要另行同步。
- **Blog 链接是猜的。** 官网两页导航里 Blog 指向 `https://agentkey.app/blog/`，这个地址待确认。
- **Arbitrum 没有加。** 因为没有合适的官方 logo 素材，先从链清单里拿掉了，等链清单确认后再补。
- **页面间的链接要换成正式地址。**
  - 介绍页和申请页里指向 Console 的链接，目前是本目录里的 `../console-affiliate/...`。
  - Console 页的 Program details 指向 `../affiliate/index.html`。
  - 上线时都要换成正式地址。
- **Console 页的 meta。** Console 页没有 meta description。它在 Console 内部，不需要 SEO，只记一笔。
- **代码注释里有设计评审的编号。** 以下几处注释里留有设计评审规则的编号，可以删掉，也可以改成普通说明：`site.css` 第 43 行、`site.js` 第 8 / 105 / 121 行、`affiliate.js` 第 379 行、`apply/index.html` 第 175 行。

---

## 8. 素材来源和授权

- **人群卡照片**（`assets/people/`）
  - 来自 Pexels，授权为 Pexels License：可以免费商用、可以裁切、不强制署名；不得原样转售，不得暗示图中人物为产品背书。
  - 页面只把照片当作“这类人”的场景示意，不写名字、不写引语、不写收益。
  - 五张图已统一裁成 3:4，画面里没有其他品牌的 logo 或文字。
  - 每张图的来源页面、图片 ID、摄影师、裁切参数见 `assets/people/来源.md`。
  - `thumb-*.jpg` 是 96×96 的小头像，从同一批原图裁出。
- **链 logo**（`assets/console/chains/`）
  - 页面实际使用的是 `tron.svg`、`ethereum.svg`、`bnb-chain-round.svg`、`solana.svg`、`polygon.svg`。
  - 图形来自 cryptocurrency-icons 0.18.1 和 Simple Icons 16.40.0，均为 CC0-1.0。
  - `solana.svg`、`polygon.svg`、`bnb-chain-round.svg` 是把官方图形放在官方色圆底上合成的。这三个合成文件的来源说明在 `来源.md` 里还没有单独列出，**待补记**。
  - 商标归各自所有者。
- **平台 logo**（`assets/platforms/`）：Simple Icons 16.40.0，CC0。只用于表示“在这个平台分享”，不改形状和比例。
- **图标**（`assets/icons/`）：Lucide（ISC 许可）。页面里以内联 `<symbol>` 使用。**上线时请在 credits 里保留 Lucide 的版权声明。**
- **字体**：Geist / Geist Mono、Inter、JetBrains Mono 都是本地文件。这几款字体都以 SIL Open Font License 发布，具体以各自官方发布为准。
- **数据源 logo**（`assets/logos/`）：和官网首页仓库里的同名素材逐字节一致（例如 `home/version-2/logos/search/brave.svg`），沿用官网已有的授权口径。
- **agent logo**（`assets/agents/`）：来源说明缺失，**待确认**，上线前请补记。

---

## 9. 没被引用的文件

这些文件不影响页面，没有删，交给前端决定要不要带进正式工程：

| 文件 | 情况 |
|---|---|
| `assets/img/console-referrals.png` | 旧版漏斗截图，已不再使用 |
| `assets/console/chains/binance-source.svg`、`bnb-chain.svg`、`polygon-si-mono.svg`、`solana-cc.svg`、`solana-si-mono.svg` | 链 logo 的中间版本或源文件 |
| `assets/logos/amazon.png`、`crunchbase.png`、`crypto-market-data.png`、`exa.png`、`jina.png`、`linkedin.png`、`perplexity.png`、`tiktok.png`、`x.png`、`yahoo-finance.png`、`youtube.png` | 早期动画用过的数据源 logo，现已不用 |
| `assets/icons/*.svg`、`assets/platforms/discord.svg`、`substack.svg`、`youtube.svg` | 图标源文件，页面里已内联，没有直接引用这些文件 |

漏斗删除后，CSS 里残留的 `.funnel*` 样式和旧链接条 `.link-bar` / `.lb-*` 样式都已经清掉。
