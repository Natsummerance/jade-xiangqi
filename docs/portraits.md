# 百工造像 · 六位人形棋子

在[三维鉴赏](https://xiangqi.iphone5.cn/#gallery)选择红兵、黑卒、红仕、黑士、红帅或黑将。按「近看」观察眼神和发饰，拖动人物可环视。切到「出招」，打开「流光」，把进度条拖到约 55% 可以观察发力和指节。到[演武场](https://xiangqi.iphone5.cn/#theatre)点选角色可看镜头、受击反应和完整退场。

![红兵和黑卒、红帅和黑将、红仕和黑士的三维造型](portraits/faces.jpg)

## 身体与动作

![同机位、同一行阵进度的旧版与新版](portraits/proportion.jpg)

上排来自 `dcb075f`，下排来自这次重做。左右依次是红兵、黑卒、红仕和红帅。两排使用同一个透视镜头、灯位和行阵进度 0.12。下图可检查六人的肩宽、腰线、手部和脚步。

![六位角色的行阵全身视图](portraits/figures.jpg)

- 以足底到头顶的直立高度为基准，髋关节高度约 51%，肩关节约 81%。躯干、肩肘和腿部关节保持单位缩放。胸甲、肩片、前臂护套和靴子各自在关节的局部坐标中裁剪，转身时保持骨段长度。
- 红兵先压低重心再跨步，黑卒腾身回旋，红仕用另一条手臂平衡扇面。脚踝根据落点和腿长反求膝关节角，肩、肘、腕依次发力。受击方先屈膝抬臂，接触后才后撤。
- 眼球可以转动。眼睑、眉骨、下颌独立变形，手指从伸展过渡到握持。披风用两组相差四分之一周期的波形从肩部向下摆传递，拖动时间轴也能还原姿态。
- 手部轨迹和三道弧光分别生成。撞击时放慢角色动作，相机震动仍按实际经过时间衰减。将军和谢幕各设保底画面，用户选择跳过时直接返回棋盘。

![握扇、托珠、红兵与黑将](portraits/detail.jpg)

![踏步、回旋和将帅退场的游戏画面](portraits/scenes.jpg)

## 实测尺寸

| 棋子 | 近似头身比 | 角色三角形数 |
| --- | ---: | ---: |
| 红兵 | 7.71 | 442,470 |
| 黑卒 | 7.82 | 472,080 |
| 红仕 | 7.96 | 428,194 |
| 黑士 | 7.72 | 382,796 |
| 红帅 | 7.63 | 430,504 |
| 黑将 | 7.74 | 440,482 |

头身比按直立绑定姿势计算。头高为颅顶至下巴前缘的高度，排除头发、冠帽、耳饰和光环。下巴取头部局部坐标中 `abs(x) < 0.034` 且 `z > 0.13` 的最低点。三角形统计遍历 `createActor` 生成的所有几何体，计入服装、随身物件和发束，未计入场景、法阵、粒子或额外渲染通道。几何数量不能直接衡量观感或流畅度。

## 资产与复现

只需仓库里的发行文件即可运行。一个二进制文件共用顶点索引和 UV，保存六套脸型、三个稀疏表情以及一只可左右镜像的手。单个头部有 17,552 个带 UV 的顶点、34,224 个三角形。单手有 6,573 个顶点、13,104 个三角形。另有三张只取头部纹理区域的 WebP。四项资源共 1,403,722 字节，加载失败时保留雕刻风格的备用造型。

基础网格和形变来自 [MakeHuman / MPFB 的 CC0 基础资产](https://static.makehumancommunity.org/mpfb/faq/build_other_chargen.html)。三张皮肤取自 MakeHuman 系统资产的 `young_asian_male`、`middleage_asian_male`、`young_asian_female`。相应 `.mhmat` 标记为 2020 年 9 月按 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 发布，列出的权利人为 Data Collection AB、Joel Palmius、Jonas Hauquier。造型参考阅读包括[《眷思量》制作访谈](https://www.thepaper.cn/newsDetail_forward_13689551)和[《刺客聂隐娘》手绘人物图](https://www.thepaper.cn/newsDetail_forward_1370302)。游戏未打包这两部作品的图片、角色或模型。

如需重生成网格，使用 Python 3、ImageMagick 7、MPFB 2.0.18 的 data 目录和 MakeHuman 系统资产目录。下列命令在仓库根目录执行，前两个参数分别指向含 3dobjs、targets、mesh_metadata 的目录和含 skins 的目录。

```sh
python3 scripts/court-heads.py "$MPFB_DATA" "$MAKEHUMAN_ASSETS"
npm run build --prefix web
npm run build:site --prefix web
cd web
node --test tests/cinema.mjs tests/site.mjs
```

形变与手指弯曲见 [life.ts](../web/src/actors/life.ts)，眉眼与发束见 [groom.ts](../web/src/actors/portrait/groom.ts)，比例和披风见 [stature.ts](../web/src/actors/stature.ts)，动作见 [opera.ts](../web/src/actors/opera.ts)。[上一版十四枚棋子资料](atelier/README.md)保留用于查阅。
