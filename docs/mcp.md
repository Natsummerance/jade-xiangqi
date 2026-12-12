# 用 AI Harness 执棋

AI 客户端和浏览器共用同一盘棋。桥接程序通过标准输入输出接收 MCP 请求，只连接本机 Rust 服务的 `/api`。内置电脑在服务端独立行动，关掉浏览器后仍会应手。

## 接入

在项目根目录启动游戏服务。若已经运行，直接配置客户端。

```sh
cargo run --release
```

打开 [本地棋盘](http://127.0.0.1:3210) 即可旁观。MCP 桥只需要 Node.js 22 或更新版本，无需安装 npm 依赖。把下列配置中的示例路径换成仓库的绝对路径，加入支持 stdio 的客户端，然后重新加载工具。

```json
{
  "mcpServers": {
    "jade-xiangqi": {
      "command": "node",
      "args": ["/path/to/jade-xiangqi/scripts/mcp.mjs"],
      "env": { "JADE_PORT": "3210" }
    }
  }
}
```

想把测试与手头棋局隔开，可用 `JADE_PORT=4321 cargo run --release` 另开服务，并把客户端配置中的端口改为 `4321`。每个端口维护一盘棋。同一端口上的客户端均可改变这盘棋，建议仅向受信任的本机客户端开放工具。

## 与真人快下

在另一个终端运行 `node scripts/gateway.mjs`，支持 Streamable HTTP 的客户端填写 `http://127.0.0.1:3211/mcp`。[直接复制这份对弈提示词](mcp-opponent.zh.txt)。网关按请求分配独立编号，所有请求复用同一个常驻 Node 进程。只允许本机无 Origin 的原生客户端连接。

第一回合用 `xiangqi_turn` 读盘，再用 `xiangqi_play` 落子。若对手在等待时限内应手，之后每回合只需一次 `play`。版本号、局号和编号均以刚收到的实际返回值为准。

1. `xiangqi_turn({"waitFor":"b","timeoutMs":20000})` 等黑方并给出棋盘、子力、失子、规则、每个棋子的全部合法着、候选排序和可能应手。后续带上 `session` 防止跨局。完整模式默认搜索 140 毫秒，最多五招。加 `"compact":true` 只取摘要与候选，默认 70 毫秒、四招。相同局面和预算的重复查询可在 4 秒内复用搜索结果。可用 `ms` 与 `count` 覆盖默认值。
2. `xiangqi_play({"session":2,"side":"b","rev":12,"id":7,"waitNextMs":15000})` 立即落一手，然后等红方。编号从 1 开始，只对这一版局面有效。也可以用 `ucci` 替代 `id`，例如红方炮二平五为 `h2e2`。a0 在红方左下，i9 在右上。原地揭子重复同一坐标。
3. `committed:true` 表示已经落子。若有 `next`，用其中的版本与候选继续。默认返回紧凑局面。若 `next.same` 为真，继续调用 `turn` 等待。若 `next.refresh` 为真、遇到 `stale` 或连接中断，先重新读盘。不要重发旧指令。在 `changedSession`、暂停、终局或非己方回合时停止落子。省略 `waitNextMs` 即刻返回，上限 24 秒。
4. 仅当用户明确委托引擎选招时，可改用 `xiangqi_quick({"session":2,"side":"b","rev":12})`。它从当前合法着中按搜索结果代下一手，不会接管下一回合或开始新局。

`legalCount` 为合法着总数。标准局的 `score` 从当前走棋方计算，兵的基础价值为 100。`check` 为将军，`take` 为将吃掉的棋子，`reply` 为预测应手，`pv` 为较长的示例变化，紧凑模式只为首选招附长变化。`forcedWinPlies` 仅在限时连将搜索验证了所有合法防守时给出，双方各走一次计两手。暗棋只对公开信息抽样，不返回暗子真身或精确分数。

`node scripts/bench-mcp.mjs` 在两个临时端口启动独立游戏和网关，连下 24 手，测量本机 HTTP、MCP、搜索与落子时间。结果不含外部模型生成、客户端排队、玩家用时与画面播放时间。

## 原始工具示例

可将这一段交给 AI Harness 试走。

> 调用 xiangqi_state 查看当前棋局。只在轮到玩家且允许落子时行动。优先选择合法的中炮开局，否则从 legal 中选一步。用最新 rev 调用 xiangqi_move。若轮到内置电脑，用 xiangqi_wait 等它应手，随后简述双方走法并停下。保留现有对局。

下表演示全新默认开局里红方走炮二平五，黑方随后由内置电脑应手。实际执行时，始终把示例中的版本号换成上一个响应返回的 `rev`。

| 工具 | 参数 | 预期 |
| --- | --- | --- |
| `xiangqi_state` | `{}` | 查询可见棋盘、行棋方和版本号 |
| `xiangqi_legal` | `{"from":70}` | 红方右炮的合法移动包含 `[70,67]` |
| `xiangqi_move` | `{"rev":1,"from":70,"to":67}` | 炮移至中路，响应中 `cpu` 为真 |
| `xiangqi_wait` | `{"rev":2,"timeoutMs":8000}` | 电脑应手后返回新棋盘，超时返回 `{"same":true,"rev":2}` |

所有修改都需要 `rev`。若在 AI 思考期间浏览器已落子，服务返回 `stale`。此时重新查看棋盘并重新选着，避免把旧计划套到新局面上。结束对局时 `winner` 为 `r`、`b` 或 `draw`。暂停、终局和电脑回合的 `canMove` 均为假。

## 棋盘和规则

坐标始终以红方视角为准，左上角为 0，右下角为 89。行列从 0 开始，位置编号等于行号乘 9 加列号。翻转屏幕视角不会改变编号。

| 前缀或字母 | 含义 |
| --- | --- |
| `r` / `b` | 红方 / 黑方 |
| `K` / `A` / `B` | 将帅 / 士仕 / 象相 |
| `N` / `R` / `C` / `P` | 马 / 车 / 炮 / 兵卒 |
| `?` 后缀 | 尚未翻开的棋子，只表示位置原定的走法和操控方 |
| `null` | 空位 |

`xiangqi_state` 默认附最近 16 个半回合，传 `{"fullHistory":true}` 可读完整棋谱。`xiangqi_legal` 不传 `from` 时列出全部合法着。翻翻棋的原地翻子在合法着中写为起点和终点相同的一对数字。揭棋走出第一步后，读取目标格的真实阵营和种类。桥接程序只拿到公开盘面。

## 其他工具

| 工具 | 参数示例 | 效果 |
| --- | --- | --- |
| `xiangqi_start` | `{"rev":3,"mode":"pve","side":"b","level":4,"variant":"hidden"}` | 替换当前棋局，玩家执黑，红方电脑先手 |
| `xiangqi_hint` | `{}` | 人机对弈且轮到玩家时返回建议 `hint` 和计算时的 `rev` |
| `xiangqi_pause` | `{"rev":4,"paused":true}` | 暂停，传 `false` 恢复 |
| `xiangqi_undo` | `{"rev":5}` | 悔棋。人机模式会一并撤回电脑应手，双电脑模式会暂停 |
| `xiangqi_resign` | `{"rev":6}` | 当前玩家认输 |

`mode` 可选 `pve`、`pvp`、`cvc`，难度 `level` 为 1 至 5。双人模式下工具可操控当前行棋方。人机模式下只能操控 `side` 指定的玩家。双电脑模式下可观战、暂停和悔棋，电脑棋步由 Rust 引擎选择。

`variant` 可选 `standard`、`hidden`、`flip`、`custom`。开自定义局时可以传入长度为 90 的 `board` 数组和 `turn`，双方各需一位将帅。自定义棋子如 `rX` 需同时提供走法定义，如 `"rules":{"pieces":{"X":{"move":"V","vectors":[[0,1]]}}}`。另见[引擎规则](engine.md)。

## 验证与协议

```sh
cargo build --release
node --test scripts/mcp.test.mjs
```

测试会单独启动临时端口的服务和 MCP 子进程，共享棋局、电脑回复、过期版本拒绝、盲棋、规则编辑等均通过真实 HTTP 请求验证。测试结束会关闭这两个子进程。

实现遵循 MCP 的[初始化协商](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)、[标准输入输出传输](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)和[工具调用](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)。每行一条 JSON-RPC 消息，标准输出只用于协议。工具执行失败时检查 `isError` 和 `content[0].text`。
