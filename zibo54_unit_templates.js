// =========================================================================
// 淄博鲁教版五四制 · 分学科分单元「长什么样 ➔ 怎么下笔 ➔ 标准书写样板」解题模板引擎
// 统一认知三步格式：
//   1. 👀 长什么样 (lookLike) —— 认准题干里的题眼暗号，告别“每道题都像新题”
//   2. ✍️ 怎么下笔 (howToWrite) —— 固定 1-2-3 步填空式流水线，专治“不知道从哪下手”
//   3. 📋 标准书写样板 (sample) —— 作业本逐行照猫画虎示范，解决“写得慢、写得乱、漏步骤”
// =========================================================================

window.ZIBO54_UNIT_TEMPLATE_DB = {
  // =======================================================================
  // 📐 数学（鲁教版五四制六年级上册 / 下册）
  // =======================================================================
  '数学': {
    '第一章 丰富的图形世界': {
      unitTag: '鲁教版五四制 · 六上第一章',
      unitGoal: '掌握正方体11种展开图找“对面”、截一个几何体边数规律、三视图还原小正方体个数三大必考题型。',
      templates: [
        {
          badge: '母题 1 · 展开图找对面',
          title: '正方体平面展开图找“相对面”或判断能否围成正方体',
          lookLike: '题干给出 6 个相连小正方形（写有字或数字），问：“与 X 相对的面是谁？”或“下列哪个不能折成正方体？”',
          howToWrite: [
            '第 1 步【排禁区】：看图中有没有“田”字格、“凹”字形、“一排超过4个”——有则直接判死刑（不能围成正方体）！',
            '第 2 步【同行同列跳一格】：在同一行或同一列里，中间隔着 1 个格子的两个面，必定是对面（“相间必相对”）。',
            '第 3 步【找不到就找 Z 字两端】：如果同行同列没有隔一格的，立即找“Z”字形的两个尽头端点，它们必定是对面！'
          ],
          sample: {
            question: '【练习册真题】正方体展开图第一行是“祝、你”，第二行是“考、试、成”，第三行是“功”（“你”与“考”上下相连，“成”与“功”上下相连），求“祝”和“你”的对面分别是谁？',
            lines: [
              '① 先看第二行“考、试、成”三格同行：中间隔着“试”，所以【考 ↔ 成】必是一对相对面；',
              '② 再找 Z 字两端：“祝—你—考—试”构成 Z 字形，两端是“祝”和“试”，所以【祝 ↔ 试】是相对面；',
              '③ 剩下的最后两个面自动配对：【你 ↔ 功】是相对面！（检验：3组对面全部配齐，绝不重漏）'
            ],
            trap: '千万别凭脑子硬折！只要先圈出“同行隔一格”，再找“Z字两端”，3秒就能锁死全部3组对面。'
          }
        },
        {
          badge: '母题 2 · 截面形状判断',
          title: '用一个平面去截正方体/圆柱/圆锥，判断截面形状',
          lookLike: '题干问：“用一个平面去截正方体，截面可能是什么形状？最多是几边形？”',
          howToWrite: [
            '第 1 步【数几何体有几个面】：n 个面的几何体，用一个平面去截，截面最多就是 n 边形（正方体有6个面 ➔ 截面最多是六边形）！',
            '第 2 步【背死正方体截面范围】：正方体截面可以是三角形（锐角/等腰/等边）、四边形（正方形/长方形/梯形/平行四边形）、五边形、六边形。',
            '第 3 步【一票否决 3 大绝对不可能】：正方体截面绝对不可能是：① 直角三角形、② 钝角三角形、③ 正五边形或七边形！'
          ],
          sample: {
            question: '【练习册真题】用一个平面去截一个正方体，所得截面的形状不可能是（  ） A.等边三角形  B.长方形  C.直角三角形  D.六边形',
            lines: [
              '① 圈出题眼“截正方体”、“不可能”；',
              '② 对照口诀：正方体有 6 个面，截面边数在 3~6 之间（A、B、D 均可能）；',
              '③ 正方体的三角形截面只能是锐角三角形，绝不可能是直角或钝角三角形 ➔ 选 C！'
            ],
            trap: '记住“平面截平面得直线，平面截曲面得曲线”：圆柱斜着截是椭圆，竖着截是长方形，横着截是圆。'
          }
        },
        {
          badge: '母题 3 · 三视图还原块数',
          title: '由从正面、左面、上面看到的形状图，求小正方体最多/最少有几个',
          lookLike: '题干给出从三个方向看到的图形（或上面看到的图+数字），问：“搭成这个几何体最少需要几个小正方体？最多需要几个？”',
          howToWrite: [
            '第 1 步【以“从上面看（俯视图）”为地基】：在草稿纸上画出从上面看到的方格，有几个格就说明底层有几个位置。',
            '第 2 步【看正面定列高，看左面定行高】：从正面看每列有几层，就把数字标在地基对应列的下边；从左面看每行有几层，标在地基对应行的左边。',
            '第 3 步【求最多填满，求最少保留】：求“最多”时，每个格子填它所在行高与列高中较小的那个数；求“最少”时，每行每列只留 1 个最高柱子，其余格子全填 1！'
          ],
          sample: {
            question: '【练习册真题】从上面看是 2×2 的田字格（4个位置），从正面看左列2层、右列3层；从左面看后行2层、前行3层。求最多和最少各需要几个小正方体？',
            lines: [
              '① 画 2×2 地基方格，下方标列高【2, 3】，左侧标行高【2, 3】；',
              '② 算【最多】（每格取行、列较小值）：后左min(2,2)=2，后右min(2,3)=2，前左min(3,2)=2，前右min(3,3)=3 ➔ 最多 = 2+2+2+3 = 9个；',
              '③ 算【最少】（每行每列只留一个最高值，其余填1）：后左=2, 后右=1, 前左=1, 前右=3 ➔ 最少 = 2+1+1+3 = 7个。'
            ],
            trap: '千万别凭空想象！只要画出“从上面看的方格图”往里填数字，100% 不会数漏！'
          }
        }
      ]
    },

    '第二章 有理数及其运算': {
      unitTag: '鲁教版五四制 · 六上第二章（期中核心重镇 · 含 10.17 & 11.03 实测真题）',
      unitGoal: '专治《数轴·相反数·绝对值·比大小》与《混合运算》中的数竖线漏数、负数比大小反直觉、刻度尺/圆滚动卡壳、跳步漏项问题。',
      templates: [
        {
          badge: '11.03 模板 1 · 墨迹遮挡与区间找整数',
          title: '数轴墨迹遮住几段求整数个数 / 比某负数大的最小负整数（P17第2、8题，P19第8题，P21第2题）',
          lookLike: '① 数轴被墨迹盖住（如 -10.4 到 -4.8，6.3 到 13.7），问“遮住的整数有几个？”\n② 问“比 -2.5 大的最小负整数是谁？”或“比 -4.3 大的负整数有几个？”\n③ 问“绝对值大于 1 而小于 4 的整数有几个？”',
          howToWrite: [
            '第 1 步【圈死身份词】：先用笔把“负整数”（只准写负数！）或“整数”（正、负、0都要算！）圈出来！',
            '第 2 步【卡首尾两端，绝不画 |||| 小竖线数】：负数越往右越大，所以 -10.4 右边第一个整数是 -10，-4.8 左边最后一个整数是 -5（千万别画竖线硬数，极易少算或多算！）。',
            '第 3 步【直接把整数写出来点着数】：个数不多时直接列出数字（如 -4, -3, -2, -1），要找“最小负整数”就挑最左边那一个！'
          ],
          sample: {
            question: '【11.03 作业 P17 第2题 & 第8题真题】\n(1) 数轴上 -10.4 ~ -4.8 和 6.3 ~ 13.7 被墨迹遮住，遮住的整数有几个？\n(2) 比 -2.5 大的最小负整数是____。',
            lines: [
              '【(1) 标准下笔】：① 左段整数：-10, -9, -8, -7, -6, -5（共 6 个）；',
              '                  ② 右段整数：7, 8, 9, 10, 11, 12, 13（共 7 个）；',
              '                  ③ 合计：6 + 7 = 13（个）。',
              '【(2) 标准下笔】：① 圈出“比 -2.5 大（往右看）”、“负整数（小于 0）”；',
              '                  ② 在 -2.5 右边且小于 0 的负整数只有：-2, -1；',
              '                  ③ 其中最小（最靠左）的是 -2！（🚨 易错警示：千万别误填 1，看清“负整数”三个字！）'
            ],
            trap: '🚨 严禁在卷子上画 ||||| 小竖线数数！直接把数字写出来数，100% 不会漏！'
          }
        },
        {
          badge: '11.03 模板 2 · 数轴距离与刻度尺对齐',
          title: '数轴与刻度尺对齐换算 / 到某点距离为 k 的双解找点（P18第13、15题，P20第13题）',
          lookLike: '① 数轴 A(-7), B(b), C(2) 贴着一把厘米刻度尺（A对 0cm，B对 2.1cm，C对 6.3cm），求 1 格是几厘米及 b 的值；\n② 问“到 1 的距离为 1又1/4 的点”或“数 b 与其相反数相距 20 个单位，求 b”。',
          howToWrite: [
            '第 1 步【刻度尺破局：先抓 A, C 两个全知点】：用“C与A的直尺厘米差 ÷ C与A的数轴格数差(右减左)” = 1 个单位长度是几厘米！',
            '第 2 步【已知起点和距离找点 ➔ 一左一右双解铁律】：只要没说方向，必须并列写两行：① 往右 = 起点 + 距离；② 往左 = 起点 - 距离。',
            '第 3 步【某数与相反数相距 L ➔ 先除以 2】：互为相反数关于 0 对称，到 0 的距离 = L ÷ 2，再看在 0 左边（负）还是右边（正）！'
          ],
          sample: {
            question: '【高频压轴真题】数轴 A, B, C 对应 -7, b, 2。刻度尺 0cm 对齐 A，点 B 对齐 2.1cm，点 C 对齐 6.3cm。(1) 求 1 个单位长度对应多少厘米；(2) 求 b。',
            lines: [
              '解：(1) ∵ 点 A 表示 -7，点 C 表示 2，∴ A, C 间数轴距离 = 2 - (-7) = 9（个单位长度）；',
              '        又 ∵ 刻度尺上 A 对 0cm，C 对 6.3cm，∴ 1 个单位长度 = 6.3 ÷ 9 = 0.7 (cm)。',
              '    (2) ∵ 点 B 对齐 2.1cm，∴ A, B 相距的格数 = 2.1 ÷ 0.7 = 3（个单位长度）；',
              '        又 ∵ 点 B 在点 A(-7) 的右侧，∴ b = -7 + 3 = -4。'
            ],
            trap: '遇到“数轴+直尺”双刻度题，第一眼永远先找“既知道数轴数、又知道厘米数”的那两个点（A和C）做除法！'
          }
        },
        {
          badge: '11.03 模板 3 · 圆滚动周期与国际时差',
          title: '圆在数轴上滚动找落点 & 数轴国际标准时间换算（P17第11题，P18第12题）',
          lookLike: '① 周长为 4 的圆（四等分点 P, Q, M, N）从 2 滚到 -2026，问圆上哪个点落在 -2026？\n② 数轴标出纽约(-5)、伦敦(0)、巴黎(1)、北京(8)、首尔(9)，给北京时间求别国时间。',
          howToWrite: [
            '【圆滚动第 1 步】：用“大数 - 小数”算出滚动的总格数：2 - (-2026) = 2028；',
            '【圆滚动第 2 步】：用“总格数 ÷ 圆周长 4”看余数：2028 ÷ 4 = 507 圈 …… 余 0（余0代表整圈转完回到起点 P！）',
            '【时差题两步法】：① 算“目标城市数 - 北京(8)”；② 往左走用减，往右走用加（巴黎 1-8=-7 ➔ 20-7=13时）！'
          ],
          sample: {
            question: '【11.03 作业 P18 第12题】周长为 4 的圆 4 等分点 P, Q, M, N，点 P 在数轴 2 的位置，沿负方向滚到 -2026，落在 -2026 的点是（  ）',
            lines: [
              '① 算总路程：2 - (-2026) = 2 + 2026 = 2028（个单位长度）；',
              '② 除以周长看余数：2028 ÷ 4 = 507（圈）…… 余数为 0；',
              '③ 对照周期（余1为Q，余2为M，余3为N，余0回起点P）➔ 落在 -2026 的点是 P（选 C）！'
            ],
            trap: '🚨 易错警示：切勿把首尔(+9时区)算成 20-1=19时！记住数轴往右是加（首尔是 20+1=21时），往左才是减！'
          }
        },
        {
          badge: '11.03 模板 4 · 多重符号与绝对值“灭负罩”',
          title: '多重括号正负号化简 & 含绝对值符号化简（P19第6、9、10题，P20第12题）',
          lookLike: '题干出现 -[-(+3.8)]、-[-(-10)]、+(-3) 和 -|-3|、-[-(-a)] = -1 等多层括号或绝对值。',
          howToWrite: [
            '第 1 步【先看有没有绝对值竖线 | |】：如果没有竖线（全是圆括号/中括号），直接数负号“-”有几个——奇数个负号得负，偶数个负号得正！',
            '第 2 步【有绝对值竖线 | | ➔ 先脱竖线变正，再看门外负号】：绝对值 | | 是“灭负罩”，只能消灭竖线里面的负号，绝对管不了竖线门外的负号！',
            '第 3 步【标出每个式子化简后的真身再答题】：在选项旁边挨个写出化简后的数字（如 -|-3| = -3），一眼看出谁相等、谁互为相反数。'
          ],
          sample: {
            question: '【11.03 作业 P19 第6题 & 第10题】\n(1) 下列各组数中，值相等的一组是：A. -(+3)和+(+3)  B. +(-3)和+|-3|  C. -(-3)和-|-3|  D. +(-3)和-|-3|\n(2) 化简 -[-(-10)] 的结果是？',
            lines: [
              '【(1) 逐个标真身】：A. -3 和 +3；B. -3 和 +3；C. +3（2个负号变正）和 -3（门外负号保留）；',
              '                    D. +(-3) = -3，且 -|-3| = -3（两边都是 -3，相等 ➔ 选 D！）',
              '【(2) 数负号个数】：-[-(-10)] 没有绝对值竖线，共有 3 个“-”号（奇数个）➔ 结果为 -10！'
            ],
            trap: '🚨 千万别把 -|-3| 当成“负负得正”写成 +3！记住：|-3| 出来是 3，门外还站着一个负号，合起来永远是 -3！'
          }
        },
        {
          badge: '11.03 模板 5 · 两个负数比大小四步格式',
          title: '利用绝对值比较两个负数的大小（P17第10题，P21第1、3、8题解答题满分格式）',
          lookLike: '解答题要求「比较下列各组数的大小：(1) -0.3 与 -1/3；(2) -|-2025| 与 -(-2026)」。',
          howToWrite: [
            '第 1 行【求各自绝对值并通分】：写“∵ |-a| = ...，|-b| = ...”（小数遇到 1/3 除不尽时，把小数化分数 -0.3 = -3/10 再通分成 9/30 和 10/30）；',
            '第 2 行【比绝对值（正数）的大小】：写“又 ∵ 9/30 < 10/30（即 |-0.3| < |-1/3|）”；',
            '第 3 行【不等号掉头写结论】：写“∴ -0.3 > -1/3”（两个负数比大小，绝对值大的反而小，不等号方向必须反转！）。'
          ],
          sample: {
            question: '【11.03 作业 P21 第8(1)题（6分标准步骤题）】比较 -0.3 与 -1/3 的大小。',
            lines: [
              '解：∵ |-0.3| = 0.3 = 3/10 = 9/30，|-1/3| = 1/3 = 10/30，',
              '    又 ∵ 9/30 < 10/30（即 |-0.3| < |-1/3|），',
              '    ∴ -0.3 > -1/3（两个负数比较大小，绝对值大的反而小）。'
            ],
            trap: '🚨 易错警示：切勿把“甲地 -50m 比乙地 -65m”填成“低”！记住负数比大小跟正数完全相反，|-50| < |-65|，所以 -50 > -65（甲地更高）！'
          }
        },
        {
          badge: '11.03 模板 6 · 数轴字母翻折比大小与送货建模',
          title: '数轴上标出 -a, -b, -c 并排大小 & 货车送货数轴算运费（P20第14题，P22第9、13题）',
          lookLike: '① 数轴给了 a, b, c 的位置，让标出 -a, -b, -c 并用“<”连接 6 个字母（P22第13题 12分大题）；\n② 货车从百货大楼向东(+)、向西(-)送货，标出三家位置并按到百货大楼的距离算总运费（P20第14题 12分大题）。',
          howToWrite: [
            '【字母翻折第 1 步】：以原点 0 为镜子，把 0 左边的点翻到 0 右边等距处，把 0 右边的点翻到 0 左边等距处；',
            '【字母翻折第 2 步】：在字母头顶标假数字检验（如左远 a=-3，左近 c=-1，右中 b=2 ➔ -a=3, -c=1, -b=-2），从左往右直接抄下！',
            '【货车送货两步法】：① 算位置要“接着上一站加减”（A=4，B=4+1.5=5.5，C=5.5-8.5=-3）；② 算到百货大楼的距离要取三个坐标的绝对值相加（|4|+|5.5|+|-3|=12.5km）！'
          ],
          sample: {
            question: '【11.03 作业 P22 第13题（12分压轴题）】数轴上 a 在 0 左最远，c 在 0 左较近，b 在 0 右且距离介于 |c| 和 |a| 之间。(1) 标出 -a, -b, -c；(2) 用“<”连接 a, b, c, -a, -b, -c。',
            lines: [
              '解：(1) 以原点 0 为对称中心（照镜子翻折）：',
              '        - 在 0 右侧与 c 等距处标出 -c；在 0 右侧最远处（b 的右边）标出 -a；',
              '        - 在 0 左侧（a 与 c 之间，与 b 到 0 等距处）标出 -b。',
              '    (2) 按数轴从左到右顺序用“<”连接为：',
              '        a < -b < c < -c < b < -a。'
            ],
            trap: '画 -a, -b, -c 时千万别凭感觉乱点！先看原字母离 0 有几厘米，拿尺子在 0 的另一侧量出同样多的厘米数点下去，100% 拿满分！'
          }
        },
        {
          badge: '母题 1 · 混合运算四步流水线',
          title: '有理数加减乘除与乘方混合运算（专治跳步漏抄与符号错）',
          lookLike: '题干出现「计算：含 -2⁴、(-2)³、绝对值、分数除法 ÷、中括号」的多步算式。',
          howToWrite: [
            '第 1 行【只算乘方 & 去绝对值，其余原样照抄】：先分清 -2⁴=-16（无括号负号留外）与 (-2)⁴=+16（偶次方变正），没算到的数字（如末尾的 ×9）必须上下对齐原封不动抄下来！',
            '第 2 行【除变乘倒数 & 定乘除总符号】：把所有 ÷ 变成 × 倒数；同一连乘除段里，奇负偶正先定下正负号。',
            '第 3 行【先约分算出乘除，最后同号相加、异号相减】：每行只干一件事，等号在左边上下严格对齐！'
          ],
          sample: {
            question: '【混合运算同型真题】计算：$-1^4 - \\frac{1}{6} \\times [2 - (-3)^2] \\div (-\\frac{7}{6})$',
            lines: [
              '解：原式 $= -1 - \\frac{1}{6} \\times [2 - 9] \\div (-\\frac{7}{6})$   👈【第1行：只算乘方 $-1^4=-1, (-3)^2=9$，其余全照抄！】',
              '        $= -1 - \\frac{1}{6} \\times (-7) \\times (-\\frac{6}{7})$ 👈【第2行：算括号 $2-9=-7$，且把 $\\div(-\\frac{7}{6})$ 变 $\\times(-\\frac{6}{7})$】',
              '        $= -1 - (+1) = -2$                      👈【第3行：后半段3个负号结果为负，约分得 $-1$，合起来 $-1-1=-2$】'
            ],
            trap: '🚨 高频错题警钟：① 绝不能把“÷9”直接写成“×9”（必须变×1/9）；② 换行时眼睛上下核对项数，绝不漏抄末尾项！'
          }
        },
        {
          badge: '母题 2 · 绝对值 0+0=0 模型',
          title: '利用绝对值与偶次方的“非负性”求字母的值',
          lookLike: '题干出现「已知 $|a-2| + |b+3| = 0$」或「$|x+1| + (y-2)^2 = 0$，求 $a, b$ 或 $x^y$ 的值」。',
          howToWrite: [
            '第 1 步【写非负声明】：只要看到几个绝对值或平方加起来等于 0，直接写 `∵ |A|≥0，(B)²≥0`；',
            '第 2 步【令每个肚子里单独等于 0】：直接列出两个小方程 `A = 0` 且 `B = 0`，分别算出两个字母；',
            '第 3 步【加括号代入求值】：把算出的负数用圆括号包起来代入所求式子计算。'
          ],
          sample: {
            question: '【练习册真题】若 $|a - 3| + (b + 2)^2 = 0$，求 $(a + b)^{2026}$ 的值。',
            lines: [
              '① ∵ $|a - 3| \\ge 0$，$(b + 2)^2 \\ge 0$，且它们的和为 0；',
              '② ∴ $a - 3 = 0$，$b + 2 = 0$，解得 $a = 3$，$b = -2$；',
              '③ ∴ 原式 $= [3 + (-2)]^{2026} = 1^{2026} = 1$。'
            ],
            trap: '算 `b + 2 = 0` 时移项要变号得 `b = -2`，千万别順手写成 `b = 2`！'
          }
        },
        {
          badge: '母题 3 · 数轴去绝对值化简',
          title: '根据数轴上 a, b, c 的位置，化简含绝对值的式子',
          lookLike: '题干给一条数轴（标有 a, b, c 在 0 的左右两侧），要求「化简：$|a| - |a+b| + |c-a|$」。',
          howToWrite: [
            '第 1 步【在数轴字母头顶标特值】：按离原点远近标上假数字（如左远 $a=-3$，左近 $b=-1$，右近 $c=2$）；',
            '第 2 步【判正负，把所有绝对值竖线换成圆括号】：代假数字看每个绝对值肚子里是正是负——正的直接变 `(原式)`，负的变成 `-(原式)`！',
            '第 3 步【去圆括号合并同类项】：括号前是负号的把括号内每一项变号，再消去相反数。'
          ],
          sample: {
            question: '【练习册真题】有理数 $a, b$ 在数轴上：$a$ 在原点左边且离原点远，$b$ 在原点右边且离原点近。化简：$|a+b| - |a-b|$。',
            lines: [
              '① 【标特值与判号】设 $a = -3, b = 1$，则 $a+b = -2 < 0$（负），$a-b = -4 < 0$（负）；',
              '② 【绝对值换圆括号】原式 $= -(a + b) - [-(a - b)] = -(a + b) + (a - b)$；',
              '③ 【去括号合并】$= -a - b + a - b = -2b$。'
            ],
            trap: '🚨 严禁把“去绝对值”和“去括号”合并成一步写！必须先把 `| |` 换成 `( )`，第二步再展开括号！'
          }
        },
        {
          badge: '母题 4 · 相反数与倒数整体代入',
          title: '已知互为相反数、互为倒数、绝对值等于k，求代数式的值',
          lookLike: '题干出现「已知 a, b 互为相反数，c, d 互为倒数，m 的绝对值是 2，求……的值」。',
          howToWrite: [
            '第 1 步【逐句把中文翻译成数学等式】：看到“a,b互为相反数”立刻写 $a+b=0$；看到“c,d互为倒数”立刻写 $cd=1$；',
            '第 2 步【锁定多解陷阱】：“m 的绝对值是 2”或“m 到原点距离为 2”，必须写 $m = 2$ 或 $m = -2$（两种情况）！',
            '第 3 步【分情况整体代入】：把 $a+b=0$ 和 $cd=1$ 作为整体代入，分①当 $m=2$ 时、②当 $m=-2$ 时算出两个答案。'
          ],
          sample: {
            question: '【练习册真题】已知 $a, b$ 互为相反数，$c, d$ 互为倒数，$|m| = 3$，求 $\\frac{a+b}{2026} + cd - m$ 的值。',
            lines: [
              '① 由题意得：$a + b = 0$，$cd = 1$，$m = 3$ 或 $m = -3$；',
              '② 当 $m = 3$ 时，原式 $= \\frac{0}{2026} + 1 - 3 = -2$；',
              '③ 当 $m = -3$ 时，原式 $= \\frac{0}{2026} + 1 - (-3) = 4$。综上，值为 $-2$ 或 $4$。'
            ],
            trap: '凡是题目没给正负的绝对值或数轴距离，99% 有两个答案，只写一个必扣一半分！'
          }
        }
      ]
    },

    '第三章 整式及其加减': {
      unitTag: '鲁教版五四制 · 六上第三章',
      unitGoal: '彻底攻克同类项求参、去括号化简求值、“无关/不含某项”令系数为0、看错符号将错就错、图形规律五大母题。',
      templates: [
        {
          badge: '母题 1 · 同类项定义求参',
          title: '利用“是同类项”或“相加后仍是单项式”求字母指数',
          lookLike: '题干出现「若 $-2x^m y^3$ 与 $5x^2 y^n$ 是同类项」或「它们的和仍是单项式，求 $m, n$」。',
          howToWrite: [
            '第 1 步【对暗号】：“是同类项”或“和是单项式”意思完全一样 ➔ 相同字母头顶上的指数必须完全相等！',
            '第 2 步【列指数等式】：直接看 $x$ 的头顶和 $y$ 的头顶，写出小方程（跟前面的数字系数 $-2$ 和 $5$ 毫无关系！）。',
            '第 3 步【解出代入】：算出 $m, n$ 的值，代入所求式子。'
          ],
          sample: {
            question: '【练习册真题】若单项式 $3a^{m+1}b^2$ 与 $-2a^3b^{n-1}$ 的和仍是单项式，求 $m - n$ 的值。',
            lines: [
              '① ∵ 两单项式的和仍是单项式，∴ 它们是同类项；',
              '② 令相同字母指数相等：$m + 1 = 3$，$n - 1 = 2$，解得 $m = 2, n = 3$；',
              '③ ∴ $m - n = 2 - 3 = -1$。'
            ],
            trap: '口诀：“同类项，两相同（字母同、相同字母指数同），两无关（与系数无关、与字母顺序无关）”！'
          }
        },
        {
          badge: '母题 2 · 化简求值标准三步',
          title: '整式加减“先化简，再求值”（防去括号漏变号、漏乘）',
          lookLike: '题干明确写着「先化简，再求值：$3(x^2 - 2xy) - 2(x^2 - xy)$，其中 $x=-1, y=2$」。',
          howToWrite: [
            '第 1 行【去括号（乘进去+变符号）】：括号前有数字，必须乘遍括号内每一项；括号前是“-”号，括号内每一项全变号！',
            '第 2 行【划线找同类项合并】：在同类项下面画横线/波浪线，系数相加减，字母和指数不变。',
            '第 3 行【标准格式代入】：“当 $x=\dots, y=\dots$ 时，原式 = ……”，代入负数和分数时必须加圆括号！'
          ],
          sample: {
            question: '【练习册真题】先化简，再求值：$2(a^2b + ab^2) - 2(a^2b - 1) - 2ab^2 - 2$，其中 $a = -2, b = 3$。',
            lines: [
              '解：原式 $= 2a^2b + 2ab^2 - 2a^2b + 2 - 2ab^2 - 2$  👈【第1步：$-2$乘进去，$-1$乘$-2$变$+2$！】',
              '        $= (2a^2b - 2a^2b) + (2ab^2 - 2ab^2) + (2 - 2) = 0$ 👈【第2步：同类项分组相消】',
              '当 $a = -2, b = 3$ 时，原式 $= 0$。'
            ],
            trap: '🚨 严禁不化简直接把数字代进原式硬算（直接代数字阅卷老师 0 分处理）！去括号时第二项最容易忘乘系数！'
          }
        },
        {
          badge: '母题 3 · “无关 / 不含某项”模型',
          title: '整式的值“与某字母取值无关”或“结果不含某项”求参数',
          lookLike: '题干出现「多项式的值与 $x$ 的取值无关」、「小华把 $x=2$ 抄成 $x=-2$ 结果仍正确」或「化简后不含 $x^2$ 项」。',
          howToWrite: [
            '第 1 步【去括号合并】：先把整个式子去括号展开。',
            '第 2 步【抓嫌犯打包】：跟谁无关（或不含谁），就把所有带这个字母的项抓到一起，提公因式写成 `(含参系数)x` 的形式。',
            '第 3 步【令系数 = 0】：直接令括号里的 `系数 = 0`，一秒解出参数！'
          ],
          sample: {
            question: '【练习册压轴真题】已知代数式 $(2x^2 + ax - y + 6) - (2bx^2 - 3x + 5y - 1)$ 的值与字母 $x$ 的取值无关，求 $a, b$ 的值。',
            lines: [
              '① 去括号：原式 $= 2x^2 + ax - y + 6 - 2bx^2 + 3x - 5y + 1$；',
              '② 把含 $x^2$ 和 $x$ 的项分别打包：$= (2 - 2b)x^2 + (a + 3)x - 6y + 7$；',
              '③ ∵ 与 $x$ 的取值无关，∴ 令含 $x$ 项系数均为 0：$2 - 2b = 0$ 且 $a + 3 = 0$，解得 $b = 1, a = -3$。'
            ],
            trap: '看到“把 $x$ 的值抄错了但算出的结果依然正确”，翻译过来就是“结果与 $x$ 无关”，同样令 $x$ 的系数为 0！'
          }
        },
        {
          badge: '母题 4 · 图形/数表规律探究',
          title: '摆火柴棒、棋子或日历数表，求“第 n 个图形”的代数式',
          lookLike: '题干给第 1、2、3 个图形，问：「第 $n$ 个图形需要多少根火柴棒（用含 $n$ 的代数式表示）？第 100 个呢？」',
          howToWrite: [
            '第 1 步【数前 3 个图并标数】：在图下方清楚写出 $n=1, 2, 3$ 时的数量（如 $5, 8, 11$）。',
            '第 2 步【算相邻差值定“几 n”】：看后一个比前一个固定多几（每次多 $3$，就先把主干写成 $3n$）！',
            '第 3 步【代 $n=1$ 补尾巴】：把 $n=1$ 代入 $3n$ 得 $3$，对比第 1 个图实际是 $5$（还差 $+2$），补上尾巴即得 $3n + 2$！'
          ],
          sample: {
            question: '【练习册真题】用火柴棒按如图方式搭正方形：第1个图用 4 根，第2个图用 7 根，第3个图用 10 根，则搭第 $n$ 个图形需要多少根？',
            lines: [
              '① 标出前三个数：第1个 = 4，第2个 = 7，第3个 = 10；',
              '② 找相邻差：每次固定增加 $7 - 4 = 3$ 根，故含 $n$ 项必为 $3n$；',
              '③ 代 $n=1$ 修正：当 $n=1$ 时，$3 \\times 1 + 1 = 4$，故第 $n$ 个图形需要 $(3n + 1)$ 根！（代 $n=3$ 得 $10$ 验证全对）'
            ],
            trap: '填空题写含 $n$ 的加减代数式后面如果带单位（如“根”），必须给代数式加括号写成 `(3n+1)` 根！'
          }
        }
      ]
    },

    '第四章 数据的收集与整理': {
      unitTag: '鲁教版五四制 · 六上第四章',
      unitGoal: '掌握普查vs抽样调查判定、总体/个体/样本/样本容量四概念、扇形统计图与条形统计图联合求总人数。',
      templates: [
        {
          badge: '母题 1 · 总体/样本/样本容量',
          title: '区分总体、个体、样本、样本容量（必考填空/选择）',
          lookLike: '题干说：「为了了解全校 1200 名学生的视力情况，从中抽取了 150 名学生进行调查……下列说法正确的是？」',
          howToWrite: [
            '第 1 步【圈出考察指标】：在题干里找到“的XX情况”（如“的视力情况”、“的睡眠时间”），总体、个体、样本结尾必须带上这几个字！',
            '第 2 步【对号入座】：全体对象的XX情况 = 总体；每一个对象的XX情况 = 个体；被抽出来的那批对象的XX情况 = 样本。',
            '第 3 步【样本容量严禁带单位】：“样本容量”只是一个纯数字（被抽查的数量），绝对不能带“名、人、个”等任何单位！'
          ],
          sample: {
            question: '【练习册真题】为了解某校 800 名六年级学生的体重情况，随机抽取 100 名学生的体重进行统计。写出总体、样本和样本容量。',
            lines: [
              '① 总体：该校 800 名六年级学生的【体重情况】（不能只写800名学生！）；',
              '② 样本：从中抽取的 100 名学生的【体重情况】；',
              '③ 样本容量：$100$（纯数字，严禁写“100名”！）。'
            ],
            trap: '两大失分王：① 漏写“的体重/视力情况”把人当成总体；② 给样本容量加上了单位“100人”（加单位必错）！'
          }
        },
        {
          badge: '母题 2 · 扇形+条形双图联算',
          title: '条形统计图与扇形统计图综合求总人数、圆心角及补全图形',
          lookLike: '题干左边给一个缺了一块的条形图（知人数），右边给一个扇形图（知百分比），问总人数、补全条形图、求某部分扇形圆心角度数。',
          howToWrite: [
            '第 1 步【找双全项求总人数】：找哪一组既知道条形图的“具体人数”，又知道扇形图的“百分比”，用公式：`总人数 = 已知人数 ÷ 对应百分比`！',
            '第 2 步【用总人数算缺失人数】：`未知组人数 = 总人数 × 该组百分比`（或用总人数减去其他各组人数），画斜线补全条形图并标上数字。',
            '第 3 步【算扇形圆心角度数】：固定公式 `圆心角 = 360° × (该组人数 ÷ 总人数)`！'
          ],
          sample: {
            question: '【练习册大题】调查学生最喜欢的球类：篮球组条形图显示有 18 人，扇形图显示篮球占 30%；乒乓球组有 15 人。求：(1)总人数；(2)乒乓球组在扇形图中的圆心角度数。',
            lines: [
              '① 【找双全项算总数】篮球既知 18 人又知占 30%，总人数 $= 18 \\div 30\\% = 60$（人）；',
              '② 【算乒乓球占比】乒乓球占比 $= \\frac{15}{60} = \\frac{1}{4} = 25\\%$；',
              '③ 【算圆心角】乒乓球扇形圆心角 $= 360^\\circ \\times \\frac{15}{60} = 90^\\circ$。'
            ],
            trap: '算圆心角最后一定要写上度数符号 `°`；补全条形统计图时，记得在柱子顶端标上具体数字！'
          }
        }
      ]
    }
  }
};

