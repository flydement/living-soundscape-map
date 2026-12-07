import type { SceneRecipe, SoundscapeTrack, TrackCategory } from '../types';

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
];

export const BUILTIN_PRESETS: SceneRecipe[] = [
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
    id: 'forest-breath',
    name: '森林深呼吸',
    tag: '自然放空',
    desc: '林间晨风 · 黄昏江浪 · 远蝉微风',
    mix: {
      'forest-breeze': 0.68,
      'dusk-river': 0.48,
      'afternoon-fan': 0.22,
    },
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
];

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
