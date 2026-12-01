const school = {
  title: ['成都理工大学', 'Chengdu University of Technology'],
  url: 'https://www.cdut.edu.cn/info/1061/22207.htm',
};
const jialingReport = {
  title: ['上卷《地形》影印本', 'Scanned first volume, Landforms'],
  url: 'https://commons.wikimedia.org/wiki/File:SSID-13281475_嘉陵江流域地理考察報告_上.pdf',
};
const xikangBook = {
  title: ['《西康地质调查旅行记》影印本', 'Scanned field account of Xikang'],
  url: 'https://commons.wikimedia.org/wiki/File:NLC416-02jh003977-77589_西康地質調查旅行記.pdf',
};
const taiwanMap = {
  title: ['Asia Bookroom 书目', 'Asia Bookroom catalogue'],
  url: 'https://www.asiabookroom.com/pages/books/215871/li-chengsan/taiwan-ditu-taiwan-map',
};

const labels = {
  artist: ['绘者', 'Artist'], year: ['年份', 'Year'], type: ['类型', 'Medium'],
  place: ['地点', 'Place'], person: ['人物', 'Subject'], credit: ['图像提供', 'Image credit'],
  author: ['作者', 'Author'], publisher: ['出版机构', 'Publisher'],
  published: ['出版年份', 'Published'], sourceBook: ['书名', 'Publication'],
  plate: ['图版', 'Plate'], editor: ['主编', 'Editor-in-chief'], textEditor: ['编辑', 'Editor'],
};
const li = ['李承三', 'Li Chengsan'];
const group = ['合影', 'Group photograph'];
const photo = ['历史照片', 'Photograph'];
const schoolArchive = ['成都理工大学档案馆', 'Chengdu University of Technology Archives'];
const centenary = ['校报百年诞辰纪念专辑', 'University centenary commemorative issue'];
const chongqingUniversity = ['重庆大学', 'Chongqing University'];
const instituteName = ['中国地理研究所', 'Institute of Geography of China'];

function exhibitionItem(id, file, [width, height], title, alt, source, details) {
  const stem = file.replace(/\.[a-z]+$/, '');
  return { id, file, width, height, title, alt, source, details, thumb: stem + '-thumb.webp', preview: stem + '-grid.webp' };
}
function universityItem(id, size, title, alt, details) {
  return exhibitionItem(id, id + '.webp', size, title, alt, school, details);
}
function fieldBookItem(id, size, title, alt, plate) {
  return exhibitionItem(id, id + '.webp', size, title, alt, xikangBook, [
    ['author', li], ['published', '1941'], ['sourceBook', ['西康地质调查旅行记', 'A Geological Journey in Xikang']], ['plate', plate],
  ]);
}