// =========================================================================
// 🔤 英语（鲁教版五四制六年级上册 · 全部 9 个单元专属解题模板 + 5句话作文 + 抄写音节切块）
// =========================================================================
window.ZIBO54_UNIT_TEMPLATE_DB['英语'] = {
  'Bridging Unit 1 Hello!': {
    unitTag: '鲁教版五四制 · 预备篇第1单元',
    unitGoal: '掌握 26 字母 7 大音素家族辨音、冠词 a/an 首音素判断、打招呼与拼写人名固定句型。',
    phonicsWords: [
      { word: 'conversation', chunks: ['con', 'ver', 'sa', 'tion'], ipa: '/ˌkɒnvəˈseɪʃn/', cn: '对话' },
      { word: 'everyone', chunks: ['e', 've', 'ry', 'one'], ipa: '/ˈevriwʌn/', cn: '每人；大家' },
      { word: 'morning', chunks: ['mor', 'ning'], ipa: '/ˈmɔːnɪŋ/', cn: '早晨' },
      { word: 'spell', chunks: ['sp', 'ell'], ipa: '/spel/', cn: '拼写' },
      { word: 'start', chunks: ['st', 'art'], ipa: '/stɑːt/', cn: '开始' },
      { word: 'section', chunks: ['sec', 'tion'], ipa: '/ˈsekʃn/', cn: '部分；节' }
    ],
    templates: [
      {
        badge: '母题 1 · 字母音素家族辨音',
        title: '找出含有相同元音音素的字母或单词（周测第1~5题必考）',
        lookLike: '题干问：「下列哪组字母含有相同的元音音素？」或「There is ___ "f" and ___ "u" in the word...」',
        howToWrite: [
          '第 1 步【默背 7 大家族口诀】：① /eɪ/ 家族 4兄弟 (A, H, J, K)；② /e/ 家族 7矮人 (F, L, M, N, S, X, Z)；③ /juː/ 家族 3剑客 (U, Q, W)；④ /aɪ/ 家族 2姐妹 (I, Y)。',
          '第 2 步【单考独立字母填 a/an】：只要是“元音音素开头”的 8 个字母（A, E, I, O, F, H, L, M, N, R, S, X）前面一律填 an！唯独 U 发 /juː/ 填 a！',
          '第 3 步【排除干扰】：不要看字母长相，在嘴里把字母读出来听尾音或首音！'
        ],
        sample: {
          question: '【练习册真题】There is ___ "s" and ___ "u" in the word "sun". (填 a 或 an)',
          lines: [
            '① 先拼字母 "s" 的音标是 /es/，首音是元音 /e/ ➔ 第1空必填 an；',
            '② 再拼字母 "u" 的音标是 /juː/，首音是半元音(辅音) /j/ ➔ 第2空必填 a；',
            '③ 作业本标准落笔：an；a。'
          ],
          trap: '🚨 最易错：字母 f, h, l, m, n, r, s, x 虽然是辅音字母，但读音以元音 /e/ 或 /ɑː/ 开头，前面必须用 an！'
        }
      },
      {
        badge: '母题 2 · 姓名询问与拼写问答',
        title: '询问姓名与拼写单词（全大写+连字符铁律）',
        lookLike: '题干要求连词成句或补全对话：「你怎样拼写你的名字？」「May I have your name?」',
        howToWrite: [
          '第 1 步【问名字两种句式】：`What is your name?` 或礼貌句式 `May I have your name?`',
          '第 2 步【问怎么拼写固定句】：永远写 `How do you spell your name?`（助动词 do + 主语 you + 动词原形 spell）。',
          '第 3 步【答语拼写格式铁律】：每个字母必须全部大写，中间必须加连字符 `-`（如 `E-M-M-A, Emma.`）！'
        ],
        sample: {
          question: '【练习册真题】连词成句并作答：spell, how, you, do, name, your (?) （用 Peter 作答）',
          lines: [
            '① 疑问词 How 放句首 + 助动词 do + 主语 you + 动词 spell + 宾语 your name；',
            '② 问句标准落笔：How do you spell your name?',
            '③ 答句标准落笔：P-E-T-E-R, Peter.'
          ],
          trap: '答句拼写时漏掉连字符 `-` 或没全大写（写成 p-e-t-e-r）在考试中直接扣分！'
        }
      }
    ]
  },

  'Bridging Unit 2 Keep Tidy !': {
    unitTag: '鲁教版五四制 · 预备篇第2单元（高频易错重点单元）',
    unitGoal: '根除造句“I keep am tidy / are is under”双动词叠加错误，掌握颜色与方位 in/on/under 问答及房间描写。',
    phonicsWords: [
      { word: 'schoolbag', chunks: ['sch', 'ool', 'bag'], ipa: '/ˈskuːlbæɡ/', cn: '书包(禁漏c)' },
      { word: 'pencil', chunks: ['pen', 'cil'], ipa: '/ˈpensl/', cn: '铅笔(末尾cil)' },
      { word: 'ruler', chunks: ['ru', 'ler'], ipa: '/ˈruːlə(r)/', cn: '尺子' },
      { word: 'bottle', chunks: ['bot', 'tle'], ipa: '/ˈbɒtl/', cn: '瓶子' },
      { word: 'eraser', chunks: ['e', 'ra', 'ser'], ipa: '/ɪˈreɪzə(r)/', cn: '橡皮(an eraser)' },
      { word: 'where', chunks: ['wh', 'ere'], ipa: '/weə(r)/', cn: '在哪里(禁写whrer)' },
      { word: 'chair', chunks: ['ch', 'air'], ipa: '/tʃeə(r)/', cn: '椅子(ch+air)' },
      { word: 'tidy', chunks: ['ti', 'dy'], ipa: '/ˈtaɪdi/', cn: '整洁的(禁写tiey)' }
    ],
    templates: [
      {
        badge: '母题 1 · 连词成句/造句防叠加',
        title: '连词成句与汉译英写句子（「一山不容二虎」防 am keep / are is）',
        lookLike: '题干给词连句或翻译句子：「我保持整洁 (I, keep, tidy)」、「它们在椅子下面 (they, under, the chair, are)」。',
        howToWrite: [
          '第 1 步【排主干顺序】：先找【谁(主语)】放第1位，再找【动词】放第2位，方位词（in/on/under + 地点）永远放句末！',
          '第 2 步【一山不容二虎铁律】：如果句中已经有实义动作词（如 keep 保持、have 有、find 找到），绝对禁止再塞 am / is / are！',
          '第 3 步【无动作才请 Be 动词】：只有当句中没有任何动作词，只表“是什么颜色”或“在什么位置(in/on/under)”时，才用一个 am/is/are（单数用 is，复数用 are）！'
        ],
        sample: {
          question: '【高频易错句型精练】请分别写出英文句子：(1) 我保持整洁。 (2) 它们在桌子下面。',
          lines: [
            '① 第(1)题含动作词 keep（保持），严禁再加 am ➔ 标准落笔：I keep tidy.（❌ 严禁写 I keep am tidy）',
            '② 第(2)题无动作词，表位置需请 Be动词，主语 they 是复数配 are + 介词短语 under the desk；',
            '③ 第(2)题标准落笔：They are under the desk.（❌ 严禁写 They are is under the desk）'
          ],
          trap: '🚨 每次写完句子必用手指点一下动词位置：全句只能有 1 个谓语动词（要么是实义动词 keep/have，要么是 am/is/are，绝不能两个一起写）！'
        }
      },
      {
        badge: '母题 2 · 颜色与位置特殊疑问句',
        title: '对颜色 (What colour) 与位置 (Where) 提问及单复数答语匹配',
        lookLike: '题干对划线部分提问：划线是颜色词（red/blue/white）或方位短语（in the schoolbag / under the bed）。',
        howToWrite: [
          '第 1 步【看划线内容选疑问词】：划线是颜色 ➔ 句首写 `What colour`；划线是 `in/on/under + 地点` ➔ 句首写 `Where`。',
          '第 2 步【看物品单复数定 is / are】：后面物品是单数（the cap / my book）用 `is`；是复数（the trousers / keys / glasses）用 `are`！',
          '第 3 步【答语代词必须替换】：问句单数答语必用 `It is (It\'s)...`；问句复数答语必用 `They are (They\'re)...`！'
        ],
        sample: {
          question: '【练习册真题】The new Glasses are [on the desk]. (对括号部分提问并作答)',
          lines: [
            '① 括号部分 on the desk 表地点，疑问词用 Where；',
            '② 主语 the new glasses（眼镜）是复数，Be动词用 are ➔ 问句：Where are the new glasses?',
            '③ 答语用 They 代替复数眼镜 ➔ 答句：They are on the desk.'
          ],
          trap: '🚨 trousers（裤子）、shoes（鞋）、glasses（眼镜）、socks（袜子）天生是复数，永远配 are 和 They！'
        }
      },
      {
        badge: '母题 3 · 本单元小作文填空模板',
        title: '单元书面表达：介绍我的房间（My Room · 5句话满分三明治法）',
        lookLike: '单元末写作题：「请描述你的房间里有哪些物品、什么颜色、分别在哪里（50词左右）」。',
        howToWrite: [
          '第 1 步【开头第1句（总起）】：点明这是我的房间，既小又整洁。',
          '第 2 步【中间第2~4句（2单1复）】：第2句用 `is on` 写桌面上的单数物品；第3句用 `are in` 写复数物品；第4句用 `is under` 写床/桌下的物品。',
          '第 3 步【结尾第5句（点题）】：用 `I keep my room tidy` 收尾呼应单元主题！'
        ],
        sample: {
          question: '【同步练习册作文】以“My Tidy Room”为题写一篇5句话短文。',
          lines: [
            '① 【第1句·开头】Hello! This is my room, and it is very tidy.',
            '② 【第2句·单数on】My blue schoolbag is on the chair.',
            '③ 【第3句·复数in】Some books and a pencil box are in the bookcase.',
            '④ 【第4句·单数under】Where is my basketball? It is under the bed.',
            '⑤ 【第5句·结尾】I always keep my room tidy and I love it very much!'
          ],
          trap: '写作文千万别自己生造长难句！按【1句总写 + 2句单数is + 1句复数are + 1句结尾】填空，零语法错误就是满分！'
        }
      }
    ]
  },

  'Bridging Unit 3 Welcome !': {
    unitTag: '鲁教版五四制 · 预备篇第3单元',
    unitGoal: '掌握指示代词 this/that/these/those 单复数转换、How many 数量提问及动植物名词复数变形。',
    phonicsWords: [
      { word: 'these', chunks: ['th', 'ese'], ipa: '/ðiːz/', cn: '这些(this复数)' },
      { word: 'those', chunks: ['th', 'ose'], ipa: '/ðəʊz/', cn: '那些(that复数)' },
      { word: 'animal', chunks: ['a', 'ni', 'mal'], ipa: '/ˈænɪml/', cn: '动物(an animal)' },
      { word: 'tomato', chunks: ['to', 'ma', 'to'], ipa: '/təˈmɑːtəʊ/', cn: '西红柿(复数+es)' },
      { word: 'potato', chunks: ['po', 'ta', 'to'], ipa: '/pəˈteɪtəʊ/', cn: '土豆(复数+es)' },
      { word: 'another', chunks: ['a', 'no', 'ther'], ipa: '/əˈnʌðə(r)/', cn: '另一个(+单数)' },
      { word: 'circle', chunks: ['cir', 'cle'], ipa: '/ˈsɜːkl/', cn: '圈出；圆圈' },
      { word: 'count', chunks: ['c', 'ou', 'nt'], ipa: '/kaʊnt/', cn: '数数(ou发/aʊ/)' }
    ],
    templates: [
      {
        badge: '母题 1 · 单复数句子全套转换',
        title: 'This/That 单数句 ⟷ These/Those 复数句按要求互改',
        lookLike: '题干要求：「将句子 This is a tomato plant. 改为复数句」或「What are those? 回答问题」。',
        howToWrite: [
          '第 1 步【指示代词变】：`this ➔ these`（这➔这些），`that ➔ those`（那➔那些），`it/he/she ➔ they`（它/他/她➔它们/他们）。',
          '第 2 步【Be动词与冠词变】：`is ➔ are`，直接砍掉表示“一个”的 `a / an`！',
          '第 3 步【核心名词变复数】：普通名词加 `-s`；注意特殊变形：`goose ➔ geese`（鹅）、`sheep ➔ sheep`（绵羊单复同形）、`tomato/potato ➔ tomatoes/potatoes`！'
        ],
        sample: {
          question: '【练习册真题】将下列句子改为复数形式：(1) This is a white sheep.  (2) What is that? It is a goose.',
          lines: [
            '① 第(1)题逐词转换：This➔These, is➔are, 去掉a, sheep单复数同形不变 ➔ These are white sheep.',
            '② 第(2)题问句转换：is➔are, that➔those ➔ What are those?',
            '③ 第(2)题答句转换：It is➔They are, 去掉a, goose变geese ➔ They are geese.'
          ],
          trap: '🚨 两个复合名词陷阱：`apple tree` 变复数只变后面 `apple trees`（苹果树）；且问句用 `this/that` 提问，答语永远不能还写 `this/that`，必须换成 `It is...`（复数换 `They are...`）！'
        }
      },
      {
        badge: '母题 2 · How many 数量提问',
        title: '对数量词提问（How many + 复数名词 + 一般疑问句语序）',
        lookLike: '题干对划线数字（如 `fifteen`, `twelve`, `three`）提问，或单选考查 `How many ___ do you see?`',
        howToWrite: [
          '第 1 步【句首写 How many + 紧跟的复数名词】：把划线数字删掉，直接把数字后面的那个复数名词紧贴在 `How many` 后面！',
          '第 2 步【后半句变一般疑问句】：原句有 `are / can` 就把 `are / can` 提前；原句是 `have/has` 就请保镖 `do/does` + 主语 + `have`！',
          '第 3 步【检查名词单复数】：`How many` 后面紧挨着的那个可数名词，100% 必须是复数形式！'
        ],
        sample: {
          question: '【练习册真题】My uncle has [fifteen] ducks on his farm. (对括号数字提问)',
          lines: [
            '① 删去数字 fifteen，把后面的复数名词 ducks 紧跟在 How many 后 ➔ How many ducks...',
            '② 原句动词是 has（三单），请助动词 does + 主语 your uncle + 打回原形 have；',
            '③ 标准落笔：How many ducks does your uncle have on his farm?'
          ],
          trap: '做完检查两点：① `How many` 后面跟没跟复数名词；② 请了 `does` 之后，`has` 有没有打回原形 `have`！'
        }
      }
    ]
  },

  'Unit 1 You and Me': {
    unitTag: '鲁教版五四制 · 六上 Unit 1（交友与个人信息）',
    unitGoal: '彻底吃透 Be动词 (am/is/are) 锁主语三步法、人称代词主格 vs 形容词性物主代词、英文名 first/last name 辨析与自我介绍作文。',
    phonicsWords: [
      { word: 'information', chunks: ['in', 'for', 'ma', 'tion'], ipa: '/ˌɪnfəˈmeɪʃn/', cn: '信息(不可数!)' },
      { word: 'classmate', chunks: ['class', 'mate'], ipa: '/ˈklɑːsmeɪt/', cn: '同班同学' },
      { word: 'mistake', chunks: ['mis', 'take'], ipa: '/mɪˈsteɪk/', cn: '错误(Magic-E)' },
      { word: 'country', chunks: ['coun', 'try'], ipa: '/ˈkʌntri/', cn: '国家(复数countries)' },
      { word: 'favourite', chunks: ['fa', 'vou', 'rite'], ipa: '/ˈfeɪvərɪt/', cn: '最爱的(禁写fevoret)' },
      { word: 'hobby', chunks: ['hob', 'by'], ipa: '/ˈhɒbi/', cn: '业余爱好(复数hobbies)' },
      { word: 'guitar', chunks: ['gui', 'tar'], ipa: '/ɡɪˈtɑː(r)/', cn: '吉他(play the guitar)' },
      { word: 'grade', chunks: ['gr', 'ade'], ipa: '/ɡreɪd/', cn: '年级(禁写grate)' }
    ],
    templates: [
      {
        badge: '母题 1 · Be动词(am/is/are)秒杀',
        title: '用 am / is / are 填空（三步锁真主语，防就近干扰）',
        lookLike: '题干给出含 `I / you / he / my parents / Peter and I / each of...` 的句子，要求填适当的 Be 动词。',
        howToWrite: [
          '第 1 步【划掉介词短语找真主语】：如果主语后面跟着 `with... / in... / of...`，先把介词短语括号括起来不看，最前面的人/物才是真主语！',
          '第 2 步【套口诀对号入座】：我(I)用 am，你(you)用 are，is 连着他(he)她(she)它(it)及一切单数/不可数名词，凡是复数（含 `A and B`）一律用 are！',
          '第 3 步【三大常考坑位核查】：① `Peter and I` 是两个人(复数) ➔ 用 `are`（绝不能看到挨着 I 就填 am！）；② `parent` 没加s是单数 ➔ 用 `is`；③ `both` 永远配 `are`！'
        ],
        sample: {
          question: '【练习册真题】用 am, is, are 填空：(1) Peter and I ___ in Class 1.  (2) My class teacher\'s favourite food ___ Beijing roast duck.',
          lines: [
            '① 第(1)题主语是“Peter and I”（两个人=我们we），属于复数 ➔ 填 are（❌ 千万别因为紧挨着 I 就填 am！）；',
            '② 第(2)题真主语是 food（食物，不可数单数概念）➔ 填 is；',
            '③ 标准落笔：(1) are  (2) is。'
          ],
          trap: '🚨 练习册头号大坑：`You and I ___ good friends.` 主语是两个人，必须填 `are`，填 `am` 必错！'
        }
      },
      {
        badge: '母题 2 · 代词主格 vs 形物代',
        title: '用所给代词适当形式填空（I/my, he/his, she/her, they/their）',
        lookLike: '题干括号里给出 `(I) / (he) / (she) / (you) / (they)`，要求填在空格里。',
        howToWrite: [
          '第 1 步【看空格紧挨着的后面有没有名词】：这是 100% 准确的黄金分水岭！',
          '第 2 步【后面有名词 ➔ 填“的”（形容词性物主代词）】：空格后若紧跟 `name / friend / teacher / schoolbag` 等名词，必填 `my / your / his / her / our / their`！',
          '第 3 步【后面是动词 am/is/are/like ➔ 填主格】：空格在句首做主语、后面直接跟动词时，必填 `I / you / he / she / we / they`（注意句首首字母大写）！'
        ],
        sample: {
          question: '【练习册真题】___ (she) is my new friend. ___ (she) first name is Emma, and ___ (I) often play tennis with ___ (she).',
          lines: [
            '① 第1空后是动词 is，作主语用主格（句首大写）➔ 填 She；',
            '② 第2空后有名词 first name，表“她的”用形物代（句首大写）➔ 填 Her；',
            '③ 第3空后是动词 play 用主格 I；第4空在介词 with 后用宾格 her ➔ 标准落笔：She; Her; I; her。'
          ],
          trap: '记住“形物代（my/his/her/their）是个胆小鬼，身后必须带个名词跟班才能出门”！'
        }
      },
      {
        badge: '母题 3 · 中英文姓名与班级写法',
        title: '区分 first name (名) / last name (姓) 及“几班几年级”规范书写',
        lookLike: '题干给出 `Peter Brown` 或 `Chen Jie`，问 `first name` 和 `last name` 分别是什么，或翻译“六年级一班”。',
        howToWrite: [
          '第 1 步【定国籍看姓氏位置】：英国/美国人名（如 `Peter Brown`）是“名在前、姓在后”；中国人名（如 `Chen Jie`）是“姓在前、名在后”！',
          '第 2 步【记死英文对应词】：`first name = given name = 名字`；`last name = family name = 姓氏`！',
          '第 3 步【班级年级“先小后大、全大写”】：“六年级一班”必须先写小班级、再写大年级，且专有名词首字母大写：`Class 1, Grade 6`！'
        ],
        sample: {
          question: '【练习册真题】My friend\'s full name is Ella Miller. Her first name is ___, and her last name is ___. She is in ___ (六年级二班).',
          lines: [
            '① Ella Miller 是英文名（前名后姓）：first name(名) = Ella，last name(姓) = Miller；',
            '② “六年级二班”按英文由小到大顺序，且 Class 和 Grade 首字母必须大写；',
            '③ 标准落笔：Ella；Miller；Class 2, Grade 6。'
          ],
          trap: '🚨 易错拼写提醒：`grade`（年级）是 Magic-E 开音节词 `g-r-a-d-e`，千万别把 `d` 写成 `t`（`grate`）！'
        }
      },
      {
        badge: '母题 4 · 本单元小作文填空模板',
        title: '单元书面表达：自我介绍 / 介绍新朋友（5句话满分模板）',
        lookLike: '单元写作题：「假设你是李华/请根据表格信息介绍你自己和你的新朋友（姓名、年龄、国籍、班级、爱好）」。',
        howToWrite: [
          '第 1 步【第1句（姓名+年龄）】：用 `My name is... and I am... years old.`（注意 years 必加 s！）。',
          '第 2 步【第2~3句（家乡+学校班级）】：用 `I am from Zibo, China. I am in Class..., Grade...`',
          '第 3 步【第4~5句（喜好+交友愿望）】：用 `My favourite food is... and I like playing... Would you like to be my friend?`'
        ],
        sample: {
          question: '【同步练习册作文】在校园论坛发帖介绍自己（姓名、年龄、来自哪里、所在班级、最爱的食物与运动），约50词。',
          lines: [
            '① 【第1句·姓名年龄】Hello, everyone! My name is Li Ming and I am 12 years old.',
            '② 【第2句·来自哪里】I am from Zibo, China, and I live with my parents.',
            '③ 【第3句·所在班级】I am a student in Class 1, Grade 6 at middle school.',
            '④ 【第4句·饮食运动】My favourite food is noodles, and I like playing tennis with my classmates after school.',
            '⑤ 【第5句·结尾交友】Do you want to be my friend? Please write to me!'
          ],
          trap: '🚨 易错提醒：写“12岁”必须是 `12 years old`（year 拼作 `y-e-a-r` 且复数必须加 `s`）！弹吉他必须加 `the`（`play the guitar`），打网球不加 `the`（`play tennis`）！'
        }
      }
    ]
  },

  'Unit 2 We’re Family!': {
    unitTag: '鲁教版五四制 · 六上 Unit 2（家庭成员与一般现在时）',
    unitGoal: '掌握实义动词三单变形、do/does 助动词变否定与疑问句“照妖镜打回原形”、名词所有格 \'s 及全家福作文。',
    phonicsWords: [
      { word: 'husband', chunks: ['hus', 'band'], ipa: '/ˈhʌzbənd/', cn: '丈夫' },
      { word: 'cousin', chunks: ['cou', 'sin'], ipa: '/ˈkʌzn/', cn: '堂/表兄妹' },
      { word: 'grandchild', chunks: ['grand', 'child'], ipa: '/ˈɡræntʃaɪld/', cn: '孙子/女(复数grandchildren)' },
      { word: 'activity', chunks: ['ac', 'ti', 'vi', 'ty'], ipa: '/ækˈtɪvəti/', cn: '活动(复数activities)' },
      { word: 'together', chunks: ['to', 'ge', 'ther'], ipa: '/təˈɡeðə(r)/', cn: '在一起' },
      { word: 'really', chunks: ['real', 'ly'], ipa: '/ˈriːəli/', cn: '真正地；非常' },
      { word: 'different', chunks: ['dif', 'fer', 'ent'], ipa: '/ˈdɪfrənt/', cn: '不同的' },
      { word: 'violin', chunks: ['vi', 'o', 'lin'], ipa: '/ˌvaɪəˈlɪn/', cn: '小提琴(play the violin)' }
    ],
    templates: [
      {
        badge: '母题 1 · 实义动词三单与助动词',
        title: '一般现在时动词变形 & 变否定句/一般疑问句（「照妖镜打回原形」铁律）',
        lookLike: '题干用括号里动词 `(have / like / play / spend)` 填空，或要求将含实义动词的句子改为否定句/一般疑问句。',
        howToWrite: [
          '第 1 步【肯定句看主语是不是“三单”】：只要主语是 `he / she / it / 单数人名 / my father / each student`，动词必加 `-s/-es`（特殊：`have ➔ has`，`go ➔ goes`，`watch ➔ watches`，`study ➔ studies`）！',
          '第 2 步【变否定/疑问句请保镖 do/does】：句中没有 am/is/are/can 时，三单主语请 `does / doesn\'t`，其余主语请 `do / don\'t`。',
          '第 3 步【照妖镜打回原形】：🚨 一旦句子里出现了 `does / doesn\'t / don\'t`，后面的实义动词必须 100% 脱掉 s 打回原形（`has ➔ have`，`likes ➔ like`）！'
        ],
        sample: {
          question: '【练习册真题】Teng Fei\'s father has a fishing rod. (改为否定句和一般疑问句，并作肯定回答)',
          lines: [
            '① 主语 Teng Fei\'s father 是单数第三人称（男他 he），无 Be动词，必须请助动词保镖 does / doesn\'t；',
            '② 照妖镜法则：请出 doesn\'t / Does 后，原句的 has 必须立刻打回原形 have！',
            '③ 否定句：Teng Fei\'s father doesn\'t have a fishing rod.',
            '④ 一般疑问句：Does Teng Fei\'s father have a fishing rod?  肯定回答：Yes, he does.'
          ],
          trap: '🚨 十个初一生九个错：写了 `doesn\'t` 后面还写 `has`（`doesn\'t has` 是死罪，必须是 `doesn\'t have`）！'
        }
      },
      {
        badge: '母题 2 · 名词所有格共有 vs 各有',
        title: '名词所有格 \'s 判断“两人共有”还是“两人各有”',
        lookLike: '题干出现 `Lily and Lucy\'s` 或 `Lily\'s and Lucy\'s` 修饰后面的 `room / rooms / mother`。',
        howToWrite: [
          '第 1 步【看后面的名词是单数还是复数】：这是最简单的秒杀信号！',
          '第 2 步【后面是单数名词 (room / mother) ➔ 两人共有】：只在最后一个人名后面加 1 个 `\'s`（如 `Lily and Lucy\'s room`）！',
          '第 3 步【后面是复数名词 (rooms / beds / desks) ➔ 两人各有】：在每一个人名后面都加 `\'s`（如 `Lily\'s and Lucy\'s rooms`）！'
        ],
        sample: {
          question: '【练习册真题】This is ___ (Ella and Emma) bedroom. Those are ___ (Ella and Emma) ping-pong bats.',
          lines: [
            '① 第1空后是单数 This is... bedroom（两人合住一间卧室=共有）➔ 只加最后一个：Ella and Emma\'s；',
            '② 第2空后是复数 Those are... bats（两人各自的球拍=各有）➔ 两个人都加：Ella\'s and Emma\'s；',
            '③ 标准落笔：(1) Ella and Emma\'s  (2) Ella\'s and Emma\'s。'
          ],
          trap: '口诀：“单数共有最后加，复数各有各自加；以 s 结尾的复数名词（如 parents / teachers）只加撇号不加 s（`my parents\' room`）”！'
        }
      },
      {
        badge: '母题 3 · 本单元小作文填空模板',
        title: '单元书面表达：介绍我的全家福（My Family Photo · 5句话模板）',
        lookLike: '单元写作题：「请根据全家福照片，向笔友介绍你的家庭成员、外貌性格及各自爱好（50~60词）」。',
        howToWrite: [
          '第 1 步【第1句（点题）】：“这里有一张我的全家福照片” `Here is a nice photo of my family.`',
          '第 2 步【第2~4句（爸+妈+我与兄弟姐妹）】：分别用 `This is my father... He likes...`、`My mother is... She can play...`、`The girl with... is me.` 描述。',
          '第 3 步【第5句（情感升华）】：用 `We love and help each other. I have a happy family!` 收尾。'
        ],
        sample: {
          question: '【同步练习册作文】以“My Family”为题写一篇短文介绍你的家人。',
          lines: [
            '① 【第1句·开头点题】Hello! Here is a nice photo of my family.',
            '② 【第2句·写爸爸】Look! The tall man on the left is my father. He is handsome and he likes playing basketball every week.',
            '③ 【第3句·写妈妈】Next to him is my mother. She has long hair and she is very kind and clever.',
            '④ 【第4句·写自己】Who is the girl in the middle? Haha, it is me! I like reading books a lot.',
            '⑤ 【第5句·结尾升华】We always love each other. I have a happy family!'
          ],
          trap: '写爸爸妈妈的动作时（He likes / She has / He plays），千万别忘了主语是三单，动词末尾一定要加 s！'
        }
      }
    ]
  },

  'Unit 3 My School': {
    unitTag: '鲁教版五四制 · 六上 Unit 3（校园设施与方位）',
    unitGoal: '吃透 There be 句型“就近原则”与句型转换、方位介词辨析（in front of vs in the front of）及介绍学校作文。',
    phonicsWords: [
      { word: 'building', chunks: ['buil', 'ding'], ipa: '/ˈbɪldɪŋ/', cn: '建筑物；楼房' },
      { word: 'dining', chunks: ['di', 'ning'], ipa: '/ˈdaɪnɪŋ/', cn: '餐厅(dining hall)' },
      { word: 'library', chunks: ['li', 'bra', 'ry'], ipa: '/ˈlaɪbrəri/', cn: '图书馆(复数libraries)' },
      { word: 'between', chunks: ['be', 'tween'], ipa: '/bɪˈtwiːn/', cn: '在…之间(between A and B)' },
      { word: 'across', chunks: ['a', 'cross'], ipa: '/əˈkrɒs/', cn: '在…对面(across from)' },
      { word: 'delicious', chunks: ['de', 'li', 'cious'], ipa: '/dɪˈlɪʃəs/', cn: '美味的' },
      { word: 'important', chunks: ['im', 'por', 'tant'], ipa: '/ɪmˈpɔːtnt/', cn: '重要的(an important)' },
      { word: 'office', chunks: ['of', 'fice'], ipa: '/ˈɒfɪs/', cn: '办公室(an office)' }
    ],
    templates: [
      {
        badge: '母题 1 · There be 就近原则与转换',
        title: 'There is / There are 选择填空及变否定句、一般疑问句',
        lookLike: '题干以 `There ___` 开头后面罗列好几样物品，或要求将 `There are some...` 改为否定句/一般疑问句。',
        howToWrite: [
          '第 1 步【就近原则（近视眼法则）】：`There be` 是个近视眼，只看紧挨着空格的“第一个名词”！第一个名词是单数/不可数就填 `is`，是复数就填 `are`（后面的名词一律不管）！',
          '第 2 步【变一般疑问句与回答】：直接把 `Is / Are` 提到 `There` 前面（`Is there...? / Are there...?`），回答必用 `Yes, there is/are.` 或 `No, there isn\'t/aren\'t.`！',
          '第 3 步【some 与 any 必变铁律】：肯定句變否定句或一般疑问句时，句中的 `some` 必须立刻变成 `any`！'
        ],
        sample: {
          question: '【练习册真题】(1) There ___ (be) a teacher\'s desk and forty student desks in the classroom.  (2) There are some lockers in the classroom. (改为一般疑问句并作否定回答)',
          lines: [
            '① 第(1)题用“就近原则”：紧挨空格的第一个名词是 a teacher\'s desk（单数）➔ 必填 is（不管后面的 forty desks）！',
            '② 第(2)题变疑问句：把 Are 提到句首，且把 some 变成 any ➔ Are there any lockers in the classroom?',
            '③ 第(2)题否定回答：No, there aren\'t.'
          ],
          trap: '🚨 严禁混搭：`There be`（某处有某物）和 `have/has`（某人拥有）水火不容，绝对不能写出 `There have / There has`！'
        }
      },
      {
        badge: '母题 2 · 方位介词短语辨析',
        title: 'in front of vs in the front of 及 between / across from 填空',
        lookLike: '题干描述校园建筑物或教室内部位置，要求选填方位介词短语。',
        howToWrite: [
          '第 1 步【看有没有 the 判内外】：`in front of`（无 the = 在物体外部的前面，如教学楼前有树）；`in the front of`（有 the = 在物体内部的前排，如教室前排有讲台/黑板）！',
          '第 2 步【看搭配词秒杀】：看到后面有 `from` 必选 `across from`（在…对面）；看到后面有 `to` 必选 `next to`（紧挨着）；看到 `A and B` 必选 `between`（在A和B之间）！',
          '第 3 步【对方位提问】：凡是对位置介词短语提问，疑问词一律用 `Where is / Where are...`！'
        ],
        sample: {
          question: '【练习册真题】选填 in front of 或 in the front of：(1) There is a big smart whiteboard ___ our classroom. (2) There are some tall trees ___ the classroom building.',
          lines: [
            '① 第(1)题智能白板是在教室“内部的前面”，内部有范围加 the ➔ 填 in the front of；',
            '② 第(2)题大树是在教学楼“外部的前面”，外部无 the ➔ 填 in front of；',
            '③ 标准落笔：(1) in the front of  (2) in front of。'
          ],
          trap: '巧记口诀：“有 the 是在肚子里的前排（讲台/司机座），没 the 是在肚子外的前面（门前大树）”！'
        }
      },
      {
        badge: '母题 3 · 本单元小作文填空模板',
        title: '单元书面表达：介绍我的学校或教室（My School · 5句话模板）',
        lookLike: '单元写作题：「请给你的英国笔友 Peter 写一封信/短文，介绍你的新学校有哪些建筑、在哪里及你最喜欢的地方」。',
        howToWrite: [
          '第 1 步【第1句（总体印象）】：点明学校既大又美丽 `My new school is very big and beautiful.`',
          '第 2 步【第2~3句（用 There be + 方位介词写建筑）】：用 `There are many modern buildings... The sports field is in the middle... The library is across from...`',
          '第 3 步【第4~5句（最爱场所+总结）】：用 `My favourite place is the dining hall because the food is delicious. I love my school!` 收尾。'
        ],
        sample: {
          question: '【同步练习册作文】以“My School”为题写一篇50词左右的英语短文。',
          lines: [
            '① 【第1句·总起】Welcome to my school! It is very big, clean and modern.',
            '② 【第2句·There be总述】There are four buildings and a large sports field in our school.',
            '③ 【第3句·方位细节】The classroom building is in the middle, and the library is across from the dining hall.',
            '④ 【第4句·最爱地点】My favourite place is the library because I love reading interesting books there.',
            '⑤ 【第5句·结尾】My school is really a great place to study. What is your school like?'
          ],
          trap: '写这单元作文只要用上 1 个 `There is/are`、2 个方位短语（`in the middle / across from / between...and...`）和 1 个 `My favourite place is...`，就能稳拿最高档分！'
        }
      }
    ]
  },

  'Unit 4 My Favourite Subject': {
    unitTag: '鲁教版五四制 · 六上 Unit 4（学科与连词逻辑）',
    unitGoal: '掌握 because / and / but 三大连词逻辑判断、Why / What / Who 特殊疑问句及“最喜爱的学科”作文。',
    phonicsWords: [
      { word: 'biology', chunks: ['bi', 'o', 'lo', 'gy'], ipa: '/baɪˈɒlədʒi/', cn: '生物学' },
      { word: 'geography', chunks: ['ge', 'o', 'gra', 'phy'], ipa: '/dʒiˈɒɡrəfi/', cn: '地理(ph发/f/)' },
      { word: 'history', chunks: ['his', 'to', 'ry'], ipa: '/ˈhɪstri/', cn: '历史' },
      { word: 'boring', chunks: ['bo', 'ring'], ipa: '/ˈbɔːrɪŋ/', cn: '乏味的(修饰物)' },
      { word: 'exciting', chunks: ['ex', 'ci', 'ting'], ipa: '/ɪkˈsaɪtɪŋ/', cn: '令人激动的(an exciting)' },
      { word: 'useful', chunks: ['use', 'ful'], ipa: '/ˈjuːsfl/', cn: '有用的(a useful!)' },
      { word: 'scientist', chunks: ['sci', 'en', 'tist'], ipa: '/ˈsaɪəntɪst/', cn: '科学家' },
      { word: 'instrument', chunks: ['in', 'stru', 'ment'], ipa: '/ˈɪnstrəmənt/', cn: '器械；乐器' }
    ],
    templates: [
      {
        badge: '母题 1 · 连词 and / but / because',
        title: '并列、转折与因果连词填空（防 because 与 so 同现）',
        lookLike: '题干给出前后两个分句，中间挖空要求填 `and / but / because / so`。',
        howToWrite: [
          '第 1 步【看前后两个形容词的褒贬感情色彩】：一好一坏（如 `difficult` 难 ↔ `interesting` 有趣）必是转折 ➔ 填 `but`！两个都好（`fun` 且 `easy`）或并列 ➔ 填 `and`！',
          '第 2 步【看后半句是不是在解释原因】：后半句回答“为什么喜欢/不喜欢”（如 `it is useful / the teacher is nice`）➔ 填 `because`！',
          '第 3 步【死守英语天条】：在同一个英语句子里，绝对不能同时出现 `because` 和 `so`（中文说“因为…所以…”，英文只能二选一）！'
        ],
        sample: {
          question: '【练习册真题】用 and, but, because 填空：(1) Maths is difficult ___ it is very useful. (2) I like Friday ___ I have PE and art on that day.',
          lines: [
            '① 第(1)题前半句 difficult（难，贬）与后半句 useful（有用，褒）形成转折 ➔ 填 but；',
            '② 第(2)题后半句解释为什么喜欢周五（因为有体育和美术课）表原因 ➔ 填 because；',
            '③ 标准落笔：(1) but  (2) because。'
          ],
          trap: '🚨 否定句并列陷阱：肯定句里“喜欢A和B”用 `and`（I like maths and music）；否定句里“既不喜欢A也不喜欢B”必须把 `and` 变成 `or`（I don\'t like maths or music）！'
        }
      },
      {
        badge: '母题 2 · 学科疑问词与 -ing/-ed 形容词',
        title: 'Why / Who / What subject 提问 & boring/bored、exciting/excited 辨析',
        lookLike: '题干对 `because...` 提问，或选填 `interesting / interested`、`boring / bored`。',
        howToWrite: [
          '第 1 步【看答语定疑问词】：看到答语有 `Because...` ➔ 问句必用 `Why`；看到答语是人（`Ms Gao`）➔ 问句必用 `Who`；看到答语是学科（`Biology`）➔ 问句用 `What\'s your favourite subject?`',
          '第 2 步【-ing 与 -ed 形容词秒杀口诀】：“-ing 修饰物（课/书/电影本身令人觉得…），-ed 修饰人（人心里感到…）”！',
          '第 3 步【固定搭配】：`be good at + 名词/doing`（擅长做…）🆚 `be good with + 人/kids`（善于和人打交道）！'
        ],
        sample: {
          question: '【练习册真题】(1) History is my favourite subject [because it is interesting]. (对括号提问)  (2) The biology class is very ___ (excite), and we are all ___ (excite).',
          lines: [
            '① 第(1)题对 because 原因提问用 Why，把 is 提前 ➔ Why is history your favourite subject?',
            '② 第(2)题第一空主语是 the biology class（物）用 -ing ➔ exciting；第二空主语是 we（人）用 -ed ➔ excited；',
            '③ 标准落笔：(1) Why is history your favourite subject?  (2) exciting; excited。'
          ],
          trap: '再次提醒冠词陷阱：`useful`（有用的）首音是 `/j/`，前面永远写 `a useful subject`；`exciting / interesting / easy` 首音是元音，前面写 `an`！'
        }
      }
    ]
  },

  'Unit 5 Fun Clubs': {
    unitTag: '鲁教版五四制 · 六上 Unit 5（社团与情态动词 can）',
    unitGoal: '掌握情态动词 can 铁律“无论主语是谁后面动词永远用原形”、play + the + 乐器 vs play + 球类棋类。',
    phonicsWords: [
      { word: 'musical', chunks: ['mu', 'si', 'cal'], ipa: '/ˈmjuːzɪkl/', cn: '音乐的' },
      { word: 'ability', chunks: ['a', 'bi', 'li', 'ty'], ipa: '/əˈbɪləti/', cn: '能力' },
      { word: 'discover', chunks: ['dis', 'co', 'ver'], ipa: '/dɪˈskʌvə(r)/', cn: '发现' },
      { word: 'wildlife', chunks: ['wild', 'life'], ipa: '/ˈwaɪldlaɪf/', cn: '野生动物' },
      { word: 'collect', chunks: ['col', 'lect'], ipa: '/kəˈlekt/', cn: '收集' },
      { word: 'insect', chunks: ['in', 'sect'], ipa: '/ˈɪnsekt/', cn: '昆虫(an insect)' }
    ],
    templates: [
      {
        badge: '母题 1 · 情态动词 can 三大铁律',
        title: '情态动词 can / can\'t 的肯定、否定与疑问句转换',
        lookLike: '题干含 `can`（能/会），要求用所给动词填空或改写句子。',
        howToWrite: [
          '第 1 步【照妖镜原形铁律】：不管主语是 `I` 还是三单 `He / She / My brother`，`can` 和 `can\'t` 自己绝不加 s，且它们后面的动词永远用 100% 原形！',
          '第 2 步【变否定与一般疑问句】：`can` 本身就是“大人”，不用请 `do/does`！变否定直接写 `can\'t (cannot)`，变一般疑问句直接把 `Can` 提到句首！',
          '第 3 步【区分 What can you do? 与 Can you...?】：`Can you...?` 用 `Yes, I can. / No, I can\'t.` 回答；`What can you do?` 直接回答具体会做的动作 `I can...`！'
        ],
        sample: {
          question: '【练习册真题】Linda can ___ (play) the drums, and she wants ___ (join) the music club. (填空并把前半句改为一般疑问句)',
          lines: [
            '① 第1空在情态动词 can 后，无视三单主语 Linda，直接填原形 play；',
            '② 第2空固定搭配 want to do sth.（想要做某事）➔ 填 to join；',
            '③ 改一般疑问句直接把 Can 提句首：Can Linda play the drums?'
          ],
          trap: '🚨 严禁写出 `She cans play` 或 `She can plays`！`can` 站在前面当保镖，后面的动词永远穿原形衣服！'
        }
      },
      {
        badge: '母题 2 · play 加不加 the 秒杀',
        title: 'play + 西洋乐器 / 球类 / 棋牌类冠词有无辨析',
        lookLike: '题干在 `play ___ guitar / piano / violin / drums / tennis / Chinese chess` 中间挖空填 `a / an / the / 不填(/)`。',
        howToWrite: [
          '第 1 步【看 play 后面跟的是什么】：分清是“乐器”还是“球类/棋类/游戏”。',
          '第 2 步【西洋乐器必加 the】：`play the piano / play the guitar / play the violin / play the drums`（乐器很贵重，出门必带保镖 `the`）！',
          '第 3 步【球类、棋类、牌类一律零冠词(不填)】：`play basketball / play ping-pong / play Chinese chess / play cards`（球跑得太快，中间绝不加 the 或 a）！'
        ],
        sample: {
          question: '【练习册真题】My brother can play ___ violin very well, and he often plays ___ Chinese chess with my grandpa. (填 the 或 /)',
          lines: [
            '① 第1空 violin（小提琴）是西洋乐器，前面必须加 the；',
            '② 第2空 Chinese chess（中国象棋）是棋类，前面零冠词不填（/）；',
            '③ 标准落笔：(1) the  (2) /。'
          ],
          trap: '口诀：“琴前必有 the（西洋乐器），球棋光着头（球类棋类不加冠词）”！'
        }
      }
    ]
  },

  'Unit 6 Touring the World': {
    unitTag: '鲁教版五四制 · 六上 Unit 6（世界旅游与景点文化）',
    unitGoal: '掌握旅游景点问答、感官描述与旅行明信片/景点介绍 5 句话小作文模板。',
    phonicsWords: [
      { word: 'mountain', chunks: ['moun', 'tain'], ipa: '/ˈmaʊntən/', cn: '高山' },
      { word: 'forest', chunks: ['fo', 'rest'], ipa: '/ˈfɒrɪst/', cn: '森林' },
      { word: 'famous', chunks: ['fa', 'mous'], ipa: '/ˈfeɪməs/', cn: '著名的(be famous for)' },
      { word: 'wonderful', chunks: ['won', 'der', 'ful'], ipa: '/ˈwʌndəfl/', cn: '精彩的' },
      { word: 'tourist', chunks: ['tou', 'rist'], ipa: '/ˈtʊərɪst/', cn: '游客' },
      { word: 'culture', chunks: ['cul', 'ture'], ipa: '/ˈkʌltʃə(r)/', cn: '文化' }
    ],
    templates: [
      {
        badge: '母题 1 · 著名景点与固定搭配',
        title: 'be famous for / as 辨析与旅游景点问答',
        lookLike: '题干考查介绍某个城市或景点以什么闻名，或询问旅行方式与感受。',
        howToWrite: [
          '第 1 步【辨析 famous 两大搭配】：`be famous for + 特色事物/景点/美食`（因…而闻名）；`be famous as + 身份称号`（作为…之都而闻名）！',
          '第 2 步【专有名词大写铁律】：国家、城市、著名景点（如 `Mount Taishan`, `the Great Wall`, `Beijing`）每个实词首字母必须大写！',
          '第 3 步【介绍景点 3 要素】：地理位置 (`It is in...`) + 著名特色 (`It is famous for...`) + 游客能干什么 (`Visitors can...`)。'
        ],
        sample: {
          question: '【练习册真题】根据提示完成句子：淄博因烧烤和齐文化而闻名，每年有许多游客来这里参观。',
          lines: [
            '① “因…而闻名”用固定短语 be famous for，主语 Zibo 是单数用 is；',
            '② 标准落笔：Zibo is famous for its barbecue and Qi culture. Many tourists visit here every year.'
          ],
          trap: '写景点名称时，普通景观词也要大写（如 `Yellow River` 黄河，`Mount Taishan` 泰山）！'
        }
      }
    ]
  }
};

