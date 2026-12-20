# Aftershock 巨人版 · 中山大学南校园与九宫格城市

Windows 10 / 11 用户将完整 ZIP 全部解压，双击 **`Aftershock.exe`** 或 [Play.bat](./Play.bat) 进入南校园。启动器和游戏资源已随包提供，首次启动无需联网或安装 Node.js。按 **Shift + I** 直接体验第一人称变身。

双击同目录的 [Play Meridian.bat](./Play%20Meridian.bat) 进入主城。使用支持 WebGPU 的 Chrome 或 Edge，等下方出现「变身核爆」再按 **I**。游戏期间可将启动器最小化。下文链接使用默认的 8736 端口，如已占用，请改用启动器显示的端口。结束时关闭游戏标签页和启动器。

Edge、Chrome 和 GPT 内置浏览器可使用同一链接。进入时会依次显示 3D 画面、光照、材质和地图的加载进度。若旧版只显示菜单和帧率，按 **Ctrl + F5** 重新载入已修复的版本，会开新局。显卡初始化或着色器编译失败时，页面会显示原因。建议只开一个正在游戏的标签页。

| 场景 | 入口 | 适合测试的内容 |
| --- | --- | --- |
| 中山大学南校园 | [进入怀士堂前](http://127.0.0.1:8736/runtime/index.html?map=103) | F3 校园导览和楼号搜索，F2 实时损伤地图 |
| Meridian | [进入市区](http://127.0.0.1:8736/runtime/index.html) | 核爆、密集楼群、冲锋和转身破坏 |
| Twin Spires | [进入双塔](http://127.0.0.1:8736/runtime/index.html?map=100) | 从开阔处观察冲击波、爆坑、脚印和双塔结构 |

这三张地图的自由模式支持巨人。其他地图、战役与僵尸模式保留常规操作。启动巨人版无需另行安装原版。

## 地鸣

在[南校园](http://127.0.0.1:8736/runtime/index.html?map=103&v=rumble)按 **F4** 无爆变身，或在任一巨人地图按 **I** 变身。等到底栏出现「地鸣 50」，按 **G** 或点击按钮。玩家身后会出现 50 名同款 60 米巨人，合计 51 名。再按 **G** 收回队伍。解除变身、重置或换图也会收回。

- 阵列分 5 排，每排 10 名。第一排位于身后 48 米，排距 29 米，同排中心间距 34 米，相邻排横向错开 17 米。最左和最右队员的中心相距 323 米。
- 用 **WASD** 移动，**Shift** 冲锋，方向键转身，**空格** 重踩。全队同步摆臂、抬脚、转向和落脚，每个队员按脚下地面调整高度。撞楼、踩地和行人的反应按各自位置计算。落脚次数只统计玩家。大量建筑同时倒塌时，结构变化可能比动作稍晚。
- 召唤保持当前机位，前排可能挡住普通跟随视野。按 **PageDown** 或点「全队」查看阵列，**Q / E** 或右键拖动环视，滚轮调整远近。再按 **PageDown** 返回。**F2** 地图和小地图上，浅色箭头是你，橙色圆点是队员。靠近地图边缘时保持阵列间距，越界的队员回到场内后再参与地面破坏。
- 每次召唤从头播放 20 秒地鸣配乐，结束后队伍继续跟随。召唤时会停止尚未播完的变身段。切换镜头不重播，提前收回会停播。**Esc → Settings → 变身与地鸣音乐** 控制音量。

## 从怀士堂出发

- 按 **F3** 选择南门、北门、逸仙路、惺亭、图书馆等 36 个步行或俯瞰位置。在搜索栏输入 **335**、**161**、**船池** 或 **广寒宫**，回车跳到首项，也可点「全部建筑」查看校图索引。搜索后可选「楼外俯瞰」「近看立面」「步行入口」或「进入室内」，再点击建筑。按 **F** 落地，脚下有屋顶时会落到屋顶。红楼还可按曾用名查询，例如「马岗堂」「美臣屋」「孖屋」「旧女学」。
- 近看[中轴线孙中山先生铜像](http://127.0.0.1:8736/runtime/index.html?map=103&front=YXB)。F3 可搜“孙中山”“铜像”或“YXB”。门楼、露天纪念物等 11 处地标只有外部视角。
- **步行入口** 会把你放在一层门外。人形步行靠近时，屏幕下方会显示楼名。按 **Y** 开门，用 **W** 走进楼里。退离门轨后可从任一侧按 **Y** 关门，两扇门相对时面朝要操作的那扇。门体受损后停止滑动，缺口可以继续扩大。试试[怀士堂木格门](http://127.0.0.1:8736/runtime/index.html?map=103&entry=492)和 [348 栋教室入口](http://127.0.0.1:8736/runtime/index.html?map=103&entry=348)。链接会开新局，要保留破坏请在游戏中用 **F3**。
- **进入室内** 时先选楼层再点楼名，到达后用 **WASD** 走动。按 **[** 下楼，按 **]** 上楼。快捷换层会在目标层重新找安全落脚点，所在位置可能变化。楼层已经坍塌时可退回 F3 选其他层或切回楼外。也能直接走折返楼梯。按 **F** 可以自由飞行。
- 试试[第一教学楼](http://127.0.0.1:8736/runtime/index.html?map=103&inside=348)、[图书馆二层书架区](http://127.0.0.1:8736/runtime/index.html?map=103&inside=335&floor=2)、[学五食堂](http://127.0.0.1:8736/runtime/index.html?map=103&inside=109)、[英东体育馆](http://127.0.0.1:8736/runtime/index.html?map=103&inside=302)和[103 栋宿舍](http://127.0.0.1:8736/runtime/index.html?map=103&inside=103)。楼内链接用 `inside=楼号&floor=楼层`，省略楼层从一楼开始。内部布局以游戏通行和破坏效果为准。
- 打开 **F2** 九区地图，滚轮放大，移到校内楼房上查看楼号、建筑名和受损比例。单击标记目的地，人形时按住 **Shift** 单击建筑轮廓就能前往楼外。
- 导览保留当前场景的破坏，变身后先按 **I** 解除再使用。高空导览看全景时，如离地超过 105 米，先按 **F** 落地才能变身。切换到其他地图会开新局。
- 可从[北门广场](http://127.0.0.1:8736/runtime/index.html?map=103&stop=2)、[南门](http://127.0.0.1:8736/runtime/index.html?map=103&stop=25)或[图书馆上空](http://127.0.0.1:8736/runtime/index.html?map=103&building=335)直接开新局。链接中的 `stop` 对应 F3 的导览序号，`building` 对应校内建筑编号，`front` 打开同一编号的近景。也可直接到[哲生堂](http://127.0.0.1:8736/runtime/index.html?map=103&front=571)、[怀士堂](http://127.0.0.1:8736/runtime/index.html?map=103&front=492)或[孖屋之一](http://127.0.0.1:8736/runtime/index.html?map=103&front=312)。按 **X** 回到该链接选定的起点。
- **Shift + I** 或「第一人称变身」从人眼高度蓄力。冲击波展开，视线随着双臂抬起、身体站直升高。用鼠标或方向键接管俯仰。**I** 默认是第三人称全景。两种方式都可在蓄力、爆炸、变身完成后按 **C** 换视角，不会重新引爆或重新播放音乐。按 **End** 切换街角视角。
- 在北门变身，观察波前向南推进。到达 1,080 米后南门仍在范围外。按 **I** 恢复人形，再用 **F3** 去南门检查。按 **X** 重建本局。
- 南校园有 365 个可破坏框架，其中 197 个对应校内建筑、附楼、亭、牌坊等，另外 168 个是红框内外围体块。其中 186 个校内单元有室内，外墙受损后能看到分层房间、楼梯和陈设。地形、道路和外观近似，详细依据及限制见[资料与建模说明](./runtime/campus/SOURCES.md)。

### 在南校园试撞完整楼房

从[怀士堂前草坪](http://127.0.0.1:8736/runtime/index.html?map=103&v=collapse)进入。按 **F4** 或点「无爆变身」，场地保持原样。按住 **Shift + W** 冲向正前方。想看清墙面变化，先按住鼠标右键将视角拖到侧面，保持右键按下再冲锋。**Home** 恢复跟随。原有 **I** 和 **Shift + I** 仍然触发带慢动作和配乐的变身核爆。

- 在[南校园新体育馆](http://127.0.0.1:8736/runtime/index.html?map=103&inside=369)可查看羽毛球场、高窗、看台、端墙校训和屋架。按 **F** 后持续按 **空格** 上升，**C** 下降。停在表面时会自动让开楼板。
- 近看[积臣屋的茶座和书桌](http://127.0.0.1:8736/runtime/index.html?map=103&inside=308&v=fittings)、[门诊部的器械柜](http://127.0.0.1:8736/runtime/index.html?map=103&inside=279&v=fittings)、[泳场配套区](http://127.0.0.1:8736/runtime/index.html?map=103&inside=315&v=fittings)或[学人馆客房](http://127.0.0.1:8736/runtime/index.html?map=103&inside=588&floor=2&v=fittings)。用小范围切割试试只碰一侧家具。
- 打开[怀士堂正厅](http://127.0.0.1:8736/runtime/index.html?map=103&inside=492&v=balcony)，按 **]** 到楼座俯瞰同一个讲台。在[梁銶琚堂二楼](http://127.0.0.1:8736/runtime/index.html?map=103&inside=487&floor=2&v=balcony)往前走到护栏，按 **2** 再点击画面做局部切割，按 **[** 下楼查看破口。正常步行会被护栏挡住，起跳或翻越有可能落到下层。
- 在[162 栋宿舍](http://127.0.0.1:8736/runtime/index.html?map=103&inside=162&v=stock)试衣柜，或到[474 栋办公室](http://127.0.0.1:8736/runtime/index.html?map=103&inside=474&v=stock)试办公桌。人形时先单击画面锁定鼠标，按 **G**，瞄准家具主体，右键拿起、再按右键放下。拿着物件时左键抛出，空手左键推开。留意落点和墙体破口。**X** 重置后用 **2** 切同一个目标，看邻座是否还在。显示器、书本等小件仍随所属桌柜活动。
- 进[第一教学楼三楼](http://127.0.0.1:8736/runtime/index.html?map=103&inside=348&floor=3&v=seating)，瞄准走道两侧的椅背，按 **G** 可以单独抓起课椅。准星下方显示实际命中的家具名称和以米为单位的距离。低头看走道旁长桌的一端。按 **2** 对着支脚中段点一下，中间会出现小孔。再沿着缺口向两边切透，失去支撑的一头会下落。切割器能继续穿到下一层，地砖、天花板和阴影跟随同一条路径裁切。
- 人形按 **2**，先点击画面锁定鼠标，再按左键小范围切割。能看到破口附近的阳台与门窗保留下来。再次用 **F4** 冲撞这栋楼，已切开的墙也会继续受力。
- 在[103 栋](http://127.0.0.1:8736/runtime/index.html?map=103&front=103&v=collapse)前用 **F4**，轻碰一侧后松开。观察门窗缺口和局部楼板下落，继续穿过楼体可看到楼层相继脱离。等落地后按 **空格**，较大的残骸还能被再次踩碎。
- 在[园东宿舍区](http://127.0.0.1:8736/runtime/index.html?map=103&stop=11&v=finishes)按 **F4** 后按住 **Shift + W**，穿过 161 和 162 栋。松开移动键后用 **Q / E** 环视。检查屋面露出、楼层滑落和落稳三个阶段。宿舍大屋面的米灰色会随残片保留，小绿瓦顶仍有自己的颜色。光照和翻转会改变局部明暗。
- 想看家具落下的过程，可从[103 栋近景](http://127.0.0.1:8736/runtime/index.html?map=103&front=103&v=motion)无爆变身。先把视角转到斜侧方，冲到碰上楼房就松开前进键。整件脱离的床架、柜子等能翻转落下，撞碎后只留下对应的碎料。损坏范围大时会优先计算楼板和主要构件，家具可能直接碎开。
- 在[船池实验室](http://127.0.0.1:8736/runtime/index.html?map=103&front=216&v=collapse)横穿一段，观察远处仍有支撑的墙段。用左右方向键转动身体也会撞到附近楼房。**Q / E** 只移动镜头。
- **I** 解除变身后，系统会检查附近倒下的墙板、家具和堆积的瓦砾，优先选择头顶和面前有空隙的位置。人形能踩上矮残骸，按住 **Shift** 可以跨较高的台阶。楼板翻倒时，脚下高度也会变化。**X** 重新生成场景并回到当前链接的起点。请等城市加载完成后再按变身键。

局部碰撞先切除接触处材料。失去支撑的一段楼板、砖墙和顶盖会下坠，剩余支撑失稳时上层继续倾倒。大块由游戏原有刚体系统处理，小块在密集破坏时并入碎石颗粒。破口和阴影使用相同的位置。门窗等装饰会跟随仍连在一起的构件，构件断开或翻转后，仍存在的屋面、外墙和楼层表面沿用原本的主色。新断面和细碎颗粒使用简化材料。近似碰撞范围和游戏阈值不代表现实建筑的结构表现。

## 街头行人

先在人类视角往左看，酒店附近的行人会在街边交谈。其他区域有人去站台候车或在摊前停留。行人会在有斑马线的路口观察来车。变身预警会打断日常活动。

南校园有 432 名行人，主城有 288 名，双塔有 192 名。出生后先看街边，按 **I** 观察附近行人在蓄力时逃离。变身后按 **C** 和 **↓** 低头看脚下，朝另一个街区冲锋。行人会受冲击波、踩踏、身体碰撞、倒塌楼板、碎块、车辆和普通爆炸影响。轻击后可以起身。小地图会显示本区行人和避险人数。详见[路人行为与测试](./runtime/PEDESTRIANS.md)。

路人会对头顶失去支撑的楼板做出反应。结构刚断开时，灰尘沿断面散开。楼板撞到下方时，落点会再扬起一团土色灰尘。单纯预警和扬尘不会计入受击。楼体直接撞人或落地时的近距离冲击都可能使人倒地。

逃生时，路人会绕开已落地的大块残骸，在坑边寻找能迈过的台阶。被掀上停放车辆后，能自行起身且有合适落点的人会从车顶跳下。按 **F2** 打开地图，切到「街况」页。发生过绕行或跳下后，面板下方会显示相应次数。堵死的巷口、高落差和重伤仍可能使人留在原地。

## 九宫格地图

按 **F2** 或点击右上角小地图展开。用数字键 **1–9** 选地标，也可以点图内任意位置。收起后，绿色指针显示相对朝向和直线距离。进入目标 17 米内会显示「已抵达」。选择方向只设置路标，移动仍由玩家控制。按 **F2** 展开后用 **Backspace** 清除标记，**Esc** 收起地图。看地图时，冲击波、行人和楼房仍在运动。

点 **我的位置** 可放大到附近街区，或在地图上滚轮缩放、按住拖动。按 **+ / −** 调整比例，**0** 返回全图。移动鼠标到坑内可读到路面相对海拔零点的标高。地图每 2 米取一个样本，约每 3 米高差画一条等高线，最深处另标 17 米。标高按 0.1 米取整，小于格距的细节可能省略。浅色脚印标记最近 12 处真实落脚，沿用左右脚和朝向。

街角或街景视角下，蓝色圆点和相机图标标出观察位置，白箭头仍指向巨人前方。地面波环按冲击波与街面的交线绘制，高空变身时会等波前触地后才扩开。

切换到 **街况** 看避险人数、起身次数和碰撞统计。橙色点是正在警觉或逃离的人，红圈表示正在受冲击、倒地或起身。面板按本局累计事件分项，文中受冲击人数已去重。点击最近事件会放大现场，保留原来的路标。

南校园的九个地标依次为丰盛堂、南校园体育馆、162 栋、惺亭、英东体育馆、熊德龙学生活动中心、外国语学院、船池实验室与东门。下表适用于 Meridian 和 Twin Spires。

| 按键与区位 | 北 | 中 | 南 |
| --- | --- | --- | --- |
| 西侧 | **1** A1 港区热电站 | **4** B1 花园钟楼 | **7** C1 西街水塔 |
| 中轴 | **2** A2 北岸信号塔 | **5** B2 子午线酒店或中央北塔 | **8** C2 南城影院 |
| 东侧 | **3** A3 棱镜大厦 | **6** B3 东港灯塔 | **9** C3 云顶酒店 |

朝 **2** 的方向可以看到渡轮、岸吊和拱桥。港口位于可玩区域之外，只用于远景。冲击波掠过水面会激起浪花。按 **N** 查看夜间窗灯。楼顶地标和街上的候车亭、报刊亭、水果摊、露天咖啡座、花台、货箱都能破坏。主城有 218 处可破坏的街边设施、58 处花园和 200 辆新停放的汽车，双塔对应为 95 处、35 处和 101 辆。

以引擎原始地图的 `site.playArea` 为基准，含两侧码头及边缘空间。长宽各扩为 3 倍，面积为原来的 9 倍。原城的楼体、轨道、港口和出生点保持原坐标，九宫格围绕地图坐标原点划分。外围八区增建街道、楼群、商铺和公园。外区使用简化的楼层、立柱和外墙，参与碰撞与破坏。主城东西两岸还有沿河步道与可破坏护栏。外围水道以外的天际线只作背景。西岸有红砖仓库，东岸以玻璃办公楼为主。到了夜间，可从北岸看拱桥的倒影，南面能看到山间海湾和货船。按 **R** 切换晴天和暴雨。

| 地图 | 原地图边界 | 新地图边界 | 新面积 | 参与求解的建筑框架 |
| --- | --- | --- | --- | --- |
| Meridian | 164 × 265 米 | 492 × 795 米 | 391,140 平方米 | 231 |
| Twin Spires | 128 × 128 米 | 384 × 384 米 | 147,456 平方米 | 97 |
| 中山大学南校园 | 按红框独立建图 | 896 × 1,440 米 | 1,290,240 平方米 | 365 |

右上角的九宫格上北下南，左上为 A1，中心为 B2，右下为 C3。白箭头表示朝向，橙框标出所在区，十字标上次爆心。引爆后圆环随波前移动。各区百分数表示原建筑框架已被切除或脱离支撑的体积占比，包含楼板、墙和玻璃，不计路面与飞散碎块的重复碰撞。数字越大，颜色越红。地图格按区域排布，长宽各自缩放。

想看冲击波从一端扫到另一端，可以按 **F** 进入飞行，按住 **Shift + 空格** 升到楼顶之上，用 **WASD** 飞到 A1 或 C3 的路面上方，松开方向键，再按 **F** 垂直落地。停在楼顶上方会落在屋顶。按 **I** 在当前位置变身，朝中央城区冲锋。不要飞出九宫格，空中变身限制为离地 105 米内。

### 从高处辨认街区

按 **N** 查看夜景。单栋楼失去支撑的体积越多，仍留在原位的部分窗灯就会先变暗，再分楼层熄灭。窗玻璃仍会反射邻楼的灯光。停电按结构损失估算，楼外路灯和远景照明独立。**X** 重置后恢复。

在外围八区，港边仓库可以看到烟囱和瓦脊，住宅区有屋顶花园和玻璃温室，办公楼上有太阳能板、机房和天线。A3、C3 各有一处高楼停机坪，靠白圈和 H 标记辨认，它们是可破坏的建筑细节，游戏里没有新增可驾驶的直升机。主城 190 处、双塔 85 处普通屋顶采用这七种布置，另有八座外围地标保留原来的造型。

这些设施和顶层一起参与结构计算。可以用普通武器打掉局部，也可以等下层支撑倒塌，看整座屋顶落下。机房采用空心墙体，玻璃、金属外壳和标线按薄层估算质量。这会改变外围楼房的断裂和落地过程，数值是游戏参数。

## 第一次试玩

起始街道上按 **I**，动作完成后按 **PageUp** 看脸，按住 **E** 约三分之一秒转到正面。按 **C** 切换到第一人称，长按 **↓** 能看见胸口和双脚。再按 **C** 和 **Home** 回到跟随视角，按住 **Shift + W** 冲向楼群，松手后按住空格再放开。最后按 **I** 回到人形，沿坡走出爆坑。恢复人形时会检查脚下支撑、肩部和头顶空间，尽量在原地落脚。爬上坑内的台阶时视线会平滑抬升，实际踩到的高度、跳跃和再次引爆的坐标仍按实体计算。**X** 会清空本局破坏并重建城市。

| 按键 | 作用 |
| --- | --- |
| I 或下方变身按钮 | 在当前坐标蓄力、引爆、变身。行动解锁后再按可恢复人形 |
| WASD，Shift | 行走、横移、冲锋。正常落脚也会破坏路面。人形冲刺可翻越不高于 1.38 米的低矮障碍 |
| 鼠标或方向键 | 控制转身及俯仰，点击游戏画面可锁定鼠标 |
| Shift + I | 第一人称变身，升到巨人眼睛高度后继续用该视角 |
| C | 蓄力、核爆、变身后切换第一或第三人称，保持同一身体位置 |
| F3 | 南校园导览与楼号搜索，人形时可用 |
| Y | 南校园人形步行模式，开关附近的楼门 |
| [ 和 ] | 在校内楼房里下楼、上楼 |
| F4 或「无爆变身」 | 仅限南校园人形时使用。保留周围建筑，直接切换为可操作的巨人 |
| G 或「地鸣」 | 变身完成后召唤 50 名巨人，再按收回。人形时保留原有重力枪快捷键 |
| PageDown 或「全队」 | 召唤后切换全队视角，再按返回原视角 |
| PageUp 或「特写」 | 变身完成后进入面部特写，重按回到切换前的视角 |
| End 或街角、街景按钮 | 变身时从路边看爆炸，变身完成后从街边仰视。再按一次或按 Home 返回 |
| Q / E、右键拖动 | 只环绕观看。用鼠标转身或左右方向键才能扫击建筑 |
| 滚轮、Home | 调节第三人称距离，恢复默认机位 |
| 空格 | 人形跳跃。巨人重踩，长按可延长抬脚动作 |
| F | 人形时切换飞行和就地降落。飞行时用空格上升，C 下降，Shift 加速 |
| F2 | 展开或收起实时地图。在地图中按 1–9 标记地标，Backspace 清除标记 |
| 1 | 人形时调出普通武器，选择火箭 |
| Esc | 暂停、调节音量、查看按键 |
| X | 重置当前地图，同时终止正在进行的变身和配乐 |

切回人形后，步行会检查墙体和头顶空间。沿墙斜走可以滑向侧面，冲刺可越过低台，过高的障碍需要跳过或绕行。核爆坑里的岩石和多层路基允许更大的攀爬高度。飞行降落会检查落点附近的净空，墙边可能微调位置。人形步行检查当前固定结构，飞来的碎块不会把玩家本人砸倒。

### 面部特写

按 **PageUp** 或点底部「特写」，镜头对准头部稍偏侧的位置。用 **Q / E** 或右键拖动环绕，滚轮微调距离。拉近时最小镜头距离是 8.6 米，拉远时画面会逐渐容纳全身。行走和重踩时镜头跟着头部，正面观察时 **W** 会让巨人朝镜头走。按住 **空格** 可看下颌随蓄力张开，松开后落脚并收颌。眼窝、齿列和下颌跟随同一套头部变换，阴影同步更新。

再按一次 **PageUp** 恢复原来的视角、距离和环绕角度。之前在街边观察时，会按当前地点重新选取视线通畅的街边位置。也可以从特写直接按 **C** 进入第一人称、**End** 切街景或 **Home** 回到背后。相机切换不改变巨人的世界坐标及朝向。

### 握拳、换向与重踩

冲锋和重踩蓄力时，四指弯曲后拇指合拢。握拳会抬高手部碰撞的下缘。每只手仍用一个随动作变化的碰撞体，指缝不独立参与碰撞。脚趾在抬脚时弯曲，接地前展开。脚印和模型共用五个趾垫的中心。

按住 **Shift + W**，再换成 **S**，巨人会先收住向前的速度，再向后走。左右横移也可以直接换向。转弯时摆臂幅度会随步长收小。冲锋中按 **空格**，巨人用已迈出的脚重踩，留在地上的另一只脚支撑身体。松开空格后看脚底的凹坑，随后按 **C** 再按 **↓** 看近处足印。

在爆坑底连续重踩时，地面最多下陷至约 −17.7 米。落脚前后地面高度的变化取决于剩余厚度。踩到空地会留下地形变化，建筑破坏只在接触到有材料的部分时计入。

### 街景观察

按 **I** 后，在蓄力或变身过程中按 **End**，也可以点底栏「街角」。镜头优先找人行道或公园，观察高度约 1.81 米。镜头从旁边看爆心，不改变你的实际坐标。冲击波抵达观察点才会震动。街道被堵住或地面突然塌陷时会重新选点，找不到合适位置会回到默认变身镜头。

变身时再按 **End** 或点「全景」就能退出观察。**Home** 随时恢复默认镜头。变身完成后仍可从同一位置看巨人走过，再按 **C** 回到巨人眼睛的位置。

变身完成后按 **End**，镜头会优先选择离地约 1.8 米的街角，跟踪巨人的动作。按住 **Shift + W**，可以看到巨人从镜头前跑过。**Q / E** 环视，滚轮调整选点距离。巨人移动仍跟随身体朝向。视线受阻、距离过近或脚下继续塌陷时会重新选点。找不到合适的低机位时，镜头临时升高或改用跟随视角。切换第一人称、解除变身或重置会退出街景。

## 慢动作和配乐

变身前按 **F** 飞行，按 **E** 或空格升高，在距地面 105 米内按 **I** 可以从空中起爆。火球从当前高度展开。压力波到达路面时才出现地面波环，实际挖出坑后才升起土柱。镜头先看高处的火球，再跟随巨人落回地面。

火球和配乐跟随本地变身时钟。沿街受光、波环和扬尘跟随实际破坏进度。大批建筑同时倒塌时，波环可能暂时放慢，游戏会继续计算至 1080 米。

单人模式会在本机下一次可用的物理更新里处理变身爆炸。移动中的脚底和身体碰撞按顺序提交，同一帧的落脚与姿态一并送入求解器。画面、声音和实际结构破坏仍可能相差几帧，尤其在连续倒楼期间。

蓄力时可看街边行人和电弧。起爆后镜头先拉远跟随冲击波，再降到侧面看烟柱。巨人在坑中从屈膝姿态站起，肩背和小腿的蒸汽沿行进方向拖曳。火球和烟柱使用低分辨率体积渲染，和场景共用深度测试。靠近第一人称镜头的头肩蒸汽会隐藏。烟柱下部先散去，顶部继续上浮并顺风漂移，到起爆后 12.6 秒模拟时间完全散去。解除变身时残云还在，暂停时烟云也会停下。

受损地面保留形状，发亮的裂纹会逐渐冷却。在 **N** 夜景下，观察脚下的余光如何照亮巨人、路人和楼房。光源留在实际挖开的坑底，约 14 秒模拟时间后熄灭。材质最多记录最近 8 处不同爆坑，早期坑位即使不再显示焦痕，物理凹陷仍然保留。爆心高光跟着实际投影移动，边缘保留城市轮廓。波前经过建筑时，玻璃从破裂的窗格飞出，墙体扬起粉尘。楼板、车辆和落地碎块按实际接触位置扬尘。细小飞屑是视觉效果，行人碰撞由实体求解器判定。

| 从按下 I 起经过的时间 | 画面与操作 |
| --- | --- |
| 0 至 2.67 秒 | 保持街道视角蓄力，播放变身配乐 |
| 约 2.67 秒 | 引爆冲击波，按 60 fps 从零计数为第 160 帧 |
| 2.67 至 4.42 秒 | 火球、冲击波、倒塌和镜头一起以 0.18 倍速推进 |
| 4.42 至 7.92 秒 | 平滑恢复到正常速度 |
| 约 9.11 秒 | 交还巨人控制权，可移动、切换视角和踩踏 |
| 15.75 秒 | 配乐自然淡出，不循环 |

变身音乐文件为 `runtime/colossus/transform.wav`，44.1 kHz、24 位双声道，共 694575 个采样帧。变身段按原速播放，物理慢放不改变音高。音频设备未就绪、浏览器静音或音乐音量为零时，动画仍能进行。退出巨人、换图或重置都会结束本次播放。游戏内配乐只在本机回环地址启用。配乐的授权范围见[许可与署名](LICENSE.md)。

地鸣配乐长 20 秒，末尾 0.45 秒淡出。游戏内文件为 `runtime/colossus/rumble.wav`，44.1 kHz、16 位双声道，共 882000 个采样帧。通过本机启动器播放。

在 **Esc → Settings** 里，「环境与动作音效」默认 100%，「变身与地鸣音乐」默认 75%。两项单独保存。**Audio** 同时开关两路。暂停和切到后台时两路淡出。继续时音乐从对应位置恢复，已过去的短促冲击不会重新触发。刷新页面会开始新的一局。

按 **I** 后在蓄力时按 **End**。在街角观察时，气浪声和镜头震动采用同一次冲击波到达信号。日常环境、远处爆炸和物体碰撞仍有各自的声音。巨人的慢走、冲锋和重踩有不同的触地声，远近和左右位置随镜头变化。

声音验证可运行 `node runtime/test_sound.mjs`，以及使用本机 Chrome 的 `node runtime/test_sound_browser.cjs` 和 `node runtime/test_impact_sound_browser.cjs`。浏览器测试只记录声音输出的峰值、均方根及事件时刻，不录制声音。脚本读取本地 Playwright 和已安装的浏览器。

## 破坏范围与边界

- 身高按直立脚底至头顶计算，为 60 米。基础外形使用用户提供的三张参考图。动画设定另参考[动画官网图鉴](https://shingeki.tv/season1/yougo/)和[角色资料](https://www.animatetimes.com/news/details.php?id=1645063558)。
- 变身冲击半径为 1,080 米，等于原先 120 米的 9 倍。波前从爆心附近向外扩张，约 2.84 秒模拟时间后到达设定半径。Meridian 和 Twin Spires 的对角线均短于该距离。南校园纵向更长，爆心在边缘时远端不会被波及。近处承重结构失效，远处以幕墙、窗户及局部构件受损为主。具体结果随位置、构件分布和本局随机种子变化。
- 抛射力度参数从 40 调至 92。冲量随距离及质量衰减，同一波对同一运动物体只施加一次。部分路边停放车辆会从静态模型转成刚体，被掀起后参与撞击。车辆与其他重物撞上道路时，达到冲击阈值会再压低地面。停放车辆不可驾驶。引擎原有的每步速度上限保留。
- 平地变身的主坑半径约 72 米、目标中心深度约 14.8 米。普通步行、冲锋和重踩的目标压入深度分别约 1.24、1.85 和 3.7 米，受落点、坑形及现有地面限制。坑底最低约为 −17.7 米。高空变身的地面作用随高度减弱。
- 每只脚在脚跟、足弓和前掌共取 9 个高度。巨人会在斜坡上调整脚踝，抬腿时松开脚掌。遇到高低突变的断面，脚掌会保留一定穿插，避免强行扭转脚踝。
- 脚印跟随左右脚方向，地面会压出脚跟、足弓和五个趾印。重踩外侧还有一圈浅坑。最近 12 处落脚点额外显示细裂纹。更早的地形凹陷持续保留到重置本局。
- 足底、膝、腿、躯干、肩臂和头部共用 22 个碰撞体。破坏以游戏中的实体体积、承重构件和地面碰撞更新为准。近地爆炸、切削、撞到墙基和较重的坠落碎块也会影响路面。仅上层接触时，地面需等实际受到冲击才会凹陷。
- 连续变身时，相邻的凹陷使用对齐的水平网格。竖直精度为 1.25 厘米。大批楼体坍塌时，引擎会将部分破碎材料按颗粒群计算。支撑柱、完整楼板和车辆继续使用实体碰撞。车辆先撞到墙面或其他物体时会在碰撞位置迸出火花，重物落地才会压出坑。
- 外围公园的小路属于地面。长椅、路灯、树木和车辆会在失去所有着地点后掉落。外围停放的轿车与旅行车在游戏中分别设为 1.57 吨和 1.86 吨，切开的部件保留对应的重量。实际砸地数量受行进路线与沿途拦截影响。
- Twin Spires 原始南塔底部两层存在无操作自行倒塌的问题。本副本将这两层柱的承载参数提高 24%，让玩家有时间接近双塔。其他原有楼体保留原承载参数。
- 头骨、眼窝、颧骨、两排弧形牙列、咬肌和胸腹使用独立曲面，站立时有呼吸动作。脚底中央在支撑期保持位置，转身和横移会换脚。重踩先转移重心，落点比站立时向前约 4.68 米，落地后再收脚。长按空格最长可延长 0.82 秒的抬脚时间。
- 大量碎块同时运动时帧率会下降。必要时可以在 Settings 中关闭反射和高清车辆。

### 碎石和深坑

加载城市时，显卡会先用空的碎石列表执行一次筛选和绘制。这个预热步骤在独立的单像素目标上完成，用来减轻第一次起爆的画面停顿，不产生任何可见物体或碰撞。

变身坑的缓坡按 1 米网格开挖，相邻地块共用起伏趋势。脚印保留 25 厘米网格，小型撞击按范围选择更细的地块。沿坑底向外走，能看到裂纹在不同深度的岩面上转折。大约 14 秒模拟时间后，余热消退，之后仍可看到焦痕和脚印。切到飞行模式俯瞰时，镜头会根据高度和近处墙面的距离调整近裁剪面的位置。

在外区按 **I**，等冲击波扫过后用 **C** 切到第一人称，低头看脚下。飞散的石块、落到路面的碎石堆和坑底使用同一套城市坐标。近处可见石块纹理，远处会简化轮廓，屏幕上不到一个像素的小颗粒可能不绘制。靠近后会重新判断可见性。碎石堆是引擎按小块地面统计的沉积物，无法逐粒操作。

两座城市均在横向 1,024 米见方的显示范围内。飞出范围的小颗粒仍由物理端计算。用于画面的飞石高度范围约为 −20 至 236 米，堆积层约为 −20 至 108 米，超出高度时显示在上限或下限。原引擎一次最多传回 524,288 行堆积物，达到上限后部分沉积物可能不显示。这些限制不改变建筑坍塌、巨人碰撞或行人受力。

## 复查与修改

在巨人版目录运行 `node runtime/test_campus_fronts.mjs` 可检查 197 个近景机位、历史名称、门廊台阶与屋脊。

运行 `node runtime/test_campus_collision.mjs` 可用游戏物理引擎检查轻擦、转身、冲撞、重踩、残骸再破碎以及变身核爆叠加。检查包括未接触墙段的保留、坠落构件位姿、材质缺口、地面和材料体积收支。浏览器画面与实际帧率仍需单独验证。

运行 `node runtime/test_campus_finishes.mjs` 核对原始底色、断面、楼板表面与刚体翻转后的取色位置。

运行 `node runtime/test_campus_flight.mjs` 检查屋面的材料质量及飞行，`node runtime/test_campus_tools.mjs` 检查逐栋切割和二次撞击。

室内检查运行 `node runtime/test_campus_rooms.mjs`。检查场景和浏览器打包后的两套落脚点、家具与楼梯井边界、渲染分组和楼梯往返。运行 `node runtime/test_campus_collision.mjs` 检查缺口、楼板掉落和材料总量。`node runtime/test_campus_furniture.mjs` 逐帧核对移动陈设和物理实体，检查旧位置清空、旋转和二次破碎。`node runtime/test_campus_stock.mjs` 遍历各楼层陈设的实体、净空和显存分配。`node runtime/test_campus_bores.mjs` 检查斜向切割、地砖边缘、接触阴影和密集切口。`node runtime/test_campus_targets.mjs` 核对座椅、瞄准名称、距离与单件抓取。`node runtime/test_campus_support.mjs` 检查局部破洞后桌柜的坠落、倾倒以及切割和抓取时其余陈设的保留。

南校园专项测试为 `node runtime/test_campus.mjs`，第一人称变身测试为 `node runtime/test_birth_eye.mjs`。两项都在巨人版根目录执行。前者检查楼体、导览、街具、行人、倒塌、地形和两端先后引爆，后者检查不同高度的视线连续性、手臂长度和控制权切换。

积水在送往显卡前会重新排列，防止核爆后出现蓝色悬空面。破损的消火栓会随地面继续下沉，已喷出的水滴保留原来的运动轨迹。水源有容量限制。碎片缓冲区根据实际需求扩容。持续低于 20 帧时自动降低 3D 场景的像素数，操作界面仍保持原分辨率，帧率稳定后逐档恢复。重置地图也会恢复原分辨率。

九区地图会先按深度得到每个像素最前面的实体表面，再统一计算材质、照明和焦痕。对非常细小的边缘按投影面积做筛选。碰撞、受力、建筑破坏和地图统计不使用这份显示列表。树枝和外墙装饰也分开筛选。窗户、巨人、行人和体积火球沿用各自的绘制方式。全分辨率画面保留，光晕在半宽和四分之一宽的两层中计算。

想排查某块显卡的显示问题，可以分别使用[直接计算表面光照](http://127.0.0.1:8736/runtime/index.html?forward=1)、[绘制全部枝叶和幕墙细节](http://127.0.0.1:8736/runtime/index.html?allDetails=1)或[常规绘制](http://127.0.0.1:8736/runtime/index.html?fullDraw=1)。备用的直接光照路径会先写入最近表面的深度，再对通过深度测试的表面计算光照。新开标签会生成独立场景。可在浏览器控制台用 `__colossus.renderStats()` 查看当前 3D 宽高、已提交的帧号、碎块容量和实际启用的渲染方式。

在巨人版文件夹打开 PowerShell，物理与动作测试只需 Node.js，浏览器测试还需 Playwright 和支持 WebGPU 的 Chrome 或 Edge。

```powershell
node runtime/test.mjs
node runtime/test_colossus.mjs
node runtime/test_grid.mjs
node runtime/test_roofs.mjs
node runtime/test_circuits.mjs
node runtime/test_relief.mjs
node runtime/test_sky.mjs
node runtime/test_cloud.mjs
node runtime/test_pressure.mjs
node runtime/test_facade.mjs
node runtime/test_mains.mjs
node runtime/test_footing.mjs
node runtime/test_reversal.mjs
node runtime/test_slope.mjs
node runtime/test_step_clock.mjs
node runtime/test_contact_queue.mjs
node runtime/test_return.mjs
node runtime/test_human.mjs
node runtime/test_lens.mjs
node runtime/test_burst_lens.mjs
node runtime/test_people.mjs
node runtime/test_contacts.mjs
node runtime/test_fallen.mjs
node runtime/test_shelter.mjs
node runtime/test_trips.mjs
node runtime/test_effects.mjs
node runtime/test_wards.mjs
node runtime/test_waterfront.mjs
node runtime/test_surface.mjs
node runtime/test_paving.mjs
node runtime/test_imprint.mjs
node runtime/test_street_stock.mjs
node runtime/test_obstacles.mjs
node runtime/test_step_off.mjs
node runtime/test_sound.mjs
node runtime/test_grains.mjs
node runtime/test_basin.mjs
node runtime/test_head.mjs
node runtime/test_digits.mjs
node runtime/test_toes.mjs
node runtime/test_portrait_browser.cjs "../Aftershock-QA/portrait-day-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_portrait_browser.cjs "../Aftershock-QA/portrait-twin-$(Get-Date -Format yyyyMMdd-HHmmss)" 100
node runtime/test_grains_browser.cjs "../Aftershock-QA/grains-$(Get-Date -Format yyyyMMdd-HHmmss)"
node runtime/test_atlas_browser.cjs "../Aftershock-QA/atlas-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_reversal_browser.cjs "../Aftershock-QA/turn-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_reversal_browser.cjs "../Aftershock-QA/turn-night-$(Get-Date -Format yyyyMMdd-HHmmss)" 100 --night
node runtime/test_observer_map_browser.cjs "../Aftershock-QA/projected-$(Get-Date -Format yyyyMMdd-HHmmss)" 100 --air --night
node runtime/test_people_browser.cjs "../Aftershock-QA/street-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_sky_browser.cjs "../Aftershock-QA/water-$(Get-Date -Format yyyyMMdd-HHmmss)" --large --stress
node runtime/test_lens_browser.cjs "../Aftershock-QA/street-view-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_burst_lens_browser.cjs "../Aftershock-QA/observer-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_burst_lens_browser.cjs "../Aftershock-QA/observer-night-$(Get-Date -Format yyyyMMdd-HHmmss)" 100 --night --air
node runtime/test_colossus_browser.cjs
node runtime/test_grid_browser.cjs "../Aftershock-QA/main-$(Get-Date -Format yyyyMMdd-HHmmss)" 2
node runtime/test_grid_browser.cjs "../Aftershock-QA/twin-$(Get-Date -Format yyyyMMdd-HHmmss)" 100
```

浏览器测试使用隔离的临时配置，输出保存在相邻的 `Aftershock-QA` 子目录中，含截图与 `result.json`。测试记录 Web Audio 的时钟和信号峰值，不采集扬声器或麦克风。可在游戏地址后加 `?fullDraw=1` 对照原绘制路径，在已带有地图参数的地址后加 `&fullDraw=1`。

| 修改目标 | 文件 |
| --- | --- |
| 南校园分段破坏、楼层脱落和残骸重踩 | `runtime/campus/fracture.mjs` |
| 支架、看台、飞行避障和普通工具切口 | `runtime/campus/roofFrame.mjs`、`arena.mjs`、`flight.mjs`、`removals.mjs` |
| 室内布局、实体、陈设、楼层导览 | `runtime/campus/spaces.mjs`、`roomKits.mjs`、`roomStock.mjs`、`roomMotion.mjs`、`roomArt.mjs`、`furnishing.mjs`、`innerSkin.mjs`、`indoorView.mjs` |
| 独立椅子布置、部件和准星目标 | `runtime/campus/studyChairs.mjs`、`target.mjs`、`runtime/src/hud.mjs` |
| 陈设支撑、局部抓取、切割和接触 | `runtime/campus/fixtureSupport.mjs`、`furnitureTools.mjs`、`contactEdges.mjs`、`roomClearance.mjs` |
| 室内分级加载、颜色与照明 | `runtime/campus/interior.mjs`、`roomShade.mjs`、`ground.mjs` |
| 倾斜残骸、瓦砾和人形落脚 | `runtime/campus/looseGround.mjs`、`rubbleWalk.mjs`、`runtime/test_campus_rubble.mjs` |
| 外墙缺口、随动立面及阴影 | `runtime/campus/damage.mjs`、`material.mjs`、`scene.mjs` |
| 身高基准、冲击半径、关节与碰撞体 | `runtime/colossus/rig.mjs` |
| 头颈细节、表情与跟随特写 | `head.mjs`、`renderer.mjs`、`headView.mjs`、`controller.mjs` |
| 脚步支撑、转身与重踩 | `footing.mjs`、`soleSlope.mjs`、`stepClock.mjs`、`contactQueue.mjs`、`controller.mjs` |
| 路人行为、日常活动、道路网络、骨骼动作与渲染 | `streetPeople.mjs`、`contactPath.mjs`、`fallenContact.mjs`、`fallRisk.mjs`、`routines.mjs`、`walkways.mjs`、`peoplePose.mjs`、`peopleRenderer.mjs` |
| 变身时刻、最低速度、恢复时间和波前同步 | `timing.mjs`、`pressureFront.mjs`、`facade.mjs` |
| 控制、镜头、远景避障 | `controller.mjs`、`occlusion.mjs`、`returnWalk.mjs`、`humanMotion.mjs`、`streetLens.mjs`、`burstLens.mjs`、`movingSight.mjs`、`runtime/src/camera.mjs` |
| 地图边界、道路、楼群、沿街设施 | `grid.mjs`、`streets.mjs`、`blocks.mjs`、`streetscape.mjs`、`streetLife.mjs`、`parks.mjs` |
| 屋顶、楼内照明、地标和港口 | `roofs.mjs`、`circuits.mjs`、`ash.mjs`、`landmarks.mjs`、`harbour.mjs` |
| 实时地图 | `atlas.mjs`、`atlasView.mjs`、`relief.mjs`、`streetReport.mjs`、`guide.mjs`、`guide.css` |
| 九宫格小地图、天际线、GPU 可见性筛选 | `gridHud.mjs`、`observerMark.mjs`、`perimeter.mjs`、`waterfront.mjs`、`sky.mjs`、`visibility.mjs` |
| 表面光照、街景细节、光晕与动态分辨率 | `surface.mjs`、`details.mjs`、`glow.mjs`、`performance.mjs` |
| 飞散颗粒和沉积层的坐标、插值与绘制 | `districtGrains.mjs`、`districtView.mjs`、`districtRubble.mjs` |
| 结构破坏、冲击波分段、路面变形 | `physics.mjs`、`terrain.mjs`、`basin.mjs`、`imprint.mjs` |
| 模型与渲染 | `model.mjs`、`head.mjs`、`limbs.mjs`、`digits.mjs`、`foot.mjs`、`renderer.mjs`、`wave.mjs` |
| 体积火球、烟柱、余热、落地扬尘和蒸汽 | `cloudProfile.mjs`、`plume.mjs`、`ash.mjs`、`afterglow.mjs`、`impactField.mjs`、`collapseDust.mjs`、`trails.mjs` |
| 配乐、撞击声和音量控制 | `music.mjs`、`transform.wav`、`impactSound.mjs`、`effectsMix.mjs` |

上表未列目录的文件都在 `runtime/colossus` 下。修改身高时还要同步调整网格、关节和机位。更换音频时需相应核对时长、采样帧数和测试中的校验值。
