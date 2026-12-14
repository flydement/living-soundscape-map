import type { AcousticPresetId, BinauralMode, BreathPatternId, SceneRecipe, SoundscapeTrack, TrackCategory } from '../types';

export const BINAURAL_META: Record<BinauralMode, { label: string; hz: string; desc: string }> = {
  off: { label: '关闭', hz: 'OFF', desc: '仅播放环境声景' },
  delta: { label: '深睡 δ 波', hz: '2.5 Hz', desc: '深度睡眠与身心修复（建议佩戴耳机）' },
  theta: { label: '入眠 θ 波', hz: '6.0 Hz', desc: '浅眠冥想与情绪放松' },
  alpha: { label: '心流 α 波', hz: '10 Hz', desc: '平静专注与创意阅读' },
  beta: { label: '高效 β 波', hz: '16 Hz', desc: '清晰思考与深度工作' },
};

export const CATEGORY_META: Record<'all' | TrackCategory, { label: string; color: string }> = {
  all: { label: '全部声景', color: 'var(--accent)' },
  nature: { label: '自然天气', color: '#0F766E' },
  city: { label: '城市烟火', color: '#EA580C' },
  indoor: { label: '室内静谧', color: '#2563EB' },
  custom: { label: '我的收录', color: '#7C3AED' },
};