// =========================================================================
// 📖 语文（鲁教版五四制六年级上册 · 全部 7 个单元专属阅读与答题模板）
// =========================================================================
window.ZIBO54_UNIT_TEMPLATE_DB['语文'] = {
  '第一单元': {
    unitTag: '鲁教版五四制 · 六上第一单元（《1 草原》《2 丁香结》《3 诗词三首》）',
    unitGoal: '核心训练：触摸自然 · 写景抒情散文修辞赏析、景物画面概括、“从所读的内容想开去”联想题三大固定答题模板。',
    templates: [
      {
        badge: '母题 1 · 写景修辞赏析三段式',
        title: '从修辞手法（比喻/拟人/排比）角度赏析写景佳句',
        lookLike: '题干问：「请从修辞手法的角度赏析第X段划线句子的表达效果 / 这句话好在哪里？（3分）」',
        howToWrite: [
          '第 1 步【点明手法（1分）】：找句中有没有“像/宛如/如同”（比喻）或把动植物当人写（拟人），先写：`运用了【比喻/拟人】的修辞手法`。',
          '第 2 步【还原画面与特点（1分）】：写清把什么比作什么（或赋予什么人的动作），`生动形象地写出了（某景物）【……的形态/色彩/生机特点】`。',
          '第 3 步【点出作者情感（1分）】：联系全文主旨，写：`流露出（表达了）作者对【……景色/大自然】的喜爱与赞美之情`。'
        ],
        sample: {
          question: '【练习册真题】赏析《草原》名句：“羊群一会儿上了小丘，一会儿又下来，走在哪里都像给无边的绿毯绣上了白色的大花。”（3分）',
          lines: [
            '① 运用了【比喻】的修辞手法，把草原比作“无边的绿毯”，把羊群比作“白色的大花”（1分）；',
            '② 生动形象地写出了草原的辽阔碧绿与羊群的洁白灵动，勾勒出一幅色彩明丽的草原牧羊图（1分）；',
            '③ 表达了作者初见草原时的惊喜、喜爱与赞美之情（1分）。'
          ],
          trap: '🚨 3分赏析题必标 ① ② ③！只写“生动形象”不写具体写出了景物的什么特点，必扣 1 分！'
        }
      },
      {
        badge: '母题 2 · “从所读内容想开去”主观题',
        title: '结合课文景物象征义或生活体验“想开去”（本单元独有必考题）',
        lookLike: '题干问：「读了《丁香结》最后一句“结，是解不完的；人生中的问题也是解不完的，不然，岂不太平淡无味了吗？”，你由此想到了生活中的什么事？谈谈你的理解。（4分）」',
        howToWrite: [
          '第 1 步【解本义与象征义（1分）】：先解释文中“丁香结/景物”既指自然界的花结，又象征人生中化解不完的愁怨与挫折。',
          '第 2 步【亮出人生态度（1分）】：点明作者豁达从容的态度——既然困难不可避免，就应坦然面对，把挫折当作生活的滋味。',
          '第 3 步【举 1 个自己的生活实例（2分）】：写“这让我想到自己【在学习/练琴/跑步遇到某困难时】，不再逃避而是乐观迎战，生活因此更充实”。'
        ],
        sample: {
          question: '【练习册真题】《丁香结》中作者由丁香结引发了对人生的思考，请联系生活实际谈谈你的感悟。（4分）',
          lines: [
            '① 文中的“丁香结”象征着人生中层出不穷的烦恼、困难与挫折（1分）；',
            '② 作者告诉我们面对人生困厄应保持豁达乐观、积极从容的胸怀（1分）；',
            '③ 联系生活：比如我在做数学难题频繁出错时，与其沮丧抱怨，不如把它当成磨炼思维的“丁香结”，解开一个个难题后反而收获了成长的快乐（2分）。'
          ],
          trap: '凡题干有“联系生活实际/想开去”，只分析课文不写“生活中的我怎样做”，直接扣一半分数！'
        }
      },
      {
        badge: '母题 3 · 古诗词画面描绘与炼字题',
        title: '《宿建德江》《六月二十七日望湖楼醉书》《西江月》画面描绘与情感分析',
        lookLike: '题干问：「请用自己的话描绘“野旷天低树，江清月近人”或“黑云翻墨未遮山，白雨跳珠乱入船”展现的画面，并分析思想感情。（3分）」',
        howToWrite: [
          '第 1 步【找齐全部意象】：把诗句里的每一个景物（旷野、天、树、清江、明月 / 黑云、白雨、船）全部圈出来，一个都不能漏！',
          '第 2 步【添修饰词连成优美散文句】：绝不能只做字面干巴巴翻译，要加上色彩、动态和修辞（如“翻滚的乌云像打翻的浓墨，豆大的雨点像跳跃的珍珠”）。',
          '第 3 步【点明意境与情感】：写清营造了【孤寂清冷 / 雄奇奔放 / 清幽恬静】的意境，抒发了诗人【羁旅思乡之愁 / 对自然奇景的赞叹 / 夜行丰收的喜悦】之情。'
        ],
        sample: {
          question: '【练习册真题】请描绘“黑云翻墨未遮山，白雨跳珠乱入船”的画面并赏析其妙处。（3分）',
          lines: [
            '① 【画面】乌云像打翻的黑墨水一样迅速蔓延，还没来得及遮住远山，白亮急促的雨点就像跳跃的珍珠一样乱纷纷地蹦进船舱（1分）；',
            '② 【手法】巧用比喻（黑云比作翻墨、白雨比作跳珠）与对比（黑白相映），写出了西湖骤雨来势之急、雨点之大（1分）；',
            '③ 【情感】表现了诗人对西湖奇特夏雨景色的惊叹与喜爱之情（1分）。'
          ],
          trap: '描绘画面题最忌讳“漏掉景物”！诗里有几个名词景物，你的描绘里就必须出现几个！'
        }
      }
    ]
  },

  '第二单元': {
    unitTag: '鲁教版五四制 · 六上第二单元（《4 七律·长征》《5 狼牙山五壮士》《6 开国大典》《7 我的战友邱少云》）',
    unitGoal: '核心训练：重温革命岁月 · 彻底掌握“点面结合”写场面作用分析、人物细节描写赏析两大单元必考模板。',
    templates: [
      {
        badge: '母题 1 · “点面结合”作用模板（本单元头号必考）',
        title: '分析场面描写中“点面结合”的写法及其表达效果',
        lookLike: '题干问：「选段在描写战斗/阅兵场面时采用了什么写法（或如何做到点面结合的）？有什么好处？（4分）」',
        howToWrite: [
          '第 1 步【指明“面”是什么（1分）】：找出段中整体概括群体表现的句子，写：`先对【五壮士痛击敌人 / 阅兵式】进行了整体概括描写，这是“面”的描写`。',
          '第 2 步【指明“点”是什么（1分）】：找出段中具体到某个人物动作神态的句子，写：`再分别对【班长马宝玉、葛振林等每个人 / 各个方阵】的具体表现进行细致刻画，这是“点”的描写`。',
          '第 3 步【套点面结合黄金作用公式（2分）】：写：`这样点面结合，既有整体宏大的气势（广度），又有鲜明生动的个体细节（深度），层次感强，全方位突出了【英雄们英勇无畏的精神 / 盛典庄严隆重的气氛】`。'
        ],
        sample: {
          question: '【练习册真题】《狼牙山五壮士》第2自然段既写了五位战士痛击敌人的整体情况，又分别写了每个人的动作，这样写有什么好处？（4分）',
          lines: [
            '① 采用了【点面结合】的场面描写方法（1分）；',
            '② 其中对五壮士诱敌上山、痛击敌人的整体描写是“面”，对班长马宝玉沉着指挥、葛振林、宋学义、胡德林和胡福才各自射击投弹的描写是“点”（1分）；',
            '③ 这样写既展现了战斗场面的激烈壮烈，又突出刻画了每位战士各具特点的英勇形象，给人留下深刻立体的印象（2分）。'
          ],
          trap: '🚨 第二单元无论周测还是期中，只要考场面描写，标准答案必有【点面结合】四个字！'
        }
      },
      {
        badge: '母题 2 · 人物动作/神态/心理描写赏析',
        title: '抓住关键动词或神态词分析革命英雄形象',
        lookLike: '题干问：「划线句中的“夺、插、举、喊 / 纹丝不动”等词有什么表达效果？表现了人物怎样的品质？（3分）」',
        howToWrite: [
          '第 1 步【定描写角度（1分）】：写明 `运用了【动作描写 / 神态描写 / 心理描写】`。',
          '第 2 步【扣词还原状态（1分）】：写明 `通过“XX、XX”等一系列动词/形容词，准确传神地写出了人物在【危急关头/烈火焚身时】的果断与坚毅`。',
          '第 3 步【拔高精神品质（1分）】：写明 `生动表现了革命战士【视死如归、严守纪律、顾全大局、崇高的爱国主义】精神`。'
        ],
        sample: {
          question: '【练习册真题】赏析：“他双手深深地插进泥土里，身体紧紧地贴着地面，像千斤巨石一般，纹丝不动。”（3分）',
          lines: [
            '① 运用了【动作描写】和【比喻】的修辞手法（1分）；',
            '② “插”“贴”及把邱少云比作“千斤巨石”，生动写出了他在烈火烧身时极力忍受剧痛、毫不动摇的状态（1分）；',
            '③ 歌颂了邱少云为了战斗胜利严守潜伏纪律、不怕牺牲的钢铁意志与崇高品质（1分）。'
          ],
          trap: '答英雄人物品质常用四字词：视死如归、宁死不屈、顾全大局、严守纪律、英勇无畏、舍生忘死。'
        }
      }
    ]
  },

  '第三单元': {
    unitTag: '鲁教版五四制 · 六上第三单元（《8 竹节人》《9 宇宙生命之谜》《10* 故宫博物院》）',
    unitGoal: '核心训练：有目的地阅读 · 掌握阅读策略选择、说明方法作用（列数字/作比较/举例子）、说明文语言准确性三大模板。',
    templates: [
      {
        badge: '母题 1 · “有目的地阅读”策略题',
        title: '根据不同的阅读目的，选择对应的阅读段落与阅读方法',
        lookLike: '题干给出三个不同的阅读任务（如：①写玩具制作指南；②体会传统玩具的乐趣；③为家人规划故宫游览路线），问该重点读哪部分、用什么方法。',
        howToWrite: [
          '第 1 步【锁准任务关键词】：圈出阅读目的里的核心词（如“制作指南”、“乐趣”、“游览路线”）。',
          '第 2 步【匹配重点段落与跳读段落】：写明 `应重点细读文中写【制作材料与步骤 / 玩竹节人盛况 / 材料一与材料三平面图】的段落，与任务无关的段落可以【快速浏览或跳读】`。',
          '第 3 步【提取精准信息】：按题目要求分条提炼出具体步骤或信息。'
        ],
        sample: {
          question: '【练习册真题】阅读《竹节人》，如果阅读目的是“写玩具制作指南，并教别人玩这种玩具”，应该怎样读？（3分）',
          lines: [
            '① 【筛选段落】先快速浏览全文，锁定写制作竹节人的第 3~4 自然段和写玩法的第 8~15 自然段重点细读（1分）；',
            '② 【略读无关内容】对于竹节人被老师没收、老师自己也在偷玩等故事性段落（第16~29段）快速跳读（1分）；',
            '③ 【整理清单】从重点段中提取出“准备毛笔杆和纳鞋底线➔锯成寸把长小截➔钻孔穿线”的步骤清单（1分）。'
          ],
          trap: '记住本单元阅读总口诀：“带着目的去读书，相关段落细细品，无关内容快跳过，提取要素列清单”！'
        }
      },
      {
        badge: '母题 2 · 说明方法及其作用',
        title: '判断说明方法（列数字/作比较/打比方/举例子）并分析作用',
        lookLike: '题干问：「第X段划线句运用了什么说明方法？有什么作用？（3分）」',
        howToWrite: [
          '第 1 步【认标志词定说明方法（1分）】：有具体数词 ➔ `列数字`；两个事物对比 ➔ `作比较`；有“例如/比如” ➔ `举例子`；有比喻词 ➔ `打比方`。',
          '第 2 步【套专属作用词（1分）】：列数字=`科学准确具体地`；作比较=`鲜明突出地`；举例子=`具体真切地`；打比方=`生动形象地`。',
          '第 3 步【扣本段说明对象的特征（1分）】：往前找本段第一句（中心句），写：`说明了（说明对象）【……的特征/道理】，增强了文章的说服力`。'
        ],
        sample: {
          question: '【练习册真题】“太和殿俗称金銮殿，高28米，面积2380多平方米，是故宫最大的殿堂。”用了什么说明方法？有何作用？（3分）',
          lines: [
            '① 运用了【列数字】的说明方法（1分）；',
            '② 通过“28米”“2380多平方米”等精准数据，科学、准确、具体地说明了太和殿【高大雄伟、面积广阔，是故宫最大殿堂】的特征（1分）；',
            '③ 使说明更具科学性和说服力（1分）。'
          ],
          trap: '🚨 严禁把说明文里的“打比方”写成“比喻”，严禁把“作比较”写成“对比”！（术语写错直接 0 分）'
        }
      },
      {
        badge: '母题 3 · 说明文“加点词能否删去”四步法',
        title: '分析说明文语言准确性（“目前、大约、可能、至少”能否删去）',
        lookLike: '题干问：「句中加点的“至少 / まだ / 大约 / 目前”一词能否删去？为什么？（3分）」',
        howToWrite: [
          '第 1 步【先表态】：直接写 `不能删去`。',
          '第 2 步【释词义】：解释该词在句中的限制作用（如“目前”限制时间，“大约/可能”表推测估计，“至少”限制最小范围），说明 `……`。',
          '第 3 步【反面假设 + 套尾句】：写 `如果删去，意思就变成了【太绝对的说法】，与客观事实不符；该词体现了说明文语言的准确性、严密性与科学性`。'
        ],
        sample: {
          question: '【练习册真题】“地球之外是否有生命存在，是人类一直探索的宇宙之谜。至少在以地球为中心的40万亿千米的范围内，没有适合人类居住的第二个星球。”加点的“至少”能否删去？（3分）',
          lines: [
            '① 不能删去（1分）；',
            '② “至少”表最小限度，说明40万亿千米以内没有，但更远的地方还不能完全排除（1分）；',
            '③ 如果删去，就变成只有这40万亿千米内没有，过于绝对，与事实不符。“至少”体现了说明文语言的准确性与严密性（1分）。'
          ],
          trap: '四步缺一不可：表态 + 释义 + 若删去则过于绝对与事实不符 + 体现说明文语言准确性！'
        }
      }
    ]
  },

  '第四单元': {
    unitTag: '鲁教版五四制 · 六上第四单元（《12 桥》《13 穷人》《14* 金色的鱼钩》）',
    unitGoal: '核心训练：小说阅读三要素 · 吃透环境描写四大作用、心理与对话刻画人物形象、小说巧设悬念结尾三大模板。',
    templates: [
      {
        badge: '母题 1 · 小说环境描写四大作用',
        title: '分析小说中自然环境描写（暴雨、山洪、风雪、寒夜）的作用',
        lookLike: '题干问：「文中多次描写“咆哮的洪水/屋外寒风呼啸”属于什么描写？有什么作用？（4分）」',
        howToWrite: [
          '第 1 步【定性】：先写 `属于自然环境描写`。',
          '第 2 步【对景物与氛围（2分）】：① **交代背景**：交代了故事发生在【洪水肆虐/寒冬风雪交加】的危急/恶劣环境下；② **渲染气氛**：渲染了【紧张危急/凄凉悲壮】的气氛。',
          '第 3 步【对情节与人物（2分）】：③ **推动情节**：为下文【窄桥坍塌/桑娜抱回孤儿】做铺垫，推动故事情节发展；④ **烘托人物**：衬托出主人公【镇定自若、舍己为人 / 善良淳朴】的高尚品质！'
        ],
        sample: {
          question: '【练习册真题】《桥》中反复写“山洪咆哮着，像一群受惊的野马”、“近一米高的洪水已经在路面上跳舞了”，这些描写有什么作用？（4分）',
          lines: [
            '① 属于自然环境描写，生动写出了山洪暴发时来势凶猛、情况万分危急的险恶形势（1分）；',
            '② 渲染了紧张、恐怖、令人窒息的危急气氛（1分）；',
            '③ 推动故事情节发展，为下文木桥轰然倒塌、老支书与儿子牺牲做铺垫（1分）；',
            '④ 反衬出老汉临危不乱、大公无私、舍己为人的高大英雄形象（1分）。'
          ],
          trap: '记牢小说环境描写四字真言：“一交（背景）、二染（气氛）、三推（情节）、四衬（人物）”，4分题答满这四条稳拿满分！'
        }
      },
      {
        badge: '母题 2 · 心理活动与标点符号（省略号）赏析',
        title: '结合心理描写与省略号分析人物复杂矛盾的内心（《穷人》必考）',
        lookLike: '题干问：「选段是通过什么描写来刻画桑娜的？段中的省略号有什么作用？表现了她怎样的形象？（3分）」',
        howToWrite: [
          '第 1 步【定描写与标点作用】：写明 `运用了心理描写，多处使用省略号表示【心理活动断断续续、欲言又止】`。',
          '第 2 步【剖析矛盾心理】：写明 `真实展现了人物当时【既同情邻居孩子想抱回来抚养，又担心丈夫责怪、生活难以维持】的紧张、忐忑与矛盾心理`。',
          '第 3 步【总结人物形象】：写明 `突出了桑娜【宁可自己受苦也要帮助别人的善良、淳朴与富有同情心】的美好品质`。'
        ],
        sample: {
          question: '【练习册真题】“她忐忑不安地想：‘他会说什么呢？这是闹着玩的吗？自己的五个孩子已经够他受的了……是他来啦？……不，还没来！……为什么把他们抱过来啊？……他会揍我的！那也活该，我自作自受……’”赏析这段话。（3分）',
          lines: [
            '① 运用了细腻的【心理描写】，五个省略号表现出桑娜思绪万千、惊恐焦虑、断断续续的心理状态（1分）；',
            '② 先写她抱回孤儿后的害怕与自责，最后“揍我那也活该”表现出她下定决心哪怕受苦也绝不后悔的坚定（1分）；',
            '③ 真实感人地塑造了桑娜善良本能、勇于承担、宁可自己吃苦也要救助他人的崇高形象（1分）。'
          ],
          trap: '《穷人》考省略号，记住两大作用：① 在心理描写中表“思绪断断续续、忐忑不安”；② 在对话中表“说话断断续续、欲言又止”！'
        }
      }
    ]
  },

  '第五单元': {
    unitTag: '鲁教版五四制 · 六上第五单元（《15 灯光》《16 盼》《17* 小站》）',
    unitGoal: '核心训练：围绕中心意思写 · 掌握梳理“围绕中心写了哪几件事”及借景抒情烘托人物心理两大模板。',
    templates: [
      {
        badge: '母题 1 · 梳理围绕中心的多件事',
        title: '概括文章围绕中心意思（如“盼”、“暖”、“忙”）写了哪几件事',
        lookLike: '题干问：「全文围绕“盼”字，具体写了蕾蕾的哪几件小事？请按顺序简要概括。（4分）」',
        howToWrite: [
          '第 1 步【锁定全文中心词】：先找出文章的中心词（如《盼》的核心是“盼穿新雨衣”）。',
          '第 2 步【按自然段起止切分阶段】：找出时间变化词（“第二天”、“有一天”、“吃过晚饭”、“第二天早晨”），把文章切成 3~4 个片段。',
          '第 3 步【用四字或动宾短语对齐概括】：每个片段统一写成 `【什么情况下 + 盼什么 / 做什么】` 的工整格式。'
        ],
        sample: {
          question: '【练习册真题】《盼》一文围绕“盼穿新雨衣”写了哪几件事？（4分）',
          lines: [
            '① 得到新雨衣后，晴天里日夜【盼天下雨】（1分）；',
            '② 好不容易下起雨来，却因放学在家，【借故想穿雨衣出门买酱油被妈妈识破】（1分）；',
            '③ 傍晚无法出门，只好趴在窗前【盼雨停留到明天再下】（1分）；',
            '④ 第二天早晨雨果真还在下，终于【如愿穿上新雨衣上学去】（1分）。'
          ],
          trap: '概括多件事时，每一条的主语和句式结构要保持一致，切忌第一条写得很长、第二条只写两个字！'
        }
      }
    ]
  },

  '第六单元': {
    unitTag: '鲁教版五四制 · 六上第六单元（《18 毛主席在花山》《19 十里长街送总理》《20 飞夺泸定桥》《21 囚歌》）',
    unitGoal: '核心训练：伟人风采与叙事写人 · 掌握“以小见大（典型日常小事表现伟人品格）”与正面侧面结合烘托模板。',
    templates: [
      {
        badge: '母题 1 · 典型小事表现人物品格',
        title: '概括文章写了伟人的哪几件日常小事，并分析人物形象',
        lookLike: '题干问：「《毛主席在花山》围绕毛主席写了哪三件事？从中体现了毛主席怎样的情怀？（4分）」',
        howToWrite: [
          '第 1 步【用“人物+核心动作+对象”概括每件小事】：每件事控制在 10~15 个字以内。',
          '第 2 步【点明“以小见大”手法】：说明文章没有写宏大的历史事件，而是选取日常生活中的平凡小事。',
          '第 3 步【提炼伟人品质】：写明 `通过这些小事，以小见大，生动展现了【关心群众、平易近人、与人民同甘共苦】的崇高风范`。'
        ],
        sample: {
          question: '【练习册真题】简要概括毛主席在花山的三件事，并说说表现了他怎样的人物形象。（4分）',
          lines: [
            '① 三件事：一是请乡亲们回来碾米，别影响群众生活；二是拿自己的茶叶给碾米乡亲们泡茶喝；三是亲自来到碾台帮母女俩推碾子（3分）；',
            '② 人物形象：通过这三件日常小事，以小见大，表现了毛主席平易近人、体贴群众、时刻把人民利益放在心上的伟大情怀（1分）。'
          ],
          trap: '分点作答时，三件事用“一是…；二是…；三是…”标清，阅卷老师一眼就能给满分！'
        }
      }
    ]
  },

  '第七单元': {
    unitTag: '鲁教版五四制 · 六上第七单元（《22 表里的生物》《23 真理诞生于一百个问号之后》《25 文言文二则》）',
    unitGoal: '核心训练：科学探索与思辨 · 掌握议论文“用具体事例证明观点”论证思路模板及文言文（学弈/两小儿辩日）翻译主旨模板。',
    templates: [
      {
        badge: '母题 1 · 议论文“事例证明观点”模板',
        title: '梳理《真理诞生于一百个问号之后》中心论点与事例论证逻辑',
        lookLike: '题干问：「文章的中心观点是什么？作者举了哪几个事例来证明观点？这几个事例的写作顺序有什么共同点？（4分）」',
        howToWrite: [
          '第 1 步【找中心观点】：看文章标题或第 1~2 自然段明确表态的句子（如“真理诞生于一百个问号之后”）。',
          '第 2 步【概括所举事例】：按 `【人物 + 发现什么细微现象 + 不断发问实验 + 最终发明/发现什么】` 概括。',
          '第 3 步【总结事例内部共同顺序】：都是先写【偶然发现司空见惯的现象（即“？”）】，再写【反复实验探究的过程（即拉直“？”）】，最后写【找到真理的结果（即“！”）】！'
        ],
        sample: {
          question: '【练习册真题】《真理诞生于一百个问号之后》举了哪三个具体事例？它们是按什么相同顺序写的？（4分）',
          lines: [
            '① 三个事例：波义耳由紫罗兰遇盐酸变红发明石蕊试纸；魏格纳由地图海岸线吻合提出“大陆漂移说”；阿瑟林斯基由儿子睡觉眼珠转动发现脑电波与做梦的关系（2分）；',
            '② 共同顺序：都是先写“发现常见现象并不断发问（？）”，再写“反复研究实验”，最后写“得出科学真理（！）”，有力地证明了中心观点（2分）。'
          ],
          trap: '回答“事例有什么作用”时，开头必写这八个字：`运用了举例论证，具体有力地证明了【中心观点】`！'
        }
      },
      {
        badge: '母题 2 · 文言文翻译与主旨道理',
        title: '《学弈》《两小儿辩日》重点字词“之”的用法、句子翻译与启示',
        lookLike: '题干要求解释加点字（之/汤/去/决）、翻译划线文言句子，并回答蕴含的道理。',
        howToWrite: [
          '第 1 步【逐字替换翻译（留删补换）】：先把每个单音节词换成现代双音节词（如 `善=擅长`，`援=引、拉`，`弗若=不如`，`去=距离`，`汤=热水`），绝不能只写大意漏译字词！',
          '第 2 步【倒装句调整语序】：如“惟弈秋之为听”翻译为“只听弈秋的教导”；“孰为汝多知乎”中“知”通“智（聪明）”。',
          '第 3 步【背准两篇主旨】：《学弈》告诉我们**学习必须专心致志，绝不能三心二意**；《两小儿辩日》体现了两小儿**善于观察、敢于质疑**和孔子**谦虚谨慎、实事求是（知之为知之）**的态度。'
        ],
        sample: {
          question: '【练习册真题】翻译句子：(1) 为是其智弗若与？曰：非然也。 (2) 我以日始出时去人近，而日中时远也。',
          lines: [
            '① 第(1)句逐字落实（为：因为；其：他的；弗若：不如；然：这样）：难道是因为他的智力不如前一个人吗？说：不是这样的。',
            '② 第(2)句逐字落实（以：认为；去：距离；日中：正午）：我认为太阳刚出来的时候距离人近，而正午的时候距离人远。'
          ],
          trap: '🚨 古今异义头号大坑：《两小儿辩日》中“及其日中如探汤”的【汤】是“热水”（绝不是喝的菜汤）；“去人近”的【去】是“距离”（绝不是离开）！'
        }
      }
    ]
  }
};

