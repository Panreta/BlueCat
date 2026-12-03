import chinaGeo from './data/china-provinces.json';
import usGeo from './data/us-states.json';

// Provinces / states. local = Chinese name or US postal code. Boundaries: Natural Earth 1:50m (public domain);
// Hong Kong and Macau have no boundary at this scale and appear as cities only.
const p = (name, local, type, capital, about) => ({ name, local, type, capital, about });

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
  'United States of America': [
    p('Alabama', 'AL', 'State', 'Montgomery', 'Deep South state central to the civil rights movement, with Gulf beaches and Huntsville\'s rocket history.'),
    p('Alaska', 'AK', 'State', 'Juneau', 'The largest state by far: glaciers, Denali, Arctic tundra, bears and Alaska Native cultures.'),
    p('Arizona', 'AZ', 'State', 'Phoenix', 'Desert state of the Grand Canyon, saguaro cactus, Sedona\'s red rocks and the Navajo Nation.'),
    p('Arkansas', 'AR', 'State', 'Little Rock', 'The Ozark mountains, hot springs, and the birthplace of Walmart.'),
    p('California', 'CA', 'State', 'Sacramento', 'Most populous state: Hollywood, Silicon Valley, Yosemite, and a coast from redwoods to beaches.'),
    p('Colorado', 'CO', 'State', 'Denver', 'The highest state, with Rocky Mountain peaks, ski towns and outdoor culture.'),
    p('Connecticut', 'CT', 'State', 'Hartford', 'Small New England state of coastal towns, Yale University and insurance companies.'),
    p('Delaware', 'DE', 'State', 'Dover', '"The First State" to ratify the Constitution, and home to many companies\' legal headquarters.'),
    p('District of Columbia', 'DC', 'Federal district', 'Washington', 'The national capital, outside any state: the White House, Capitol and Smithsonian museums.'),
    p('Florida', 'FL', 'State', 'Tallahassee', 'Peninsula of beaches, theme parks, the Everglades and strong Cuban and Caribbean influence.'),
    p('Georgia', 'GA', 'State', 'Atlanta', 'Southern state of peaches, historic Savannah, and Atlanta\'s civil rights and music history.'),
    p('Hawaii', 'HI', 'State', 'Honolulu', 'Pacific island chain with Native Hawaiian culture, volcanoes, surfing and Pearl Harbor.'),
    p('Idaho', 'ID', 'State', 'Boise', 'Rugged mountains, wild rivers and famous potatoes.'),
    p('Illinois', 'IL', 'State', 'Springfield', '"Land of Lincoln": Chicago on Lake Michigan and vast prairie farmland.'),
    p('Indiana', 'IN', 'State', 'Indianapolis', 'Midwestern state of the Indy 500, college basketball and Lake Michigan dunes.'),
    p('Iowa', 'IA', 'State', 'Des Moines', 'Corn country and the first stop in presidential campaigns.'),
    p('Kansas', 'KS', 'State', 'Topeka', 'Wheat-field plains in the very middle of the country; the setting of The Wizard of Oz.'),
    p('Kentucky', 'KY', 'State', 'Frankfort', 'Bourbon, bluegrass music, horse racing and the Kentucky Derby.'),
    p('Louisiana', 'LA', 'State', 'Baton Rouge', 'French and Creole heritage, bayous, jazz, Cajun food and Mardi Gras.'),
    p('Maine', 'ME', 'State', 'Augusta', 'Rocky Atlantic coast, lighthouses, lobster and the northeastern forests.'),
    p('Maryland', 'MD', 'State', 'Annapolis', 'Chesapeake Bay state of blue crabs, Baltimore\'s harbour and DC suburbs.'),
    p('Massachusetts', 'MA', 'State', 'Boston', 'Where the American Revolution began; Harvard, MIT, Cape Cod and New England history.'),
    p('Michigan', 'MI', 'State', 'Lansing', 'Two peninsulas on the Great Lakes, birthplace of the auto industry and Motown.'),
    p('Minnesota', 'MN', 'State', 'Saint Paul', '"Land of 10,000 Lakes" with cold winters and Scandinavian heritage.'),
    p('Mississippi', 'MS', 'State', 'Jackson', 'The Mississippi Delta, birthplace of the blues.'),
    p('Missouri', 'MO', 'State', 'Jefferson City', 'St. Louis\'s Gateway Arch, Kansas City barbecue and jazz.'),
    p('Montana', 'MT', 'State', 'Helena', '"Big Sky Country": Glacier National Park, ranches and the northern Rockies.'),
    p('Nebraska', 'NE', 'State', 'Lincoln', 'Great Plains state of cattle, corn and the Oregon Trail.'),
    p('Nevada', 'NV', 'State', 'Carson City', 'Desert state of Las Vegas casinos, Lake Tahoe and silver-mining history.'),
    p('New Hampshire', 'NH', 'State', 'Concord', '"Live Free or Die": the White Mountains and the first presidential primary.'),
    p('New Jersey', 'NJ', 'State', 'Trenton', 'Densely populated state between New York and Philadelphia, with the Jersey Shore.'),
    p('New Mexico', 'NM', 'State', 'Santa Fe', 'Pueblo and Hispanic cultures, adobe towns, chile peppers and desert landscapes.'),
    p('New York', 'NY', 'State', 'Albany', 'New York City plus upstate forests, the Adirondacks, the Hudson Valley and Niagara Falls.'),
    p('North Carolina', 'NC', 'State', 'Raleigh', 'Blue Ridge Mountains, the Outer Banks, barbecue, and where the Wright brothers first flew.'),
    p('North Dakota', 'ND', 'State', 'Bismarck', 'Northern plains, badlands, and the Theodore Roosevelt National Park.'),
    p('Ohio', 'OH', 'State', 'Columbus', 'Industrial Midwest state of Cleveland, Cincinnati and the Rock and Roll Hall of Fame.'),
    p('Oklahoma', 'OK', 'State', 'Oklahoma City', 'Plains state with the largest number of Native American nations, cattle and oil.'),
    p('Oregon', 'OR', 'State', 'Salem', 'Pacific Northwest of forests, Crater Lake, a rugged coast and Portland\'s food scene.'),
    p('Pennsylvania', 'PA', 'State', 'Harrisburg', 'Where the Declaration of Independence was signed; Philadelphia, Pittsburgh and Amish country.'),
    p('Rhode Island', 'RI', 'State', 'Providence', 'The smallest state: Newport\'s mansions and a long sailing tradition.'),
    p('South Carolina', 'SC', 'State', 'Columbia', 'Historic Charleston, Lowcountry cuisine, Gullah culture and Atlantic beaches.'),
    p('South Dakota', 'SD', 'State', 'Pierre', 'Mount Rushmore, the Black Hills, Badlands and Lakota lands.'),
    p('Tennessee', 'TN', 'State', 'Nashville', 'Music state: Nashville\'s country, Memphis blues and Elvis, and the Great Smoky Mountains.'),
    p('Texas', 'TX', 'State', 'Austin', 'Second-largest and second most populous state: cowboys, oil, Tex-Mex and big cities.'),
    p('Utah', 'UT', 'State', 'Salt Lake City', 'Red-rock national parks like Zion and Arches, and the home of the Latter-day Saints church.'),
    p('Vermont', 'VT', 'State', 'Montpelier', 'Green Mountains, maple syrup, autumn colours and small farms.'),
    p('Virginia', 'VA', 'State', 'Richmond', 'Jamestown, the first permanent English colony; birthplace of many early presidents.'),
    p('Washington', 'WA', 'State', 'Olympia', 'Seattle\'s tech and coffee, Mount Rainier and Pacific rainforests.'),
    p('West Virginia', 'WV', 'State', 'Charleston', 'Appalachian mountains, coal-mining history and whitewater rivers.'),
    p('Wisconsin', 'WI', 'State', 'Madison', '"America\'s Dairyland": cheese, beer, and Lake Michigan shores.'),
    p('Wyoming', 'WY', 'State', 'Cheyenne', 'Least populous state, with Yellowstone, the Grand Tetons and cowboy culture.'),
  ],
};

const tag = (geo, country) => geo.features.map((f) => ({ ...f, properties: { ...f.properties, country, province: true } }));
const provinceFeatures = {
  China: tag(chinaGeo, 'China'),
  'United States of America': tag(usGeo, 'United States of America'),
};

export const provinceShapesFor = (country) => provinceFeatures[country] ?? [];
export const allProvinceShapes = Object.values(provinceFeatures).flat();
// Countries drawn as provinces: the country itself never lights up, its provinces do.
export const hasProvinceShapes = (country) => country in provinceFeatures;
export const provincesFor = (country) => PROVINCES[country] ?? [];
export const provinceInfo = (country, name) => provincesFor(country).find((p) => p.name === name);