export const TRACK_ICONS: Record<string, string> = {
  'balcony-rain':
    '<path d="M4.5 9.5a3.5 3.5 0 0 1 6.7-1.2A2.8 2.8 0 1 1 13 13.5H5.5a2.5 2.5 0 0 1-1-4Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.5 15.2l-1 1.8M10 15.2l-1 1.8M13.2 15.2l-1 1.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',
  'breakfast-steam':
    '<path d="M4 9.5h8.5v3.2a3.8 3.8 0 0 1-3.8 3.8H7.8A3.8 3.8 0 0 1 4 12.7V9.5Z" stroke="currentColor" stroke-width="1.45"/><path d="M12.5 10.5h1.5a1.5 1.5 0 0 1 0 3h-1.5" stroke="currentColor" stroke-width="1.45"/><path d="M6.8 6.8c0-1 .8-1.4.8-2.4M10 6.8c0-1 .8-1.4.8-2.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
  'late-subway':
    '<rect x="4.5" y="3.5" width="9" height="10" rx="2" stroke="currentColor" stroke-width="1.45"/><path d="M4.5 8.5h9M7 11.2h.1M11 11.2h.1M6.5 13.5L5 16M11.5 13.5L13 16" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',
  'afternoon-fan':
    '<circle cx="9" cy="9" r="5.6" stroke="currentColor" stroke-width="1.35"/><circle cx="9" cy="9" r="1.4" fill="currentColor"/><path d="M9 3.6c1.5 1.2 1.8 3 0 5.4M14.2 9c-1.2 1.5-3 1.8-5.2 0M9 14.4c-1.5-1.2-1.8-3 0-5.4M3.8 9c1.2-1.5 3-1.8 5.2 0" stroke="currentColor" stroke-width="1.2"/>',
  'winter-hearth':
    '<path d="M9.4 3.2c.5 2.4-2.2 3.6-2.2 6.2 0 1.4 1 2.4 2.2 2.4s2.2-1 2.2-2.4c0-.8-.3-1.5-.8-2.1 1.8 1 2.8 2.6 2.8 4.4A4.6 4.6 0 0 1 9 16.3a4.6 4.6 0 0 1-4.6-4.6c0-3.2 2.6-5.2 5-8.5Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>',
  'library-clock':
    '<circle cx="9" cy="9" r="5.8" stroke="currentColor" stroke-width="1.45"/><path d="M9 5.8V9l2.4 1.6" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',
  'dusk-river':
    '<path d="M2.8 7.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3M2.8 11.5c1.5-1.2 3-1.2 4.5 0s3 1.2 4.5 0 2.5-1 3.4-.3" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/>',
  'midnight-konbini':
    '<path d="M3.5 7.2h11v7.3h-11V7.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M3 7.2l1.2-3h9.6l1.2 3M7.2 14.5v-4.2h3.6v4.2" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',
  'forest-breeze':
    '<path d="M9 3L4.5 10.5h9L9 3Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 7.5L5.2 13.5h7.6L9 7.5ZM9 13.5V16" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
  'vinyl-study':
    '<circle cx="9" cy="9" r="6.2" stroke="currentColor" stroke-width="1.4"/><circle cx="9" cy="9" r="2.2" stroke="currentColor" stroke-width="1.3"/><circle cx="9" cy="9" r="0.6" fill="currentColor"/>',
  'temple-chime':
    '<path d="M9 2.5v2.2M5.2 10.5C5.2 7.2 6.8 5 9 5s3.8 2.2 3.8 5.5H5.2Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9 10.5v3.8M7.5 14.3h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  'night-cat-purr':
    '<path d="M4.5 7.5L5.8 3.8l2.5 2.2h1.4l2.5-2.2 1.3 3.7a4.6 4.6 0 1 1-9 0Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><circle cx="7.4" cy="9.4" r="0.7" fill="currentColor"/><circle cx="10.6" cy="9.4" r="0.7" fill="currentColor"/>',
  'deep-pink-sleep':
    '<path d="M12.8 10.8A4.8 4.8 0 0 1 7.2 5.2a5.2 5.2 0 1 0 5.6 5.6Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M12.5 4.2v1.8M11.6 5.1h1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
  'distant-thunder':
    '<path d="M4.5 9.2a3.3 3.3 0 0 1 6.4-1A2.6 2.6 0 1 1 12.6 13H5.5a2.3 2.3 0 0 1-1-3.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M9.6 10.6L8 13.5h1.9l-1.1 2.7" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"/>',
  'night-crickets':
    '<ellipse cx="9" cy="10" rx="2.6" ry="3.8" stroke="currentColor" stroke-width="1.35"/><path d="M7.6 6.8L5.8 4.2M10.4 6.8l1.8-2.6M6.4 9.5L4 8.5M11.6 9.5l2.4-1M6.6 12L4.2 13.8M11.4 12l2.4 1.8" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
  'mountain-stream':
    '<path d="M3 6.5c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M3 10.8c2 0 2.2 2 4.2 2s2.2-2 4.2-2 2.2 1.8 3.6 1.8M5 14.5h8" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  'sleeper-train':
    '<rect x="3.5" y="4.5" width="11" height="8.2" rx="2" stroke="currentColor" stroke-width="1.4"/><path d="M3.5 9h11M6.2 6.8h2M9.8 6.8h2M5.5 14.8l1.2-2.1M12.5 14.8l-1.2-2.1M3.8 14.8h10.4" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
  'singing-bowl':
    '<path d="M3.6 8.2h10.8c0 3.6-2.2 6.2-5.4 6.2S3.6 11.8 3.6 8.2Z" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/><path d="M6.4 15.6h5.2M11.5 5.6l3-2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  'ocean-night':
    '<path d="M2.5 9.5c1.8-1.5 3.4-1.5 5.2 0s3.4 1.5 5.2 0c.9-.7 1.7-1 2.6-.8M2.5 13c1.8-1.4 3.4-1.4 5.2 0s3.4 1.4 5.2 0c.9-.7 1.7-1 2.6-.8" stroke="currentColor" stroke-width="1.45" stroke-linecap="round"/><path d="M12.2 4.2a2.6 2.6 0 1 1-3.2 2.4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
  'campfire-woods':
    '<path d="M9 3.2c1.6 2 2.8 3.8 2.8 5.8a2.8 2.8 0 1 1-5.6 0c0-2 1.2-3.8 2.8-5.8Z" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M4 15.2l10-2.6M4 12.6l10 2.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
  'keyboard-cafe':
    '<rect x="2.6" y="5.2" width="12.8" height="7.6" rx="1.8" stroke="currentColor" stroke-width="1.4"/><path d="M5 8h1.2M7.8 8H9M10.6 8h1.2M5.4 10.6h7.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
  'snow-wind':
    '<path d="M9 3v12M3.8 6l10.4 6M14.2 6L3.8 12" stroke="currentColor" stroke-width="1.35" stroke-linecap="round"/>',
  'brown-noise-cabin':
    '<path d="M3 10.5l12-4.5-2.5 5.2L15 14l-4.5-1.2-3 2.7.5-3.6L3 10.5Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/>',
  'rain-on-tent':
    '<path d="M9 3.6L3.2 14.5h11.6L9 3.6ZM9 9.5v5" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/>',
  'bamboo-wind-chime':
    '<path d="M5.5 4h7M6.8 4v9.5M9 4v11M11.2 4v8.2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
  custom:
    '<circle cx="9" cy="9" r="5.5" stroke="currentColor" stroke-width="1.45"/><circle cx="9" cy="9" r="1.8" fill="currentColor"/><path d="M9 1.8v2M9 14.2v2M1.8 9h2M14.2 9h2" stroke="currentColor" stroke-width="1.25" stroke-linecap="round"/>',
};