// =========================================================================
// 🧬 生物 · ⚖️ 道法 · 📜 历史（鲁教版五四制六年级上册各单元专属解题模板）
// =========================================================================
window.ZIBO54_UNIT_TEMPLATE_DB['生物'] = {
  '第一单元 走进生命世界 · 第一章 认识生物': {
    unitTag: '鲁教版五四制 · 六上生物第一单元第一章',
    unitGoal: '掌握区分生物与非生物、判断生命现象属于生物7大特征中的哪一项。',
    templates: [
      {
        badge: '母题 1 · 生物与非生物甄别',
        title: '判断选项中哪些属于生物，哪些属于非生物',
        lookLike: '题干问：「下列选项中属于生物的是（  ）」或考查钟乳石、珊瑚、珊瑚虫、机器人、生石花、病毒。',
        howToWrite: [
          '第 1 步【排四大假生物】：看到 **钟乳石、机器人、电脑病毒、珊瑚（骨骼）** 直接划掉，它们没有新陈代谢，全是非生物！',
          '第 2 步【认准三大真生物】：**珊瑚虫**（动物）、**生石花**（植物）、**生物病毒**（如流感病毒，虽无细胞结构但能繁殖，属于生物）！',
          '第 3 步【核对细胞结构】：除病毒外，一切生物都是由细胞构成的。'
        ],
        sample: {
          question: '【练习册真题】下列全都属于生物的一组是（  ） A.珊瑚、蘑菇  B.生石花、珊瑚虫  C.钟乳石、新冠病毒  D.智能机器人、含羞草',
          lines: [
            '① A项“珊瑚”是珊瑚虫分泌的石灰质外壳（非生物）；C项“钟乳石”是非生物；D项“机器人”是非生物；',
            '② B项“生石花”是植物，“珊瑚虫”是腔肠动物，均具有生命特征 ➔ 选 B！'
          ],
          trap: '🚨 必考一字之差：【珊瑚】是非生物，【珊瑚虫】才是生物！'
        }
      },
      {
        badge: '母题 2 · 生命现象匹配7大特征',
        title: '根据古诗或俗语判断体现了生物的哪项基本特征',
        lookLike: '题干给出“朵朵葵花向太阳”、“一母生九子，连母十个样”、“大鱼吃小鱼”、“落叶”，问体现了什么特征。',
        howToWrite: [
          '第 1 步【圈题干动词找对应】：吃东西/光合作用 ➔ **生物的生活需要营养**；出汗/排尿/落叶 ➔ **排出体内产生的废物**。',
          '第 2 步【受刺激动起来】：含羞草合拢/葵花向阳/惊弓之鸟 ➔ **能对外界刺激作出反应（应激性）**。',
          '第 3 步【生小宝宝与长相】：开花结果/破壳而出 ➔ **生长和繁殖**；龙生龙凤生凤 ➔ **遗传**；一母生九子各不同 ➔ **变异**。'
        ],
        sample: {
          question: '【练习册真题】秋天到了，银杏树纷纷落叶；春种一粒粟，秋收万颗子。分别体现了生物的什么特征？',
          lines: [
            '① 植物落叶能带走一部分废物 ➔ 体现了“生物能排出身体内产生的废物”；',
            '② 一粒种子收获万颗种子 ➔ 体现了“生物能生长和繁殖”。'
          ],
          trap: '“植物落叶”在鲁教版生物标准答案中固定对应【生物能排出体内产生的废物】！'
        }
      }
    ]
  },

  '第一单元 走进生命世界 · 第二章 探索生命': {
    unitTag: '鲁教版五四制 · 六上生物第一单元第二章（期中实验大题必考）',
    unitGoal: '彻底吃透对照实验三大黄金答题公式与光学显微镜操作全流程。',
    templates: [
      {
        badge: '母题 1 · 对照实验满分三板斧',
        title: '科学探究实验题（探究光/水/温度对鼠妇或种子萌发的影响）',
        lookLike: '题干给出甲、乙两组实验表格或装置，问：「实验变量是什么？哪组是对照组？为什么要放10只鼠妇？为什么要算平均值？」',
        howToWrite: [
          '第 1 步【找唯一变量与对照组】：对比甲乙两组，**唯一不同的那个条件**就是“实验变量”；其他条件保持相同且适宜是为了**控制单一变量**！自然状态未处理的一组是**对照组**。',
          '第 2 步【为什么用 10 只而不用 1 只】：标准答案固定写 `避免偶然性，减小实验误差，使实验结果更准确`！',
          '第 3 步【为什么取平均值】：标准答案固定写 `为了减小实验误差`！'
        ],
        sample: {
          question: '【练习册实验大题】探究“光对鼠妇生活的影响”：铁盘一侧盖黑纸板（阴暗），一侧盖玻璃板（明亮），两侧都铺湿土，各放10只鼠妇。(1)变量是什么？(2)为什么两侧都铺湿土？(3)能只用1只鼠妇吗？',
          lines: [
            '① 两侧唯一不同的是光照，故实验变量是【光（光照）】（阴暗侧为对照组，明亮侧为实验组）；',
            '② 两侧都铺湿土是为了【控制单一变量（排除水分对实验结果的干扰）】；',
            '③ 不能只用1只鼠妇，因为1只鼠妇具有太大的偶然性，用10只可以【避免偶然性，减小实验误差】。'
          ],
          trap: '生物实验题阅卷只认这三句标准术语：“控制单一变量”、“避免偶然性”、“减小实验误差”，一字不改背熟直接拿满分！'
        }
      },
      {
        badge: '母题 2 · 显微镜操作三大规律',
        title: '显微镜成倒像移动、高低倍镜切换与视野污点判断',
        lookLike: '题干问：「视野中物像在左上方，往哪移到中央？换高倍镜后视野怎么变？污点在哪？」',
        howToWrite: [
          '第 1 步【物像移动与倒像】：显微镜成上下左右全颠倒的像（把纸旋转 180° 看：`p ➔ d`，`上 ➔ 下`）；移动玻片口诀：**“物像偏哪，玻片就往哪移”**（偏左上就往左上移）！',
          '第 2 步【放大倍数与视野】：`放大倍数 = 目镜 × 物镜`；放大倍数越大 ➔ 看到的**细胞越大、细胞数目越少、视野越暗**（需换凹面镜和大光圈）！',
          '第 3 步【污点三处排除法】：污点只可能在**目镜、物镜、玻片标本**三处。移动玻片不动、转目镜也不动 ➔ 污点必在**物镜**上！'
        ],
        sample: {
          question: '【练习册真题】用显微镜观察写有“b”的玻片，视野中看到的是什么？若物像位于视野右下方，应向哪移动玻片才能移到中央？',
          lines: [
            '① 把字母“b”旋转 180° 后变成“q”，故视野中看到的是【q】；',
            '② 口诀“偏哪往哪移”：物像偏右下方，玻片就向【右下方】移动。'
          ],
          trap: '记清镜头长短规律：“目镜越长放大倍数越小，物镜（带螺纹）越长放大倍数越大”！'
        }
      }
    ]
  },

  '第二单元 生物体的结构层次 · 第一章 认识细胞': {
    unitTag: '鲁教版五四制 · 六上生物第二单元第一章',
    unitGoal: '掌握临时装片制作七字诀（植物清水vs动物生理盐水）与动植物细胞结构功能对比。',
    templates: [
      {
        badge: '母题 1 · 临时装片制作七步法',
        title: '制作洋葱鳞片叶内表皮细胞 vs 人的口腔上皮细胞临时装片',
        lookLike: '题干给操作步骤排序图，问：「步骤①滴什么液体？怎么盖盖玻片防气泡？用什么染色？」',
        howToWrite: [
          '第 1 步【背七字顺序】：`擦 ➔ 滴 ➔ 取(撕/刮) ➔ 展(涂) ➔ 盖 ➔ 染 ➔ 吸`。',
          '第 2 步【分清“滴”什么】：植物细胞（有细胞壁不怕涨破）滴**清水**；动物/口腔上皮细胞滴**生理盐水**（目的是**维持细胞的正常形态**）！',
          '第 3 步【盖与染】：盖玻片一侧先接触水滴，缓缓放下是为了**避免产生气泡**；用**稀碘液**染色，染色最深的结构是**细胞核**！'
        ],
        sample: {
          question: '【练习册真题】制作人口腔上皮细胞临时装片时，载玻片中央应滴加什么液体？目的是什么？用碘液染色后颜色最深的是哪一结构？',
          lines: [
            '① 应滴加【生理盐水】（不能滴清水，滴清水口腔细胞会吸水涨破）；',
            '② 目的是【维持细胞的正常形态】；',
            '③ 染色最深的结构是【细胞核】（内含染色体，易被碱性染料染成深色）。'
          ],
          trap: '🚨 洋葱根尖、洋葱表皮不见光部位的植物细胞，虽然是植物，但**没有叶绿体**！'
        }
      }
    ]
  },

  '第二单元 生物体的结构层次 · 第二章 从细胞到生物体': {
    unitTag: '鲁教版五四制 · 六上生物第二单元第二章',
    unitGoal: '掌握细胞分裂染色体变化铁律、细胞分化形成组织、动植物体结构层次对比（植物无系统）。',
    templates: [
      {
        badge: '母题 1 · 分裂、分化与结构层次',
        title: '区分细胞分裂与细胞分化，对比动植物体结构层次',
        lookLike: '题干给出受精卵变成一群相同细胞（过程①）和变成不同形态细胞群（过程②）的示意图。',
        howToWrite: [
          '第 1 步【看形状变没变】：细胞数目增多但形状不变 ➔ **细胞分裂**（分裂时**细胞核先一分为二**，**染色体先复制加倍再平均分配**，新旧细胞遗传物质完全相同！）。',
          '第 2 步【形状变了】：细胞形态、结构和功能发生差异性变化 ➔ **细胞分化**，分化的结果是形成不同的**组织**！',
          '第 3 步【结构层次对比】：植物体 = `细胞 ➔ 组织 ➔ 器官(根茎叶花果实种子) ➔ 植物体`（**植物没有系统！**）；动物体 = `细胞 ➔ 组织 ➔ 器官 ➔ 系统 ➔ 动物体`。'
        ],
        sample: {
          question: '【练习册真题】杜鹃花与杜鹃鸟相比，在结构层次上杜鹃花缺少的是什么？人体细胞有23对染色体，连续分裂3次后，每个新细胞有多少对染色体？',
          lines: [
            '① 杜鹃花是植物，杜鹃鸟是动物，植物体比动物体缺少【系统】这一层次；',
            '② 细胞分裂过程中染色体先复制后均分，新细胞与原细胞染色体数目完全相同，仍是【23对】！'
          ],
          trap: '不管分裂几次，新细胞里的染色体数目永远和原来一模一样（绝不能除以2）！'
        }
      }
    ]
  }
};

