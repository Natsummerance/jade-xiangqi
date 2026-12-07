# 弈山河的声音

公开版游戏直接读取 `web/public/audio` 的 39 个 MP3，采样率为 44.1 kHz。播放无需模型、账号或联网。音频由本地模型根据原创文字合成，未使用电影对白、声纹文件、私人录音或现成曲目作参考。

## 三首配乐

ACE-Step XL-SFT 在 MLX 上以 50 步器乐模式生成。下表列出编曲意图与处理后的长度。三曲保留各自的自然起落，末尾有短淡出，接续播放时留有呼吸。

| 文件 | 曲名 | 编曲意图 | 种子 | 长度 | 综合响度 |
| --- | --- | --- | ---: | ---: | ---: |
| bgm-1.mp3 | 松间问月 | 以古琴滑音引出箫声，留出落子之间的静默 | 8127 | 82.05 秒 | −19.5 LUFS |
| bgm-2.mp3 | 渡关山 | 琵琶轮指、阮和堂鼓托起胡琴旋律 | 8144 | 77.38 秒 | −19.6 LUFS |
| bgm-3.mp3 | 江上雪 | 笛声与扬琴交替，筝滑音衔接乐句 | 8161 | 77.05 秒 | −19.6 LUFS |

## 落子和提示

Stable Audio 3 Small SFX 用 12 步生成木棋碰撞、翻动、风声与钟磬素材。声效按动作剪短，叠加不同速度的瞬态，再滤掉低频杂音并限制峰值。初轮出现明显削波的素材已弃用。

| 文件名 | 触发动作 |
| --- | --- |
| select / move / capture | 选子、落子、吃子 |
| shuffle / flip | 洗牌、翻面 |
| check / win / undo | 将军、胜局、悔棋 |

## 公开版角色台词

`voice/rK.mp3` 是红帅行棋，`voice/rK-capture.mp3` 是红帅吃子。其余按相同方式命名。英语和法语采用 Qwen3-TTS 1.7B CustomVoice 的预设声线。粤语采用 VoxCPM2 的男女声描述分别生成，保留说话人音色的自然差异。下表记录素材最初的角色归属。现在玩家在设置里选定战斗声线，双方固定使用同一套台词。随仓库提供的普通素材可选两套粤语、一套法语和一套英语。

| 角色 | 声线 | 行棋 | 吃子 |
| --- | --- | --- | --- |
| rK 帅 | 粤语 男 | 呢局我話事！ | 呢步你行錯咗！ |
| rA 仕 | 粤语 女 | 等我守住！ | 唔好再過嚟！ |
| rB 相 | 法语 Serena | Je protège la cour. | Pas un pas de plus ! |
| rN 马 | 粤语 女 | 追唔追得到我呀？ | 今次你走唔甩啦！ |
| rR 车 | 英语 Ryan | Clear the way! | Break through! |
| rC 炮 | 粤语 男 | 睇住呢招！ | 睇吓你點走！ |
| rP 兵 | 粤语 男 | 過咗河就冇得返！ | 我唔會退！ |
| bK 将 | 法语 Aiden | Le jeu commence. | La partie continue. |
| bA 士 | 英语 Vivian | Stand firm! | Go back! |
| bB 象 | 粤语 男 | 我喺呢度守住！ | 唔使再嚟喇！ |
| bN 马 | 英语 Aiden | Ride like the wind! | Too slow! |
| bR 车 | 粤语 女 | 畀我過去！ | 擋唔住我！ |
| bC 炮 | 法语 Vivian | À mon signal ! | Le tonnerre gronde ! |
| bP 卒 | 粤语 女 | 等我行先啦！ | 贏咗你喇！ |

生成提示、音乐种子及音效分层参数见 [recipes.json](../scripts/audio/recipes.json)。这些配方记录声音设计，换用其他推理环境时音色和时长可能有差异。

## 核验

安装 FFmpeg 后在项目根目录运行 `python3 scripts/audio/verify.py`，可逐个解码并检查音频时长、有限采样值和峰值。本次用 Qwen3-ASR 对最终 MP3 做了自动语种检查，识别到粤语 16 句、英语 6 句、法语 6 句。三首配乐均未检出可转录对白。自动识别仍可能误判同音字，尚需人工听审口音、音色和配乐细节。


## 实时声音

第一次点击时，浏览器会预先解码翻面、落子、吃子、将军四个短音效。吃子前按阵营叠加不同的上行泛音，接触时补一个快速衰减的低音鼓。两层都用 Web Audio 在本地合成，受音效开关与总音量控制。浏览器不支持预解码时仍可使用 MP3。揭棋的配音由服务器返回的 `revealed` 决定，棋子原位仅决定本步的合法走法。


## 本地配音包

开发机可以在 `web/public/audio/private/` 下安装另行制作的 MP3。游戏只读取制成的音频，运行时不用加载 TTS 模型。这个目录不会提交到 Git。本机版构建会把目录复制到 `web/dist`。静态站点命令 `npm run build:site --prefix web` 默认排除该目录。显式设置 `JADE_PUBLISH_DUBS=1` 时，构建程序只将匹配下表的成品 MP3 复制到站点的 `audio/game/`，发布后任何访问者均可读取。参考录音、声线数据库和模型均应保存在站点目录之外。

| 路径格式 | 内容 |
| --- | --- |
| `cast/ink/rK.mp3`、`cast/ink/rK-capture.mp3` | 红帅走子、吃子。其他 13 个角色按相同规则命名 |
| `cast/ink/rK-fall.mp3`、`cast/ink/bK-fall.mp3` | 红帅和黑将的终局台词 |
| `history/ink/origins.mp3` | 第一章故事全文 |
| `history/ink/textorigins.mp3` | 第一章原典节选与简析 |

六种声线的目录依次为普通话 `ink`、`bell`，粤语 `jade`、`rain`，法语 `rouge` 和英语 `dawn`。章节名为 `origins`、`river`、`court`、`bronze`、`manual` 和 `plum`。原典音频在章节名前加 `text`。中文、英文和法文的故事与节选稿位于 [chronicles](../web/src/chronicles/)，粤语稿在 [yue.json](../web/src/chronicles/yue.json)。

本地版本使用 Fish Drama 3 合成，完整的六套配音共 180 条游戏台词与 72 条阅读音轨。完整安装后运行 `python3 scripts/audio/verify_cast.py`，检查文件是否可解码、时长、峰值和长静音。语音内容与表现仍需听审。新增或移除音频后，重新运行 `npm run build --prefix web` 或重启 Vite 开发服务器以刷新清单。

双方的 14 个角色都使用设置选中的一套战斗声线。演武场和暗棋揭晓后也沿用选择，棋苑朗读可单独切换。单条缺失时只复用该声线同类型的台词。未安装终局台词时保留钟磬音效。没有对应朗读文件时，阅读器保留全文、译注和文献链接，并显示录音不可用。