export const BUILTIN_TRACKS: SoundscapeTrack[] = [
  {
    id: 'balcony-rain',
    name: '阳台雨打铁皮',
    shortName: '阳台雨声',
    category: 'nature',
    location: '梧桐老巷 · 四楼东晒台',
    timeOfDay: '21:40',
    weather: '微雨傍晚',
    story: '雨点落上防盗网顶的镀锌铁皮，密密匝匝又带着金属的温柔回响，让人只想倒一杯热茶留在屋檐下。',
    mapX: 152,
    mapY: 162,
    defaultVolume: 0.66,
    defaultPan: -0.25,
    isCustom: false,
  },
  {
    id: 'breakfast-steam',
    name: '早餐店蒸汽与杯盏',
    shortName: '早餐蒸汽',
    category: 'city',
    location: '早市路口 · 阿婆豆浆铺',
    timeOfDay: '06:35',
    weather: '清晨薄雾',
    story: '竹笼屉掀起一团温热白雾，热豆浆冲进青花瓷碗，汤匙轻碰碗沿，是一整座旧城刚刚醒来的声音。',
    mapX: 192,
    mapY: 294,
    defaultVolume: 0.58,
    defaultPan: -0.15,
    isCustom: false,
  },
  {
    id: 'late-subway',
    name: '深夜末班地铁过弯',
    shortName: '末班地铁',
    category: 'city',
    location: '一号线 · 高架弯道',
    timeOfDay: '23:48',
    weather: '深夜微风',
    story: '空荡的车厢轻轻摇晃，铁轨接缝传来稳稳的“咔哒、咔哒”，窗外掠过稀疏的路灯，心里反而踏实下来。',
    mapX: 468,
    mapY: 74,
    defaultVolume: 0.6,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'afternoon-fan',
    name: '午后老式风扇与蝉鸣',
    shortName: '老风扇蝉鸣',
    category: 'indoor',
    location: '槐荫小园 · 老树屋檐',
    timeOfDay: '14:20',
    weather: '晴朗午后',
    story: '墨绿色摇头电扇慢悠悠地送来一阵又一阵风，窗外高枝上的蝉鸣隔着纱窗变得很轻，时光像被拉长了半拍。',
    mapX: 446,
    mapY: 256,
    defaultVolume: 0.56,
    defaultPan: 0.1,
    isCustom: false,
  },
  {
    id: 'winter-hearth',
    name: '冬夜炉火噼啪',
    shortName: '冬夜炉火',
    category: 'indoor',
    location: '青砖旧院 · 西厢暖炉',
    timeOfDay: '22:15',
    weather: '寒夜室内',
    story: '干透的松木在炉膛里偶尔爆出清脆的一星噼啪，火光贴着青砖墙晃动，把窗外的冷风隔在门外。',
    mapX: 814,
    mapY: 184,
    defaultVolume: 0.55,
    defaultPan: 0.3,
    isCustom: false,
  },
  {
    id: 'library-clock',
    name: '图书馆翻书与旧钟',
    shortName: '旧馆钟摆',
    category: 'indoor',
    location: '南岸旧书馆 · 二楼阅览室',
    timeOfDay: '16:05',
    weather: '静谧室内',
    story: '斜阳落在长木桌上，墙角老座钟以每秒一次的沉稳木质滴答守着安静，偶尔有人轻轻翻过一页纸。',
    mapX: 654,
    mapY: 188,
    defaultVolume: 0.52,
    defaultPan: 0.2,
    isCustom: false,
  },
  {
    id: 'dusk-river',
    name: '黄昏江边微浪',
    shortName: '黄昏江浪',
    category: 'nature',
    location: '清溪江岸 · 石阶渡口',
    timeOfDay: '18:30',
    weather: '市井黄昏',
    story: '晚霞沉入江面，微浪一排排漫过潮湿的石阶又退去，风里带着淡淡的水汽与远岸归船的余波。',
    mapX: 266,
    mapY: 448,
    defaultVolume: 0.58,
    defaultPan: -0.2,
    isCustom: false,
  },
  {
    id: 'midnight-konbini',
    name: '凌晨便利店微鸣',
    shortName: '凌晨便利店',
    category: 'city',
    location: '十字街角 · 24H 便利店',
    timeOfDay: '02:15',
    weather: '凌晨微凉',
    story: '冰柜压缩机发出低沉温暖的嗡鸣，关东煮冒着细微热气，自动门偶尔轻响一声柔和风铃，迎进一位夜归人。',
    mapX: 744,
    mapY: 360,
    defaultVolume: 0.54,
    defaultPan: 0.25,
    isCustom: false,
  },
  {
    id: 'forest-breeze',
    name: '槐荫林间晨风鸟鸣',
    shortName: '林间晨风',
    category: 'nature',
    location: '槐荫小园 · 东侧林荫道',
    timeOfDay: '07:15',
    weather: '清晨微风',
    story: '晨风穿过浓密槐树冠沙沙作响，高枝上偶尔传来两声清亮柔和的画眉远鸣，像把整片森林搬进书桌旁。',
    mapX: 522,
    mapY: 312,
    defaultVolume: 0.54,
    defaultPan: -0.1,
    isCustom: false,
  },
  {
    id: 'vinyl-study',
    name: '旧书店黑胶底噪与雨窗',
    shortName: '黑胶底噪',
    category: 'indoor',
    location: '旧书馆地下 · 唱片试听角',
    timeOfDay: '20:10',
    weather: '微雨室内',
    story: '唱针轻落黑胶沟槽，柔和的模拟炒豆声与温暖低频底噪交织，让人一秒沉入深度阅读与写作的心流。',
    mapX: 604,
    mapY: 404,
    defaultVolume: 0.5,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'temple-chime',
    name: '古寺檐下铜铃与远风',
    shortName: '檐下铜铃',
    category: 'nature',
    location: '北巷古刹 · 银杏飞檐',
    timeOfDay: '08:20',
    weather: '晴朗微风',
    story: '晨风拂过老飞檐，青铜风铃发出清越绵长的泛音，余韵在静谧院落里缓缓散开，心也跟着沉静下来。',
    mapX: 368,
    mapY: 158,
    defaultVolume: 0.52,
    defaultPan: -0.18,
    isCustom: false,
  },
  {
    id: 'night-cat-purr',
    name: '窗台橘猫呼噜与轻雨',
    shortName: '橘猫呼噜',
    category: 'indoor',
    location: '老巷阁楼 · 暖灯飘窗',
    timeOfDay: '23:05',
    weather: '暖灯室内',
    story: '蜷在毛毯上的大橘发出均匀温热的低频呼噜声，一呼一吸像一只微型白噪音发动机，把焦虑悄悄抚平。',
    mapX: 254,
    mapY: 196,
    defaultVolume: 0.62,
    defaultPan: 0.12,
    isCustom: false,
  },
  {
    id: 'deep-pink-sleep',
    name: '深夜柔雾粉噪（助眠底噪）',
    shortName: '柔雾粉噪',
    category: 'indoor',
    location: '梧桐老巷 · 阁楼卧室',
    timeOfDay: '00:30',
    weather: '静谧深夜',
    story: '滤去所有刺耳高频的丝绒般低频粉红噪与棕噪，随极慢的呼吸节律微微起伏，像盖上一床温软厚被。',
    mapX: 98,
    mapY: 224,
    defaultVolume: 0.58,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'distant-thunder',
    name: '远雷闷响与深宵雨幕',
    shortName: '远雷深雨',
    category: 'nature',
    location: '梧桐南坡 · 廊檐听雨',
    timeOfDay: '01:15',
    weather: '夜雨远雷',
    story: '绵密的夜雨落在窗外瓦片上，极远处的云层偶尔滚过一声低沉闷雷，反倒衬得屋里格外安稳好眠。',
    mapX: 92,
    mapY: 364,
    defaultVolume: 0.62,
    defaultPan: -0.15,
    isCustom: false,
  },
  {
    id: 'night-crickets',
    name: '仲夏竹院虫鸣与晚风',
    shortName: '竹院虫鸣',
    category: 'nature',
    location: '槐荫小园 · 东隅竹亭',
    timeOfDay: '22:45',
    weather: '夏夜微凉',
    story: '晚风吹过青竹林，草丛里的蟋蟀此起彼伏地轻声吟唱，是记忆里外婆家凉席上最让人犯困的夏夜。',
    mapX: 432,
    mapY: 344,
    defaultVolume: 0.52,
    defaultPan: 0.14,
    isCustom: false,
  },
  {
    id: 'mountain-stream',
    name: '溪谷潺潺流水',
    shortName: '溪谷流水',
    category: 'nature',
    location: '清溪江岸 · 卵石浅滩',
    timeOfDay: '17:50',
    weather: '山间清风',
    story: '清凉溪水漫过圆润卵石，细碎的水花与低沉的水流交织成绵延不断的自然白噪音，洗去一整天疲惫。',
    mapX: 504,
    mapY: 472,
    defaultVolume: 0.56,
    defaultPan: -0.1,
    isCustom: false,
  },
  {
    id: 'sleeper-train',
    name: '绿皮卧铺夜行车厢',
    shortName: '夜行卧铺',
    category: 'city',
    location: '一号线东段 · 夜行铁道',
    timeOfDay: '01:40',
    weather: '深夜远行',
    story: '熄灯后的软卧车厢轻轻摇晃，铁轨传来比地铁更舒缓低沉的“哐当、哐当”，伴着微弱风声一夜好梦。',
    mapX: 774,
    mapY: 88,
    defaultVolume: 0.6,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'singing-bowl',
    name: '颂钵泛音与冥想呼吸',
    shortName: '颂钵冥想',
    category: 'indoor',
    location: '青砖旧院 · 静室茶席',
    timeOfDay: '22:55',
    weather: '安神夜色',
    story: '木槌轻叩手工铜钵，温暖绵长的低频泛音在静室里缓缓荡漾，让紧绷的思绪慢慢松弛、沉入睡眠。',
    mapX: 858,
    mapY: 292,
    defaultVolume: 0.52,
    defaultPan: 0.08,
    isCustom: false,
  },
  {
    id: 'ocean-night',
    name: '深夜海岸远涛',
    shortName: '深夜海浪',
    category: 'nature',
    location: '清溪入海口 · 南岸礁石滩',
    timeOfDay: '01:05',
    weather: '海风夜潮',
    story: '漆黑海面一波接一波涌上沙滩又缓缓退回，低沉宽厚的潮汐声像大地的呼吸，把所有杂念带往远海。',
    mapX: 734,
    mapY: 506,
    defaultVolume: 0.62,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'campfire-woods',
    name: '松林露营篝火',
    shortName: '松林篝火',
    category: 'nature',
    location: '槐荫北坡 · 露营空地',
    timeOfDay: '21:55',
    weather: '晴朗夜风',
    story: '干燥松枝在篝火里发出清脆爆裂，夜风吹过树梢，火光把周遭围成一圈温暖安全的小天地。',
    mapX: 332,
    mapY: 296,
    defaultVolume: 0.58,
    defaultPan: -0.12,
    isCustom: false,
  },
  {
    id: 'keyboard-cafe',
    name: '午后咖啡馆轻敲键盘',
    shortName: '咖啡馆码字',
    category: 'city',
    location: '南岸街角 · 慢烘咖啡馆',
    timeOfDay: '15:10',
    weather: '暖阳午后',
    story: '远处意式机低低嘶鸣，靠窗木桌上响起轻快柔和的机械键盘敲击声，自带让人立刻进入工作状态的氛围感。',
    mapX: 672,
    mapY: 288,
    defaultVolume: 0.54,
    defaultPan: 0.16,
    isCustom: false,
  },
  {
    id: 'snow-wind',
    name: '雪夜孤窗寒风',
    shortName: '雪夜寒风',
    category: 'nature',
    location: '青砖旧院 · 北向阁楼窗',
    timeOfDay: '00:15',
    weather: '大雪寒风',
    story: '窗外北风低沉地掠过屋檐与窗缝，越是寒风呼啸，越衬得被窝与暖炉旁的安稳与松弛。',
    mapX: 882,
    mapY: 138,
    defaultVolume: 0.56,
    defaultPan: -0.22,
    isCustom: false,
  },
  {
    id: 'brown-noise-cabin',
    name: '万米高空机舱棕噪',
    shortName: '机舱棕噪',
    category: 'indoor',
    location: '云端航线 · 巡航客舱',
    timeOfDay: '01:55',
    weather: '高空云海',
    story: '舷窗外是漆黑云海，舱内恒定厚实的低频引擎共振与轻柔空调风声，像一层隔绝世界的安稳声学茧房。',
    mapX: 604,
    mapY: 74,
    defaultVolume: 0.56,
    defaultPan: 0,
    isCustom: false,
  },
  {
    id: 'rain-on-tent',
    name: '山野帐篷雨打帆布',
    shortName: '帐篷听雨',
    category: 'nature',
    location: '槐荫南坡 · 溪边露营地',
    timeOfDay: '22:30',
    weather: '山谷夜雨',
    story: '雨点密密落在紧绷的防水帆布顶上，发出温闷而有弹性的轻拍声，拉上睡袋拉链就能安心沉睡。',
    mapX: 296,
    mapY: 368,
    defaultVolume: 0.62,
    defaultPan: -0.08,
    isCustom: false,
  },
  {
    id: 'bamboo-wind-chime',
    name: '山居竹风铃与竹叶风',
    shortName: '山居竹铃',
    category: 'nature',
    location: '北巷竹院 · 廊下茶台',
    timeOfDay: '16:40',
    weather: '清风竹影',
    story: '空心竹筒随山风轻轻相撞，发出温润圆滑的木质敲击声，伴着满院竹叶沙沙作响，最宜放空小憩。',
    mapX: 484,
    mapY: 186,
    defaultVolume: 0.54,
    defaultPan: 0.14,
    isCustom: false,
  },
];