window.ZIBO54_UNIT_TEMPLATE_DB['道法'] = {
  '第一单元 少年有梦': {
    unitTag: '鲁教版五四制 · 六上道法第一单元（开启初中生活 · 正确认识自我 · 梦想始于当下）',
    unitGoal: '掌握道法主观简答题“看分值标①②③ + 教材金句结合材料”固定答题模板。',
    templates: [
      {
        badge: '母题 1 · 正确认识自己与做更好的自己',
        title: '材料分析题：他人评价如何对待？怎样做更好的自己？',
        lookLike: '题干给出某同学听到老师/同学评价后的困惑，问：「他通过什么途径认识自己？应怎样正确对待他人评价？怎样做更好的自己？（6分）」',
        howToWrite: [
          '第 1 步【判认识途径】：自己反思=通过对自我的全面分析；听别人说=通过他人的评价；在班集体活动中=在生活实践中认识自己。',
          '第 2 步【对待他人评价 16 字金句】：`客观冷静地对待他人的评价，既不盲从，也不轻视`（用心聆听、勇于面对、理性应对）。',
          '第 3 步【做更好的自己 4 条标号必背】：① 学会欣赏自己；② 学会接纳自己（接纳全部）；③ 不断完善自己（扬长避短）；④ 不断发掘自己的潜能，在为他人和社会服务中实现价值。'
        ],
        sample: {
          question: '【练习册真题】面对身材矮小或学习短板，我们应该怎样学会做更好的自己？（4分）',
          lines: [
            '① 学会欣赏自己，欣赏自己的长处和优势；',
            '② 学会接纳自己，接纳自己的全部（既接纳优点也接纳不完美）；',
            '③ 不断完善自己，善于发挥长处、弥补不足，主动改正缺点；',
            '④ 不断发掘自己的潜能，在奉献社会中成就更好的自己。'
          ],
          trap: '道法简答题铁律：4分至少答 3~4 点，每一点开头必须用 `① ② ③ ④` 标号，首句直接写课本黑体字原话！'
        }
      }
    ]
  },

  '第二单元 成长的时空': {
    unitTag: '鲁教版五四制 · 六上道法第二单元（家庭 · 师生 · 友谊 · 集体）',
    unitGoal: '掌握正确对待老师表扬与批评、交友原则（友直友谅友多闻）及建设美好集体主观题模板。',
    templates: [
      {
        badge: '母题 1 · 师生交往与交友原则',
        title: '怎样正确对待老师的表扬和批评？当朋友犯错要讲“哥们儿义气”吗？',
        lookLike: '题干给出被老师误解批评、或好朋友考试作弊/受欺负叫你去帮忙的情境，让你评析或支招。',
        howToWrite: [
          '第 1 步【对待表扬与批评双句模板】：① **老师的表扬**意味着肯定、鼓励和期待，激励我们更好地学习和发展；② **老师的批评**意味着关心、提醒和劝诫，帮助我们反省自己、改进不足（要把注意力放在老师批评的内容和用意上，理解老师的良苦用心）。',
          '第 2 步【朋友犯错辨析模板】：① 先表态：不能无原则地讲“哥们儿义气”；② 亮原则：**交友需要讲原则**。友谊需要信任和忠诚，但**“讲义气”不等于不加分辨地为朋友做任何事**；③ 做法：当朋友做错事时，要坚持正确立场，积极予以规劝，帮他及时改正。'
        ],
        sample: {
          question: '【练习册真题】小强说：“好朋友就应该讲义气，他跟别人吵架或抄作业，我都应该无条件帮他瞒着。”请你评析小强的观点。（4分）',
          lines: [
            '① 小强的观点是错误的（1分）；',
            '② 交友需要讲原则。友谊需要信任和忠诚，但这并不等于不加分辨地为朋友做任何事（1分）；',
            '③ 当朋友误入歧途或犯错时，如果一味包庇纵容，反而会害了朋友。我们应当坚持正确立场，及时规劝帮助他改正错误，这才是真正的友谊（2分）。'
          ],
          trap: '凡是评析/辨析题，第一步必须先写“观点正确/错误/片面”，漏写表态直接扣 1 分！'
        }
      }
    ]
  }
};

