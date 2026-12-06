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

## 第一手棋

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
