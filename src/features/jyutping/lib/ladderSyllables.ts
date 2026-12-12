// The syllables of 粵拼Ladder: every syllable that some character's accepted
// readings reach, each with the one character the game shows for it. A
// syllable with null is rare: a reader may step onto it, but no ladder or
// route goes through it.
//
// No script builds it. A person edits it, and a contents test checks it
// against the readings. To show a rare syllable, put a character in place of
// null. If the test says the character does not read the syllable, run
// `pnpm update:readings`, which adds that reading.
//
// The comments are a guide for those edits, from when the table was first
// made. A rare syllable's comment lists the characters that read it, the
// everyday ones first, with 建議 marking one that could show it. A comment on
// a shown syllable marks a character that reads it only after another
// reading, and may suggest a better one.

export const ladderSyllables: Record<string, string | null> = {
  aa1: '鴉',
  aa2: '啞',
  aa3: '阿',
  aa4: '呀',
  aa5: null, // 咓
  aai1: '唉',
  aai2: null, // 毐
  aai3: null, // 隘 䅬 嗄 嗌 砨 賹 阨 阸 餲 伌 …（共 12 個）（建議：隘）
  aak1: '握',
  aak2: null, // 鈪（建議：鈪）
  aak3: null, // 軶 鈪
  aan3: null, // 晏 䳡 妟 姲 洝 騴 鴳 鷃 𠹵 暥 …（共 14 個）（建議：晏）
  aang1: null, // 甇 甖 罃 罌 䓨
  aap3: '鴨',
  aat3: '壓',
  aat6: null, // 䦪
  aau1: null, // 㘭 柪
  aau2: null, // 㘭 詏 靿 鴢 㑃
  aau3: '拗',
  ai1: null, // 繄 鷖 㙠
  ai2: '矮',
  ai3: null, // 翳 医 嫕 屓 屭 曀 殪 瘞 瘱 縊 …（共 25 個）（建議：翳）
  ak1: '喔',
  am1: null, // 庵 菴 鵪 匎 厂 垵 媕 广 痷 盦 …（共 28 個）（建議：庵）
  am2: null, // 唵 啽 垵 揞 晻 闇 罯 隌 黬 㽢
  am3: '暗',
  an2: null, // 䅰
  an3: null, // 䭡
  ang1: '鶯',
  ang2: null, // 𬒔
  ang3: null, // 䙬
  ap1: null, // 匎 搕 罨 罯 鰪 㔩 㷈 䞩
  at1: null, // 扤
  au1: '歐',
  au2: '嘔',
  au3: null, // 岰 慪 漚 熰
  baa1: '巴',
  baa2: '把',
  baa3: '霸',
  baa6: '吧',
  baai2: '擺',
  baai3: '拜',
  baai6: '敗',
  baak3: '百',
  baak6: '白',
  baan1: '斑',
  baan2: '板',
  baan6: '辦',
  baang6: null, // 唪 堋 塴 綳 𠾴
  baat3: '八',
  baat6: null, // 坺 茇 魃 墢
  baau1: '包',
  baau2: '飽',
  baau3: '爆',
  baau6: null, // 鞄 骲 齙
  bai1: '跛',
  bai2: null, // 㪏
  bai3: '閉',
  bai6: '斃',
  bak1: '北',
  bam1: '乓',
  ban1: '檳',
  ban2: '稟',
  ban3: '殯',
  ban6: '笨',
  bang1: '崩',
  bang2: null, // 㑟
  bang6: null, // 凭 靐 䨻
  bat1: '不',
  bat3: null, // 秡
  bat6: '拔',
  bau2: null, // 㨐
  bau6: null, // 堷 瓿 勏 犃 餢 䏽 䬏 䴺
  be1: null, // 啤 𠹇（建議：啤）
  be6: null, // 唄 嚊
  bei1: '卑',
  bei2: '畀',
  bei3: '秘',
  bei6: '鼻',
  beng2: '餅',
  beng3: '柄',
  beng6: '病',
  bik1: '壁',
  bik6: null, // 𠁆
  bin1: '邊',
  bin2: '扁',
  bin3: '變',
  bin6: '便',
  bing1: '冰',
  bing2: '丙',
  bing3: null, // 并 摒 迸 㓈 堋 塴 庰 怲 棅 竝 …（共 15 個）（建議：迸）
  bing4: null, // 𠹶
  bing6: '並',
  bit1: '必',
  bit3: null, // 彆 鼈 憋 虌 蟞 鄨 鱉 鷩 龞 㔡 …（共 14 個）（建議：彆）
  bit6: '別',
  biu1: '標',
  biu2: '表',
  biu3: null, // 俵 嫑 䞄
  biu6: null, // 㶾
  bo1: '玻',
  bo2: null, // 簸 㝿（建議：簸）
  bo3: '播',
  bok1: null, // 㩧 扑 攴 糪 髉 䃗 䑈
  bok3: '駁',
  bok6: '薄',
  bon2: null, // 嗙
  bong1: '幫',
  bong2: '榜',
  bong3: null, // 搒 甏 艕
  bong6: '磅',
  bou1: '煲',
  bou2: '保',
  bou3: '報',
  bou6: '步',
  bui1: '杯',
  bui2: null, // 㤳
  bui3: '狽',
  bui5: null, // 𠁞
  bui6: '背', // 背 reads bui3 first. Others: 悖 焙 㹀 偝 唄 姵 孛 怫 …（共 17 個）
  buk1: null, // 卜 卟 獛 虲 襮 鳪 鸔 𪋿 㓀 䃼 …（共 11 個）（建議：卜）
  buk6: '伏',
  bun1: '搬',
  bun2: '本',
  bun3: '半',
  bun6: '伴',
  bung2: '捧',
  bung6: null, // 䭰 埄 埲 塜 塳 𩗴 槰 㷯
  but1: null, // 𠼭
  but3: null, // 缽 鉢 哱 癶 砵 襏 鮁 鱍 盋 驋 …（共 13 個）（建議：缽）
  but6: '撥',
  caa1: '差',
  caa2: null, // 鑔 䊬
  caa3: '詫',
  caa4: '茶',
  caai1: '猜',
  caai2: '踩',
  caai3: null, // 嘬 囆 瘥 蠆 袃 訍 㳗 䘍
  caai4: '柴',
  caak1: '測',
  caak3: '拆',
  caak6: '賊',
  caam1: '參',
  caam2: '慘',
  caam3: null, // 懺 杉 讖 儳 摲 旵 懴 檆 䱿 忏（建議：懺）
  caam4: '慚',
  caam5: null, // 㔆 劖
  caan1: '餐',
  caan2: '產',
  caan3: '燦',
  caan4: '殘',
  caang1: null, // 傖 撐 瞠 撑 棦 橕 牚 琤 罉 鎗 …（共 16 個）（建議：撐）
  caang2: '橙',
  caang3: '撐',
  caang4: null, // 倀 埩 掁 揨 撜 朾 棖 檙 鍠 鏳 …（共 15 個）
  caap3: '插',
  caat1: null, // 䫄
  caat3: '擦',
  caau1: '抄',
  caau2: '吵',
  caau3: null, // 摷 罺 耖 肏 𠳕 仦 仯 觘
  caau4: '巢',
  cai1: '淒',
  cai2: null, // 泚 玼 緀 跴
  cai3: '切',
  cai4: '齊',
  cai5: null, // 璾 薺 鱭 萕
  cak1: null, // 惻 畟 墄 䔴（建議：惻）
  cam1: '侵',
  cam2: null, // 傖 寢 噆 墋 寑 曋 梫 磣 贂 踸 …（共 18 個）（建議：寢）
  cam3: null, // 㤈 唚 噆 𩂈 吢 抋 謲 㽩 䈜 䜟 …（共 11 個）
  cam4: '沉',
  cam5: null, // 蕈
  cam6: null, // 噚
  can1: '親',
  can2: '診',
  can3: '襯',
  can4: '陳',
  cang1: null, // 竀 靗 㓌
  cang4: '層',
  cap1: '輯',
  cat1: '七',
  cat6: null, // 𨳍 𫵱
  cau1: '秋',
  cau2: '醜',
  cau3: '臭',
  cau4: '籌',
  cau5: null, // 𧽒
  ce1: '車',
  ce2: '扯',
  ce3: '斜',
  ce4: '斜', // 斜 reads ce3 first. Others: 邪 輋 鋣 𦳃 厁 衺 㙦 㚗 …（共 9 個）
  ce5: null, // 炧
  ce6: null, // 𠳏
  cek3: '尺',
  ceng1: '青',
  ceng2: '請',
  ceng4: null, // 夝
  ceoi1: '吹',
  ceoi2: '取',
  ceoi3: '趣',
  ceoi4: '除',
  ceon1: '春',
  ceon2: '蠢',
  ceon4: '巡',
  ceot1: '出',
  ci1: '黐',
  ci2: '恥',
  ci3: '刺',
  ci4: '遲',
  ci5: '似',
  cik1: '戚',
  cik3: null, // 捇 蚇
  cim1: '簽',
  cim2: null, // 諂 讇（建議：諂）
  cim3: null, // 僭 塹 暹 㟻 䃸 槧 韂 𨗴 壍 嬱 …（共 15 個）（建議：僭）
  cim4: '潛',
  cim5: null, // 僭 槧
  cin1: '千',
  cin2: '錢',
  cin3: null, // 刋 硟
  cin4: '前',
  cin5: '踐', // 踐 reads cin2 first. Others: 俴 㣤 䧖
  cing1: '清',
  cing2: '拯',
  cing3: '稱', // 稱 reads cing1 first. Others: 秤 偁 凊 掅 碃 靘 儬 濪 …（共 10 個）
  cing4: '酲',
  cip3: null, // 妾 呫 唼 菨 詀 謵 踥 迠 鏶 鯜 …（共 20 個）（建議：妾）
  cit3: '切',
  ciu1: '超',
  ciu2: '悄',
  ciu3: '峭',
  ciu4: '潮',
  co1: '初',
  co2: '楚',
  co3: '錯',
  co4: '鋤',
  co5: '坐',
  coek3: '桌',
  coeng1: '窓',
  coeng2: '搶',
  coeng3: '唱',
  coeng4: '長',
  coet2: null, // 𠻘
  coi1: null, // 啋（建議：啋）
  coi2: '彩',
  coi3: '菜',
  coi4: '材',
  cok3: null, // 戳 剒 擉 簎 縒 莡 逪 䱜
  cong1: '瘡',
  cong2: '廠',
  cong3: '創',
  cong4: '床',
  cou1: '粗',
  cou2: '草',
  cou3: '醋',
  cou4: '槽',
  cou5: null, // 𢵄 𢲵
  cuk1: '速',
  cuk3: null, // 豖
  cung1: '沖',
  cung2: '寵',
  cung3: null, // 尰 揰 欉 謥 銃 㧤 㮔 𥅻
  cung4: '蟲',
  cung5: '重', // 重 reads cung4 first. Others: 𤭮
  cung6: null, // 悰 昮 琮
  cyu1: null, // 幮 篨 躕
  cyu2: null, // 楮 処 䖏
  cyu3: '處',
  cyu4: '廚',
  cyu5: '儲',
  cyun1: '穿',
  cyun2: '喘',
  cyun3: '寸',
  cyun4: '全',
  cyun5: null, // 瑑
  cyut1: null, // 𠾼
  cyut3: null, // 撮 倅 捽 椊 歠 猝 繓 踅 𢸶 酫（建議：撮）
  cyut6: null, // 𠾼
  daa1: '打',
  daa2: '打',
  daai1: null, // 騃 懛
  daai2: '歹',
  daai3: '帶',
  daai6: '大',
  daak1: null, // 咑
  daam1: '擔',
  daam2: '膽',
  daam3: '擔',
  daam6: '淡',
  daan1: '單',
  daan2: '彈',
  daan3: '旦',
  daan6: '蜑',
  daap1: null, // 䐛
  daap3: '搭',
  daap6: '踏',
  daat3: '笪',
  daat6: '達',
  dai1: '低',
  dai2: '底',
  dai3: '帝',
  dai6: '弟',
  dak1: '得',
  dak6: '特',
  dam1: null, // 䏙 揼（建議：揼）
  dam2: null, // 丼 抌 揼 沊 澸 紞 衴 黕 瓭 㕪 …（共 12 個）
  dam3: null, // 揼 紞 髧 𦂥
  dam4: null, // 榃
  dam6: null, // 𨂽 𧿒
  dan1: null, // 墪
  dan2: null, // 躉 墪 𣎴 𧄌（建議：躉）
  dan3: null, // 扽 撉 撴 蹾 㩐
  dan6: null, // 燉 伅 崸 扽 炖 踲（建議：燉）
  dang1: '燈',
  dang2: '等',
  dang3: '凳',
  dang6: '戥',
  dap1: null, // 㗳 𦖿 䐛
  dap6: null, // 揼 撘 𠳖 𢱕 㧺
  dat1: null, // 腯 𠱂
  dat6: '凸',
  dau1: '兜',
  dau2: '斗',
  dau3: '鬥',
  dau6: '豆',
  de1: null, // 爹（建議：爹）
  de2: null, // 嗲 襶（建議：嗲）
  dei6: '地',
  dek2: '笛',
  dek3: null, // 趯
  dek6: null, // 篴 糴 𥣞 䨀
  deng1: '釘',
  deng2: '頂',
  deng3: null, // 掟（建議：掟）
  deng6: '訂',
  deoi1: '堆',
  deoi2: null, // 㨃 䇏 頧 𢵌 𢷮 𦞙
  deoi3: '對',
  deoi6: '隊',
  deon1: '敦',
  deon6: '鈍',
  deot1: null, // 咄 柮 胐 飿（建議：咄）
  di1: '啲',
  dik1: '的',
  dik6: '滴',
  dim1: null, // 敁 袩
  dim2: '點',
  dim3: '店',
  dim6: null, // 扂 掂 敁 𠶧 㼭
  din1: '顛',
  din2: '典',
  din3: '墊',
  din6: '電',
  ding1: '丁',
  ding2: '頂',
  ding3: '訂', // 訂 reads deng6 first. Others: 錠 懘 椗 矴 碇 碠 蔕 顁 …（共 10 個）
  ding6: '定',
  dip3: null, // 笘 聑 跕 㑙 䪓
  dip6: '疊',
  dit1: null, // 尐
  dit3: '跌',
  dit6: '秩',
  diu1: '丟',
  diu2: null, // 屌 扚 𨳒
  diu3: '吊',
  diu6: '掉',
  do1: '多',
  do2: '朵',
  do3: null, // 埵 癉 跢 尮 桗 㛆 㛊
  do6: '惰',
  doe2: '朵', // 朵 reads do2 first. Others: 哚
  doe3: null, // 𧊶
  doe4: null, // 𡇙 𣳼
  doe6: null, // 𡃏
  doek1: null, // 剁（建議：剁）
  doek3: '啄',
  doeng1: '啄', // 啄 reads doek3 first. Others: 𡁷
  doi6: '代',
  dok6: '度',
  dong1: '當',
  dong2: '黨',
  dong3: '當',
  dong6: '盪',
  dou1: '刀',
  dou2: '倒',
  dou3: '到',
  dou6: '度',
  duk1: '篤',
  duk6: '讀',
  dung1: '冬',
  dung2: '懂',
  dung3: '凍',
  dung6: '洞',
  dyun1: '端',
  dyun2: '短',
  dyun3: '斷',
  dyun6: '段',
  dyut1: null, // 嘟 腯 𡁯（建議：嘟）
  dyut3: null, // 掇 繓 罬 炪 㔢 䂐 䟾 䪼 䫎
  dyut6: '奪',
  e4: null, // 𡃀
  e6: null, // 㖡 誒
  ei6: null, // 誒
  et3: null, // 䊦 𬖋
  faa1: '花',
  faa3: '化',
  faa4: null, // 吪
  faai3: '快',
  faak3: null, // 謋 騞 𢪎
  faan1: '番',
  faan2: '反',
  faan3: '販',
  faan4: '凡',
  faan5: '販', // 販 reads faan3 first. Others: 軬 𨠒
  faan6: '飯',
  faat3: '發',
  fai1: '揮',
  fai2: null, // 痱 疿（建議：痱）
  fai3: '費',
  fai6: '吠',
  fan1: '分',
  fan2: '粉',
  fan3: '訓',
  fan4: '墳',
  fan5: '憤',
  fan6: '份',
  fang3: null, // 揈
  fang4: null, // 揈
  fat1: '忽',
  fat3: null, // 砝 沷
  fat6: '乏',
  fau1: null, // 紑
  fau2: '否',
  fau4: '浮',
  fau6: '埠',
  fe1: '啡',
  fe3: null, // 㹃
  fei1: '飛',
  fei2: '匪',
  fei4: '肥',
  fei6: null, // 䤵 剕 厞 狒 㔈 㩌 䒈 䠊
  fik1: null, // 𠱥
  fing6: null, // 捹 揈
  fit1: null, // 𢝵 𢞵
  fiu3: null, // 覅
  fo1: '科',
  fo2: '火',
  fo3: '貨',
  fok3: '霍',
  fong1: '方',
  fong2: '仿',
  fong3: '放',
  fong4: '房',
  fong6: null, // 䢍
  fu1: '膚',
  fu2: '苦',
  fu3: '褲',
  fu4: '符',
  fu5: '婦',
  fu6: '腐',
  fui1: '灰',
  fui2: null, // 洧 燘 痏 鮪 㒑 㚍 㷄 䏨 䫥
  fui3: '悔',
  fuk1: '覆',
  fuk6: '服',
  fun1: '歡',
  fun2: '款',
  fung1: '風',
  fung2: null, // 俸 唪 覂 淎 䟪（建議：俸）
  fung3: '諷',
  fung4: '縫',
  fung6: '奉',
  fut3: '闊',
  ga3: null, // 㗎（建議：㗎）
  ga4: null, // 嘎
  gaa1: '家',
  gaa2: '假',
  gaa3: '嫁',
  gaa4: null, // 嘎 嘠
  gaa5: null, // 㗇
  gaai1: '階',
  gaai2: '解',
  gaai3: '芥',
  gaak3: '隔',
  gaam1: '監',
  gaam2: '減',
  gaam3: '尷',
  gaan1: '間',
  gaan2: '簡',
  gaan3: '間', // 間 reads gaan1 first. Others: 澗 諫 㵎 橺 瞯 瞷 磵 襇 …（共 16 個）
  gaang1: '更',
  gaang3: null, // 挭 浭 筻 𨁈
  gaap3: '甲',
  gaat3: null, // 呷 戛 嘠 尜 恝 揳 擖 釓 匄 戞 …（共 11 個）
  gaat6: null, // 曱（建議：曱）
  gaau1: '交',
  gaau2: '搞',
  gaau3: '教',
  gai1: '雞',
  gai2: null, // 偈
  gai3: '計',
  gak1: null, // 呄
  gam1: '今',
  gam2: '噉',
  gam3: '咁',
  gam6: null, // 㩒 撳 笒 鈙 凚 齽 㱈 䑤 䫴 䶖（建議：㩒）
  gan1: '斤',
  gan2: '僅',
  gan3: null, // 艮 覲 伒 呁 峎 茛 蓳 螼 靳 龩 …（共 13 個）
  gan6: '近',
  gang1: '更', // 更 reads gaang1 first. Others: 庚 粳 羹 㹴 揯 浭 秔 絚 …（共 25 個）
  gang2: '埂',
  gang3: '更', // 更 reads gaang1 first. Others: 堩 揯 緪 暅
  gap1: '急',
  gap3: '蛤',
  gap6: null, // 䀹 鷑 𠶲 𥄫 㧀
  gat1: '吉',
  gat3: null, // 圪
  gat6: null, // 䞘 圪 曱 趌 趷 跀 㔕 㡮
  gau1: '鳩',
  gau2: '狗',
  gau3: '救',
  gau6: '嚿',
  ge2: null, // 𠸏
  ge3: '嘅',
  gei1: '機',
  gei2: '己',
  gei3: '記',
  gei6: '妓',
  geng1: '驚',
  geng2: '頸',
  geng3: '鏡',
  geng6: null, // 擏 𢠃
  geoi1: '居',
  geoi2: '舉',
  geoi3: '句',
  geoi4: null, // 鐻
  geoi6: '具',
  gep3: '夾', // 夾 reads gaap3 first
  gep6: '夾', // 夾 reads gaap3 first
  gi1: null, // 嘰 𠼻（建議：嘰）
  gik1: '激',
  gik6: '極',
  gim1: '兼',
  gim2: '檢',
  gim3: '劍',
  gim6: '儉',
  gin1: '堅',
  gin2: null, // 搴 橏 涀 湕 藆 謇 趼 蹇 鰎 弿 …（共 19 個）
  gin3: '見',
  gin6: '件',
  ging1: '荊',
  ging2: '境',
  ging3: '莖',
  ging6: '競', // 競 reads ging3 first. Others: 勁 痙 倞 劤 殑 誩 𠗊 曔 …（共 9 個）
  gip1: null, // 喼（建議：喼）
  gip3: '劫',
  gip6: null, // 陜
  git3: '結',
  git6: '傑',
  giu1: '嬌',
  giu2: '繳',
  giu3: '叫',
  giu4: null, // 䱁
  giu6: null, // 撬 嶠 㠐（建議：撬）
  go1: '哥',
  go2: '嗰',
  go3: '個',
  go6: null, // 㗻
  goe1: null, // 啹
  goe3: '鋸',
  goe4: null, // 𢤹
  goek3: '腳',
  goeng1: '姜',
  goeng2: null, // 蔃 䋌
  goeng6: null, // 唴 弶 彊 犟 糨 𣚦 勥 糡
  goi1: '該',
  goi2: '改',
  goi3: '蓋',
  gok2: null, // 桷
  gok3: '各',
  gon1: '杆',
  gon2: '趕',
  gon3: '幹',
  gong1: '江',
  gong2: '講',
  gong3: '鋼',
  got3: '割',
  gou1: '高',
  gou2: '稿',
  gou3: '告',
  gu1: '姑',
  gu2: '古',
  gu3: '顧',
  gui2: null, // 𣪘
  gui3: null, // 䏗 䐴 椢
  gui6: null, // 攰 癐（建議：攰）
  guk1: '穀',
  guk6: '焗',
  gun1: '棺',
  gun2: '館',
  gun3: '貫',
  gung1: '公',
  gung2: '拱',
  gung3: '供', // 供 reads gung1 first. Others: 槓 汞 貢 嗊 愩 渱 羾 𨫋 …（共 15 個）
  gung6: '共',
  gut2: null, // 嗗
  gut4: null, // 嗗
  gut6: null, // 嗗
  gwaa1: '瓜',
  gwaa2: '寡',
  gwaa3: '掛',
  gwaai1: '乖',
  gwaai2: '拐',
  gwaai3: '怪',
  gwaak3: null, // 摑（建議：摑）
  gwaan1: '關',
  gwaan3: '慣',
  gwaang6: null, // 俇 誆
  gwaat3: '刮',
  gwai1: '龜',
  gwai2: '鬼',
  gwai3: '貴',
  gwai6: '跪',
  gwak6: null, // 𥕏
  gwan1: '軍',
  gwan2: '滾',
  gwan3: '棍',
  gwan6: null, // 郡 珺 鵘 𨛦（建議：郡）
  gwang1: '轟',
  gwang2: null, // 𡆀
  gwat1: '骨',
  gwat6: '掘',
  gwe1: null, // 𠺌
  gwei1: null, // 珪
  gwi1: null, // 𪚩
  gwik1: null, // 䱛 侐 殈 洫 淢 湨 犑 狊 綌 聝 …（共 32 個）
  gwing1: null, // 䮐 冂 坰 扃 駉 冋 埛 駫 㺾
  gwing2: null, // 炯 迥 㢠 䔛 䢛 冏 囧 扃 檾 泂 …（共 35 個）（建議：炯）
  gwing3: null, // 澃
  gwit1: null, // 𠵯
  gwo1: null, // 戈 咼 堝 撾 瘑 簻 緺 薖 鐹 𠯫 …（共 14 個）（建議：戈）
  gwo2: '果',
  gwo3: '過',
  gwok3: '國',
  gwong1: '光',
  gwong2: '廣',
  gwong3: null, // 撗 桄 矌 臦 臩 迋 鑛 𩑈 㤮 㫛
  gwong6: null, // 誆
  gyun1: '捐',
  gyun2: '卷',
  gyun3: '券',
  gyun6: '倦',
  gyut3: null, // 劂
  gyut6: null, // 趉 䙠 䞷
  haa1: '蝦',
  haa2: null, // 吓 嗄 襾（建議：吓）
  haa3: null, // 㙈 懗
  haa4: '暇',
  haa5: '下',
  haa6: '下',
  haai1: '揩',
  haai3: null, // 噧 㖑 㰡
  haai4: '鞋',
  haai5: '蟹',
  haai6: '械',
  haak1: null, // 煂 爀 焃 㬨
  haak3: '嚇',
  haak6: null, // 䞦 楁 垎
  haam1: null, // 䩂
  haam2: null, // 餡 㘚 豃 闞 鬫 㦿 㺖（建議：餡）
  haam3: '喊',
  haam4: '鹹',
  haam5: null, // 檻 壏 糮 菡 豏 轞 𡐖 㺝（建議：檻）
  haam6: null, // 䧟 錎 臽 陥 㯺 㽉 䐄 䱤 䶟
  haan1: '慳',
  haan2: null, // 覵
  haan4: '閒',
  haan5: null, // 僩 僴 憪 撊 橌 𡢃
  haan6: '限',
  haang1: '坑',
  haang4: '行',
  haap3: '狹',
  haap6: null, // 匣 狎 㭱 冾 匧 柙 珨 祫 笚 篋 …（共 22 個）（建議：匣）
  haau1: '敲',
  haau2: '巧',
  haau3: '孝',
  haau4: null, // 姣 洨 笅 郩 倄 訤 誵 㮁 䂚 䋂 …（共 11 個）
  haau6: '效',
  hai1: null, // 屄 閪 㞓 𡚦
  hai2: '喺',
  hai3: null, // 㚛 㰥
  hai4: null, // 兮 奚 谿 蹊 傒 徯 榽 螇 豯 貕 …（共 17 個）（建議：兮）
  hai5: null, // 匸 奊 徯 謑 𥉐
  hai6: '係',
  hak1: '黑',
  ham1: '堪',
  ham2: '砍',
  ham3: null, // 勘 嵌 瞰 凵 唅 埳 堿 墈 崁 歁 …（共 21 個）（建議：勘）
  ham4: '含',
  ham5: null, // 頷 撖 淊 肣 蜭 顄 蛿（建議：頷）
  ham6: '冚',
  han2: '很',
  han4: '痕',
  han6: '恨',
  hang1: '莖', // 莖 reads ging3 first. Others: 亨 吭 哼 鏗 䃘 啈 挳 摼 …（共 26 個）（建議：亨）
  hang2: '肯',
  hang4: '衡',
  hang5: null, // 涬
  hang6: '幸',
  hap1: '恰',
  hap6: '合',
  hat1: '乞',
  hat6: '瞎',
  hau1: null, // 吽 睺 齁 䳧 𥅠
  hau2: '口',
  hau3: null, // 呴 犼
  hau4: '喉',
  hau5: '厚',
  hau6: '後',
  he2: null, // 嚱 𠺬
  he3: null, // 㹃 𠺪 𠾍
  hei1: '希',
  hei2: '起',
  hei3: '氣',
  hek3: '吃',
  heoi1: '虛',
  heoi2: '許',
  heoi3: '去',
  hi1: null, // 𠺪
  hik1: null, // 瞁 虩 衋 赩 赥 㤸 㦦 䈪 䵱
  him1: '謙',
  him2: '險',
  him3: '欠',
  hin1: '牽',
  hin2: '顯',
  hin3: '獻',
  hing1: '輕',
  hing2: null, // 焸 䳙
  hing3: '㷫',
  hing5: null, // 脛 踁 㹩
  hip3: '歉',
  hip6: null, // 愜 劦 叶 嗋 恊 拹 搚 㥦
  hit3: '歇',
  hiu1: '僥',
  hiu2: '曉',
  hiu3: null, // 竅 髚 㢗（建議：竅）
  hm1: null, // 噷
  hng1: null, // 哼
  hng6: null, // 啈
  ho1: '呵',
  ho2: '可',
  ho3: null, // 艐
  ho4: '荷',
  ho6: '賀',
  hoe1: null, // 靴 㗾 吙 蒆 鞾（建議：靴）
  hoe4: null, // 㗾
  hoeng1: '香',
  hoeng2: '響',
  hoeng3: '向',
  hoi1: '開',
  hoi2: '海',
  hoi3: null, // 饚 㺔
  hoi4: '骸', // 骸 reads haai4 first. Others: 欬 頦
  hoi5: null, // 頦
  hoi6: '害',
  hok3: '殼',
  hok6: '鶴',
  hon1: '看',
  hon2: '刊', // 刊 reads hon1 first. Others: 侃 焊 罕 偘 刋 厂 捍 暵 …（共 16 個）
  hon3: '漢',
  hon4: '寒',
  hon5: '旱',
  hon6: '汗',
  hong1: '腔',
  hong2: '慷',
  hong3: '烘',
  hong4: '行',
  hong5: null, // 汻
  hong6: '項',
  hot3: '喝',
  hot6: null, // 曷 毼 螛 鶡 㮫 㹇 䕣 䫘
  hou1: null, // 蒿 嚆 茠 薅 薧 髇 髛 䒵 䜰 䯌（建議：蒿）
  hou2: '好',
  hou3: '耗',
  hou4: '毫',
  hou6: '號',
  huk1: '哭',
  huk6: '酷',
  hung1: '洶',
  hung2: '恐',
  hung3: '哄',
  hung4: '紅',
  hung6: null, // 訌 澒 蕻 銾 閧 闀 㶹 䜤
  hyun1: '圈',
  hyun2: null, // 犬 䘆 咺 晅 烜 甽 畎 虇 諼 𡿨 …（共 13 個）（建議：犬）
  hyun3: '勸',
  hyut3: '血',
  jaa1: null, // 吔
  jaa5: '也',
  jaa6: null, // 廿 卄（建議：廿）
  jaai2: null, // 踹 跴（建議：踹）
  jaai5: null, // 䑂
  jaak3: null, // 猰 窫 䝟
  jaang3: null, // 𨅝 𨆪
  jaap3: null, // 擪 𡀞 𣚕
  jaau1: null, // 㕭 𠰋
  jai5: null, // 曳 孬 𠯋（建議：曳）
  jai6: null, // 拽 㵩 勩 呭 抴 捙 枍 枻 玴 詍 …（共 29 個）（建議：拽）
  jam1: '陰',
  jam2: '飲',
  jam3: '蔭',
  jam4: '吟',
  jam5: null, // 荏 栠 衽 袵 赺 鈓 𦍌 秹 䭃
  jam6: '任',
  jan1: '因',
  jan2: '忍',
  jan3: '印',
  jan4: '人',
  jan5: '引',
  jan6: null, // 仞 刃 孕 紉 胤 軔 釁 靭 韌 匁 …（共 39 個）（建議：孕）
  jap1: null, // 揖 泣 翕 邑 䓃 俋 唈 圔 姶 悒 …（共 30 個）（建議：揖）
  jap6: '入',
  jat1: '一',
  jat6: '日',
  jau1: '憂',
  jau2: '柚',
  jau3: '幼',
  jau4: '油',
  jau5: '有',
  jau6: '又',
  je4: '爺',
  je5: '嘢',
  je6: '夜',
  jeng4: '贏',
  jeoi1: null, // 嬃
  jeoi4: null, // 䬐 桵 緌 甤 䅑
  jeoi5: null, // 蕊 擩 橤 緌 繠 蕋 蘂 蘃（建議：蕊）
  jeoi6: '銳',
  jeon2: null, // 膶（建議：膶）
  jeon6: '潤',
  ji1: '衣',
  ji2: '椅',
  ji3: '意',
  ji4: '兒',
  ji5: '耳',
  ji6: '二',
  jik1: '益',
  jik6: '亦',
  jim1: '奄',
  jim2: '掩',
  jim3: '厭',
  jim4: '閻',
  jim5: '染',
  jim6: '驗',
  jin1: '煙',
  jin2: '毽',
  jin3: '燕',
  jin4: '然',
  jin5: null, // 兗 俔 嵃 巘 抁 晛 椼 沇 熯 甗 …（共 24 個）
  jin6: '現',
  jing1: '應',
  jing2: '影',
  jing3: '應', // 應 reads jing1 first. Others: 褮 譍 𪈠 噟 応 軈 㒣 㣹 …（共 10 個）
  jing4: '形',
  jing5: null, // 梬 浧 矨 郢 㹵 䀴
  jing6: '認',
  jip3: null, // 醃 擪 擫 殗 痷 饁 𩸆 嚈 鄓 餣 …（共 18 個）（建議：醃）
  jip6: '葉',
  jit3: null, // 噎 謁 暍 黦 齧 䊦 䥟 䭇 𬖋（建議：噎）
  jit6: '熱',
  jiu1: '腰',
  jiu2: '妖',
  jiu3: '要',
  jiu4: '謠',
  jiu5: null, // 舀 偠 崾 抭 揄 榚 溔 皛 遶 隢 …（共 18 個）（建議：舀）
  jiu6: '耀',
  jo1: null, // 唷 喲（建議：唷）
  joek3: '約',
  joek6: '藥',
  joeng1: '央',
  joeng2: null, // 姎 岟 抰 柍 炴 紻 駚 䇦 䒋
  joeng3: null, // 䬬 詇 㿮
  joeng4: '洋',
  joeng5: '養',
  joeng6: '樣',
  juk1: null, // 勗 旭 毓 沃 煜 郁 勖 喐 彧 戫 …（共 40 個）（建議：旭）
  juk6: '肉',
  jung1: '翁',
  jung2: '湧',
  jung4: '容',
  jung5: '勇',
  jung6: '用',
  jyu1: '於',
  jyu2: '魚',
  jyu3: null, // 嫗 酗 呴 喣 棜 醧 飫 饇 秗 䣱 …（共 11 個）（建議：酗）
  jyu4: '魚',
  jyu5: '雨',
  jyu6: '預',
  jyun1: '冤',
  jyun2: '婉',
  jyun3: '怨',
  jyun4: '源',
  jyun5: '軟',
  jyun6: '願',
  jyut3: null, // 乚 噦 爇 釔 鳦 黦 妜 㜧 䆕 䆢 …（共 11 個）
  jyut6: '越',
  kaa1: '咖', // 咖 reads gaa3 first. Others: 卡 佧 咔 揢 擖 胩 鉲 𡛨 …（共 12 個）（建議：卡）
  kaa2: null, // 跒
  kaa3: null, // 髂 胢 䯊
  kaai2: '楷',
  kaai3: null, // 炏 𢬿 炌
  kaai5: null, // 𢬿
  kaak1: null, // 緙
  kaak3: null, // 緙 䘔
  kaam5: null, // 檻
  kaat1: null, // 卡 咭（建議：咭）
  kaat3: null, // 擖
  kaau3: '靠',
  kai1: '溪',
  kai2: '啟',
  kai3: '契',
  kak1: null, // 揢 𠸉 㩿
  kam1: '襟',
  kam2: null, // 冚 妗 搇 𠹸 𢫏（建議：冚）
  kam4: '琴',
  kam5: null, // 妗
  kan4: '勤',
  kan5: '近', // 近 reads gan6 first
  kang2: null, // 骾 鯁
  kang3: null, // 掯 裉 𠼰 褃 𣔨
  kap1: '吸',
  kap6: '及',
  kat1: '咳',
  kau1: '溝',
  kau3: '扣',
  kau4: '球',
  kau5: '舅',
  ke1: null, // 𡲢
  ke2: null, // 茄 拁 𨔽 㧝（建議：茄）
  ke4: '騎',
  kei1: '畸',
  kei2: null, // 䄎 𨀣
  kei3: '冀',
  kei4: '旗',
  kei5: '企',
  kek6: '劇',
  keoi1: '區',
  keoi2: null, // 蟝
  keoi4: '渠',
  keoi5: '佢',
  keu4: null, // 𠵇
  kik1: null, // 揢 𠽤 𢲈 欫 缼
  kim4: null, // 坩 箝 鈐 鉗 黔 仱 岒 忴 拑 羬 …（共 15 個）（建議：鉗）
  kin2: null, // 㨴
  kin3: null, // 菣
  kin4: null, // 虔 墘 掮 揵 榩 騝 鰬 乹 㓺 㨜 …（共 11 個）（建議：虔）
  king1: '傾',
  king2: null, // 頃 䔛 廎 漀 謦 㩩 䯧（建議：頃）
  king4: null, // 擎 瓊 鯨 㯳 㼇 剠 勍 嬛 惸 憌 …（共 35 個）（建議：擎）
  kip1: null, // 𥈲
  kit3: '揭',
  kiu2: null, // 轎 蹻（建議：轎）
  kiu3: null, // 㚁 噭 蹻 躈 䆻
  kiu4: '橋',
  kiu5: null, // 皛 藠 勪
  ko1: null, // 鈳 𠹭
  koe1: null, // 啹
  koe4: null, // 翗
  koek3: '卻',
  koek6: null, // 噱 臄 蹻 醵 㘌 䐘 䖼（建議：噱）
  koeng2: null, // 蔃 㛨
  koeng3: null, // 彊
  koeng4: '強',
  koeng5: '強', // 強 reads koeng4 first. Others: 弶 彊 繈 羥 膙 襁 謽 鏹 …（共 13 個）
  koi3: '丐',
  kok1: null, // 搉 㩁
  kok3: '確',
  kong1: null, // 䯑
  kong2: null, // 忼 儣 㢜
  kong3: '抗',
  kong4: null, // 抂 鵟 忹 軖 㾠
  ku1: null, // 笟 箍 箛 篐 圐 㗄（建議：箍）
  kui2: '潰',
  kui3: null, // 儈 劊 廥 憒 旝 槶 澮 禬 聵 蔮 …（共 14 個）
  kuk1: '曲',
  kung4: '窮',
  kut3: '括', // 括 reads gwaat3 first. Others: 豁 䒷 姡 懖 栝 泧 濊 眓 …（共 24 個）
  kwaa1: '誇',
  kwaa2: null, // 侉 骻 咵 㡁
  kwaa3: null, // 挎 胯 舿 骻
  kwaai3: null, // 嘳
  kwaai5: null, // 擓 㨤
  kwaak1: null, // 𡁸 𡃈
  kwaak3: null, // 𡃈
  kwaang1: '框',
  kwaang3: '逛',
  kwai1: '規',
  kwai2: null, // 煃 蘬 跬 蹞 頍 䞨 䠑
  kwai3: null, // 䰎 媿 硊 觖 騩 尯 䯣
  kwai4: '攜',
  kwai5: '愧',
  kwan1: null, // 坤 崑 昆 琨 囷 堃 堒 峮 晜 焜 …（共 34 個）（建議：坤）
  kwan2: '菌',
  kwan3: '困',
  kwan4: '群',
  kwan5: null, // 箘 莙 蔨 蜠 㻒 䐃
  kwang1: null, // 㚚
  kwik1: '隙',
  kwok3: null, // 彉 彍 漷 籗 躩 霩 鞟 鞹 拡 挄 …（共 12 個）
  kwong1: null, // 䯑
  kwong2: null, // 儣
  kwong3: '擴',
  kwong4: '狂',
  kyun4: '權',
  kyut3: '決',
  la3: null, // 嘞（建議：嘞）
  la4: null, // 嚹
  laa1: null, // 啦 砬 鞡 磖 㖸 𤰚（建議：啦）
  laa2: null, // 揦 𢲡（建議：揦）
  laa3: '罅',
  laa4: null, // 嚹
  laa5: null, // 揦
  laai1: '拉',
  laai2: null, // 舐 𦧺（建議：舐）
  laai3: null, // 癩 藾（建議：癩）
  laai4: null, // 腉 顂 㜨 䍲
  laai5: null, // 𣧂 㜷
  laai6: '賴',
  laak3: null, // 嘞 𨊛
  laak6: '勒',
  laam2: '欖',
  laam3: null, // 𨅏 𨈇
  laam4: '籃',
  laam5: '覽',
  laam6: '纜',
  laan1: null, // 躝（建議：躝）
  laan2: null, // 𢦂
  laan4: '蘭',
  laan5: '懶',
  laan6: '爛',
  laang1: null, // 唥 䆡
  laang5: '冷',
  laang6: null, // 唥
  laap3: null, // 擸 𥅈 䁽
  laap6: '臘',
  laat3: null, // 瘌 鬎
  laat6: '辣',
  laau1: null, // 撈（建議：撈）
  laau4: null, // 撈 𥒚 巙 賿 蹘 䃩 䴃
  lai2: null, // 捩 㦒 𡂖 𡅏（建議：捩）
  lai4: '嚟',
  lai5: '禮',
  lai6: '例',
  lak1: null, // 㪐
  lak3: null, // 嘞
  lak6: '勒', // 勒 reads laak6 first. Others: 肋 仂 屴 扐 朸 氻 泐 玏 …（共 20 個）
  lam1: null, // 冧 𣺉（建議：冧）
  lam3: null, // 冧
  lam4: '臨',
  lam5: '凜',
  lam6: null, // 㨆
  lan2: null, // 撚 𠹌 𨶙 𡳞
  lan4: null, // 𠹹
  lang1: null, // 舲 𠹌 㘄
  lang3: null, // 𠹌
  lang6: null, // 䮚
  lap1: '笠',
  lap6: null, // 岦 搚 苙 鴗 𠈔 𨚪 𩶘 竔
  lat1: '甩',
  lau1: '褸',
  lau2: null, // 摟 瘤 㚼 靵 㱙（建議：摟）
  lau4: '樓',
  lau5: '柳',
  lau6: '漏',
  le4: null, // 咧 𠻗（建議：咧）
  le5: null, // 哩 褦 䟩（建議：哩）
  lei1: '喱',
  lei4: '離',
  lei5: '李',
  lei6: '利',
  lek1: '叻',
  lek6: null, // 壢 癧 𠠝
  lem2: null, // 𦧷
  leng1: null, // 僆 𡃁（建議：𡃁）
  leng3: '靚',
  leng5: '領',
  leoi1: null, // 𨀤 𨂐 𧒽
  leoi4: '雷',
  leoi5: '侶',
  leoi6: '累',
  leon1: null, // 㖥 噒
  leon2: null, // 卵（建議：卵）
  leon4: '輪',
  leon5: null, // 僯 稐 撛 耣
  leon6: '論',
  leot2: '率',
  leot6: '律',
  leu1: null, // 𠺫
  li1: null, // 唎 𨉖
  lik1: null, // 瀝 礫 靂 嚦 扐 擽 櫟 櫪 濼 瓅 …（共 19 個）（建議：瀝）
  lik6: '力',
  lim2: '簾',
  lim3: null, // 蹨
  lim4: '廉',
  lim5: '臉',
  lim6: null, // 㶑 歛 澰 瀲 薟 蘞 襝 艌 㑫
  lin2: '鍊',
  lin4: '連',
  lin5: null, // 攆 輦 僆 摙 璉 鄻 𨃨（建議：攆）
  lin6: '練',
  ling1: null, // 拎 㩕（建議：拎）
  ling2: null, // 擰（建議：擰）
  ling4: '凌',
  ling5: '嶺',
  ling6: '另',
  lip1: null, // 𨋢 䢂（建議：𨋢）
  lip6: '獵',
  lit3: null, // 𤹐
  lit6: '烈',
  liu1: '鷯',
  liu2: '潦',
  liu4: '瞭',
  liu5: '了',
  liu6: '料',
  lo1: '囉',
  lo2: '攞',
  lo3: '囉', // 囉 reads lo1 first. Others: 摞 𤓓
  lo4: '羅',
  lo5: null, // 剆 瘰 砢 臝 蓏 藞 蠃 雫 㦬 㰁 …（共 11 個）
  lo6: null, // 纙 𧟌 㞅 㱻 㿚 䇔 䉓 䌱 䌴 㤖
  loe1: null, // 𠼱 𦧲
  loe2: null, // 𠼱 𢶤 𦧲
  loek6: '略',
  loeng2: null, // 両 啢
  loeng4: '涼',
  loeng5: '兩',
  loeng6: '亮',
  loi4: '來',
  loi5: null, // 䂾
  loi6: null, // 睞 耒 唻 誄 誺 賚 酹 𧶘 頪 㑍 …（共 14 個）（建議：睞）
  lok1: null, // 𡀩 𡁆
  lok3: '絡',
  lok6: '落',
  long1: null, // 啷
  long2: null, // 𠺘 𠻴
  long3: null, // 𢲲
  long4: '榔',
  long5: '朗',
  long6: '浪',
  lou1: '撈',
  lou2: '佬',
  lou4: '爐',
  lou5: '老',
  lou6: '路',
  lu3: null, // 嚕（建議：嚕）
  luk1: '轆',
  luk2: '鹿',
  luk6: '陸',
  lung1: '窿',
  lung4: '籠',
  lung5: '籠', // 籠 reads lung4 first. Others: 壟 攏 隴 儱 壠 徿 篢 龓 …（共 11 個）
  lung6: '弄',
  lyun1: null, // 攣 癵（建議：攣）
  lyun2: '戀',
  lyun4: '聯',
  lyun5: null, // 孌 脟 臠 纞
  lyun6: '亂',
  lyut3: null, // 哷 埒 挘 捋 脟 酹 鋝 埓 寽 鋢 …（共 15 個）
  lyut6: '劣',
  m2: null, // 呣
  m4: '唔',
  m6: null, // 呣
  maa1: '媽',
  maa3: '嗎', // 嗎 reads maa1 first. Others: 嘛 嚜
  maa4: '麻',
  maa5: '馬',
  maa6: '罵',
  maai4: '埋',
  maai5: '買',
  maai6: '賣',
  maak1: null, // 嚜
  maak3: '擘',
  maak6: null, // 貉 眽 貊 霢
  maan1: null, // 摱 𢺳 𢶯
  maan4: '蠻',
  maan5: '晚',
  maan6: '慢',
  maang1: null, // 絣 綳 鯭
  maang2: null, // 蜢（建議：蜢）
  maang4: '盲',
  maang5: '猛',
  maang6: null, // 孟 䓝 𠗠（建議：孟）
  maat3: '抹',
  maat6: null, // 袜 韈 韤
  maau1: '貓',
  maau4: '茅',
  maau5: '牡',
  maau6: '貌',
  mai1: null, // 咪 劘（建議：咪）
  mai3: null, // 襼
  mai4: '迷',
  mai5: '米',
  mai6: null, // 咪 袂 㜆（建議：袂）
  mak1: null, // 嘜 嚜（建議：嘜）
  mak2: null, // 癦 𦢓
  mak6: '脈',
  mam1: null, // 𩜠
  man1: '蚊',
  man2: null, // 抆
  man3: null, // 呇 𠍁 𠽊
  man4: '紋',
  man5: '吻',
  man6: '問',
  mang1: null, // 䫤 掹 擝 𠵼（建議：掹）
  mang2: null, // 忟 𢛴 𤷪
  mang3: null, // 掹 㟿
  mang4: '萌',
  mang6: null, // 顭 㜴
  mat1: '乜',
  mat6: '密',
  mau1: null, // 踎（建議：踎）
  mau4: '牟',
  mau5: '某',
  mau6: '茂',
  me1: '咩',
  me2: '歪',
  me5: null, // 羋 𦍋
  mei1: null, // 㵟 屘 眯 睸 𧋦
  mei4: '楣',
  mei5: '尾',
  mei6: '未',
  meng6: '命',
  meu1: null, // 喵（建議：喵）
  mi1: null, // 眯
  mik6: '覓',
  min4: '棉',
  min5: '免',
  min6: '面',
  ming4: '明',
  ming5: '冥',
  ming6: '命', // 命 reads meng6 first. Others: 暝 詺 𠵴 掵 椧 䒌
  mit1: null, // 搣（建議：搣）
  mit6: '滅',
  miu2: '廟',
  miu4: '苗',
  miu5: '渺',
  miu6: '妙',
  mo1: '麼',
  mo2: '摸',
  mo4: '磨',
  mo5: null, // 懡 䩋
  mo6: null, // 塺 礳 耱 藦
  mok1: '剝',
  mok2: null, // 膜（建議：膜）
  mok6: '莫',
  mong1: '芒',
  mong4: '茫',
  mong5: '妄',
  mong6: '望',
  mou1: null, // 蟇
  mou2: '帽',
  mou4: '無',
  mou5: '冇',
  mou6: '慕',
  mui1: '妹',
  mui2: '妹', // 妹 reads mui1 first. Others: 𠵈
  mui4: '梅',
  mui5: '每',
  mui6: '昧',
  muk1: null, // 㕲
  muk6: '木',
  mun1: null, // 顢
  mun4: '門',
  mun5: '滿',
  mun6: '悶',
  mung1: null, // 檬（建議：檬）
  mung2: null, // 懵 幪 蠓（建議：懵）
  mung4: '朦',
  mung5: null, // 幪 懞 蠓 懜 䏵 䲛
  mung6: '夢',
  mut1: null, // 𠰌
  mut3: '沫',
  mut6: '沒',
  naa1: null, // 挐 𠸎 𢲡 𤶸 𤸻 𪐀
  naa2: '乸',
  naa3: null, // 呐
  naa4: '拿',
  naa5: '那',
  naa6: null, // 䏧
  naai3: null, // 𠮨
  naai4: null, // 腉 㜨 䍲
  naai5: '奶',
  naai6: null, // 佴 褦
  naam1: null, // 柟
  naam3: null, // 𨂾
  naam4: '南',
  naam5: null, // 淰 湳 腩 萳 蝻 㵜 䈒 䊖（建議：腩）
  naam6: null, // 婻
  naan3: null, // 𢺋 𧕴
  naan4: '難',
  naan5: null, // 赧 嫨 戁 熯 㫱
  naan6: '難', // 難 reads naan4 first. Others: 㬮
  naap6: '納',
  naat3: null, // 焫
  naat6: null, // 捺 痆 䖧
  naau1: null, // 孬
  naau4: '撓',
  naau6: '鬧',
  nai4: '泥',
  nai5: null, // 檷 苨 鑈 鉨 䦵
  nai6: null, // 迡
  nak1: null, // 𪙛
  nak6: null, // 疒 䅞 䎪 䭆
  nam1: null, // 𥻚
  nam2: null, // 惗 諗（建議：諗）
  nam4: null, // 䋻 焾 煁 腍
  nam5: null, // 稔 拰 腍 䄒
  nam6: null, // 婻 𡀝 𦛚 𥈶
  nan2: null, // 撚 涊
  nan4: null, // 囜
  nang3: null, // 褦 𠹌
  nang4: '能',
  nap1: '凹',
  nap6: null, // 𣲷 𥹉 㵫
  nat1: null, // 嫐
  nat6: null, // 肭 呐
  nau1: null, // 嬲（建議：嬲）
  nau2: '扭',
  nau4: null, // 峱 㖻 㝹 䨲
  nau5: null, // 杻 炄 狃 禸 粈 莥 啂 㜌 㳶 㺲 …（共 11 個）
  nau6: null, // 䋴 檽 獳 糅 羺 耨 腬 鎒 𧂭 槈 …（共 13 個）
  ne1: '呢',
  nei1: '呢', // 呢 reads ne1 first. Others: 𨉖
  nei4: null, // 妮 尼 彌 瀰 㞾 伲 屔 怩 祢 秜 …（共 23 個）（建議：妮）
  nei5: '你',
  nei6: '膩',
  neng2: null, // 𠽒
  neoi1: null, // 囡
  neoi4: null, // 蒘 䋈
  neoi5: '女',
  neoi6: null, // 錗 㨅 㵖 呐
  neot6: null, // 抐 肭 豽 貀 袦 㕯 䖓 䟜 呐
  ng4: null, // 吳 吾 梧 蜈 娪 峿 洖 浯 珸 禑 …（共 30 個）（建議：吳）
  ng5: '午',
  ng6: '誤',
  ngaa1: '雅',
  ngaa4: '牙',
  ngaa5: '瓦',
  ngaa6: null, // 訝 掗 犽 砑 迓 齖 𦜖 𧧝 閕（建議：訝）
  ngaai1: null, // 𠊎
  ngaai4: '捱',
  ngaai6: null, // 刈 艾 乂 娾 譺 餀 騃 鴱 芆 苅 …（共 19 個）（建議：艾）
  ngaak1: '呃',
  ngaak6: '額',
  ngaam1: '啱',
  ngaam4: '岩',
  ngaan4: '顏',
  ngaan5: '眼',
  ngaan6: null, // 贋 雁 贗 鴈 𪆒 偐 軅 鳫（建議：雁）
  ngaang6: '硬',
  ngaap3: null, // 擪
  ngaat3: null, // 餲
  ngaat6: null, // 囓 扤 歺 聐 齕 齧 㩵 䦪
  ngaau1: null, // 𢯎 𢲷 𠴳 𥅟
  ngaau3: null, // 𠴳
  ngaau4: null, // 淆 爻 肴 崤 殽 洨 爊 笅 筊 餚 …（共 14 個）（建議：淆）
  ngaau5: '咬',
  ngai1: null, // 𠱓 𠼮
  ngai4: '危',
  ngai5: '蟻',
  ngai6: '藝',
  ngak1: null, // 眲
  ngam1: null, // 𡁏 𩜠
  ngam4: null, // 唅 啽 扲 撢 玵 雸 䜙
  ngam5: null, // 㜝
  ngam6: null, // 喑 䯥
  ngan1: null, // 奀（建議：奀）
  ngan2: null, // 䅰
  ngan3: null, // 䟴
  ngan4: '銀',
  ngan6: null, // 垽 憖 猌 靱 㴈 䅱 䬶 䭓
  ngap1: '噏',
  ngap6: null, // 喦 岋 歞 砐 硆 礘 魥 㱞 䑥 䑪
  ngat1: null, // 扤
  ngat6: null, // 兀 屹 疙 訖 迄 仡 卼 圪 屼 忔 …（共 31 個）（建議：兀）
  ngau1: '鈎',
  ngau4: '牛',
  ngau5: '藕',
  ngau6: null, // 吽 𩥋
  nge4: null, // 𡃀
  nge6: null, // 㖡
  ngit6: null, // 嚙 囓 齧 噛 䥹
  ngo4: '鵝',
  ngo5: '我',
  ngo6: '餓',
  ngoi4: '呆',
  ngoi6: '外',
  ngok6: '樂',
  ngon4: null, // 㸩
  ngon6: '岸',
  ngong4: '昂',
  ngong5: null, // 䭺
  ngong6: null, // 戇 戅 枊
  ngot6: null, // 㖖 䯵
  ngou1: null, // 擙
  ngou4: null, // 嗷 敖 熬 翱 翺 聱 遨 鏖 鼇 厫 …（共 35 個）（建議：嗷）
  ngou6: '傲',
  ni1: '呢', // 呢 reads ne1 first. Others: 𨉖
  ni4: null, // 抳
  nik1: '匿',
  nik6: null, // 惄 昵 暱 疒 眲 糑 衵 愵 氼 㥾 …（共 11 個）
  nim1: '粘',
  nim3: null, // 蹨
  nim4: '粘', // 粘 reads nim1 first. Others: 黏 鮎 鯰 麶 秥 䬯
  nim5: null, // 㜤
  nim6: '念',
  nin1: null, // 脌 𢆡
  nin2: null, // 棯 簐 跈 㞋 㮟 䟢
  nin4: '年',
  nin5: null, // 碾 涊 躎 𨃨（建議：碾）
  nin6: null, // 姩 晛 榐 㬗 㲽
  ning1: null, // 拎 𢴕
  ning4: '寗',
  ning5: null, // 橣 矃 䔭
  ning6: '濘',
  nip1: null, // 鎳 𠱃（建議：鎳）
  nip6: '捏',
  nit6: null, // 𣵀 圼 㖏 㘿 䂼
  niu1: null, // 㭂 嫋 𩯊
  niu4: null, // 嬲
  niu5: '鳥',
  niu6: '尿',
  no4: null, // 挪 儺 挼 捼 撋 梛 橠 㔮 㛂 㰙（建議：挪）
  no5: null, // 娜 橠 袲 𦶦 雫 㡅
  no6: '懦',
  noek6: null, // 蹃
  noeng4: '娘',
  noeng6: null, // 䖆
  noi4: null, // 熋 㾍 䯮
  noi5: null, // 餧
  noi6: '內',
  nok6: '諾',
  nong4: '囊',
  nong5: null, // 忀 擃 攮 曩 灢 躟 㶞
  nong6: null, // 齉 儾 㚂 𧟘
  nou4: null, // 呶 奴 帑 駑 夒 孥 峱 猱 獶 砮 …（共 17 個）（建議：奴）
  nou5: '腦',
  nou6: '怒',
  nuk1: null, // 朒
  nuk6: null, // 恧 朒 肭 衂 衄 傉 搙 沑 䂇 䖡 …（共 13 個）
  nung1: null, // 燶 𪒬
  nung4: '農',
  nung5: null, // 繷 䵜
  nung6: null, // 癑
  nyun5: '暖',
  nyun6: '嫩',
  o1: '屙',
  o2: null, // 哦 婀 嚄 妸 猗（建議：哦）
  o3: '啊', // 啊 reads aa3 first
  o4: null, // 哦
  oet1: null, // 𠰲
  oi1: '哀',
  oi2: '曖',
  oi3: '愛',
  ok3: '惡',
  on1: '安',
  on3: '按',
  ong1: '骯', // 骯 reads kong3 first. Others: 姎 眏 肮 㒕 㹧
  ong2: null, // 𡟸 傟 慃
  ong3: null, // 盎 䤑 軮 醠 㼜（建議：盎）
  ou1: null, // 爊 鏕 𨭤 㩠 䥝
  ou2: null, // 襖 媼 蝹 袄 郩 镺 䯠 䴈 䴠 𩼈 …（共 11 個）（建議：襖）
  ou3: '澳',
  paa1: null, // 葩 趴 舥 蚆 跁 妑 皅 䔤 䯲（建議：趴）
  paa2: '扒',
  paa3: '怕',
  paa4: '爬',
  paai2: null, // 𠼕
  paai3: '派',
  paai4: '牌',
  paak1: null, // 啪（建議：啪）
  paak3: '拍',
  paan1: '攀',
  paan3: '盼',
  paan5: null, // 棓
  paang1: '烹',
  paang4: '棚',
  paang5: '棒',
  paat3: null, // 𥐙
  paat6: null, // 坺
  paau1: '拋',
  paau2: '跑',
  paau3: '炮',
  paau4: '刨',
  pai1: '批',
  pai2: null, // 䫌 䰦
  pai3: null, // 埤 䡟
  pai5: null, // 睥 睤 䁹
  pan1: null, // 歕 馪 驞 穦 㡦 䎙
  pan3: '噴',
  pan4: '貧',
  pan5: null, // 牝
  pang2: null, // 皏
  pang3: null, // 㼞
  pang4: '朋',
  pat1: '匹',
  pau1: null, // 娝
  pau2: null, // 掊 棓 瓿 䍌 䳝
  pau3: null, // 婄
  pau4: null, // 垺 抔 捊 掊 裒 𦥑 抙 箁 㧵 䯽
  pe1: null, // 啤 𠵿
  pe5: null, // 䠋
  pei1: '披',
  pei2: null, // 仳 痞 鄙 吡 嚭 圮 庀 疕 秠 脴 …（共 16 個）（建議：鄙）
  pei3: '屁',
  pei4: '皮',
  pei5: '被', // 被 reads bei6 first. Others: 婢 圮 庳 鞁 䤏
  pek3: '劈',
  pek6: null, // 擗
  peng1: null, // 凭 漰 𣖕 𩩍
  peng2: null, // 𠝭
  peng4: '平',
  pet1: null, // 噼
  pet6: null, // 坺
  pik1: '僻',
  pin1: '偏',
  pin2: null, // 惼 覑 貵
  pin3: '片',
  pin4: null, // 駢 揙 楄 楩 緶 胼 諚 諞 跰 蹁 …（共 17 個）（建議：駢）
  pin5: null, // 褊 誁 諞
  ping1: '砰',
  ping3: '併',
  ping4: '平',
  pit3: '撇',
  piu1: '飄',
  piu2: null, // 皫 醥 麃 㵱
  piu3: '票',
  piu4: null, // 剽 嫖 瓢 淲 滮 瀌 薸 螵 闝 㯱 …（共 12 個）（建議：瓢）
  piu5: null, // 剽 瞟 鰾 僄 慓 摽 殍 皫 縹 莩 …（共 13 個）（建議：瞟）
  po1: '棵', // 棵 reads fo2 first. Others: 岥 樖
  po2: '叵',
  po3: '破',
  po4: '婆',
  poi2: null, // 俖
  pok1: null, // 㿺 𦢊
  pok3: '撲',
  pong1: null, // 耪 雱 胮 膖 䏺 䏾
  pong2: null, // 覫 䒍
  pong3: null, // 謗 嗙 挷 搒 耪 艕 炐 㕩（建議：謗）
  pong4: '旁',
  pong5: null, // 蚌 玤 硥 耪 蛖 蜯 䂜 䎧 䖫 䰷（建議：蚌）
  pou1: '鋪',
  pou2: '譜',
  pou3: '舖',
  pou4: '菩',
  pou5: '抱',
  pui1: null, // 坏 胚 㚰 坯 垺 柸 炋 衃 醅 㶨 …（共 12 個）（建議：坯）
  pui3: '配',
  pui4: '陪',
  pui5: '倍',
  puk1: '仆',
  pun1: null, // 潘 㢖 㽃 䆺（建議：潘）
  pun2: null, // 翉 翸
  pun3: '判',
  pun4: '盆',
  pun5: null, // 坢
  pun6: null, // 湓 葐
  pung1: null, // 埲 塳 㠮
  pung2: '捧', // 捧 reads bung2 first
  pung3: '碰',
  pung4: null, // 篷 蓬 䮾 樥 熢 竼 芃 莑 鑝 韸 …（共 18 個）（建議：篷）
  put3: '潑',
  saa1: '沙',
  saa2: '耍',
  saa3: null, // 嗄 誜 閯
  saai1: '嘥',
  saai2: '徙',
  saai3: '晒',
  saai4: null, // 𤿂
  saai5: null, // 咶 舓 䑛
  saak3: null, // 愬 拺 摵 栜 梀 槭 𢱢 擌 洓 䂹 …（共 12 個）
  saam1: '三',
  saam2: null, // 籸 糂 糝 鏒
  saam3: null, // 㣌 摲 釤 𡜻 俕 㤾 䫅 忏
  saam4: null, // 䫮
  saan1: '山',
  saan2: '散',
  saan3: '散',
  saan4: '潺',
  saang1: '生',
  saang2: '省',
  saap3: '圾',
  saap6: null, // 炠 烚 煠 𤆣
  saat3: '撒',
  saau1: '筲',
  saau2: '稍',
  saau3: '哨',
  saau4: null, // 𠿫 𢶠 𥋘
  sai1: '西',
  sai2: '使',
  sai3: '細',
  sai6: '逝',
  sak1: '塞', // 塞 reads coi3 first. Others: 噻 揌 㥶 㩙
  sam1: '心',
  sam2: '沈',
  sam3: '滲',
  sam4: null, // 岑 忱 侺 埁 愖 梣 涔 煁 笒 葚 …（共 18 個）（建議：岑）
  sam6: '甚',
  san1: '身',
  san2: null, // 㖘 𠱸
  san3: '呻', // 呻 reads san1 first. Others: 㔤
  san4: '神',
  san5: null, // 脤
  san6: '慎',
  sang1: '牲',
  sang3: null, // 擤 蹭
  sap1: '濕',
  sap6: '十',
  sat1: '失',
  sat6: '實',
  sau1: '收',
  sau2: '手',
  sau3: '秀',
  sau4: '愁',
  sau6: '受',
  se1: '些',
  se2: '捨',
  se3: '舍',
  se4: '蛇',
  se5: '社',
  se6: '射',
  sei2: '死',
  sei3: '四',
  sek3: '錫',
  sek6: '石',
  seng1: '聲',
  seng2: null, // 醒（建議：醒）
  seng3: null, // 鉎 鍟
  seoi1: '衰',
  seoi2: '水',
  seoi3: '歲',
  seoi4: '誰',
  seoi5: '絮',
  seoi6: '瑞',
  seon1: '詢',
  seon2: null, // 筍 㖘 囟 栒 榫 笋 簨 賰 鎨 𠱸 …（共 14 個）（建議：筍）
  seon3: '信',
  seon4: '純',
  seon5: null, // 揗 楯 碷
  seon6: '順',
  seot1: '恤',
  seot6: '術',
  si1: '思',
  si2: '屎',
  si3: '試',
  si4: '時',
  si5: '市',
  si6: '事',
  sik1: '色',
  sik3: null, // 惁 緆 裼
  sik6: '食',
  sim1: null, // 痁 笘 苫 襳 軕
  sim2: '閃',
  sim3: null, // 掞 熌 笘 㣣
  sim4: '蟬',
  sin1: '仙',
  sin2: null, // 癬 蘚 㧥 㭠 冼 姺 尟 尠 廯 毨 …（共 26 個）（建議：癬）
  sin3: '線',
  sin4: null, // 亶 儃 澶 鋋
  sin5: '鱔',
  sin6: '善',
  sing1: '升',
  sing2: '繩',
  sing3: '勝',
  sing4: '城',
  sing6: '剩',
  sip3: '攝',
  sit3: '舌',
  sit6: '蝕',
  siu1: '燒',
  siu2: '小',
  siu3: '笑',
  siu4: null, // 韶 柖 玿 芀 㲈 㸛（建議：韶）
  siu6: '紹',
  so1: '梳',
  so2: '所',
  so3: null, // 疎 逤 㫹 䐝 䞆
  so4: '傻',
  soe4: null, // 𠿬 𡄽
  soek3: '削',
  soeng1: '箱',
  soeng2: '想',
  soeng3: '相',
  soeng4: '常',
  soeng5: '上',
  soeng6: '上',
  soi1: null, // 腮 鰓 䚡 䰄 偲 愢 毢 毸 顋（建議：腮）
  soi2: null, // 䈢
  sok1: null, // 㩋 𢱢 㪩 𢸳
  sok3: '塑',
  song1: '喪',
  song2: '爽',
  song3: '喪', // 喪 reads song1 first. Others: 䘮
  sou1: '騷',
  sou2: '數',
  sou3: '數',
  suk1: '叔',
  suk6: '熟',
  sung1: '鬆',
  sung2: '慫',
  sung3: '送',
  sung4: '崇',
  syu1: '輸',
  syu2: '鼠',
  syu3: '恕',
  syu4: '殊',
  syu6: '樹',
  syun1: '酸',
  syun2: '損',
  syun3: '算',
  syun4: '船',
  syun5: '吮',
  syun6: null, // 篆 瑑 縼 腞 蔙 鏇 鐫 腨 蒃 㯀（建議：篆）
  syut1: null, // 𠽌
  syut3: '雪',
  taa1: '他',
  taai1: null, // 呔 𧘹
  taai3: '太',
  taai5: null, // 柁 舦 軚（建議：軚）
  taam1: '貪',
  taam2: null, // 僋 嗿 憳 撢 磹 菼 醓 黮
  taam3: '探',
  taam4: '痰',
  taam5: '淡', // 淡 reads daam6 first. Others: 啿 嘾 禫 贉 醓 黮
  taan1: '攤',
  taan2: '坦',
  taan3: '炭',
  taan4: '彈',
  taap3: '塔',
  taap6: null, // 蹋
  taat1: null, // 撻（建議：撻）
  taat3: null, // 獺 躂 韃 㒓 㿹 澾 羍 趿 迖 遢 …（共 15 個）（建議：躂）
  tai1: '梯',
  tai2: '睇',
  tai3: '剃',
  tai4: '啼',
  tai5: null, // 娣 悌 𡠨 㼵 䑯（建議：娣）
  tai6: null, // 悌
  tam3: '𠱁',
  tam5: '氹',
  tan1: '吞',
  tan2: null, // 汆
  tan3: null, // 褪 蹆 㖔 㧷（建議：褪）
  tan4: null, // 揗
  tang1: null, // 膯 鼟
  tang4: '藤',
  tap1: '佮',
  tau1: '偷',
  tau2: null, // 㪗 唞 妵 敨 斢 紏 蘣 黈 飳 㳆 …（共 14 個）（建議：唞）
  tau3: '透',
  tau4: '頭',
  tek3: '踢',
  teng1: '聽',
  teng5: '艇',
  teoi1: '推',
  teoi2: '腿',
  teoi3: '退',
  teoi4: '頹',
  teon1: null, // 湍 䝎 啍 芚 貒 噋 猯 䵎（建議：湍）
  teon2: null, // 墥 畽 疃 躖 䠪 䵯 𤱝
  teon3: null, // 彖 褖 湪
  teon5: null, // 盾 楯 腯（建議：盾）
  teot1: null, // 涋 迌 䠈
  ti4: null, // 𢚖
  tik1: '剔',
  tim1: '添',
  tim2: null, // 忝 舔 悿 掭 餂 㤁 䄼（建議：舔）
  tim3: null, // 掭 舑 㮇 㶺
  tim4: '甜',
  tim5: null, // 忝 恬 扂 掭 簟 餂 驔 㶘（建議：恬）
  tim6: null, // 掭
  tin1: '天',
  tin2: null, // 腆 靦 㙉 倎 娗 悿 晪 淟 琠 覥 …（共 16 個）（建議：腆）
  tin3: null, // 琠 瑱 睼
  tin4: '田',
  tin5: null, // 殄 睓 㥏
  ting1: '聽', // 聽 reads teng1 first. Others: 䋼 听 朾 桯 烴 綎 𦂃 𦭑 …（共 17 個）
  ting2: '挺',
  ting3: '聽', // 聽 reads teng1 first. Others: 听 聼
  ting4: '庭',
  ting5: '挺',
  tip3: '貼',
  tit3: '鐵',
  tiu1: '挑',
  tiu2: null, // 宨 扚 朓 脁 趒 晀 䄪
  tiu3: '跳',
  tiu4: '條',
  tiu5: null, // 窕 嬥 朓 窱 絩 誂 㒛 㸠（建議：窕）
  to1: '拖',
  to2: null, // 撱 鵎 鰖 㟎
  to3: null, // 唾 毤 毻 娺（建議：唾）
  to4: '陀',
  to5: '妥',
  toi1: '胎',
  toi2: '枱',
  toi4: '抬',
  toi5: '怠',
  tok3: '托',
  tong1: '湯',
  tong2: '糖',
  tong3: '趟',
  tong4: '堂',
  tou1: '叨',
  tou2: '土',
  tou3: '兔',
  tou4: '徒',
  tou5: '肚',
  tuk1: null, // 禿 涋 痜 鵚 鋵 䛢（建議：禿）
  tung1: '通',
  tung2: '筒',
  tung3: '痛',
  tung4: '同',
  tyun1: null, // 煓 貒
  tyun2: null, // 䜝
  tyun4: '團',
  tyun5: '斷', // 斷 reads dyun3 first
  tyut3: '脫',
  uk1: '屋',
  ung1: null, // 壅
  ung2: null, // 㧬 𡃵 𢫨
  ung3: null, // 甕 䐥 瓮 罋 蕹 齆 䔨（建議：甕）
  waa1: '娃',
  waa2: '畫',
  waa4: '華',
  waa5: null, // 踝 䋀（建議：踝）
  waa6: '話',
  waai1: '歪', // 歪 reads me2 first. Others: 溾 瀤 竵 㗏 㛻 䴜
  waai2: null, // 坏
  waai4: '懷',
  waai6: '壞',
  waak1: null, // 㕷 㗲 咟
  waak6: '或',
  waan1: '灣',
  waan2: '玩',
  waan4: '還',
  waan5: '鯇',
  waan6: '幻',
  waang1: null, // 軭
  waang4: '橫',
  waang6: null, // 桄
  waat3: '挖',
  waat6: '滑',
  wai1: '威',
  wai2: '委',
  wai3: '餵',
  wai4: '唯',
  wai5: '偉',
  wai6: '位',
  wak6: null, // 𤷇
  wan1: '溫',
  wan2: '搵',
  wan3: '揾',
  wan4: '雲',
  wan5: '允',
  wan6: '運',
  wang2: null, // 奣 㘢 㴄 㹙 㹚
  wang4: null, // 宏 弘 泓 吰 宖 彋 汯 浤 竑 竤 …（共 36 個）（建議：宏）
  wang6: null, // 澋 撔
  wat1: '屈',
  wat6: '核',
  we2: null, // 搲 𢱑
  we5: null, // 𠱥 𠾭
  wet1: null, // 𠿭
  wi1: null, // 喴
  wik6: '域',
  wing1: null, // 𢫕
  wing4: '榮',
  wing5: '永',
  wing6: '泳',
  wo1: '窩',
  wo2: null, // 婐 婑 捰 䂺 䰀
  wo3: null, // 啝 喎 涴（建議：喎）
  wo4: '和',
  wo5: null, // 喎 𡁜 𢰸
  wo6: '禍',
  wok1: null, // 𡆇
  wok3: null, // 矱 臒 雘 㬦
  wok6: '鑊',
  wong1: '汪',
  wong2: '枉',
  wong4: '王',
  wong5: '往',
  wong6: '旺',
  wu1: '烏',
  wu2: '塢',
  wu3: '惡', // 惡 reads ok3 first. Others: 𠌥 𨉼 䜑
  wu4: '狐',
  wu6: '護',
  wui1: '煨',
  wui2: null, // 鍡 㛱 㞇 㱬
  wui3: null, // 徻 瞺 䶐
  wui4: '回',
  wui5: '會',
  wui6: '匯',
  wun1: null, // 剜 豌 婠（建議：剜）
  wun2: '碗',
  wun3: null, // 𤧬 䯛
  wun4: '援',
  wun5: null, // 晥 澣 睅 睆 綄 脘 鋎 𤃬
  wun6: '換',
  wut6: '活',
  zaa1: '喳',
  zaa2: null, // 䕢 砟 苲 苴 謯 鮓 踷 鮺 㷢 䋾 …（共 11 個）
  zaa3: '炸',
  zaa6: null, // 奓 拃 柞 膪 蜡 齰 𧨊 𩿞 宱 耫 …（共 11 個）
  zaai1: '齋',
  zaai2: null, // 鉙
  zaai3: '債',
  zaai6: null, // 寨 廌 砦 㩟 䚦（建議：寨）
  zaak2: '宅',
  zaak3: '責',
  zaak6: '澤',
  zaam1: null, // 簪 噆 篸 糌 臢 詀 鐕 鵮 𨯩 兂 …（共 21 個）（建議：簪）
  zaam2: '斬',
  zaam3: null, // 湛 蘸 偡 嶃 覱 㴴 㺘（建議：湛）
  zaam6: '站',
  zaan1: null, // 㣶
  zaan2: null, // 棧 盞 㜺 儹 昝 琖 趲 醆 驏 𥵃 …（共 15 個）（建議：棧）
  zaan3: '讚',
  zaan6: '賺',
  zaang1: '爭',
  zaang3: null, // 諍 䦛
  zaang6: null, // 䂻 𢹑
  zaap3: null, // 匝 眨 砸 偛 剳 劄 咂 唼 啑 噆 …（共 25 個）（建議：匝）
  zaap6: '集',
  zaat2: null, // 甴（建議：甴）
  zaat3: '紮',
  zaat6: null, // 囋 甴 蒺 㳐
  zaau1: '嘲',
  zaau2: '找',
  zaau3: '罩',
  zaau6: '驟',
  zai1: '擠',
  zai2: '仔',
  zai3: '制',
  zai6: '滯',
  zak1: '側',
  zam1: '針',
  zam2: '怎',
  zam3: '浸',
  zam6: null, // 朕 鴆 栚 眹 酖 𠹻 㯢 㴨 㼉 䧵 …（共 12 個）（建議：朕）
  zan1: '真',
  zan2: null, // 抮 槙 畛 眕 眹 稹 紾 縝 縥 胗 …（共 16 個）
  zan3: '振',
  zan5: null, // 䊶
  zan6: '陣',
  zang1: '憎',
  zang2: null, // 䒏 𢛵 𤺧 㽪
  zang3: null, // 甑 䙢
  zang6: '贈',
  zap1: '汁',
  zap6: null, // 霫 漐
  zat1: '質',
  zat6: '疾',
  zau1: '州',
  zau2: '走',
  zau3: '奏',
  zau6: '就',
  ze1: '遮',
  ze2: '姐',
  ze3: '借',
  ze6: '謝',
  zek1: null, // 唧 喞（建議：唧）
  zek3: '隻',
  zeng1: '精',
  zeng2: '井',
  zeng3: '正',
  zeng6: '鄭',
  zeoi1: '追',
  zeoi2: '嘴',
  zeoi3: '醉',
  zeoi6: '序',
  zeon1: '遵',
  zeon2: '準',
  zeon3: '進',
  zeon6: '盡',
  zeot1: null, // 卒 怵 黜 倅 崒 憷 捽 揤 泏 焌 …（共 25 個）（建議：卒）
  zep6: null, // 㗱
  zi1: '知',
  zi2: '指',
  zi3: '至',
  zi6: '自',
  zik1: '織',
  zik3: null, // 䳭 癠 蹐 蹠 鶺
  zik6: '直',
  zim1: '尖',
  zim2: null, // 颭 䟋
  zim3: null, // 佔 僭 僣 臢（建議：佔）
  zim6: '漸',
  zin1: '煎',
  zin2: '剪',
  zin3: '箭',
  zin6: '賤',
  zing1: '精',
  zing2: '整',
  zing3: '證',
  zing6: '靜',
  zip1: null, // 𡀞
  zip3: '接',
  zip6: null, // 䝃
  zit1: '瀄',
  zit3: '節',
  zit6: '截',
  ziu1: '椒',
  ziu2: '剿',
  ziu3: '照',
  ziu6: '召', // 召 reads ziu1 first. Others: 趙 噍 垗 摷 狣 皭 譙 鮡 …（共 13 個）
  zo2: '咗',
  zo3: null, // 佐 詛 袏 謯 㟇 䐍 䐢（建議：佐）
  zo6: '助',
  zoe1: null, // 朘 脧
  zoek3: '嚼',
  zoek6: '着', // 着 reads zoek3 first. Others: 著 爝 皭 鐯 𤏲
  zoeng1: '張',
  zoeng2: '掌',
  zoeng3: '漲',
  zoeng6: '匠',
  zoet2: null, // 𠻘
  zoet6: null, // 𠻘
  zoi1: '災',
  zoi2: '載',
  zoi3: '再',
  zoi6: '在',
  zok3: '作',
  zok6: '浞',
  zong1: '裝',
  zong2: null, // 駔
  zong3: '壯',
  zong6: '撞',
  zou1: '糟',
  zou2: '早',
  zou3: '灶',
  zou6: '做',
  zuk1: '竹',
  zuk3: null, // 瘃
  zuk6: '續',
  zung1: '中',
  zung2: '種',
  zung3: '縱',
  zung6: '仲',
  zyu1: '豬',
  zyu2: '主',
  zyu3: '注',
  zyu6: '住',
  zyun1: '磚',
  zyun2: '轉',
  zyun3: '轉',
  zyun6: '傳', // 傳 reads cyun4 first. Others: 汌 灷 袸 銌 堟 襈 䧘
  zyut3: '啜',
  zyut6: '絕',
};