window.ZIBO54_UNIT_TEMPLATE_DB['历史'] = {
  '第一单元 史前时期：原始社会与中华文明的起源': {
    unitTag: '鲁教版五四制 · 六上历史第一单元',
    unitGoal: '掌握北京人特征、河姆渡人（长江干栏式水稻）vs 半坡人（黄河半地穴式粟）对比及考古史料实证模板。',
    templates: [
      {
        badge: '母题 1 · 河姆渡人 vs 半坡人对比',
        title: '比较河姆渡遗址与半坡遗址的流域、房屋样式、农作物及成因',
        lookLike: '题干给出图一（高脚干栏式建筑）和图二（半地穴式圆形房屋），问分别属于哪个原始居民、种什么作物、为什么房屋不同。',
        howToWrite: [
          '第 1 步【认图锁遗址】：高脚分上下两层的是**干栏式建筑 ➔ 河姆渡人（长江流域·浙江余姚）**；一半在地下的是**半地穴式房屋 ➔ 半坡人（黄河流域·陕西西安）**。',
          '第 2 步【对号入座农作物與陶器】：“南稻北粟”——河姆渡种**水稻**（骨耜）、烧黑陶；半坡种**粟**（小米）、烧**彩陶**（人面鱼纹彩陶盆）！',
          '第 3 步【答房屋不同的根本原因】：固定答 `是由不同的自然地理环境和气候条件决定的（南方长江流域温暖湿润多雨，干栏式利于通风防潮；北方黄河流域寒冷干燥多风沙，半地穴式利于防寒保暖）`！'
        ],
        sample: {
          question: '【练习册材料题】观察河姆渡干栏式建筑与半坡半地穴式房屋复原图，回答：(1)他们分别种植什么农作物？(2)房屋结构差异巨大的原因是什么？',
          lines: [
            '① 农作物：河姆渡人种植【水稻】；半坡人种植【粟】（2分）；',
            '② 差异原因：取决于两地不同的【自然地理与气候环境】——长江流域气候潮湿炎热，干栏式建筑有利于通风防潮；黄河流域冬季寒冷干燥，半地穴式房屋有利于防风保暖（2分）。'
          ],
          trap: '历史材料题第一铁律：问“根据材料回答”就去材料里圈原词；问“房屋/农作物不同的原因”必答【自然地理环境不同】！'
        }
      }
    ]
  },

  '第二单元 夏商周时期：奴隶制王朝的更替和向封建社会的过渡': {
    unitTag: '鲁教版五四制 · 六上历史第二单元',
    unitGoal: '掌握西周分封制、商鞅变法内容与历史作用、百家争鸣各学派主张匹配三大必考大题模板。',
    templates: [
      {
        badge: '母题 1 · 商鞅变法措施与作用对应',
        title: '根据材料判断商鞅变法的具体措施及其对应的作用',
        lookLike: '题干给出商鞅变法史料，问：「最能促进农业生产的是哪条？最能加强中央集权的是哪条？变法有什么历史意义？」',
        howToWrite: [
          '第 1 步【按问法精准匹配单条措施】：① 承认土地私有、触犯旧贵族根本利益 ➔ **废除井田制**；② 促进农业经济发展（国富）➔ **鼓励耕织，生产粮食布帛多的人可免除徭役**；③ 提高军队战斗力、打击旧贵族特权（兵强）➔ **奖励军功**；④ 加强中央集权、影响最深远的地方制度 ➔ **确立县制，由国君直接派官吏治理**！',
          '第 2 步【默写商鞅变法历史意义黄金句】：`使秦国的国力大为增强，提高了军队的战斗力，一跃成为最强盛的诸侯国，为以后秦国统一全国奠定了基础`！'
        ],
        sample: {
          question: '【练习册材料题】商鞅变法中，对后世地方行政制度影响最深远的是哪一措施？变法取得了怎样的成效？',
          lines: [
            '① 影响地方行政制度最深远的措施：【确立县制，由国君直接派官吏治理】（1分）；',
            '② 历史成效：使秦国的国力大为增强，提高了军队的战斗力，一跃成为最强盛的诸侯国，为以后秦统一全国奠定了基础（3分）。'
          ],
          trap: '区分清楚：西周实行的是【分封制】，商鞅变法实行的是【县制】，秦始皇推广全国的是【郡县制】！'
        }
      }
    ]
  },

  '第三单元 秦汉时期：统一多民族封建国家的建立和巩固': {
    unitTag: '鲁教版五四制 · 六上历史第三单元',
    unitGoal: '掌握秦始皇 vs 汉武帝巩固大一统（政治/思想/经济/军事）四维对比表与丝绸之路模板。',
    templates: [
      {
        badge: '母题 1 · 秦始皇 vs 汉武帝大一统对比',
        title: '从政治、思想、经济、军事四个维度对比秦始皇与汉武帝巩固统一的措施',
        lookLike: '题干把秦始皇和汉武帝放在一起，问他们在地方管理、思想控制、货币经济上分别采取了什么措施。',
        howToWrite: [
          '第 1 步【政治上（中央集权）】：秦始皇 = 创立大一统中央集权制度，在地方废分封、推行**郡县制**；汉武帝 = 采纳主父偃建议颁布**“推恩令”**削弱诸侯王势力，并建立**刺史制度**。',
          '第 2 步【思想文化上】：秦始皇 = 统一文字（**小篆**），“焚书坑儒”；汉武帝 = 采纳董仲舒建议**“罢黜百家，尊崇儒术”**，在长安兴办太学（从此儒家学说成为封建正统思想）。',
          '第 3 步【经济与军事上】：秦始皇 = 统一货币（**圆形方孔半两钱**）和度量衡，派蒙恬北击匈奴修筑长城；汉武帝 = 把铸币权收归中央统一铸造**五铢钱**，实行**盐铁官营、专卖**，派**卫青、霍去病**北击匈奴（漠北战役）！'
        ],
        sample: {
          question: '【练习册综合大题】为加强思想控制和解决地方王国问题，汉武帝分别采纳了谁的建议？采取了什么措施？',
          lines: [
            '① 思想上：采纳【董仲舒】的建议，实行【尊崇儒术（罢黜百家，尊崇儒术）】，把儒家学说立为正统思想（2分）；',
            '② 政治上：采纳【主父偃】的建议，颁布【“推恩令”】，巧妙削弱了诸侯王封地和势力，大大加强了中央对地方的控制（2分）。'
          ],
          trap: '千万别张冠李戴：秦始皇统一货币是【圆形方孔半两钱】，汉武帝统一铸造的是【五铢钱】！'
        }
      }
    ]
  },

  '第四单元 三国两晋南北朝时期：政权分立与民族交融': {
    unitTag: '鲁教版五四制 · 六上历史第四单元',
    unitGoal: '掌握江南地区开发的原因与北魏孝文帝汉化改革措施及意义模板。',
    templates: [
      {
        badge: '母题 1 · 江南地区开发原因与孝文帝改革',
        title: '分析东晋南朝江南地区得到开发的原因，以及北魏孝文帝改革的措施与意义',
        lookLike: '题干给出《宋书》“江南之为国盛矣”或孝文帝迁都洛阳、穿汉服史料，问江南开发原因或改革作用。',
        howToWrite: [
          '第 1 步【江南开发三大原因（必背）】：① **最主要原因**：北方人大量南迁，给江南输送了大量的劳动力，也带来了中原先进的生产工具和生产技术；② **社会条件**：江南地区社会比较安定（战乱少）；③ **自然条件**：江南地区自然条件优越（雨量充沛，土地肥沃）。',
          '第 2 步【孝文帝改革措施】：494年**迁都洛阳** + 四大汉化措施（**说汉语、穿汉服、改汉姓、通汉婚**）。',
          '第 3 步【孝文帝改革历史意义】：`促进了民族交融，也增强了北魏的实力`！'
        ],
        sample: {
          question: '【练习册真题】东晋南朝时期江南地区得以迅速开发的最主要原因是什么？北魏孝文帝改革有何历史作用？',
          lines: [
            '① 江南开发最主要原因：【北方人口大量南迁，带来了充足的劳动力和先进的生产工具、生产技术】（2分）；',
            '② 孝文帝改革作用：【促进了北方地区的民族大交融，也增强了北魏的实力】（2分）。'
          ],
          trap: '本单元时代特征核心词只有八个字：【政权分立与民族交融】，答改革意义必写“促进了民族交融”！'
        }
      }
    ]
  }
};