export const BUILTIN_PRESETS: SceneRecipe[] = [
  {
    id: 'deep-sleep-thunder',
    name: '雷雨深睡舱',
    tag: '助眠小憩',
    desc: '远雷深雨 · 柔雾粉噪 · 冬夜炉火',
    mix: {
      'distant-thunder': 0.66,
      'deep-pink-sleep': 0.48,
      'winter-hearth': 0.24,
    },
    pans: { 'distant-thunder': -0.2, 'deep-pink-sleep': 0, 'winter-hearth': 0.28 },
  },
  {
    id: 'sleeper-night-trip',
    name: '夜行卧铺入梦',
    tag: '助眠小憩',
    desc: '夜行卧铺 · 阳台雨声 · 柔雾粉噪',
    mix: {
      'sleeper-train': 0.64,
      'balcony-rain': 0.42,
      'deep-pink-sleep': 0.34,
    },
    pans: { 'sleeper-train': 0, 'balcony-rain': -0.3, 'deep-pink-sleep': 0.15 },
  },
  {
    id: 'cozy-cat-sleep',
    name: '暖被窝轻眠',
    tag: '助眠小憩',
    desc: '橘猫呼噜 · 柔雾粉噪 · 远雷深雨',
    mix: {
      'night-cat-purr': 0.64,
      'deep-pink-sleep': 0.46,
      'distant-thunder': 0.34,
    },
    pans: { 'night-cat-purr': 0.18, 'deep-pink-sleep': 0, 'distant-thunder': -0.3 },
  },
  {
    id: 'bowl-meditation-sleep',
    name: '颂钵冥想助眠',
    tag: '助眠小憩',
    desc: '颂钵冥想 · 柔雾粉噪 · 檐下铜铃',
    mix: {
      'singing-bowl': 0.58,
      'deep-pink-sleep': 0.44,
      'temple-chime': 0.24,
    },
    pans: { 'singing-bowl': 0, 'deep-pink-sleep': 0, 'temple-chime': -0.25 },
  },
  {
    id: 'summer-night-courtyard',
    name: '夏夜竹院虫鸣',
    tag: '助眠小憩',
    desc: '竹院虫鸣 · 溪谷流水 · 老风扇蝉鸣',
    mix: {
      'night-crickets': 0.58,
      'mountain-stream': 0.46,
      'afternoon-fan': 0.24,
    },
    pans: { 'night-crickets': 0.25, 'mountain-stream': -0.25, 'afternoon-fan': 0.1 },
  },
  {
    id: 'cat-nap-rain',
    name: '猫窝冬眠',
    tag: '助眠小憩',
    desc: '橘猫呼噜 · 阳台雨声 · 冬夜炉火',
    mix: {
      'night-cat-purr': 0.66,
      'balcony-rain': 0.46,
      'winter-hearth': 0.34,
    },
    pans: { 'night-cat-purr': 0.15, 'balcony-rain': -0.35, 'winter-hearth': 0.25 },
  },
  {
    id: 'afternoon-drift',
    name: '午后发呆',
    tag: '助眠小憩',
    desc: '老风扇蝉鸣 · 黄昏江浪 · 翻书旧钟',
    mix: {
      'afternoon-fan': 0.56,
      'dusk-river': 0.52,
      'library-clock': 0.3,
    },
  },
  {
    id: 'rainy-writing',
    name: '雨夜写稿',
    tag: '深度专注',
    desc: '阳台雨声 · 旧馆钟摆 · 微弱炉火',
    mix: {
      'balcony-rain': 0.68,
      'library-clock': 0.44,
      'winter-hearth': 0.28,
    },
    pans: { 'balcony-rain': -0.35, 'library-clock': 0.3, 'winter-hearth': 0.15 },
  },
  {
    id: 'vinyl-deep-work',
    name: '黑胶自习室',
    tag: '深度专注',
    desc: '黑胶底噪 · 旧馆钟摆 · 屋檐细雨',
    mix: {
      'vinyl-study': 0.62,
      'library-clock': 0.42,
      'balcony-rain': 0.32,
    },
    pans: { 'vinyl-study': 0, 'library-clock': 0.35, 'balcony-rain': -0.4 },
  },
  {
    id: 'stream-reading',
    name: '溪畔静心阅读',
    tag: '深度专注',
    desc: '溪谷流水 · 旧馆钟摆 · 林间晨风',
    mix: {
      'mountain-stream': 0.58,
      'library-clock': 0.42,
      'forest-breeze': 0.32,
    },
    pans: { 'mountain-stream': -0.28, 'library-clock': 0.3, 'forest-breeze': 0.12 },
  },
  {
    id: 'night-train-coding',
    name: '深夜铁道心流',
    tag: '深度专注',
    desc: '夜行卧铺 · 黑胶底噪 · 远雷深雨',
    mix: {
      'sleeper-train': 0.56,
      'vinyl-study': 0.48,
      'distant-thunder': 0.3,
    },
    pans: { 'sleeper-train': 0, 'vinyl-study': 0.22, 'distant-thunder': -0.32 },
  },
  {
    id: 'temple-zen',
    name: '古寺禅茶',
    tag: '自然放空',
    desc: '檐下铜铃 · 林间晨风 · 清溪江浪',
    mix: {
      'temple-chime': 0.56,
      'forest-breeze': 0.52,
      'dusk-river': 0.3,
    },
    pans: { 'temple-chime': -0.25, 'forest-breeze': 0.25, 'dusk-river': 0 },
  },
  {
    id: 'bamboo-temple-rain',
    name: '听雨竹林禅意',
    tag: '自然放空',
    desc: '远雷深雨 · 竹院虫鸣 · 颂钵冥想 · 溪谷流水',
    mix: {
      'distant-thunder': 0.54,
      'night-crickets': 0.42,
      'singing-bowl': 0.34,
      'mountain-stream': 0.32,
    },
    pans: { 'distant-thunder': -0.25, 'night-crickets': 0.3, 'singing-bowl': 0, 'mountain-stream': -0.15 },
  },
  {
    id: 'forest-breath',
    name: '森林深呼吸',
    tag: '自然放空',
    desc: '林间晨风 · 黄昏江浪 · 溪谷流水',
    mix: {
      'forest-breeze': 0.64,
      'dusk-river': 0.44,
      'mountain-stream': 0.36,
    },
  },
  {
    id: 'sunday-morning',
    name: '周日赖床',
    tag: '独处疗愈',
    desc: '早市蒸汽 · 林间晨风 · 屋檐细雨',
    mix: {
      'breakfast-steam': 0.56,
      'forest-breeze': 0.42,
      'balcony-rain': 0.24,
    },
  },
  {
    id: 'midnight-commute',
    name: '深夜赶路',
    tag: '独处疗愈',
    desc: '末班地铁 · 24H便利店 · 夜江微浪',
    mix: {
      'late-subway': 0.62,
      'midnight-konbini': 0.48,
      'dusk-river': 0.22,
    },
  },
  {
    id: 'island-deep-sleep',
    name: '海岛深睡夜',
    tag: '助眠小憩',
    desc: '深夜海浪 · 柔雾粉噪 · 竹院虫鸣',
    mix: {
      'ocean-night': 0.66,
      'deep-pink-sleep': 0.42,
      'night-crickets': 0.26,
    },
    pans: { 'ocean-night': 0, 'deep-pink-sleep': 0, 'night-crickets': 0.28 },
  },
  {
    id: 'snow-hearth-sleep',
    name: '雪夜壁炉好眠',
    tag: '助眠小憩',
    desc: '雪夜寒风 · 冬夜炉火 · 橘猫呼噜',
    mix: {
      'snow-wind': 0.56,
      'winter-hearth': 0.52,
      'night-cat-purr': 0.4,
    },
    pans: { 'snow-wind': -0.32, 'winter-hearth': 0.26, 'night-cat-purr': 0.1 },
  },
  {
    id: 'pine-campfire-camp',
    name: '松林篝火露营',
    tag: '自然放空',
    desc: '松林篝火 · 竹院虫鸣 · 溪谷流水',
    mix: {
      'campfire-woods': 0.62,
      'night-crickets': 0.44,
      'mountain-stream': 0.36,
    },
    pans: { 'campfire-woods': 0, 'night-crickets': 0.3, 'mountain-stream': -0.28 },
  },
  {
    id: 'cafe-flow-typing',
    name: '咖啡馆高效码字',
    tag: '深度专注',
    desc: '咖啡馆码字 · 阳台雨声 · 黑胶底噪',
    mix: {
      'keyboard-cafe': 0.58,
      'balcony-rain': 0.46,
      'vinyl-study': 0.3,
    },
    pans: { 'keyboard-cafe': 0.18, 'balcony-rain': -0.34, 'vinyl-study': 0 },
  },
  {
    id: 'altitude-brown-sleep',
    name: '万米机舱深睡舱',
    tag: '助眠小憩',
    desc: '机舱棕噪 · 柔雾粉噪 · 远雷深雨',
    mix: {
      'brown-noise-cabin': 0.62,
      'deep-pink-sleep': 0.42,
      'distant-thunder': 0.28,
    },
    pans: { 'brown-noise-cabin': 0, 'deep-pink-sleep': 0, 'distant-thunder': -0.25 },
  },
  {
    id: 'tent-rain-camp',
    name: '雨夜山野帐篷',
    tag: '助眠小憩',
    desc: '帐篷听雨 · 松林篝火 · 溪谷流水',
    mix: {
      'rain-on-tent': 0.64,
      'campfire-woods': 0.44,
      'mountain-stream': 0.32,
    },
    pans: { 'rain-on-tent': 0, 'campfire-woods': 0.24, 'mountain-stream': -0.3 },
  },
  {
    id: 'bamboo-courtyard-zen',
    name: '竹影风铃午茶',
    tag: '自然放空',
    desc: '山居竹铃 · 溪谷流水 · 檐下铜铃',
    mix: {
      'bamboo-wind-chime': 0.58,
      'mountain-stream': 0.46,
      'temple-chime': 0.28,
    },
    pans: { 'bamboo-wind-chime': 0.22, 'mountain-stream': -0.24, 'temple-chime': -0.1 },
  },
  {
    id: 'flight-focus-cabin',
    name: '高空航旅专注',
    tag: '深度专注',
    desc: '机舱棕噪 · 咖啡馆码字 · 旧馆钟摆',
    mix: {
      'brown-noise-cabin': 0.54,
      'keyboard-cafe': 0.46,
      'library-clock': 0.28,
    },
    pans: { 'brown-noise-cabin': 0, 'keyboard-cafe': 0.2, 'library-clock': -0.26 },
  },
];

