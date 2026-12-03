import chinaGeo from './data/china-provinces.json';

// Provincial-level divisions. Boundaries: Natural Earth 1:50m (public domain); Hong Kong and Macau have no
// boundary at this scale and appear as cities only.
const p = (name, zh, type, capital, about) => ({ name, zh, type, capital, about });

export const PROVINCES = {
  China: [
    p('Beijing', '北京', 'Municipality', 'Beijing', 'The national capital: imperial palaces, hutongs, and the Great Wall at its northern edge.'),
    p('Tianjin', '天津', 'Municipality', 'Tianjin', 'Port city next to Beijing, with European concession-era streets and a crosstalk comedy tradition.'),
    p('Shanghai', '上海', 'Municipality', 'Shanghai', 'China\'s largest city and financial centre at the mouth of the Yangtze.'),
    p('Chongqing', '重庆', 'Municipality', 'Chongqing', 'Huge mountainous municipality on the upper Yangtze, known for hotpot and its layered cityscape.'),
    p('Hebei', '河北', 'Province', 'Shijiazhuang', 'Surrounds Beijing and Tianjin; holds long stretches of the Great Wall and the Qing summer resort at Chengde.'),
    p('Shanxi', '山西', 'Province', 'Taiyuan', 'Coal-rich loess plateau with the walled town of Pingyao, Buddhist Mount Wutai, and a deep love of vinegar.'),
    p('Inner Mongolia', '内蒙古', 'Autonomous region', 'Hohhot', 'Vast grasslands and deserts along the Mongolian border; Mongolian culture, yurts and Naadam games.'),
    p('Liaoning', '辽宁', 'Province', 'Shenyang', 'Northeastern industrial heartland; Shenyang\'s Mukden Palace was the early Qing court, and Dalian is on the coast.'),
    p('Jilin', '吉林', 'Province', 'Changchun', 'Borders North Korea; Changbai Mountain\'s Heaven Lake and the Korean-Chinese community of Yanbian.'),
    p('Heilongjiang', '黑龙江', 'Province', 'Harbin', 'Northernmost province on the Amur River: Russian-influenced Harbin and long, icy winters.'),
    p('Jiangsu', '江苏', 'Province', 'Nanjing', 'Wealthy Yangtze-delta province of canal towns, the Grand Canal and Suzhou\'s classical gardens.'),
    p('Zhejiang', '浙江', 'Province', 'Hangzhou', 'Coastal province of West Lake, Longjing tea, water towns like Wuzhen, and the trading city of Yiwu.'),
    p('Anhui', '安徽', 'Province', 'Hefei', 'Home of Huangshan (Yellow Mountain) and the white-walled Hui villages of Xidi and Hongcun.'),
    p('Fujian', '福建', 'Province', 'Fuzhou', 'Mountainous coast facing Taiwan: Hakka tulou roundhouses, oolong tea and the Minnan language.'),
    p('Jiangxi', '江西', 'Province', 'Nanchang', 'Jingdezhen\'s porcelain kilns, Mount Lushan, and Jinggangshan from revolutionary history.'),
    p('Shandong', '山东', 'Province', 'Jinan', 'Birthplace of Confucius at Qufu, sacred Mount Tai, and the seaside city of Qingdao.'),
    p('Henan', '河南', 'Province', 'Zhengzhou', 'Cradle of Chinese civilisation on the Yellow River: Luoyang, Kaifeng, Shaolin Temple and the Longmen Grottoes.'),
    p('Hubei', '湖北', 'Province', 'Wuhan', 'Central Yangtze province with the Three Gorges Dam and the Taoist Wudang Mountains.'),
    p('Hunan', '湖南', 'Province', 'Changsha', 'Fiery cuisine, Zhangjiajie\'s sandstone pillars, and Shaoshan, Mao Zedong\'s birthplace.'),
    p('Guangdong', '广东', 'Province', 'Guangzhou', 'Most populous province and export powerhouse; Cantonese language and food, Guangzhou and Shenzhen.'),
    p('Guangxi', '广西', 'Autonomous region', 'Nanning', 'Home of the Zhuang people, China\'s largest minority; karst scenery around Guilin and Yangshuo.'),
    p('Hainan', '海南', 'Province', 'Haikou', 'Tropical island province with Sanya\'s beaches and a free-trade port.'),
    p('Sichuan', '四川', 'Province', 'Chengdu', 'Fertile basin of spicy food, giant pandas, Jiuzhaigou Valley and the Leshan Giant Buddha.'),
    p('Guizhou', '贵州', 'Province', 'Guiyang', 'Mountainous karst province of Miao and Dong villages, Huangguoshu Waterfall and Moutai liquor.'),
    p('Yunnan', '云南', 'Province', 'Kunming', 'China\'s most ethnically diverse province: Lijiang, Dali, Shangri-La and Pu\'er tea.'),
    p('Tibet', '西藏', 'Autonomous region', 'Lhasa', 'High plateau averaging over 4,000 m: Tibetan Buddhist culture and the north face of Everest.'),
    p('Shaanxi', '陕西', 'Province', 'Xi\'an', 'Seat of the Qin, Han and Tang dynasties: the Terracotta Army and the start of the Silk Road.'),
    p('Gansu', '甘肃', 'Province', 'Lanzhou', 'Long Silk Road corridor: Dunhuang\'s Mogao Caves, Jiayuguan fort, and Lanzhou beef noodles.'),
    p('Qinghai', '青海', 'Province', 'Xining', 'On the Tibetan Plateau: Qinghai Lake and the sources of the Yangtze and Yellow rivers.'),
    p('Ningxia', '宁夏', 'Autonomous region', 'Yinchuan', 'Small Yellow River region, home of the Hui Muslim community, the Western Xia tombs and new vineyards.'),
    p('Xinjiang', '新疆', 'Autonomous region', 'Ürümqi', 'China\'s largest region: deserts, the Tianshan range, oasis cities like Kashgar and Turpan, and Uyghur culture.'),
    p('Hong Kong', '香港', 'Special administrative region', 'Hong Kong', 'Former British colony with its own legal system and currency; Cantonese and English are official.'),
    p('Macau', '澳门', 'Special administrative region', 'Macau', 'Former Portuguese colony: Portuguese–Chinese architecture, egg tarts, and casinos.'),
  ],
};

const provinceFeatures = {
  China: chinaGeo.features.map((f) => ({ ...f, properties: { ...f.properties, country: 'China', province: true } })),
};

export const provinceShapesFor = (country) => provinceFeatures[country] ?? [];
export const allProvinceShapes = Object.values(provinceFeatures).flat();
// Countries drawn as provinces: the country itself never lights up, its provinces do.
export const hasProvinceShapes = (country) => country in provinceFeatures;
export const provincesFor = (country) => PROVINCES[country] ?? [];
export const provinceInfo = (country, name) => provincesFor(country).find((p) => p.name === name);