// =========================================================================
// 🎨 统一三步解题模板渲染引擎：长什么样 ➔ 怎么下笔 (1-2-3步) ➔ 标准书写样板
// =========================================================================

function stripLockTagText(str) {
  return String(str || '')
    .replace(/【?🔒待精校[^】]*】?/g, '')
    .replace(/🔒待精校/g, '')
    .trim();
}

function buildDynamicUnitTemplatesFromKps(curSubjName, curSem, chapName, kps) {
  if (Array.isArray(chapName) && !kps) {
    kps = chapName;
    chapName = curSem;
    curSem = (kps[0] && kps[0].semester) || '初一上';
  }
  const safeKps = Array.isArray(kps) ? kps : [];
  const cards = safeKps.map((kp, idx) => {
    const title = stripLockTagText(kp.corePoint || kp.title || `第 ${idx + 1} 课核心母题`);
    const qMainClean = stripLockTagText(cleanTextForDisplay(kp.questionMain, 110));
    const lookLike = qMainClean
      ? `当同步练习出现类似：「${qMainClean}」或考查【${title}】核心概念与变式时。`
      : `当题干考查【${title}】的定义辨析、标准计算或材料应用时。`;

    let howToWrite = [];
    if (kp.sections && kp.sections.refSkills) {
      howToWrite = kp.sections.refSkills
        .split('\n')
        .map(l => stripLockTagText(cleanTextForDisplay(l, 140)))
        .filter(l => l.length > 6)
        .slice(0, 3);
    }
    if (howToWrite.length < 2) {
      const m = stripLockTagText(cleanTextForDisplay(kp.mnemonic, 120)) || '先圈题干限定词，调取本课核心法则';
      const u = stripLockTagText(cleanTextForDisplay(kp.understanding, 140)) || '按教材标准步骤逐行推导，严禁跳步';
      const w = stripLockTagText(cleanTextForDisplay(kp.habitWarning || kp.errorReason, 130)) || '代入结果逆向检验符号与单位';
      howToWrite = [
        `第 1 步【认题眼调口诀】：${m}`,
        `第 2 步【按固定逻辑落笔】：${u}`,
        `第 3 步【防坑复核检验】：${w}`
      ];
    }

    const q0 = (kp.quizItems && kp.quizItems[0]) ? kp.quizItems[0] : null;
    const sampleQ = stripLockTagText(cleanTextForDisplay(kp.questionMain, 180)) || (q0 ? (q0.prompt || q0.q) : `【同步练习母题】围绕「${title}」的标准应用题`);
    const sampleA = stripLockTagText(cleanTextForDisplay(kp.answerText, 240)) || (q0 && typeof formatQuizItemSampleAnswer === 'function' ? formatQuizItemSampleAnswer(q0) : '按上方 1-2-3 步标准格式分步作答。');
    const sampleLines = sampleA.split(/[；;\n]+/).map(s => s.trim()).filter(Boolean).slice(0, 4);

    return {
      kpId: kp.id,
      badge: `本单元母题 ${idx + 1}`,
      title,
      lookLike,
      howToWrite,
      sample: {
        question: sampleQ,
        lines: sampleLines.length > 0 ? sampleLines : [sampleA],
        trap: stripLockTagText(cleanTextForDisplay(kp.habitWarning || kp.errorReason || kp.mnemonic, 150)) || '严格按步骤分行书写，切忌跳步漏项。'
      }
    };
  });

  return {
    unitTag: `淄博五四制 · ${curSubjName}（${curSem || '同步'}） · ${chapName}`,
    unitGoal: `紧扣 ${curSem || ''}《${chapName}》共 ${safeKps.length} 课核心考点，按「长什么样 ➔ 怎么下笔 ➔ 标准书写样板」三步规范作答。`,
    templates: cards
  };
}