export const ACOUSTIC_PRESETS: Record<
  AcousticPresetId,
  { label: string; icon: string; desc: string; warmth: number; reverb: number; bassBoost: number }
> = {
  studio: { label: '监听直出', icon: '🎧', desc: '通透原声、极低染色', warmth: 0, reverb: 0.12, bassBoost: 0 },
  cozy: { label: '暖绒木屋', icon: '🪵', desc: '柔和中高频与温润低频', warmth: 0.45, reverb: 0.28, bassBoost: 3.5 },
  sleep: { label: '枕边深眠', icon: '🌙', desc: '滤去高频刺耳感，厚实低频包裹', warmth: 0.72, reverb: 0.35, bassBoost: 4.5 },
  hall: { label: '空灵禅堂', icon: '🏛️', desc: '宽阔空间大厅混响与柔和泛音', warmth: 0.18, reverb: 0.68, bassBoost: 1.5 },
};

export const BREATH_PATTERNS: Record<
  BreathPatternId,
  { label: string; short: string; phases: Array<{ name: string; seconds: number }> }
> = {
  '4-4-6': {
    label: '4-4-6 放松减压',
    short: '4-4-6 放松',
    phases: [
      { name: '缓缓吸气 Inhale', seconds: 4 },
      { name: '轻柔屏息 Hold', seconds: 4 },
      { name: '彻底呼气 Exhale', seconds: 6 },
    ],
  },
  '4-7-8': {
    label: '4-7-8 经典助眠',
    short: '4-7-8 助眠',
    phases: [
      { name: '鼻腔吸气 Inhale', seconds: 4 },
      { name: '安神屏息 Hold', seconds: 7 },
      { name: '慢速呼气 Exhale', seconds: 8 },
    ],
  },
  box: {
    label: '4-4-4-4 箱式专注',
    short: '4-4-4-4 箱式',
    phases: [
      { name: '平稳吸气 Inhale', seconds: 4 },
      { name: '保持屏息 Hold', seconds: 4 },
      { name: '匀速呼气 Exhale', seconds: 4 },
      { name: '静息停顿 Rest', seconds: 4 },
    ],
  },
};

