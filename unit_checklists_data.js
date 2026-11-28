// ============================================================================
// 按单元 · 老师同款重点句 & 核心词过关抽查库 (Built-in Unit Checklists)
// 支持全学科 × 全学期扩展，默认内置初一上英语核心单元（含老师给的 Unit 2 重点 10 句）
// ============================================================================

window.UNIT_CHECKLISTS_BUILTIN = [
  {
    id: 'ENG_Y1A_U2',
    subject: '英语',
    semester: '初一上',
    unit: 'Unit 2 We\'re Family!',
    title: 'Unit 2 老师重点 10 句 + 核心必背词过关单',
    badge: '🔥 老师亲授重点',
    sourceNote: '融合老师下发的 Unit 2 重点 10 句（Section A 2a / Grammar Focus / Section B 1b）与单元高频必背词',
    sentences: [
      {
        id: 'u2_s1',
        cn: '这对球拍真好。',
        en: 'These ping-pong bats are nice.',
        acceptAlt: [
          'These bats are nice.',
          'These ping-pong bats are really nice.',
          'These bats are really nice.',
          'This pair of bats is nice.',
          'This pair of ping-pong bats is nice.',
          'This pair of bats is really nice.'
        ],
        tip: '课文 2a 原句为 These ping-pong bats are nice. 注意 these 后接复数 bats 和 are；若用 This pair of bats，谓语动词必须用单数 is！',
        tags: ['指示代词复数', '课文2a原句']
      },
      {
        id: 'u2_s2',
        cn: '你们经常一起打乒乓球吗？(并做肯定回答)',
        en: 'Do you often play ping-pong together? Yes, we do.',
        acceptAlt: [
          'Do you often play ping-pong together? — Yes, we do.',
          '- Do you often play ping-pong together? - Yes, we do.',
          'Do you often play ping-pong together? Yes,we do.'
        ],
        tip: '① 球类运动前零冠词（play ping-pong 不加 the）；② 问“你们(you)”，肯定回答必须换成 we（Yes, we do.）；③ together 拼写要拆音节 to-ge-ther。',
        tags: ['一般疑问句', '频度副词']
      },
      {
        id: 'u2_s3',
        cn: '我祖父喜欢运动。',
        en: 'My grandpa loves sport.',
        acceptAlt: [
          'My grandpa loves sports.',
          'My grandfather loves sport.',
          'My grandfather loves sports.',
          'My grandpa likes sport.',
          'My grandpa likes sports.',
          'My grandfather likes sport.',
          'My grandfather likes sports.'
        ],
        tip: '主语 My grandpa / My grandfather 是第三人称单数，谓语动词 loves / likes 必须加 -s！课文 2a 原句是 My grandpa loves sport.',
        tags: ['动词三单', '课文2a原句']
      },
      {
        id: 'u2_s4',
        cn: '这些是你的书吗？(并做否定回答)',
        en: 'Are these your books? No, they aren\'t.',
        acceptAlt: [
          'Are these your books? No, they are not.',
          'Are these your books? — No, they aren\'t.',
          '- Are these your books? - No, they aren\'t.'
        ],
        tip: '高频大坑！Are these / those ...? 回答时必须用人称代词 they 代替 these / those，绝不能写成 No, these aren\'t.！',
        tags: ['指示代词回答', '高频易错']
      },
      {
        id: 'u2_s5',
        cn: '他花很多时间读书。',
        en: 'He spends a lot of time reading.',
        acceptAlt: [
          'He spends a lot of time reading books.',
          'He spends lots of time reading.',
          'He spends lots of time reading books.',
          'He spends much time reading.',
          'He spends much time reading books.'
        ],
        tip: '双必考点：① 主语 He 是三单，spends 必加 -s；② 固定搭配 spend time (in) doing sth.，动词必须用 reading（不能写 read 或 to read）！',
        tags: ['动词三单', 'spend doing']
      },
      {
        id: 'u2_s6',
        cn: '这里是我们的一张照片。',
        en: 'Here\'s a photo of us.',
        acceptAlt: [
          'Here is a photo of us.',
          'Here\'s a picture of us.',
          'Here is a picture of us.'
        ],
        tip: '① a photo 是单数，用 Here\'s / Here is；② 介词 of 后面接人称代词宾格 us（绝不能写主格 we）！',
        tags: ['Here is句型', '代词宾格']
      },
      {
        id: 'u2_s7',
        cn: '我是带粉色帽子的那个。',
        en: 'I\'m the one with the pink hat.',
        acceptAlt: [
          'I am the one with the pink hat.',
          'I\'m the one with a pink hat.',
          'I am the one with a pink hat.',
          'I\'m the one in the pink hat.',
          'I am the one in the pink hat.'
        ],
        tip: '课文 1b 原句：I\'m the one with the pink hat. 表示“戴着/穿着……”作后置定语用介词 with，特指照片里的那个人用 the one。',
        tags: ['介词with', '课文1b原句']
      },
      {
        id: 'u2_s8',
        cn: '我的弟弟Sam坐在他的膝上。',
        en: 'My little brother, Sam, is on his knee.',
        acceptAlt: [
          'My little brother Sam is on his knee.',
          'My brother Sam is on his knee.',
          'My little brother, Sam, sits on his knee.',
          'My little brother Sam sits on his knee.',
          'My brother, Sam, sits on his knee.',
          'My brother Sam sits on his knee.'
        ],
        tip: '课文 1b 原句用 is on his knee 表示状态（也可写 sits on his knee，注意三单加 -s）；特别注意 knee 首字母 k 不发音，默写极易漏写 k！',
        tags: ['不发音字母k', '课文1b原句']
      },
      {
        id: 'u2_s9',
        cn: '她总是在夜晚和我一起读书。',
        en: 'She always reads with me at night.',
        acceptAlt: [
          'She always reads books with me at night.',
          'She always reads me a story at night.'
        ],
        tip: '① 三单 She 配 reads（别漏 -s）；② 频度副词 always 放实义动词 reads 前；③ with 后用宾格 me；④ “在夜晚”固定用 at night（绝不写 in night）。',
        tags: ['动词三单', 'at night']
      },
      {
        id: 'u2_s10',
        cn: '我觉得他们对我们所有人都说一样的话。',
        en: 'I think they say the same thing to all of us.',
        acceptAlt: [
          'I think they say the same things to all of us.',
          'I think that they say the same thing to all of us.'
        ],
        tip: '① same 前必须加定冠词 the（the same thing）；② “对某人说某事”用 say sth. to sb.；③ all of us（of 后接宾格 us）。',
        tags: ['the same', 'say to sb']
      }
    ],
    words: [
      { id: 'u2_w1', cn: 'adv. 在一起；共同', en: 'together', phonetic: '/təˈɡeðə(r)/', tip: '拆分记忆：to + get + her = 大家在一起！' },
      { id: 'u2_w2', cn: 'v. 花（时间、钱等）', en: 'spend', phonetic: '/spend/', tip: '牢记搭档：spend time (in) doing sth.' },
      { id: 'u2_w3', cn: 'n. 膝；膝盖', en: 'knee', phonetic: '/niː/', tip: '⚠️ 易错警报：首字母 k 不发音！k + nee = knee！' },
      { id: 'u2_w4', cn: 'n. 球棒；球拍', en: 'bat', phonetic: '/bæt/', tip: 'ping-pong bat 乒乓球拍，复数 bats。' },
      { id: 'u2_w5', cn: 'n. 活动', en: 'activity', phonetic: '/ækˈtɪvəti/', tip: '复数变 y 为 i 加 es：activities。' },
      { id: 'u2_w6', cn: 'n. 国际象棋', en: 'chess', phonetic: '/tʃes/', tip: '下中国象棋：play Chinese chess（棋类前不加 the）。' },
      { id: 'u2_w7', cn: 'adj. 好笑的；奇怪的', en: 'funny', phonetic: '/ˈfʌni/', tip: 'fun（乐趣）双写 n 加 y = funny（滑稽好笑的）。' },
      { id: 'u2_w8', cn: 'v. 笑；发笑 n. 笑声', en: 'laugh', phonetic: '/lɑːf/', tip: 'gh 发 /f/！常考 make sb. laugh（逗笑某人）。' },
      { id: 'u2_w9', cn: 'adj. 不同的', en: 'different', phonetic: '/ˈdɪfrənt/', tip: 'dif-fer-ent，反义词是 the same。' },
      { id: 'u2_w10', cn: 'n. 小提琴', en: 'violin', phonetic: '/ˌvaɪəˈlɪn/', tip: '拉小提琴必加 the：play the violin！' },
      { id: 'u2_w11', cn: 'adj. 英俊的', en: 'handsome', phonetic: '/ˈhænsəm/', tip: 'hand（手）+ some（一些）= handsome（其中 d 不发音）。' },
      { id: 'u2_w12', cn: 'n. 孙子；孙女（复数）', en: 'grandchildren', phonetic: '/ˈɡræntʃɪldrən/', tip: 'grandchild 的不规则复数，绝不是 grandchilds！' },
      { id: 'u2_w13', cn: 'n. 丈夫', en: 'husband', phonetic: '/ˈhʌzbənd/', tip: 'hus-band，对应词 wife（妻子）。' },
      { id: 'u2_w14', cn: 'v. 意思是；打算', en: 'mean', phonetic: '/miːn/', tip: 'What does family mean to you? 家庭对你意味着什么？' },
      { id: 'u2_w15', cn: '短语：大量；许多', en: 'a lot of', phonetic: 'phrase', acceptAlt: ['lots of'], tip: '既可修饰可数名词复数，也可修饰不可数名词（如 a lot of time）。' },
      { id: 'u2_w16', cn: '短语：在夜晚', en: 'at night', phonetic: 'phrase', tip: '固定介词 at，绝不写 in night！' },
      { id: 'u2_w17', cn: '短语：中间；中部', en: 'in the middle', phonetic: 'phrase', tip: '对比：on the left（在左边）、on the right（在右边）。' },
      { id: 'u2_w18', cn: '短语：紧邻；在……近旁', en: 'next to', phonetic: 'phrase', tip: 'The woman next to him is my mother.' },
      { id: 'u2_w19', cn: '短语：玩得高兴', en: 'have fun', phonetic: 'phrase', tip: '相当于 have a good time；fun 是不可数名词不加 a。' },
      { id: 'u2_w20', cn: '短语：钓竿', en: 'fishing rod', phonetic: 'phrase', tip: '复数 fishing rods，Whose fishing rods are those?' }
    ]
  },
  {
    id: 'ENG_Y1A_U1',
    subject: '英语',
    semester: '初一上',
    unit: 'Unit 1 You and Me',
    title: 'Unit 1 核心重点 8 句 + 必背易错词过关单',
    badge: '📌 单元核心',
    sourceNote: '紧扣初一上 Unit 1 交际介绍与 10.21 听写实测易错词（grade/favorite/country/mistake/hobby/each other）',
    sentences: [
      {
        id: 'u1_s1',
        cn: '请问你叫什么名字？',
        en: 'May I have your name?',
        acceptAlt: ['What is your name?', 'What\'s your name?', 'May I have your name, please?'],
        tip: '礼貌询问姓名句型：May I have your name?',
        tags: ['交际句型']
      },
      {
        id: 'u1_s2',
        cn: '你来自哪里？我来自英国伦敦。',
        en: 'Where are you from? I\'m from London, in the UK.',
        acceptAlt: ['Where are you from? I am from London, in the UK.', 'Where are you from? I\'m from London, UK.'],
        tip: 'be from = come from；注意 London 首字母大写，UK 前加 the。',
        tags: ['特殊疑问句']
      },
      {
        id: 'u1_s3',
        cn: '你在哪个班？我在七年级一班。',
        en: 'What class are you in? I\'m in Class 1, Grade 7.',
        acceptAlt: ['Which class are you in? I\'m in Class 1, Grade 7.', 'What class are you in? I am in Class 1, Grade 7.'],
        tip: '班级在前、年级在后，且 Class 和 Grade 首字母都要大写！',
        tags: ['班级年级表达']
      },
      {
        id: 'u1_s4',
        cn: '我的姓是高，名是慧。',
        en: 'My last name is Gao, and my first name is Hui.',
        acceptAlt: ['My family name is Gao, and my first name is Hui.', 'My last name is Gao and my first name is Hui.'],
        tip: '姓 = last name / family name；名 = first name / given name。',
        tags: ['中西姓名文化']
      },
      {
        id: 'u1_s5',
        cn: '我们都在同一个班，并且互相帮助。',
        en: 'We are in the same class, and we help each other.',
        acceptAlt: ['We\'re in the same class and we help each other.', 'We are in the same class and help each other.'],
        tip: 'same 前必加 the；each other 表示“互相”。',
        tags: ['the same', 'each other']
      },
      {
        id: 'u1_s6',
        cn: '我最喜欢的食物是北京烤鸭。',
        en: 'My favourite food is Beijing roast duck.',
        acceptAlt: ['My favorite food is Beijing roast duck.'],
        tip: 'favourite(英) / favorite(美) 均正确；food 不可数配 is。',
        tags: ['核心句型']
      },
      {
        id: 'u1_s7',
        cn: '我想和你交朋友。',
        en: 'I want to make friends with you.',
        acceptAlt: ['I would like to make friends with you.', 'I\'d like to make friends with you.'],
        tip: 'make friends with sb. 固定短语，friends 必须用复数！',
        tags: ['固定短语']
      },
      {
        id: 'u1_s8',
        cn: '他在学校乐队里弹吉他。',
        en: 'He plays the guitar in the school band.',
        acceptAlt: ['He can play the guitar in the school band.'],
        tip: '① 三单 He 配 plays；② 西洋乐器 guitar 前必须加 the！',
        tags: ['乐器冠词the']
      }
    ],
    words: [
      { id: 'u1_w1', cn: 'n. 年级；等级', en: 'grade', phonetic: '/ɡreɪd/', tip: '⚠️ 10.21曾错拼为 grate，结尾是 d 不是 t！' },
      { id: 'u1_w2', cn: 'adj. 最喜爱的', en: 'favourite', phonetic: '/ˈfeɪvərɪt/', acceptAlt: ['favorite'], tip: '⚠️ 10.21曾错拼为 fevoret，三音节 fa-vou-rite！' },
      { id: 'u1_w3', cn: 'n. 国家', en: 'country', phonetic: '/ˈkʌntri/', tip: 'coun + try = country，复数 countries。' },
      { id: 'u1_w4', cn: 'n. 错误；失误', en: 'mistake', phonetic: '/mɪˈsteɪk/', tip: 'mis(错) + take(拿) = mistake，犯错 make a mistake。' },
      { id: 'u1_w5', cn: 'n. 业余爱好', en: 'hobby', phonetic: '/ˈhɒbi/', tip: '双写 b 加 y，复数 hobbies。' },
      { id: 'u1_w6', cn: '短语：互相；彼此', en: 'each other', phonetic: 'phrase', tip: 'help each other 互相帮助。' },
      { id: 'u1_w7', cn: '短语：交朋友', en: 'make friends', phonetic: 'phrase', tip: 'friends 必须加 s！make friends with sb.' },
      { id: 'u1_w8', cn: 'n. 吉他', en: 'guitar', phonetic: '/ɡɪˈtɑː(r)/', tip: 'play the guitar（西洋乐器前必加 the）。' },
      { id: 'u1_w9', cn: 'n. 班主任', en: 'class teacher', phonetic: 'phrase', tip: 'Who is your class teacher?' },
      { id: 'u1_w10', cn: 'n. 信息；消息', en: 'information', phonetic: '/ˌɪnfəˈmeɪʃn/', tip: '不可数名词，不能加 s！' }
    ]
  },
  {
    id: 'ENG_Y1A_BU2',
    subject: '英语',
    semester: '初一上',
    unit: 'Bridging Unit 2 Keep Tidy!',
    title: '预备单元 2 易错拼写词 + 核心句过关单',
    badge: '🎯 10.21错词清零',
    sourceNote: '融合 10.21 一默二默错词（schoolbag/pencil/colour/white/blue/where/chair/tidy）',
    sentences: [
      {
        id: 'bu2_s1',
        cn: '你的书包里有什么？我有一块橡皮和一个水瓶。',
        en: 'What do you have in your schoolbag? I have an eraser and a bottle.',
        acceptAlt: ['What do you have in your schoolbag? I have a bottle and an eraser.'],
        tip: 'eraser 以元音音素开头用 an；bottle 用 a；schoolbag 别漏 c！',
        tags: ['冠词a/an']
      },
      {
        id: 'bu2_s2',
        cn: '这顶帽子是什么颜色的？它是蓝白相间的。',
        en: 'What colour is the cap? It\'s blue and white.',
        acceptAlt: ['What color is the cap? It\'s blue and white.', 'What colour is the cap? It is blue and white.'],
        tip: '单数物品问颜色用 What colour is...? 回答 It\'s...；white 别漏 h，blue 别颠倒 l 和 u！',
        tags: ['颜色提问']
      },
      {
        id: 'bu2_s3',
        cn: '我的新眼镜在哪里？它们在你的头顶上。',
        en: 'Where are my new glasses? They\'re on your head.',
        acceptAlt: ['Where are my new glasses? They are on your head.'],
        tip: 'glasses（眼镜）恒为复数，必须用 are 和 They\'re！where 绝不拼成 whrer！',
        tags: ['方位提问', '复数名词']
      },
      {
        id: 'bu2_s4',
        cn: '你需要保持你的房间整洁。',
        en: 'You need to keep your room tidy.',
        acceptAlt: ['You need to keep your room clean and tidy.'],
        tip: 'need to do sth. 需要做某事；keep + 名词 + 形容词(tidy) 保持……整洁。',
        tags: ['keep+adj']
      },
      {
        id: 'bu2_s5',
        cn: '一双鞋在床下面。',
        en: 'A pair of shoes is under the bed.',
        acceptAlt: ['A pair of shoes is under your bed.'],
        tip: 'a pair of shoes 作主语时，看 pair 是单数，所以谓语动词用 is！',
        tags: ['主谓一致']
      },
      {
        id: 'bu2_s6',
        cn: '非常感谢你！不用谢。',
        en: 'Thank you very much! You\'re welcome.',
        acceptAlt: ['Thank you! You\'re welcome.', 'Thank you very much! You are welcome.', 'Thanks! You\'re welcome.'],
        tip: 'You\'re welcome = 不用谢，welcome 拼写 wel-come。',
        tags: ['交际用语']
      }
    ],
    words: [
      { id: 'bu2_w1', cn: 'n. 书包', en: 'schoolbag', phonetic: '/ˈskuːlbæɡ/', tip: '⚠️ 10.21易漏 c！school + bag = schoolbag！' },
      { id: 'bu2_w2', cn: 'n. 铅笔', en: 'pencil', phonetic: '/ˈpensl/', tip: '⚠️ pen(钢笔) + cil = pencil！' },
      { id: 'bu2_w3', cn: 'n. 颜色', en: 'colour', phonetic: '/ˈkʌlə(r)/', acceptAlt: ['color'], tip: '⚠️ col + our = colour（美式 color）。' },
      { id: 'bu2_w4', cn: 'adj. 白色的', en: 'white', phonetic: '/waɪt/', tip: '⚠️ 绝不漏 h！wh + ite = white！' },
      { id: 'bu2_w5', cn: 'adj. 蓝色的', en: 'blue', phonetic: '/bluː/', tip: '⚠️ bl + ue = blue（绝不把 l 和 u 颠倒写成 bule）。' },
      { id: 'bu2_w6', cn: 'adv. 在哪里', en: 'where', phonetic: '/weə(r)/', tip: '⚠️ wh + ere = where（绝不拼成 whrer）。' },
      { id: 'bu2_w7', cn: 'n. 椅子', en: 'chair', phonetic: '/tʃeə(r)/', tip: '⚠️ ch + air(空气) = chair！' },
      { id: 'bu2_w8', cn: 'adj. 整洁的', en: 'tidy', phonetic: '/ˈtaɪdi/', tip: 'ti + dy = tidy，保持整洁 keep tidy。' },
      { id: 'bu2_w9', cn: 'n. 橡皮', en: 'eraser', phonetic: '/ɪˈreɪzə(r)/', tip: '前面用不定冠词 an（an eraser）。' },
      { id: 'bu2_w10', cn: 'n. 瓶子', en: 'bottle', phonetic: '/ˈbɒtl/', tip: 'bot-tle，双写 t！' }
    ]
  },
  {
    id: 'ENG_Y1A_U3',
    subject: '英语',
    semester: '初一上',
    unit: 'Unit 3 My School',
    title: 'Unit 3 核心重点 8 句 + 必背词过关单',
    badge: '📚 预习/同步',
    sourceNote: '聚焦 There be 句型与校园方位介词短语（across from / in front of / between...and...）',
    sentences: [
      {
        id: 'u3_s1',
        cn: '图书馆在哪里？它在教学楼后面。',
        en: 'Where is the library? It is behind the classroom building.',
        acceptAlt: ['Where\'s the library? It\'s behind the classroom building.'],
        tip: '问地点用 Where is...? 回答用方位介词 behind（在……后面）。',
        tags: ['方位介词']
      },
      {
        id: 'u3_s2',
        cn: '餐厅在运动场的对面。',
        en: 'The dining hall is across from the sports field.',
        acceptAlt: ['The dining hall is across from the playground.'],
        tip: 'across from 固定短语“在……对面”；dining 只有一个 n！',
        tags: ['across from']
      },
      {
        id: 'u3_s3',
        cn: '教师办公楼在学校礼堂和科学楼之间。',
        en: 'The teachers\' building is between the school hall and the science building.',
        acceptAlt: ['The teachers\' building is between the hall and the science building.'],
        tip: '① teachers\' 复数名词所有格直接加 \'；② between...and... 在两者之间。',
        tags: ['between...and...']
      },
      {
        id: 'u3_s4',
        cn: '你们教室里有储物柜吗？没有。',
        en: 'Are there any lockers in your classroom? No, there aren\'t.',
        acceptAlt: ['Are there any lockers in your classroom? No, there are not.'],
        tip: 'There be 疑问句中“一些”用 any；否定回答用 No, there aren\'t.！',
        tags: ['There be疑问']
      },
      {
        id: 'u3_s5',
        cn: '我们教室里有一块智能白板和两块黑板。',
        en: 'There is a smart whiteboard and two blackboards in our classroom.',
        acceptAlt: ['There\'s a smart whiteboard and two blackboards in our classroom.'],
        tip: 'There be 就近原则：靠近 be 的 a smart whiteboard 是单数，所以用 is！',
        tags: ['就近原则']
      },
      {
        id: 'u3_s6',
        cn: '我们在教室后面的黑板上张贴重要通知。',
        en: 'We put up important notices on the blackboard at the back of the classroom.',
        acceptAlt: ['We put up important notices at the back of the classroom.'],
        tip: 'put up 张贴；at the back of 在……（内部）的后面。',
        tags: ['固定短语']
      },
      {
        id: 'u3_s7',
        cn: '每周一早晨我们都在运动场升国旗。',
        en: 'Every Monday morning, we raise the flag on the sports field.',
        acceptAlt: ['We raise the flag on the sports field every Monday morning.'],
        tip: 'raise the flag 升旗；sports field 运动场。',
        tags: ['raise the flag']
      },
      {
        id: 'u3_s8',
        cn: '你的新学校听起来太棒了！',
        en: 'Your new school sounds fun!',
        acceptAlt: ['Your new school sounds great!', 'Your new school sounds amazing!'],
        tip: '系动词 sound（听起来）三单加 -s，后接形容词。',
        tags: ['感官系动词']
      }
    ],
    words: [
      { id: 'u3_w1', cn: '短语：餐厅', en: 'dining hall', phonetic: 'phrase', tip: '⚠️ dining 只有一个 n，绝不是 dinning！' },
      { id: 'u3_w2', cn: '短语：在……对面', en: 'across from', phonetic: 'phrase', tip: 'across 是介词，前面必有 be 动词（is across from）。' },
      { id: 'u3_w3', cn: '短语：在……前面（外部）', en: 'in front of', phonetic: 'phrase', tip: '对比：in the front of 指在物体“内部”的前面。' },
      { id: 'u3_w4', cn: '短语：张贴；搭建', en: 'put up', phonetic: 'phrase', tip: 'put up notices 张贴通知。' },
      { id: 'u3_w5', cn: 'v. 使升高；提高', en: 'raise', phonetic: '/reɪz/', tip: 'raise the flag 升旗。' },
      { id: 'u3_w6', cn: 'adj. 重要的', en: 'important', phonetic: '/ɪmˈpɔːtnt/', tip: 'im-por-tant，前面用 an（an important notice）。' },
      { id: 'u3_w7', cn: 'n. 通知；注意', en: 'notice', phonetic: '/ˈnəʊtɪs/', tip: '复数 notices。' },
      { id: 'u3_w8', cn: 'adj. 美味的', en: 'delicious', phonetic: '/dɪˈlɪʃəs/', tip: 'de-li-cious，形容食物美味。' }
    ]
  },
  {
    id: 'YW_Y1A_U1_POEM',
    subject: '语文',
    semester: '初一上',
    unit: '古诗词名句默写过关',
    title: '初一上期中高频古诗词名句 + 易错字过关单',
    badge: '📖 语文默写样例',
    sourceNote: '示范跨学科支持：同样可用于语文古诗默写、文言文翻译及易错字抽查',
    sentences: [
      {
        id: 'yw_s1',
        cn: '孟浩然《宿建德江》中写原野空旷、明月亲近人的千古名句：',
        en: '野旷天低树，江清月近人。',
        acceptAlt: ['野旷天低树,江清月近人', '野旷天低树 江清月近人'],
        tip: '注意“旷”是日字旁，“低”底部有一点。',
        tags: ['名句默写']
      },
      {
        id: 'yw_s2',
        cn: '辛弃疾《西江月·夜行黄沙道中》以动衬静写夏夜清幽的名句：',
        en: '明月别枝惊鹊，清风半夜鸣蝉。',
        acceptAlt: ['明月别枝惊鹊,清风半夜鸣蝉'],
        tip: '注意“鹊”和“蝉”的写法，切忌写成“雀”或“禅”。',
        tags: ['名句默写']
      },
      {
        id: 'yw_s3',
        cn: '毛泽东《七律·长征》中运用夸张把高山比作小泥丸的名句：',
        en: '五岭逶迤腾细浪，乌蒙磅礴走泥丸。',
        acceptAlt: ['五岭逶迤腾细浪,乌蒙磅礴走泥丸'],
        tip: '⚠️ 高频错字：“逶迤”都是走之旁，“磅礴”都是石字旁！',
        tags: ['易错字默写']
      }
    ],
    words: [
      { id: 'yw_w1', cn: '手法：把情感融入景物描写之中', en: '情景交融', phonetic: '阅读术语', acceptAlt: ['借景抒情'], tip: '写景散文赏析核心得分术语。' },
      { id: 'yw_w2', cn: '手法：既写整体场面又写个体特写', en: '点面结合', phonetic: '阅读术语', tip: '《狼牙山五壮士》《开国大典》必考手法！' },
      { id: 'yw_w3', cn: '成语：竭尽全力，到死为止（前四字）', en: '鞠躬尽瘁', phonetic: '易错成语', tip: '⚠️ “瘁”是病字旁加卒，绝不写成“粹”！' }
    ]
  }
];