function getZibo54UnitTemplateData(curSubjName, semOrChap, chapOrKps, maybeKps) {
  let curSem = '初一上';
  let chapName = semOrChap;
  let kps = chapOrKps;
  if (Array.isArray(maybeKps) || typeof chapOrKps === 'string') {
    curSem = semOrChap || '初一上';
    chapName = chapOrKps || '';
    kps = Array.isArray(maybeKps) ? maybeKps : [];
  } else if (Array.isArray(kps) && kps[0] && kps[0].semester) {
    curSem = kps[0].semester;
  }
  if (curSem === '初一上') {
    const subjMap = window.ZIBO54_UNIT_TEMPLATE_DB[curSubjName] || {};
    if (subjMap[chapName]) {
      return subjMap[chapName];
    }
    // 模糊匹配章节名（仅限初一上）
    const normTarget = String(chapName || '').replace(/\s+/g, '');
    for (const key of Object.keys(subjMap)) {
      if (key.replace(/\s+/g, '') === normTarget || normTarget.includes(key.replace(/\s+/g, '')) || key.replace(/\s+/g, '').includes(normTarget)) {
        return subjMap[key];
      }
    }
  }
  return buildDynamicUnitTemplatesFromKps(curSubjName, curSem, chapName, kps || []);
}
window.getZibo54UnitTemplateData = getZibo54UnitTemplateData;

// 覆盖渲染单元解题模板总表（支持单单元深入视图 & 全册单元切换视图）
window.renderUnitArchetypeMatrixHtml = function renderUnitArchetypeMatrixHtml(curSubjName, curSem, chaptersInput, lockSingleChapter) {
  const chapters = normalizeChaptersMap(chaptersInput);
  const chapNames = lockSingleChapter
    ? [lockSingleChapter]
    : Object.keys(chapters);

  const selectedUnit = lockSingleChapter || window.ARCHETYPE_STATE.filterUnit || 'ALL';
  const visibleChapNames = (selectedUnit === 'ALL' || !chapters[selectedUnit])
    ? chapNames
    : [selectedUnit];

  const docTitle = `鲁教版五四制 · ${curSubjName}（${curSem}${lockSingleChapter ? ' · ' + lockSingleChapter : ''}）单元固定解题模板手册`;
  const docSub = `统一三步法：👀 长什么样（认题眼） ➔ ✍️ 怎么下笔（固定1-2-3步） ➔ 📋 标准书写样板（照猫画虎）`;

  let html = `
    <div id="archetype-matrix-export-root" class="archetype-matrix-wrap">
      <!-- 顶部解题模板领航横幅 -->
      <div class="archetype-hero-banner" style="background:linear-gradient(135deg,#1e1b4b 0%,#312e81 55%,#4c1d95 100%);color:#fff;border-radius:20px;padding:18px 22px;margin-bottom:18px;box-shadow:0 10px 24px rgba(49,46,129,0.18);">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:14px;">
          <div style="flex:1;min-width:280px;">
            <div style="display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,0.15);padding:4px 12px;border-radius:999px;font-size:12.5px;font-weight:800;margin-bottom:8px;">
              <span>🦊 淄博五四制教材同步 · 写作业案头通关说明书</span>
            </div>
            <h2 style="font-size:21px;font-weight:900;margin:0 0 6px 0;color:#fff;">
              ${curSubjName}（${curSem}${lockSingleChapter ? ' · ' + lockSingleChapter : ''}）· 本单元固定解题步骤与答题模板
            </h2>
            <p style="font-size:13.5px;color:#e0e7ff;margin:0;line-height:1.6;">
              写《同步练习册》遇到卡壳题时，先在下方核对 <strong>👀 长什么样（认准题眼暗号）</strong>，再照着 <strong>✍️ 怎么下笔（第1步➔第2步➔第3步）</strong> 和 <strong>📋 标准书写样板</strong> 往作业本上写，彻底告别看着空白横线发呆！
            </p>
          </div>
          <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="duo-btn primary" style="padding:8px 14px;font-size:13px;" onclick="printElementContent('archetype-matrix-export-root', '${docTitle.replace(/'/g, "\\'")}', '${docSub.replace(/'/g, "\\'")}')">
              🖨️ <span>A4打印本单元模板放桌边</span>
            </button>
            <button class="zen-btn-sm" style="background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.3);" onclick="exportElementWord('archetype-matrix-export-root', '${docTitle.replace(/'/g, "\\'")}', '${docSub.replace(/'/g, "\\'")}')">
              📄 导出 DOCX
            </button>
          </div>
        </div>

        ${!lockSingleChapter ? `
        <div class="ahb-unit-filter no-print" style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,0.18);display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:13px;font-weight:800;color:#c7d2fe;">📂 选择正在写作业的单元：</span>
          <button class="ahb-unit-chip ${selectedUnit === 'ALL' ? 'active' : ''}" onclick="window.ARCHETYPE_STATE.filterUnit='ALL'; renderMacroView();">全部单元 (${chapNames.length})</button>
          ${chapNames.map((cn, idx) => `
            <button class="ahb-unit-chip ${selectedUnit === cn ? 'active' : ''}" onclick="window.ARCHETYPE_STATE.filterUnit='${cn.replace(/'/g, "\\'")}'; renderMacroView();">第${idx + 1}单元 · ${cn}</button>
          `).join('')}
        </div>
        ` : ''}
      </div>
  `;

  visibleChapNames.forEach((chapName, cIdx) => {
    const kps = chapters[chapName] || [];
    const unitData = getZibo54UnitTemplateData(curSubjName, curSem, chapName, kps);
    const unitBoxId = `zibo54-unit-tpl-box-${cIdx}`;
    const safeChap = chapName.replace(/'/g, "\\'");
    const unitDocTitle = `${curSubjName}（${curSem} · ${chapName}）固定解题步骤与标准书写样板`;

    // 英语单元专属：抄写&听写核心词「音节切块一键点读表」
    let phonicsStripHtml = '';
    if (curSubjName === '英语' && Array.isArray(unitData.phonicsWords) && unitData.phonicsWords.length > 0) {
      phonicsStripHtml = `
        <div style="background:linear-gradient(135deg,#fdf2f8 0%,#eef2ff 100%);border:2px solid #f9a8d4;border-radius:16px;padding:14px 16px;margin-bottom:16px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
            <div>
              <span class="badge" style="background:#db2777;color:#fff;font-weight:900;">🧱 本单元抄写 & 听写核心词「音节切块表」</span>
              <span style="font-size:13px;color:#831843;font-weight:800;margin-left:6px;">
                写抄写作业铁律：前 3 遍点喇叭边读音节块边抄，第 4 遍遮住自己默写！
              </span>
            </div>
            <button class="zen-btn-sm no-print" style="border-color:#ec4899;color:#be185d;font-weight:800;" onclick="if(typeof setPhonicsSubTab==='function'){switchTab('phonics');setPhonicsSubTab('homework');}">
              🎙️ 打开自然拼读拆词器 ➔
            </button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px;">
            ${unitData.phonicsWords.map(pw => {
              const safeW = pw.word.replace(/'/g, "\\'");
              const chunkBadges = pw.chunks.map((ch, i) => `
                <span style="display:inline-block;padding:2px 7px;border-radius:6px;font-family:monospace;font-size:14px;font-weight:900;background:${i % 2 === 0 ? '#fce7f3' : '#e0e7ff'};color:${i % 2 === 0 ? '#9d174d' : '#3730a3'};border:1px solid ${i % 2 === 0 ? '#f9a8d4' : '#a5b4fc'};">${ch}</span>
              `).join('<span style="color:#94a3b8;font-weight:900;margin:0 2px;">·</span>');
              return `
                <div
                  style="background:#fff;border:1.5px solid #fbcfe8;border-radius:12px;padding:9px 11px;cursor:pointer;display:flex;flex-direction:column;gap:5px;box-shadow:0 2px 6px rgba(0,0,0,0.03);"
                  onclick="if(typeof speakPhonicsEnglish==='function'){speakPhonicsEnglish('${safeW}', '单元核心词拼读');}else if(typeof speakText==='function'){speakText('${safeW}', '单词发音');}"
                  title="点击听外教标准发音"
                >
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong style="font-size:15.5px;color:#0f172a;font-family:monospace;">🔊 ${pw.word}</strong>
                    <span style="font-size:12px;color:#db2777;font-family:monospace;font-weight:700;">${pw.ipa}</span>
                  </div>
                  <div style="display:flex;align-items:center;flex-wrap:wrap;gap:2px;">
                    ${chunkBadges}
                  </div>
                  <div style="font-size:12px;color:#475569;font-weight:700;">${pw.cn}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    // 渲染每张母题模板卡片（严格遵循：👀长什么样 ➔ ✍️怎么下笔 ➔ 📋标准书写样板）
    const templateCardsHtml = (unitData.templates || []).map((tplItem, tIdx) => {
      const speakSummaryAttr = typeof safeSpeakAttr === 'function'
        ? safeSpeakAttr(`${tplItem.title}。长什么样：${tplItem.lookLike}。怎么下笔：${tplItem.howToWrite.join('；')}`)
        : '';

      return `
        <div class="archetype-kp-card" style="border:2px solid #cbd5e1;border-radius:18px;padding:18px;margin-bottom:16px;background:#ffffff;box-shadow:0 6px 16px rgba(15,23,42,0.04);">
          <!-- 卡片头部：母题编号 + 标题 + 语音朗读/专练按钮 -->
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;padding-bottom:12px;border-bottom:2px dashed #e2e8f0;margin-bottom:14px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span style="background:linear-gradient(135deg,#4f46e5,#7c3aed);color:#fff;font-size:13px;font-weight:900;padding:5px 12px;border-radius:999px;">
                ${tplItem.badge || ('母题 ' + (tIdx + 1))}
              </span>
              <h4 style="font-size:18px;font-weight:900;color:#0f172a;margin:0;">
                ${tplItem.title}
              </h4>
            </div>
            <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
              ${speakSummaryAttr ? `
                <button class="zen-btn-sm" onclick="speakText('${speakSummaryAttr}', '解题模板语音导读')">
                  🔊 听步骤导读
                </button>
              ` : ''}
              ${tplItem.kpId ? `
                <button class="zen-btn-sm primary" onclick="openSingleKpQuizModal('${tplItem.kpId}', 'quest')">
                  ⚡ 练此母题
                </button>
              ` : `
                <button class="zen-btn-sm primary" onclick="launchUnitArchetypeDrill('${safeChap}')">
                  ⚡ 练本单元真题
                </button>
              `}
            </div>
          </div>

          <!-- 三步主体网格：1.长什么样 ➔ 2.怎么下笔 ➔ 3.标准书写样板 -->
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:14px;align-items:stretch;">
            <!-- 第 1 栏：👀 长什么样（认题眼） -->
            <div style="background:#fffbeb;border:2px solid #fde68a;border-radius:14px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;font-size:14.5px;font-weight:900;color:#b45309;margin-bottom:8px;">
                  <span style="font-size:18px;">👀</span>
                  <span>1. 长什么样（认准题眼暗号）</span>
                </div>
                <div style="font-size:14px;color:#78350f;line-height:1.65;font-weight:700;">
                  ${tplItem.lookLike}
                </div>
              </div>
              <div style="margin-top:10px;padding-top:8px;border-top:1px dashed #fcd34d;font-size:12px;color:#92400e;font-weight:800;">
                💡 动笔前先拿红笔在题干里圈出上面的暗号词！
              </div>
            </div>

            <!-- 第 2 栏：✍️ 怎么下笔（固定 1-2-3 步） -->
            <div style="background:#eef2ff;border:2px solid #c7d2fe;border-radius:14px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;font-size:14.5px;font-weight:900;color:#3730a3;margin-bottom:8px;">
                  <span style="font-size:18px;">✍️</span>
                  <span>2. 怎么下笔（固定 1-2-3 步）</span>
                </div>
                <div style="display:flex;flex-direction:column;gap:7px;">
                  ${(tplItem.howToWrite || []).map(stepStr => `
                    <div class="sop-step-box" style="background:#ffffff;border-left:4px solid #4f46e5;padding:8px 10px;border-radius:8px;font-size:13.5px;color:#1e293b;line-height:1.55;font-weight:700;box-shadow:0 1px 3px rgba(0,0,0,0.03);">
                      ${stepStr}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <!-- 第 3 栏：📋 标准书写样板（照猫画虎） -->
            <div style="background:#ecfdf5;border:2px solid #a7f3d0;border-radius:14px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;">
              <div>
                <div style="display:flex;align-items:center;gap:6px;font-size:14.5px;font-weight:900;color:#065f46;margin-bottom:8px;">
                  <span style="font-size:18px;">📋</span>
                  <span>3. 标准书写样板（照猫画虎）</span>
                </div>
                <div style="background:#ffffff;border:1.5px solid #6ee7b7;border-radius:10px;padding:9px 11px;margin-bottom:8px;font-size:13px;color:#0f172a;line-height:1.55;">
                  <strong style="color:#047857;">${tplItem.sample ? tplItem.sample.question : ''}</strong>
                </div>
                <div style="display:flex;flex-direction:column;gap:5px;">
                  ${(tplItem.sample && Array.isArray(tplItem.sample.lines) ? tplItem.sample.lines : []).map(lineStr => `
                    <div style="font-size:13px;color:#064e3b;background:rgba(255,255,255,0.75);padding:6px 9px;border-radius:7px;border:1px dashed #6ee7b7;line-height:1.55;font-weight:700;">
                      ${lineStr}
                    </div>
                  `).join('')}
                </div>
              </div>
              ${tplItem.sample && tplItem.sample.trap ? `
                <div style="margin-top:9px;background:#fff1f2;border:1.5px solid #fecdd3;border-radius:8px;padding:7px 10px;font-size:12.5px;color:#9f1239;font-weight:800;line-height:1.5;">
                  🛡️ <strong>防坑红线：</strong>${tplItem.sample.trap}
                </div>
              ` : ''}
            </div>
          </div>
        </div>
      `;
    }).join('');

    // 底部：本单元配套同步课次快捷闯关栏（方便看完模板直接练课内题）
    const kpsQuickRowsHtml = kps.length > 0 ? `
      <div class="no-print" style="margin-top:16px;background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:16px;padding:14px 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <strong style="font-size:15px;color:#1e293b;">🎯 看完上方本单元解题模板后，点击下方对应课次即可开始「一道一弹」实战检验：</strong>
          ${lockSingleChapter ? `
            <button class="zen-btn-sm" onclick="setChapterSubMode('LIST')">📋 切换为传统课次列表视图</button>
          ` : ''}
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:10px;">
          ${kps.map((k, kIdx) => {
            const qCount = typeof countKpQuestions === 'function' ? countKpQuestions(k) : (k.quizItems ? k.quizItems.length : 6);
            return `
              <div style="background:#fff;border:1.5px solid #cbd5e1;border-radius:12px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div style="min-width:0;flex:1;">
                  <div style="font-size:13.5px;font-weight:800;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;" title="${k.corePoint}">
                    #${kIdx + 1} ${k.corePoint}
                  </div>
                  <div style="font-size:11.5px;color:#64748b;margin-top:2px;">题池 ${qCount} 题 · ${k.status || '待考察'}</div>
                </div>
                <div style="display:flex;gap:5px;flex-shrink:0;">
                  <button class="zen-btn-sm" onclick="openMicroDrawer('${k.id}')">讲义</button>
                  <button class="zen-btn-sm primary" onclick="openSingleKpQuizModal('${k.id}', 'quest')">⚡练题</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    ` : '';

    html += `
      <div id="${unitBoxId}" class="archetype-unit-block" style="background:#f8fafc;border:2px solid #cbd5e1;border-radius:22px;padding:20px;margin-bottom:22px;">
        <div class="aub-header" style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:12px;margin-bottom:16px;padding-bottom:14px;border-bottom:2px solid #e2e8f0;">
          <div>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="badge" style="background:#4f46e5;color:#fff;font-size:13px;font-weight:900;padding:5px 12px;">
                ${unitData.unitTag || ('第 ' + (cIdx + 1) + ' 单元')}
              </span>
              <h3 style="font-size:21px;font-weight:900;color:#0f172a;margin:0;">${chapName} · 固定解题模板</h3>
            </div>
            <div style="font-size:13.5px;color:#475569;margin-top:6px;font-weight:700;">
              🎯 <strong>本单元通关目标：</strong>${unitData.unitGoal || '掌握本单元核心母题的固定解题步骤与标准书写格式。'}
            </div>
          </div>
          <div class="aub-unit-btns no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="duo-btn primary" style="padding:8px 14px;font-size:13px;" onclick="openChapterQuizModal('${curSubjName}', '${curSem}', '${safeChap}', 'quest')">
              ⚡ <span>测本单元 (${kps.length}课综合)</span>
            </button>
            <button class="zen-btn-sm" onclick="printElementContent('${unitBoxId}', '${unitDocTitle.replace(/'/g, "\\'")}', '👀长什么样 ➔ ✍️怎么下笔(1-2-3步) ➔ 📋标准书写样板')">
              🖨️ 单独打印本单元模板
            </button>
            <button class="zen-btn-sm" onclick="openUnitPaperGenerator('${curSubjName}', '${curSem}', '${safeChap}')">
              📄 本单元出卷
            </button>
            <button class="zen-btn-sm" style="background:#eef2ff;color:#4338ca;border-color:#c7d2fe;font-weight:800;" onclick="window.LaminatedCardStudio && window.LaminatedCardStudio.openForUnit('${curSubjName}', '${curSem}', '${safeChap}')">
              🃏 本单元塑封卡
            </button>
          </div>
        </div>

        ${phonicsStripHtml}
        ${templateCardsHtml}
        ${kpsQuickRowsHtml}
      </div>
    `;
  });

  html += `</div>`;
  return html;
};