export function getTimeOfDayRecommendation(hour = new Date().getHours()): {
  greeting: string;
  hint: string;
  preset: SceneRecipe;
  suggestSleepTheme: boolean;
} {
  const find = (id: string) => BUILTIN_PRESETS.find((p) => p.id === id) || BUILTIN_PRESETS[0];
  if (hour >= 5 && hour < 10) {
    return {
      greeting: '早安 · 晨光唤醒',
      hint: '清晨微风与热豆浆蒸汽，温柔开启新的一天',
      preset: find('sunday-morning'),
      suggestSleepTheme: false,
    };
  }
  if (hour >= 10 && hour < 17) {
    return {
      greeting: '午间 · 高效心流',
      hint: '咖啡馆轻敲键盘与窗外细雨，快速进入深度专注',
      preset: find('cafe-flow-typing'),
      suggestSleepTheme: false,
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      greeting: '傍晚 · 放空归途',
      hint: '古寺铜铃与林间微风，卸下一整天的喧嚣与疲惫',
      preset: find('temple-zen'),
      suggestSleepTheme: false,
    };
  }
  return {
    greeting: '深夜 · 枕边好眠',
    hint: '海浪远涛或雷雨深睡舱，搭配琥珀护眼助你安然入梦',
    preset: hour >= 23 || hour < 5 ? find('island-deep-sleep') : find('deep-sleep-thunder'),
    suggestSleepTheme: true,
  };
}

export function mapPointToGeoString(x: number, y: number): string {
  const latBase = 31.236 + ((560 - y) / 560) * 0.018;
  const lngBase = 121.472 + (x / 960) * 0.026;
  const fmt = (val: number) => {
    const d = Math.floor(val);
    const mFloat = (val - d) * 60;
    const m = Math.floor(mFloat);
    const s = Math.floor((mFloat - m) * 60);
    return `${d}°${String(m).padStart(2, '0')}′${String(s).padStart(2, '0')}″`;
  };
  return `${fmt(latBase)}N · ${fmt(lngBase)}E`;
}