const items = [
  exhibitionItem('jialing', 'jialing-1946.png', [1269, 604],
    ['嘉陵江多级阶地图', 'Terraces along the Jialing River'],
    ['李承三以线条画出阆中廖家山一带阶梯状的河岸，右下方有他的签名。', 'Li’s signed drawing of the river and its stepped terraces at Liaojiashan, Langzhong.'],
    school, [['artist', li], ['year', '1946'], ['type', ['地形手绘图', 'Landform drawing']], ['place', ['四川阆中 · 廖家山附近', 'Near Liaojiashan, Langzhong, Sichuan']]]),
  exhibitionItem('cover', 'jialing-cover.jpg', [973, 1500],
    ['《嘉陵江流域地理考察报告》封面', 'Cover of the Jialing River basin survey'],
    ['考察报告上卷《地形》的封面。', 'Printed Chinese cover of the first volume on landforms.'],
    jialingReport, [['author', ['李承三等', 'Li Chengsan and colleagues']], ['published', '1946'], ['type', ['书籍封面', 'Book cover']], ['publisher', instituteName]]),
  exhibitionItem('title', 'jialing-title.jpg', [973, 1500],
    ['《嘉陵江流域地理考察报告》英文题页', 'English title page of the Jialing survey'],
    ['嘉陵江考察报告英文题页上的书名和出版信息。', 'English title and publication details of the Jialing River basin survey.'],
    jialingReport, [['author', ['李承三等', 'Li Chengsan and colleagues']], ['published', '1946'], ['type', ['书籍题页', 'Title page']], ['publisher', instituteName]]),
  exhibitionItem('field', 'field-songpan.jpg', [640, 853],
    ['李承三在松潘考察', 'Fieldwork in Songpan'],
    ['李承三在四川松潘考察时的留影。', 'Li Chengsan outdoors during his fieldwork in Songpan.'],
    school, [['person', li], ['place', ['四川松潘', 'Songpan, Sichuan']], ['type', photo], ['credit', ['李现', 'Li Xian']]]),
  exhibitionItem('model', 'model-1954.jpg', [592, 427],
    ['制作地质构造模型', 'Making a structural geology model'],
    ['李承三在右侧伸手指向地质构造模型。', 'Li stands on the right with his hand extended over a structural geology model.'],
    school, [['person', li], ['year', '1954'], ['type', ['工作照片', 'Photograph at work']], ['place', chongqingUniversity]]),
  exhibitionItem('portrait', 'portrait-1951.jpg', [502, 647],
    ['李承三肖像', 'Portrait of Li Chengsan'],
    ['1951年在重庆拍摄的李承三正面肖像。', 'Portrait of Li Chengsan taken in Chongqing in 1951.'],
    school, [['person', li], ['year', '1951'], ['type', ['人物肖像', 'Portrait photograph']], ['place', ['重庆', 'Chongqing']]]),
  universityItem('expedition', [700, 534], ['贡嘎山考察队营地', 'The Gongga expedition camp'],
    ['1930年，考察队成员在营地帐篷前合影。', 'Members of the 1930 expedition gathered outside their tent.'],
    [['year', '1930'], ['type', group], ['place', ['贡嘎山考察途中', 'Gongga expedition']], ['credit', ['《木雅贡噶》', 'Minya Gongkar']]]),
  fieldBookItem('xikang-title', [1151, 1650], ['《西康地质调查旅行记》题页', 'Title page of the Xikang field account'],
    ['记载书名、作者和出版者的竖排中文题页。', 'A Chinese title page gives the title, author and publisher.'], ['题页', 'Title page']),
  fieldBookItem('xikang-neijiang', [979, 608], ['内江附近地形', 'Terrain near Neijiang'],
    ['内江附近山地与聚落的印刷线描图。', 'A print of the hills and settlements near Neijiang.'], ['第3页 · 图一', 'Page 3 · figure 1']),
  fieldBookItem('xikang-glacier', [959, 576], ['打箭炉冰川', 'Glacier at Dajianlu'],
    ['图二以线条标出谷壁、山脊与冰川所在的谷地。', 'An illustration of the glacier valley, enclosing slopes and mountain ridges.'], ['第81页 · 图二', 'Page 81 · figure 2']),
  fieldBookItem('xikang-map', [996, 1582], ['磨西面地形图', 'Topographic map of Moximian'],
    ['考察书中印出的磨西面地形图。', 'A topographic map reproduced in the field account.'], ['第83页 · 图三', 'Page 83 · figure 3']),
  fieldBookItem('xikang-ice', [691, 419], ['海螺沟冰川上的冰面岩块', 'A rock on the surface of Hailuogou Glacier'],
    ['图四描绘海螺沟冰面上的一块大石。', 'A plate illustrating a boulder on Hailuogou Glacier.'], ['第88页 · 图四', 'Page 88 · figure 4']),
  fieldBookItem('xikang-hailuogou', [1074, 1598], ['海螺沟冰川全景', 'Panoramic view of Hailuogou Glacier'],
    ['海螺沟冰川和谷壁的全景图版。', 'A plate showing Hailuogou Glacier between its valley walls.'], ['第89页 · 图五', 'Page 89 · figure 5']),
  fieldBookItem('xikang-daxiangling', [959, 869], ['大相岭风景', 'Landscape at Daxiangling'],
    ['山岭与谷地的全景线描图。', 'A line drawing looking across a valley towards the mountain ridges.'], ['第91页 · 图六', 'Page 91 · figure 6']),
  universityItem('institute', [547, 520], ['中国地理研究所成立纪念合影', 'The founding of the Institute of Geography'],
    ['1940年研究所成立之际，成员们在台阶上合影。', 'Members stand together on the steps in a 1940 founding photograph.'],
    [['year', '1940'], ['type', group], ['credit', ['NIGLAS云党建', 'NIGLAS']]]),
  exhibitionItem('taiwan-map', 'taiwan-map.webp', [800, 1129], ['《台湾地图》', 'Map of Taiwan'],
    ['长幅印刷地图，呈现台湾岛及周边海域。', 'Printed map showing Taiwan and its surrounding waters.'],
    taiwanMap, [['editor', li], ['textEditor', ['王锡光', 'Wang Xiguang']], ['published', ['1945年1月', 'January 1945']], ['type', ['印刷地图', 'Printed map']]]),
  universityItem('chongqing', [1027, 676], ['重庆大学合影', 'A group at Chongqing University'],
    ['1949年在重庆大学拍摄的合影，李承三在前排左四。', 'Li Chengsan is fourth from the left in the front row of this 1949 group.'],
    [['year', '1949'], ['place', chongqingUniversity], ['type', group], ['credit', centenary]]),
  universityItem('oil-class', [686, 447], ['石油班第五小组毕业合影', 'Graduates of the fifth petroleum group'],
    ['李承三与石油班第五小组毕业生合影，前排左三为李承三。', 'Li Chengsan, third from the left in front, poses with graduates.'],
    [['year', ['1954年5月', 'May 1954']], ['place', chongqingUniversity], ['type', group], ['credit', centenary]]),
  universityItem('faculty', [489, 354], ['重庆大学地质系师生', 'Faculty and students of the geology department'],
    ['重庆大学地质系师生的集体照，李承三在后排。', 'Faculty and students of Chongqing University’s geology department, with Li in the back row.'],
    [['person', ['地质系师生', 'Geology faculty and students']], ['place', chongqingUniversity], ['type', group]]),
  universityItem('students', [1268, 951], ['李承三与第一班研究生', 'Li with his first group of graduate students'],
    ['李承三与研究生在台阶上合影，徐开礼、童崇光在前排。', 'Li and his graduate students on a stairway, with Xu Kaili and Tong Chongguang in front.'],
    [['person', ['李承三、徐开礼、童崇光等', 'Li Chengsan, Xu Kaili, Tong Chongguang and others']], ['type', group]]),
  universityItem('founding', [803, 586], ['建校初期的校舍', 'The campus in its early years'],
    ['从高处俯瞰成都地质勘探学院校园与道路。', 'An elevated view over the early campus and roads of the Chengdu Institute of Geological Exploration.'],
    [['place', ['成都地质勘探学院', 'Chengdu Institute of Geological Exploration']], ['type', photo], ['credit', schoolArchive]]),
  universityItem('campus', [824, 725], ['成都地质勘探学院校门', 'At the entrance to the institute'],
    ['旧校门前的人们与一侧的校名牌。', 'People gather at the original entrance, beside the sign bearing the institute’s name.'],
    [['place', ['成都地质勘探学院', 'Chengdu Institute of Geological Exploration']], ['type', photo], ['credit', schoolArchive]]),
  universityItem('outdoor-class', [890, 609], ['露天教室', 'An outdoor classroom'],
    ['校史照片中，学生们在室外听课。', 'An archival photograph of students studying outdoors.'],
    [['place', ['成都地质勘探学院', 'Chengdu Institute of Geological Exploration']], ['type', photo], ['credit', schoolArchive]]),
  universityItem('three-gorges', [1094, 786], ['三峡考察后的汉口合影', 'At Hankou after the Three Gorges survey'],
    ['中外科学家结束三峡考察后合影，李承三站在中排。', 'Chinese and international scientists photographed after surveying the Three Gorges, with Li in the middle row.'],
    [['year', ['1956年10月10日', '10 October 1956']], ['place', ['汉口', 'Hankou']], ['type', group], ['credit', centenary]]),
  universityItem('textbook', [646, 861], ['《构造地质学及地质制图学》', 'Structural Geology and Geological Mapping'],
    ['《构造地质学及地质制图学》的书影。', 'The cover of the textbook on structural geology and geological mapping.'],
    [['editor', ['徐开礼', 'Xu Kaili']], ['type', ['教材封面', 'Textbook cover']]]),
  universityItem('pavilion', [1033, 1377], ['承三亭', 'Chengsan Pavilion'],
    ['成都理工大学慧园中纪念李承三的亭子。', 'The pavilion commemorating Li Chengsan in Hui Garden on campus.'],
    [['place', ['成都理工大学慧园', 'Hui Garden, Chengdu University of Technology']], ['type', ['校园照片', 'Campus photograph']]]),
  universityItem('centenary-issue', [662, 883],
    ['纪念李承三教授诞辰100周年专辑', 'Special issue marking the centenary of Li’s birth'],
    ['成都理工学院学报1998年第2期封面，上有专辑题名。', 'Cover of the college journal, volume 25, issue 2, bearing the title of the centenary special issue.'],
    [['published', '1998'], ['sourceBook', ['成都理工学院学报', 'Journal of Chengdu University of Technology']], ['type', ['期刊封面', 'Journal cover']]]),
];

function localize(item, languageIndex) {
  const choose = value => Array.isArray(value) ? value[languageIndex] : value;
  return {
    ...item,
    title: choose(item.title),
    alt: choose(item.alt),
    details: item.details.map(([key, value]) => [choose(labels[key]), choose(value)]),
    source: [choose(item.source.title), item.source.url],
  };
}

export const collection = items.map(item => localize(item, 0));
const englishCollection = items.map(item => localize(item, 1));
export function getCollection(language = 'zh') {
  return language === 'en' ? englishCollection : collection;
}
