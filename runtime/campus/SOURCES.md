# 中山大学南校园地图说明

这是 Aftershock 巨人版地图 103 的本地游戏模型。采用用户红框内的校园布局，主视角朝向怀士堂。建筑轮廓、楼号和方位以校图为主。游戏中的高度、内部分隔、材料强度、路人行为和破坏效果仅供游玩。不能用于测绘、结构安全、人员疏散或导航。

## 游戏里的步行入口

186 个校内室内单元分别设置一处可用入口。位置按首层墙柱、台阶、坡面和游戏房间的通行空间选取。历史建筑的木格门、其他楼的磨砂玻璃门、门牌、滑轨及破坏后的效果都属于游戏设计。照片中可见的原有大门或门廊仍可能是装饰，按 F3 搜索楼名并选择「步行入口」即可到达可操作的门前。门框与门扇分别连接到实体，门体受损后停止动作，碰撞按剩余材料计算。

## 从红框到游戏坐标

- 基准图取自中山大学计算机学院的[广州校区南校园高清地图下载页](https://cse.sysu.edu.cn/node/1343)，对照平面图与同包鸟瞰图。图片用作观察和定位，运行时由本地数字轮廓、几何体和程序材质生成场景。
- 用户图为 553 × 600 像素，取红框笔画中线。以 3,331 对匹配点作几何配准，在校图上对应左上角约 (7249, 601)、右下角约 (10755, 6243)。这一步验证两张图的相对位置，不能证明绝对坐标精度。
- 参照[校园在 OpenStreetMap 上的范围](https://www.openstreetmap.org/way/300917756)与 34 个地标校准。估计跨度约 895 × 1,444 米，取地形分块可整除的 **896 × 1,440 米**，约 1.29 平方千米。中点为原点，东为正 X，南为正 Z，Y 为相对高度。可破坏区为 X 从 −448 到 448，Z 从 −720 到 720。校图边缘只保留红框内部分，远处珠江和城市天际线只提供背景。
- 地图按九区统计。校内 197 个建筑与构筑物单元中包括牌坊、亭、看台、连体楼拆分段和边界局部。外围另有 136 个 OSM 轮廓及 32 个根据鸟瞰示意补出的体块。**365 是可破坏框架数**。校图未单列的附房、临时建筑、后来改建的楼及红框内的校外空白区，无法逐栋确认现状。
- 385 条道路线段和步行路线，25 组球场、运动场、湖面与泳池轮廓，3,550 棵可破坏树木，2,058 组场地和道路设施。植栽、路灯、自行车、座椅等按道路走向和固定随机种子布置。432 名路人是游戏人口，沿游戏道路寻路。
- 校图中可见的原露天泳池予以保留。学校另有[游泳场馆建设信息](https://zwc.sysu.edu.cn/article/781)和[校方新闻](https://www.sysu.edu.cn/news/info/1881/1395611.htm)。地图采用用户指定的平面布局，结合不同时期资料补足外观。
- 以中轴草坪为相对零点。校图缺少精确高程，使用 4 米地表单元和 0.125 米高度步长近似体育馆周围、北门及湖岸坡度。湖面与泳池为压低的浅水表面，和地表一起切除，未做游泳或深水流体模拟。

## 形体、立面和地貌依据

| 部位 | 用来核对的内容 | 资料 |
| --- | --- | --- |
| 总平面、中轴线和南草坪 | 主路分叉、草坪、林荫、南侧校训与建筑关系 | [校报中的逸仙路](https://xiaobao.sysu.edu.cn/index.aspx?conid=4774)、[中大英文网校园组图](https://www.sysu.edu.cn/sysuen/info/1019/59121.htm)、[南校园照片](https://www.sysu.edu.cn/sysuenold/aboutSYSU/Campus/Guangzhou_South_Campus.htm) |
| 南门、北门广场 | 南门中高两低的檐口，北门牌坊的开间与招牌 | [南门正面](https://commons.wikimedia.org/wiki/File%3ASouth_Gate_of_the_South_Campus_of_Sun_Yat-sen_University_in_2018_02.jpg)、[牌坊沿革](https://www.sysu.edu.cn/news/info/2171/551481.htm)、[北门照片](https://www.eyeshenzhen.com/content/2024-03/19/content_30811791.htm) |
| 怀士堂 | 正面双山墙、拱门、台阶、南端转折 | [文博资料](https://wgb.sysu.edu.cn/article/194)、[校方实景照片](https://www.sysu.edu.cn/news/info/1881/1393891.htm) |
| 惺亭、乙丑进士牌坊 | 八角屋面、石栏、柱列与横匾 | [惺亭](https://stm.sysu.edu.cn/article/3664)、[校园相册](https://bus.sysu.edu.cn/PhotoGallery/Campus)、[牌坊重修纪念](https://edf-edaao.sysu.edu.cn/article/626) |
| 马丁堂、格兰堂 | 砖拱连续开间、扶壁、门厅 | [马丁堂](https://wgb.sysu.edu.cn/article/203)、[博物馆资料](https://bwgxsg.sysu.edu.cn/zh-hans/article/348)、[南方新闻照片](https://static.nfnews.com/content/202411/17/c10259341.html?enterColumnId=87) |
| 图书馆 | 主入口、台阶、层次与屋顶 | [图书馆楼层信息](https://library.sysu.edu.cn/basic/3728)、[入口照片](https://www.wikidata.org/wiki/Q109748381)、[外观照片](https://gs.ctrip.com/html5/you/sight/guangzhou152/2527196.html) |
| 南校园体育馆 | 约 34 米高的分层屋顶和西南高、东北低的场地，入口随地面高差变化 | [体育馆设计资料](https://m.fx361.com/news/2021/1221/20027314.html)、[体育馆实景](https://guangdong.eol.cn/gdgd/202108/t20210816_2145340.shtml) |
| 松涛园、学五食堂 | 弧形立面、门前雨棚和窗带 | [松涛园外观](https://news.sina.com.cn/c/2020-09-29/doc-iivhuipp7204960.shtml)、[校内食堂介绍](https://zwc.sysu.edu.cn/article/219) |
| 善思堂、锡昌堂与中文堂 | 善思堂按六层建模，参考楼体转折、走廊、山墙和玻璃 | [管理学院楼宇沿革](https://bus.sysu.edu.cn/article/9120)、[管理学院相册](https://bus.sysu.edu.cn/PhotoGallery/School)、[哲学系楼宇照片](https://philosophy.sysu.edu.cn/article/5929)、[校园实景相册](https://you.ctrip.com/sight/guangzhou152/64983.html) |
| 161、162 栋 | [规划许可](https://ghzyj.gz.gov.cn/ywpd/cxgh/ghxkgsgb/phgbnew/gcghxkz/content/mpost_7670626.html)列一幢地上 13 层，游戏将相邻两幢均按 13 层近似 | [东区公寓绿化](https://zwc.sysu.edu.cn/article/437)、[162 栋架空层](https://zwc.sysu.edu.cn/article/789) |
| 荣光堂、广寒宫与旧居 | 荣光堂按四层、北面门匾、东侧铁阳台、歇山顶和两扇老虎窗建模，老虎窗方位和阳台尺寸为推估 | [荣光堂](https://wgb.sysu.edu.cn/article/201)、[校友基金会改建说明](https://edf-edaao.sysu.edu.cn/node/625)、[康乐园早期建筑群](https://www.sysu.edu.cn/news/info/1961/247001.htm)、[旧居实景](https://wgb.sysu.edu.cn/article/220) |
| 梁銶琚堂 | 黄色外墙、横向门厅与侧墙通风口 | [广州市规划和自然资源局图文](https://ghzyj.gz.gov.cn/sjb/zw/gzdt/content/post_10678215.html) |
| 永芳堂 | 翻修后的红墙、绿瓦及拱窗，按边界取东翼 | [广州日报照片](https://huacheng.gz-cmc.com/pages/2021/03/16/e2de94de1cb444cf8c68467c8abbfb46.html)、[改造前后](https://news.sina.com.cn/c/2018-11-13/doc-ihnstwwr3647413.shtml) |
| 216 栋船池实验室 | 确认楼号，按校方公布的 204 米水池主体长度校核长翼。外廊、窗带和楼层是近似设计 | [学院资料](https://soet.sysu.edu.cn/zh-hans/indemnification/zhinengshuichi)、[园东区楼号](https://math.sysu.edu.cn/article/1952) |
| 校内编号 | 体育设施、校友之家、宿舍、学院与博物馆名称 | [网络中心场所清单](https://inc.sysu.edu.cn/article/481)、[博物馆地址](https://bwgxsg.sysu.edu.cn/zh-hans/service/open-guide) |

## 数据和源码

- F3 索引内的字母或字母数字混合编号用于区分游戏里的门、亭、附房和连体楼分段。例如 PAI 指牌坊，E5 指看台。校图边界只截到一部分的建筑会标注“边界局部”。搜索机位按建筑外形、周围楼高、树冠和檐口选取。按 F 落地时会先检查当前场景中还存在的支撑面。

- `school.mjs` 是校图上逐处整理的轮廓、局部拆分和游戏结构。门楼、屋顶体量和台阶的运行时修正在 `records.mjs`、`ridges.mjs`、`steps.mjs`。每一栋采用可破坏的墙组、承重件、楼板和顶盖。巨人接触和局部坠落会在外饰及其阴影上切开缺口。整段脱落时，门窗和檐口随所属构件的位姿变化。原有表面和新断面按下节的材质规则分别处理。承重层用内接的直角体近似斜墙和弧面。室内按用途设计，详见下方室内场景说明。
- `context.mjs` 含 © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) 的本地数据提取与改编，按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。保留来源要素号，完成坐标转换、裁切、简化及结构分段。未标注的层数按体量估算。校方资料和游戏本体的权利独立。
- `edges.mjs` 为缺少清晰外轮廓的外围近似建筑。校内的招牌、亭顶、教学楼外饰、道路、球场和树木由本地几何与程序材质绘制。不会在游玩时联网下载地图或照片。
- 在巨人版根目录运行 `node runtime/test_campus.mjs` 与 `node runtime/test_birth_eye.mjs` 即可复测空间范围、渲染批次、行人受力、实体碰撞和第一人称镜头。显卡呈现仍须在支持 WebGPU 的浏览器实测。

### 倒塌后的原始配色

`finishes.mjs` 从各栋楼的外观配置、楼层用途和实际构件范围建立颜色表。画面根据每块材料移动前的坐标查找原楼及楼层。外观层被切开时，留下的实体仍能读到原始屋面、外墙、地面或天花板的主色。新露出的断面和细碎颗粒沿用原有材料。新体育馆和怀士堂读各自模型的上下层屋顶配色。大块构件由 `ground.mjs` 处理，与 `material.mjs` 共用 `surfaceLight.mjs` 中的表面纹理、日夜光照和雾效，不额外绘制一层平面。

运行 `node runtime/test_campus_finishes.mjs` 检查颜色表。实机复测用 `?map=103&stop=11` 进入园东，分别测试无爆变身和核爆后撞楼。使用 `&forward=1` 可复测前向渲染。

## 室内场景和取材范围

校内 197 处中，门楼、铜像、喷泉、亭、露天看台等 11 处为开放地标。其余 186 栋按游戏原有轮廓和层数布置 792 层，外围 168 栋还有 1,243 层简化室内。分隔方式、房间数量、楼梯和物品位置按游戏通行与破坏需求生成。不能据此推断现实建筑的内部布局或承载能力。

- [中大宿舍公示表第 6 页](https://xxgk.sysu.edu.cn/sites/default/files/2025-07/2025%E5%AD%A6%E5%B9%B4%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%AD%A6%E7%94%9F%E5%AE%BF%E8%88%8D%E4%BD%8F%E5%AE%BF%E8%B4%B9%E6%94%B6%E8%B4%B9%E6%A0%87%E5%87%86%E5%85%AC%E7%A4%BA%E8%A1%A8.pdf#page=6)列出 161 栋为单人间、162 栋为四人间，有床架、书桌和储物柜。普通宿舍以[宿舍组照](https://www.sohu.com/a/250868327_778200)为布置参考。端部小房间按可用宽度减配。
- [第二教学楼改造报道](https://news.sina.com.cn/c/2023-08-30/doc-imziwzmr8660962.shtml)用于教室色调、讲台、双屏和窗帘参考。图书馆参考[馆藏指南](https://library.sysu.edu.cn/basic/3728)及[电子阅览室](https://library.sysu.edu.cn/article/3316)设计阅览桌、电脑、书架和书脊。实际分层和座位数未逐一核实。
- [英东体育馆](https://tiyu.sysu.edu.cn/node/1907)用于运动地面配色与场线参考。礼堂座椅、展陈、食堂、办公室、实验教室、泳池、客房和机房属于同类空间的游戏化布置。
- 校内可进入的 792 层有 48 类、103,101 组室内物件。楼层初始批量保存碰撞体，床、桌、柜和书架等使用多个实体表示承重部分。书脊、帘布、杯子等细节随主体显示和裁切，磨砂窗采用程序透光。近处、破口和远景按距离切换细节。四周楼房的内部配套更简化。所有陈设自行建模，没有从参考页面提取贴图。
- `roomClearance.mjs` 让开墙、内柱和其他陈设。`furnitureTools.mjs` 在工具命中时拆分同组物件的所有权，保留旁边没有打到的家具。`fixtureSupport.mjs` 在楼板改变时检查周围支脚，移除原位置对应的显示项，释放失稳的整件物品。每步最多释放 7 件，活动刚体较多时降为 2 件，剩余检查排队。`contactEdges.mjs` 增加桌沿和支脚的接触采样。细小物品仍随主体运动。用 `node runtime/test_campus_stock.mjs`、`node runtime/test_campus_support.mjs` 复查。

### 住宅、工作室和泳场

住宅和客房补充了写字台、床头柜、茶座、屏风和带小屏幕的矮柜。门诊部按诊室补充药品柜、隔帘和推车。办公室和值班室配备文件格、饮水机、复印机、等候椅等。按游戏房间的可用空间放置，空出的门口要能通行。取景时综合选择离障碍有余量、能看到陈设正面的机位。

按所用校图，315 栋紧邻露天池。[英东体育中心图文](https://ce.sysu.edu.cn/zh-hans/article/1215)和[学校泳池维修公告](https://zwc.sysu.edu.cn/article/679)未提供该楼房间布局。游戏保留室外泳池，旁边两层建筑以泳场配套区建模，安排储物柜、长凳、浮板和救生圈。此处没有另建或假定一座现实的室内标准泳池。

`amenities.mjs`、`amenityArt.mjs`、`amenityStock.mjs` 和 `roomViews.mjs` 分别控制补充物件选址、外形、碰撞和室内机位。运行 `node runtime/test_campus_amenities.mjs` 可检查补充物件与通道及原陈设的关系。仍有些小件共用碰撞体，例如杯子和文件放在桌柜上时会随桌柜运动。

### 怀士堂、梁銶琚堂的内景

[校方毕业典礼组图](https://www.sysu.edu.cn/newsen/info/1791/112062.htm)中标明在怀士堂举行的典礼照片用于校对浅色立柱、拱形门厅、吊灯、木扶手座椅、绿桌布和舞台两侧布置。梁銶琚堂参考[中大教育发展基金会相册](https://edf-edaao.sysu.edu.cn/article/585)中的演出和讲座现场，保留木色墙面、分区座椅、深色舞台口和两块侧屏。两地的游戏投影文字、时钟位置、楼座、台阶、灯具尺寸及座位数按现有游戏轮廓设计，没有复刻单次典礼或现实平面。

两个场馆在二楼板中实际留出挑空，一楼和楼座看向同一舞台。手工模型、座椅和实体分组见 `assembly.mjs`、`venueArt.mjs`、`venueFurniture.mjs`、`roomStock.mjs`。运行 `node runtime/test_campus_venues.mjs` 检查中庭、座席通道、栏杆、舞台两侧立柱和命中切口。

### 南校园新体育馆与屋架

[校方校庆杯图文](https://sysu100.sysu.edu.cn/info/1101/9511.htm)和[系统学院比赛组照](https://ssse.sysu.edu.cn/article/1562)提供同一场馆不同角度的参考。新馆 369 栋设置带校训的木饰面端墙、黑色大屏、拱窗、红蓝黄看台、下层折叠座席和木地板羽毛球场。球场数量、座位、屋架、门洞和内部支撑按游戏轮廓安排。英东体育馆 302 栋保留独立的球场配置。

在多数坡屋顶中，`roofFrame.mjs` 将实心轮廓改为有厚度的壳体、封边和立柱，按原有每块屋面的游戏质量重新分配密度。渲染的斜撑和灯具跟随父构件。飞行模式的 `flight.mjs` 会将镜头移出楼板、家具或地下空隙，按住方向键仍可穿过薄墙进入房间。

## 中轴线孙中山先生铜像

依照[中大管理学院刊载的正面照片](https://bus.sysu.edu.cn/article/11106)、[校方校园地图册](https://cse.sysu.edu.cn/node/1343)和[南校园全景](https://www.sysu.edu.cn/images/nxy/nanxiaoyuan.jpg)绘制固定铜像。铜像朝北，右臂前伸，左臂弯曲，身着长外套、马甲和领带。台前是雕花石栏，左右台阶，背后两根旗杆。铜像的侧面、石座纹理、面部和尺寸均按照片推估，没有使用扫描模型或照片贴图。游戏内近景可选 `?map=103&front=YXB`。造型和平台分别见 `bronze.mjs`、`monument.mjs`。

## 碰撞如何对应外观

`fracture.mjs` 以实际切出的墙、楼板和屋面材料为准。巨人经过时，局部墙段和楼板可以先断开。承重损失达到游戏阈值后，由现有的 `Frame.step` 判断支撑和上层释放，再由同一个刚体与颗粒系统处理下坠、碰撞、碎裂和落地。二次撞墙也会按撞击点截取墙段。门、亭等开敞构筑物使用自己的立柱与横梁。外观照片不能提供内部承重信息，游戏破坏过程仅用于交互表现。

`damage.mjs` 保留原有实体完整性标志，并为仍然能追踪的面添加缺口和位姿。每层最多传送 26 个缺口与 7 组位姿，邻近切口会合并。画面和阴影共用这些信息。细小飞屑、粉尘、玻璃粒子不单独参与受力。运行 `node runtime/test_campus_collision.mjs` 可复查物理和显示状态的一致性。

### 陈设下落与近景显示

`roomMotion.mjs` 按碰撞切下的实际材料与 `roomStock.mjs` 的原始布局核对。完整分离的床架、柜子、书架、座椅和桌子等可以保留细节，跟随实体翻转。切断支脚的桌面可以带着切口倾倒。其余残缺部分按原有碎片方式处理。一次最多追踪 72 件带外观的动态陈设。直接撞击导致分离时，单个模拟步最多新增 3 件，物理系统繁忙时减少或暂停新增。达到上限只影响细节保留，材料仍由原系统处理。复查可运行 `node runtime/test_campus_furniture.mjs`。

`interior.mjs` 按视野筛去看不到的室内物件，动态陈设使用移动后的位置。摄像机在完整封闭的楼层内时，暂时略去远处的树木和建筑。楼层破损后恢复室外远景。第一人称变身时，近距离烟火使用较小的中间纹理，冲击波环从近到远逐步提高采样数。两项调整均不改变物理半径和结构受力。

### 座椅与工具准星

`studyChairs.mjs` 在课桌、实验台、电脑桌、办公桌和餐桌旁布置了 45,521 把有独立实体的座椅。坐面、靠背和支撑各自可命中。椅子与桌子分开抓取。靠近柱子、墙角或入口的座位会移开，无法留出空间时省去该座位。此数量是游戏布局的统计。礼堂排座等仍按各自的成组结构处理。

`target.mjs` 读取准星射线击中的实际材料，按原始几何匹配 32 米以内仍在原位的室内陈设。识别不了的碎块仅显示距离。核对显示距离时使用南校园独有的坐标换算。运行 `node runtime/test_campus_targets.mjs` 检查部件、变形切片、打包后准星识别和单椅抓取。

### 切口与失稳

切割时先用刀具路径筛选物件。手持工具只拆出瞄准的单件，火焰会在范围内筛选可燃的陈设。未命中物件沿用初始分组，可以在下一次操作中独立拆出。少数已被撞碎的组仍需要按剩余材料重新划分。桌面一侧支脚切断时，按剩余着地范围和实际质心判断是否会倾倒。部分断裂的桌子使用残余实体，保留细节时原切口随刚体转动。

`damage.mjs` 用两个向量记录穿过楼板的切割线段及其半径。`material.mjs` 在构件原始坐标中计算圆孔边缘，地面和天花板共享。接触阴影同时检查家具位置与地面遮罩。单块板超过 18 个近距切口时会合并相邻的显示范围，模拟材料仍按实际形状扣除。可运行 `node runtime/test_campus_bores.mjs` 复查。

### 倒塌后的行走

`looseGround.mjs` 读取当前帧的碎块位姿与沉积层高度，`rubbleWalk.mjs` 在人形恢复、步行、降落和室内导览时加入局部净空检查。倾斜构件按实际朝向做竖直投影。很细的碎片、厚度不足 6 厘米的堆积层和悬空粉尘不拦人。近处碎块仍在移动时可能需要挪开少许，脚下碎块消失会恢复下落。这里用游戏碰撞体近似，玩家没有与坠物做双向刚体耦合。运行 `node runtime/test_campus_rubble.mjs` 复查。

## 本轮立面与取景核对

本轮在校内 197 个单元上更新了几何。楼栋、连体分段、亭、门和看台都计入其中。楼号和别名可在 F3 搜索，选择“近看立面”可进入街景。地址中的 `?map=103&front=319` 和 `?map=103&building=319` 分别打开同一栋楼的近景和俯瞰。近景是观看外观的游戏机位，部分楼只能从侧面或高处取景。

资料来自校图、校方图文、带图说的实景和修缮记录。检索图片时，部分结果只能获得图说或缩略图。对名称、楼号或校区不对应的结果不以其为单栋依据。门面开间、雨棚长度、檐口、材质色值、附属机房及大多数高度按游戏比例推估。凡只能确认楼号、用途或局部的，按同组建筑补细部。**不能把 197 个有变化的单元理解为 197 栋都有独立的实拍依据。** 下表列出有助于区别建筑的来源及局限，未单列的栋号按相应组补绘。

| 校图楼号或位置 | 采用的细节与近似 | 参考来源 |
| --- | --- | --- |
| 492 怀士堂 | 双塔圆饰、砖线脚、花砖、门廊、双扇门和较低的侧翼。分开约束两侧屋面与主厅屋脊 | [校方建筑解读](https://wgb.sysu.edu.cn/article/194)、[正面照片](https://www.sysu.edu.cn/news/info/1881/1393891.htm) |
| 333 格兰堂、334 马丁堂 | 格兰堂正面三拱加侧面两拱，八角钟楼取历史形态。马丁堂另做柱头、花砖、檐下撑木。入口位置以游戏既有台阶为准 | [校报转载的建筑访问](https://www.sysu.edu.cn/news/info/2171/528891.htm)、[校史馆照片](https://bwgxsg.sysu.edu.cn/zh-hans/article/348)、[马丁堂详述](https://wgb.sysu.edu.cn/article/203) |
| 338、388、571、537、555、536、278 及惺亭、八角亭 | 马岗堂单层紫瓦，哲生堂以黄墙、圆柱与紫色通花为特征。十友堂木匾，爪哇堂北侧嵌匾。谭礼庭屋四处檐下通花。史达理堂参照修缮资料把屋脊近似校至 18.26 米 | [校报颜色专题](https://xiaobao.sysu.edu.cn/phone/content.aspx?id=2144)、[物理学院红楼组图](https://phys.sysu.edu.cn/about/building)、[爪哇堂照片](https://commons.wikimedia.org/wiki/File%3AJava_Hall_of_Lingnan_University_02_2016-05.jpg)、[史达理堂修缮工程](https://www.gzluban.com/2023/09/22/%E4%B8%AD%E5%B1%B1%E5%A4%A7%E5%AD%A6%E5%8F%B2%E8%BE%BE%E7%90%86%E5%A0%82%E4%BF%AE%E7%BC%AE%E5%B7%A5%E7%A8%8B/) |
| 116、118、210、261、268、279、339 至 346、378、410、486 | 文虎堂、翘燊堂、旧女学、协和神学院旧址和附小校舍按校方楼号与功能分组。校舍以南廊为主，341 礼堂区别处理。张弼士堂取四层和红墙绿瓦。图中切到的旧建筑保留边界内部分 | [校方公共建筑谱](https://www.sysu.edu.cn/news/info/1961/247001.htm)、[张弼士堂报道](https://news.sina.com.cn/o/2018-07-02/doc-ihespqry4688261.shtml)、[陈嘉庚堂图文](https://wy.nfu.edu.cn/info/1221/10371.htm) |
| 234 至 237、241、278、280、303 至 306、308、309、311 至 313、316 至 319、324、329、332、513 | 四墩楼按同风格成组处理，孖屋两户各有入口。黑石屋彩玻璃，陈寅恪故居南廊上下层的拱形和矩形区分，美臣屋抱夏、宾省校屋双烟囱。其余旧居以校图对应关系、历史用途和同组照片为主 | [校方住宅谱](https://www.sysu.edu.cn/news/info/1961/246961.htm)、[四墩楼](https://zwc.sysu.edu.cn/article/100)、[三陈故居](https://wgb.sysu.edu.cn/article/220)、[宾省校屋](https://wgb.sysu.edu.cn/article/210)、[希伦高屋和高利士屋](https://wgb.sysu.edu.cn/article/222)、[黑石屋与荣光堂](https://wgb.sysu.edu.cn/article/201) |
| 371、门诊部、梁銶琚堂 | 371 号按单层灰瓦、木百叶和红砖方柱处理。医院墙基和梁銶琚堂横向门廊参考历史照片 | [海珠区保护利用图则第 67 至 72 项](https://www.haizhu.gov.cn/gzhzgh/attachment/7/7431/7431216/9000395.pdf#page=74)、[校方梁銶琚堂相册](https://edf-edaao.sysu.edu.cn/article/585) |
| 386、387、389、392、392b、393、394 | 善思堂外梯和竖题，善衡堂六柱及台阶，二教大开窗，林护堂浅色墙面和红色题牌。其余各堂按校图与学院建筑群补窗、门和檐部 | [管理学院相册](https://bus.sysu.edu.cn/PhotoGallery/School)、[二教改造](https://news.sina.com.cn/c/2023-08-30/doc-imziwzmr8660962.shtml)、[林护堂](https://edf-edaao.sysu.edu.cn/article/634)、[三堂对应资料](https://bidding.sysu.edu.cn/node/15290) |
| 565、576、577、583、586、588 | 陆祐堂用校方题名，保留“陆佑堂”检索。伍舜德图书馆浅墙、通高窗和大台阶。岭南堂玻璃弧面与石狮。其余按楼群外观、临江阳台和校图估计 | [陆祐堂](https://gp.sysu.edu.cn/article/4405)、[伍舜德图书馆](https://edf-edaao.sysu.edu.cn/article/631)、[岭南学院入口](https://lingnan.sysu.edu.cn/article/2580)、[学人馆外景](https://touch.travel.qunar.com/comment/10163320699) |
| 104、258、269、274、275、408、474、498、543 | 艺术学院用改造后的劈开砖和青瓦，外国语学院的四柱和山花，锡昌堂廊道，中文堂双山墙，生命科学楼入口拱券，中山楼钟塔，逸夫文化艺术中心入口台阶和博物馆截取的东侧走廊。连体或裁切部分按图内空间调整 | [104 栋设计方](https://www.gzucpd.com/productinfo/2518728.html)、[外国语学院](https://fls.sysu.edu.cn/about/introduction)、[合作院校图片](https://www.fu-berlin.de/sites/china/partner/sun_yat-sen/index.html)、[锡昌堂](https://philosophy.sysu.edu.cn/article/5929)、[生命科学楼](https://lifesciences.sysu.edu.cn/zh-hans/article/4440)、[中山楼](https://edf-edaao.sysu.edu.cn/article/637)、[逸夫文化艺术中心](https://fgw.sysu.edu.cn/zhuhai/article/2667)、[博物馆](https://bwgxsg.sysu.edu.cn/zh-hans/article/309) |
| 260、262、262T、266、348、471、558 等 | 能确认名称或改造用途，个别图片的校区和楼号不够明确。玻璃楼梯间、门厅、百叶、墙砖与设备按学院楼类型设计 | [数学楼工程](https://zwc.sysu.edu.cn/article/693)、[网络中心场所](https://inc.sysu.edu.cn/article/481)、[学校校图](https://cse.sysu.edu.cn/node/1343) |
| 351、353、356、364 和东区宿舍、公寓 | 四栋外加电梯，具体安装位置是推估。阳台、空调、栏板、晾衣架和楼梯随不同楼层变化。一般宿舍参考组照，不能据此确定每间阳台 | [学校加装电梯记录](https://www.sysu.edu.cn/news/info/2161/480541.htm)、[公寓绿化](https://zwc.sysu.edu.cn/article/437)、[宿舍组照](https://www.yunhanyuan.com/ask/6540.html) |
| 食堂、英东体育中心、体育馆和门亭 | 春晖园、紫荆园、南草坪、学五和松涛园分别布置招牌、连廊和雨棚。按照片处理体育馆入口及屋顶，看台座位、配色和小门房为游戏细节 | [校方饮食服务](https://www.sysu.edu.cn/info/1171/1611.htm)、[食堂组图](https://zwc.sysu.edu.cn/article/219)、[英东体育中心](https://ce.sysu.edu.cn/zh-hans/article/1215)、[南校园建筑相册](https://www.sysu.edu.cn/sysuenold/aboutSYSU/Campus/Guangzhou_South_Campus.htm) |

建筑外观由原有的 `architecture.mjs`、`landmarks.mjs` 与新增的 `elevations.mjs` 组织。可在 `estate.mjs`、`heritage.mjs`、`institutes.mjs`、`living.mjs` 分组修改。屋面细节在 `roofwork.mjs`，玻璃与门窗材质在 `joinery.mjs`。新增台阶由 `approaches.mjs` 为模型、实体和场地共用定位，树木与设施在生成时避开入口。旧居名称在 `localNames.mjs`。运行 `node runtime/test_campus_fronts.mjs` 可复核。
