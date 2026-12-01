const universityProfile = 'https://www.cdut.edu.cn/info/1061/22207.htm';
const universityHistory = 'https://xsg.cdut.edu.cn/info/1007/1073.htm';
const riverReappraisal = 'https://xbzrkx.cdut.edu.cn/cn/article/pdf/preview/d5c15f12-869f-4e2f-8985-08de579dbcfc.pdf';
const riverReport = 'https://commons.wikimedia.org/wiki/File:SSID-13281475_嘉陵江流域地理考察報告_上.pdf';
const fieldAccount = 'https://commons.wikimedia.org/wiki/File:NLC416-02jh003977-77589_西康地質調查旅行記.pdf';

const archiveFilms = {
  classroom: {
    id: 'classroom-chapter',
    title: ['手里的地层', 'Layers in hand'],
    stops: [
      ['model', '1954年，李承三在重庆大学制作地质构造模型。', 'Li Chengsan making a structural geology model at Chongqing University in 1954.'],
      ['oil-class', '1954年5月，他和石油班第五小组的毕业生合影。', 'In May 1954, he joined graduating students from Group Five of the petroleum class for this photograph.'],
      ['portrait', '这张肖像摄于1951年的重庆，当时他在重庆大学地质系任教。', 'This portrait was taken in Chongqing in 1951, when Li was teaching in the university’s geology department.'],
    ],
  },
  river: {
    id: 'river-chapter',
    title: ['嘉陵江的旧河岸', 'The old banks of the Jialing'],
    stops: [
      ['institute', '1940年，中国地理研究所在重庆北碚成立。李承三负责自然地理组。', 'The Institute of Geography was founded at Beibei, Chongqing, in 1940. Li headed its physical geography group.'],
      ['jialing', '沿李承三手绘的线条，看阆中廖家山附近河岸的高度变化。', 'Follow Li’s drawing to see the successive levels of the banks near Liaojia Mountain in Langzhong.'],
      ['cover', '1946年出版的调查报告上卷专讲地形，收录了实地绘成的图件。', 'The first volume of the survey, published in 1946, used drawings made in the field to describe the basin’s landforms.'],
    ],
  },
};

const editions = [
  {
    id: 'people-chapter', number: 'I', color: 'var(--ex-purple)', leadItem: 'portrait', heroItem: 'students',
    title: ['人物介绍', 'Meet Li Chengsan'],
    lines: [['人物', '介绍'], ['Meet', 'Li Chengsan']],
    intro: ['李承三，号继五，1899年5月生于河北涉县郭口村。作为地质学家、地理学家，他考察过贡嘎山的冰川，也追踪过嘉陵江旧时的河道。1956年，他来到成都，参与创办今天的成都理工大学。', 'Li Chengsan, also known as Jiwu, was born in May 1899 in Guokou village, She County, Hebei. A geologist and geographer, he studied the glaciers of Mount Gongga and the former course of the Jialing River. In 1956 he came to Chengdu to help establish the college that became Chengdu University of Technology.'],
    posterLines: [['先生', '与学生'], ['Teacher', 'and students']],
    posterIntro: ['这张合影里，徐开礼和童崇光坐在前排，李承三在他们身后。两人后来也做了老师。回忆起自己第一次备课、第一次带实习，他们都提到了这位先生。', 'Xu Kaili and Tong Chongguang sit in the front row of this photograph, with Li Chengsan behind them. Both became teachers. When they recalled preparing their first lectures and leading their first field trips, Li figured in both stories.'],
    stops: [
      ['portrait', '1951年，李承三在重庆留下这张肖像。', 'Li sat for this portrait in Chongqing in 1951.'],
      ['students', '徐开礼和童崇光坐在前排，留下这张师生合影。', 'Xu Kaili and Tong Chongguang are in the front row of this group portrait.'],
    ],
    sections: [
      {
        heading: ['开封一间宿舍', 'Roommates in Kaifeng'],
        paragraphs: [
          ['李承三幼时帮家里干农活，断断续续上过私塾。1918年考入开封一中，入学考试得了第四名，开课才发现有许多功课跟不上。同住的几个同学便在课后替他补习。在同学的帮助下，他读完了中学。', 'As a boy Li worked on the family farm and attended a village school when circumstances allowed. He came fourth in the entrance examination for a middle school in Kaifeng in 1918. Once lessons began, however, he struggled to keep up. His roommates helped him catch up after class. With their help, he completed his schooling in Kaifeng.'],
          ['求学的路后来又断过一次。辗转学矿业期间，他曾回涉县一所小学教书。1927年，他进入河南大学地质系。第二年毕业时，他从涉县的小学教师成了一名地质调查工作者。', 'His studies were interrupted again while he was training in mining. He returned to She County and taught in a primary school before entering the geology department at Henan University in 1927. After graduating the following year, the former primary school teacher began working on geological surveys.'],
        ],
      },
      {
        heading: ['一位老师，两代同行人', 'Learning and working side by side'],
        paragraphs: [
          ['在柏林，施蒂勒指导李承三研究地层的次序和构造。李承三回国后到中央大学任教。1938年，他和刚毕业的郭令智随调查团进入川西，在康定、道孚一带考察。第二年发表的冰川地形研究上，两个人的名字并排印在一起。', 'In Berlin, Hans Stille supervised Li’s work on the succession and structure of rock strata. Li returned to China to teach at National Central University. In 1938 he and the newly graduated Guo Lingzhi joined a survey in western Sichuan. The next year their names appeared together on a paper about glacial landforms near Kangding and Daofu.'],
          ['1940年郭令智又和他一起走进嘉陵江流域。学生、队友、合著者，是郭令智与他先后有过的三层关系。照片能记下同框的一刻，研究报告上的署名则让人看见，两人曾怎样一起工作。', 'Guo joined Li again in 1940 to survey the Jialing River basin. He had been Li’s student and became both a fellow surveyor and a co-author. A group photograph records a moment together. The names on their papers trace a longer working relationship.'],
        ], item: 'institute',
      },
    ],
    sources: [['成都理工大学《攀登志》李承三专文', 'The university’s profile of Li Chengsan', universityProfile]],
  },
  {
    id: 'life-chapter', number: 'II', color: '#4596FF', leadItem: 'field', heroItem: 'jialing',
    title: ['生平时间线', 'A life in time'],
    lines: [['生平', '时间线'], ['A life', 'in time']],
    intro: ['从涉县的村塾出发，他到过柏林，也走进过贡嘎山和嘉陵江的河谷。循着年份，可以看见这些相距甚远的地方怎样接成了一个人的一生。', 'His journey began in a village school in She County and took him to Berlin, Mount Gongga and the valleys of the Jialing River. Follow the years to see how these far-flung places came to make up one life.'],
    posterLines: [['沿江', '而行'], ['Along', 'the river']],
    posterIntro: ['图下的河水还在流，高处的层层台地却是旧河岸。1940年至1941年，李承三带队沿嘉陵江考察，把眼前的水流和山上的痕迹放进了同一幅画里。', 'Water still runs at the foot of this drawing. The benches high above it are remnants of older banks. On his 1940–41 Jialing expedition, Li drew the present river and the traces of its earlier course in a single view.'],
    stops: [
      ['expedition', '1930年，他随中山大学川边地质调查团环贡嘎山考察。', 'In 1930 he surveyed Mount Gongga with the Sun Yat-sen University expedition.'],
      ['jialing', '1940年至1941年，他率队调查嘉陵江流域。', 'In 1940–41 he led a survey of the Jialing River basin.'],
      ['three-gorges', '1956年，他参加三峡工程规划河段的地质考察。', 'In 1956 he joined a geological survey of the planned Three Gorges works.'],
    ],
    comparison: { start: 2, count: 2, anchor: 'jialing' },
    sections: [
      {
        heading: ['从海岛到雪山', 'From an island to a glacier'],
        paragraphs: [
          ['1928年，李承三从河南大学毕业，随后参加两广地区的地质调查。他研究过海南岛北部的火山和矿产。两年后，他和海姆等人一路西行，随队绕行贡嘎山，攀上西坡。早年所见的海边熔岩、冰川河谷，后来都出现在他的著述中。', 'After graduating from Henan University in 1928, Li worked on geological surveys in southern China, studying volcanoes and mineral deposits in northern Hainan. Two years later he travelled west with Arnold Heim’s expedition. They went around Mount Gongga and climbed its western slopes. Both the volcanic island and the glacier valleys found their way into his publications.'],
          ['1931年他赴柏林学习构造地质，1936年取得博士学位，当年秋天回国。1938年，他再度进入川西，调查矿产和地形。这一次用文字和线条记下的沿途见闻，后来编成《西康地质调查旅行记》。', 'He went to Berlin in 1931 to study structural geology. He completed his doctorate in 1936 and returned to China that autumn. Back in western Sichuan in 1938, he surveyed minerals and landforms. His written observations and drawings from that journey later appeared in a book on the geology of Xikang.'],
        ], item: 'expedition',
      },
      {
        heading: ['从北碚出发', 'Leaving Beibei'],
        paragraphs: [
          ['1940年11月1日，一支考察队离开重庆北碚。李承三担任队长，林超担任副队长，两人分别带领自然地理和人文地理调查。周廷儒、郭令智、高泳源同李承三一道，沿嘉陵江观察流域里的山地、丘陵和河谷。到次年七月回到研究所时，他们已经在外走了八个多月。', 'On 1 November 1940 an expedition left Beibei in Chongqing. Li led the party and Lin Chao was his deputy. They directed the physical and human geography surveys respectively. Zhou Tingru, Guo Lingzhi and Gao Yongyuan joined Li in examining mountains, hills and valleys throughout the Jialing basin. They returned to the institute the following July, after more than eight months away.'],
          ['当时很难取得可供比对的航片，照相机和胶卷也有限。图上一个小小的折角，往往要靠人走到那里，才能决定该画在哪里。李承三把拍摄地点和照片内容记在野外记录本上，素描、剖面和照片可以留给同事一起核对。', 'Aerial photographs were hard to obtain, and cameras and film were scarce. A bend that looks small on a map might require a long walk to place accurately. Li entered the location and subject of each photograph in his field notebook, so that photographs, sketches and cross-sections could be checked against each other.'],
        ], item: 'institute',
      },
      {
        heading: ['从水面看到山顶', 'From the water to the skyline'],
        paragraphs: [
          ['在廖家山这幅图上，先找下方留白的河道，再找两岸伸出的平台。顺着近处陡坡上的短排线往上看，一道较高的平台又出现在后面。最后把眼光抬到顶端，作者写下了廖家山、磨盘山等地名，把一处具体的位置交代给日后读图的人。', 'Begin with the white channel at the bottom of the Liaojia drawing. Find the level surfaces that project from its banks. Follow the short strokes up a steep face and a higher bench comes into view behind it. At the skyline the names of Liaojia Mountain and Mopan Mountain give later readers landmarks for locating the scene.'],
          ['江水在谷底流动，较高处却留着砾石和旧河床的痕迹。水流向下切深后，从前的河漫滩可能留在今天的河面以上，成为阶地。调查者把沿岸不同地点的台面高度、砾石和覆盖层放在一起比较，才有机会把眼前这一截河谷接进更长的演变过程。', 'Water runs along the valley floor, but gravel and traces of earlier river beds can survive high above it. As a river cuts down, a former floodplain may be left as a terrace. By comparing the heights, gravel beds and overlying deposits at different sites, the team could begin to put stretches of this valley into sequence.'],
        ], item: 'title',
      },
      {
        heading: ['江水离开以后', 'After a bend is abandoned'],
        paragraphs: [
          ['有些地方，今天的江水已经转向，山脚下却仍有弧形的低地，像一段接不上的河弯。考察队沿路寻找这类旧河道，并注意到河弯中央有时保留着孤立的小山。他们沿用“离堆山”的名称，把它同附近阶地的高度联系起来，追问江水可能在什么时候改了道。', 'In some places the river has taken a new course, leaving a curved hollow around the foot of a hill. The party looked for these abandoned bends and the isolated hills sometimes left inside them. Using the term liduishan for such hills, the researchers compared them with terraces at different heights to work out when a channel might have moved.'],
          ['这个问题还值得在图前停一停。人从岸边只能看到江水正在哪儿流，画图的人却要同时留下现在能看见的河道，以及山坡和砾石提示的旧路。一张图里由此放进了两个很不一样的时间尺度。', 'It is worth pausing over what that required of a field sketch. From the bank you can see where the river flows today. A surveyor also has to record the earlier course suggested by a slope or a deposit of gravel. The same sheet must hold both the visible river and the clues to a much older one.'],
        ],
      },
      {
        heading: ['把图留给后来的人', 'Leaving a record open to scrutiny'],
        paragraphs: [
          ['1946年，《嘉陵江流域地理考察报告》上卷出版。施雅风后来重读此书，特地数出了图文的分量。正文七十九页，六十三幅图版中收有二百四十份图。地貌素描、平面图和剖面各有用处，读者可以在几种视角之间往返，不必凭一段文字想象整个河谷。', 'The first volume of the Jialing survey appeared in 1946. Revisiting it decades later, Shi Yafeng noted how much space it gave to illustration. Its 79 pages of text were accompanied by 63 plates containing 240 illustrations. Perspective sketches, plans and sections let the reader move between different views of a valley.'],
          ['半个世纪后，施雅风仍能指着其中两级阶地的高差，提出另一种解释。李承三曾推测中间还有一级待发现的阶地；施雅风考虑的，则是河流迅速下切，来不及形成平台。野外图上保留下来的高低关系，让两代人即使相隔多年，也能就同一处细节继续讨论。', 'Half a century later Shi could still point to a particular gap between two terrace levels and suggest another explanation. Li had suspected an intermediate terrace remained to be found. Shi proposed that rapid downcutting might have left little time for a terrace to form. The recorded heights allowed two generations to debate the same detail.'],
        ], item: 'cover',
      },
      {
        heading: ['回到讲台，再去野外', 'From the lecture hall back to the field'],
        paragraphs: [
          ['1950年，李承三在重庆大学同地质系的教师创办石油地质专业。学生到川南气矿实习，把现场调查写成毕业论文。1956年，他到成都任教。同年秋天，他又和中外科学家结束了三峡考察，合影留在汉口。', 'In 1950 Li and fellow geologists at Chongqing University set up a programme in petroleum geology. Students went to gas fields in southern Sichuan and used their observations to write dissertations. In 1956 Li moved to Chengdu to teach. That autumn he was photographed at Hankou with the scientists returning from a survey of the Three Gorges.'],
          ['1960年夏，他带着教师和学生在龙门山南段调查了三个多月。到1965年，身体已经很难支持长途行走，经过成都的考察队便把野外问题带到他家讨论。1967年5月21日，李承三在成都逝世。', 'In the summer of 1960 he led students and teachers on a survey of the southern Longmen Mountains lasting more than three months. By 1965 he could no longer walk long distances. Field parties passing through Chengdu brought questions to his home instead. He died in Chengdu on 21 May 1967.'],
        ], item: 'three-gorges',
      },
    ],
    sources: [
      ['李承三《西康地质调查旅行记》', 'Li’s field account of Xikang', fieldAccount],
      ['嘉陵江流域调查报告 · 上卷', 'Jialing River survey · first volume', riverReport],
      ['施雅风重读嘉陵江调查报告', 'Shi Yafeng revisits the Jialing survey', riverReappraisal],
    ],
  },
  {
    id: 'campus-chapter', number: 'III', color: '#FFA441', leadItem: 'campus', heroItem: 'outdoor-class',
    title: ['建设与教学', 'Building a school'],
    lines: [['建设', '与教学'], ['Building', 'a school']],
    intro: ['1956年，成都地质勘探学院在二仙桥建校。李承三从重庆来，担任教务长，也给老师们上课。要办一所教勘探的学院，先要让不同专业的教师学会一起工作。', 'When Chengdu College of Geological Exploration opened at Erxianqiao in 1956, Li came from Chongqing to serve as dean of academic affairs. He taught the instructors as well as the students. For a school of exploration to take shape, teachers from different fields had to learn to work together.'],
    posterLines: [['地质', '课堂'], ['Teaching', 'geology']],
    posterIntro: ['老照片里，学生坐在露天教室。建校之初，有人是第一次学地质，也有人原本学机械，第一次要给未来的地质队员上课。李承三为两边都备了课。', 'In an early campus photograph, students sit in an outdoor classroom. Some were learning geology for the first time. Some of their instructors had trained in mechanical subjects and were preparing their first lessons for future geologists. Li taught on both sides of the lectern.'],
    stops: [
      ['campus', '早期校门旁写着“成都地质勘探学院”，这是学校建校时的名字。', 'The sign at the early gate bears the institution’s original name, Chengdu College of Geological Exploration.'],
      ['textbook', '1959年，李承三推荐徐开礼担任全国统编教材的主编。', 'In 1959 Li recommended Xu Kaili to lead the editing of a national geology textbook.'],
      ['pavilion', '今天的成都理工大学，校内有一座以李承三命名的亭子。', 'A pavilion on the Chengdu University of Technology campus now bears Li Chengsan’s name.'],
    ],
    comparison: { start: 1, count: 2, anchor: 'model' },
    sections: [
      {
        heading: ['从重庆到二仙桥', 'From Chongqing to Erxianqiao'],
        paragraphs: [
          ['校门旁立着一块竖牌，写的是成都地质勘探学院。1956年学校成立，不少老师从重庆大学地质系来到这里。李承三也在其中。他在重庆曾与同事一起开办石油地质专业，替学生联系野外工作。来到成都，他还得考虑另一件事，新学院需要哪些老师，他们怎么把各自的课接起来。', 'The vertical sign beside the gate reads Chengdu College of Geological Exploration. When the school opened in 1956, many teachers came from the geology department at Chongqing University. Li was among them. In Chongqing he had helped establish a petroleum geology programme and arranged field placements. Chengdu posed a further question: who would teach at the new college, and how would their courses fit together?'],
          ['女儿李理记得，校区周围多是田地，一家人主要在学校食堂吃饭。要到城里买东西，得走相当远的路。另一张旧照里的学生坐在露天教室。档案里的校舍、家人记得的一顿饭，让“建校”这个大词有了可辨认的地点和日常生活。', 'His daughter Li Li remembered fields around the college and a family that ate most of its meals in the canteen. Shopping in town meant a long walk. Another photograph shows students learning outdoors. The buildings in the archive and a meal remembered at home give the founding of a university a place in everyday life.'],
        ], item: 'founding',
      },
      {
        heading: ['把视线移到纸边', 'Look along the edge'],
        paragraphs: [
          ['纸面朝着眼睛时，你看到的是一张平面。手放低一些，原来藏在它下面的每一张纸都从侧边露出来了。学生李正积记得，李先生上课曾拿一叠纸讲解沉积岩层的形成。他用讲桌上就能找到的东西，让全班看清一层怎样盖住另一层。', 'Hold a sheet toward your eyes and you see one surface. Lower the stack and each sheet beneath it shows at the edge. Li Zhengji remembered his teacher using paper to demonstrate the formation of sedimentary beds. An object at hand on the desk made visible how one layer lay over another.'],
          ['1954年的工作照里，桌上地质构造模型的线条比纸边复杂得多。李先生的手从右边伸向模型，指尖下有一处起伏。试着从那里开始，沿同一条线绕过模型一角。换一个方向看，原先叠在眼前的线就分出了远近。', 'Look again at the 1954 photograph. The lines on the model are more intricate than the edges of a stack of paper. From the right, Li points toward a change in their slope. Pick out one of those lines and trace it around a corner. Seen from another angle, lines that seemed to overlap now stand apart.'],
        ],
      },
      {
        heading: ['给老师们上的地质课', 'Geology for the teaching staff'],
        paragraphs: [
          ['李承三曾任学院教务长。退休教师高大正记得，建校初期，自己所在教研室里许多人刚从机械类专业毕业。一个会画机械图的人，怎样才能让自己的课对学勘探的学生有用？李承三给他们讲地质知识，又安排相关专业课，让年轻教师有机会一路从普通地质学学到勘探。', 'Li served as dean of academic affairs. Gao Dazheng, who later recalled those early years, worked alongside many recent graduates in mechanical subjects. How could an instructor trained in mechanical drawing make a course useful to students of exploration? Li taught the instructors geology and arranged further classes that took them from introductory geology to exploration.'],
          ['教研室的老教师带头试做作业，同一类题换了参数，就再算一次。教师队伍在这样的工作里渐渐熟悉起来。给学生排出一张课表只占了教务工作的一部分，为那些第一次站上讲台的人备一堂课，也需要学校出面张罗。', 'Senior teachers in the group worked through the student exercises, repeating calculations with different parameters. It was one way the new team learned to work together. Alongside the student timetable, the college had to find the time and the teachers to prepare those who were themselves about to teach for the first time.'],
        ], item: 'outdoor-class',
      },
      {
        heading: ['老师也要先做一次', 'Working the problem first'],
        paragraphs: [
          ['助教徐开礼要给学生出题、教他们绘图，先得把将要布置的题目自己做过，把图画完。李先生看他的讲稿，同他讨论学生在哪一步最容易犯难。这样的准备做了几轮，到1952年李承三赴北京开会，徐开礼便接过讲台，独立给学生上课。', 'As a teaching assistant, Xu had to work through every problem and finish every drawing he intended to assign. Li read his notes with him and discussed the points where students were likely to get stuck. In 1952, when Li went to Beijing for a meeting, Xu took the class himself.'],
          ['童崇光接到一门工程地质新课，也有相似的经历。他面对的是到重庆进修的工程技术人员，只能边准备边写讲义。写好一章，先送给李承三审阅，再印给学员。后来两人谈起这件事，童崇光记得最清楚的，正是老师一次次改过讲稿的耐心。', 'Tong Chongguang faced a similar task when asked to teach engineering geology to practising engineers in Chongqing. He wrote up the course as he went. Each chapter went to Li for review before it was printed for the class. In his recollection it was his teacher’s patience over successive drafts that stayed with him.'],
        ],
      },
      {
        heading: ['把主编的位置让出来', 'Choosing an editor'],
        paragraphs: [
          ['1959年，学校承担《构造地质学及地质制图学》的全国统编教材编写任务。李承三已经教过多年相关课程，在重庆也曾让徐开礼代自己上课、带队实习。这一次，他推荐徐开礼担任主编。年轻教师要把一门课组织成一部供各校使用的教材，承担的又是一种不同的责任。', 'In 1959 the college was asked to produce a national textbook on structural geology and geological mapping. Li had taught the subjects for years. Back in Chongqing he had entrusted Xu with classes and field supervision. This time he recommended Xu as editor-in-chief. Turning a course into a textbook for other institutions brought a different kind of responsibility.'],
          ['李承三继续参与讨论编写提纲和具体内容。展品里的书名把“构造地质”与“地质制图”放在一起，恰好连起了课堂里的两项训练。学生要理解岩层怎样变形，也要能把一个立体构造交代在纸面上，让另一个人沿着图读懂它。', 'Li continued to discuss the outline and the material with the editorial team. The two subjects on the cover bring together two classroom exercises. Students had to understand how beds deform and also learn to represent a three-dimensional structure on paper so that someone else could read it.'],
        ], item: 'textbook',
      },
    ],
    sources: [
      ['学生、同事与家人回忆李承三', 'Recollections of students, colleagues and family', universityProfile],
      ['成都理工大学网络校史馆', 'Chengdu University of Technology history collection', universityHistory],
    ],
  },
  {
    id: 'memory-chapter', number: 'IV', color: '#FF6359', leadItem: 'students', heroItem: 'pavilion',
    title: ['怀念先生', 'Remembering Li'],
    lines: [['怀念', '先生'], ['Remembering', 'Li']],
    intro: ['师生合影里，李承三站在学生中间。多年后再认这张照片，有人记起实习时老师催来的一封信，也有人记起晚归时在老师家吃的那碗面。', 'In an old photograph Li stands among his graduate students. Years later they remembered a letter asking how fieldwork was going, or a bowl of noodles at his home after a long day in the hills.'],
    posterLines: [['走到', '承三亭'], ['Chengsan', 'Pavilion']],
    posterIntro: ['成都理工大学慧园里有一座承三亭。2002年立起的这座亭子，让先生的名字留在了学生每天可以走到的地方。', 'Chengsan Pavilion stands in Hui Garden at Chengdu University of Technology. Built in 2002, it placed Li’s name on a path students can still walk today.'],
    stops: [
      ['students', '李承三与第一班研究生合影，前排有徐开礼和童崇光。', 'Xu Kaili and Tong Chongguang sit in the front row of this photograph of Li and his first graduate students.'],
      ['pavilion', '慧园中的承三亭，是成都理工大学对李承三的纪念。', 'Chengsan Pavilion in Hui Garden commemorates Li at Chengdu University of Technology.'],
    ],
    sections: [
      {
        heading: ['回来迟了，去老师家吃面', 'Noodles after fieldwork'],
        paragraphs: [
          ['徐开礼记得，有时星期天也要和老师上山实习。等一行人回校，食堂已经过了开饭时间，李承三就把学生带回家，下面给他们吃。许多年后，徐开礼还记得那碗面的香味。', 'Xu Kaili remembered spending Sundays in the hills with his teacher. Sometimes the canteen had finished serving by the time the group returned. Li would take the students home and make them noodles. Years later Xu still remembered how good they tasted.'],
          ['李正积记得的是成都一个冬天的早晨。他和一位同学要赶早去华西医院检查，公共汽车还没有开。听说李老师那天一早出门，两人便到门口等他。李承三让他们上车，送他们到了医院。', 'Li Zhengji recalled an early winter morning in Chengdu. He and a fellow student needed to reach Huaxi Hospital before the buses began running. They heard that their teacher was leaving early and waited outside his door. Li invited them into the car and took them to the hospital.'],
        ], item: 'oil-class',
      },
      {
        heading: ['留给下一班学生', 'What the next class inherited'],
        paragraphs: [
          ['1950年在隆昌圣灯山实习时，徐开礼和任天培每十天就要寄给老师一份报告。除了图件和地质观察，他们还得写清自己的判断、没想通的问题和下一步的计划。有一次晚了几天，李承三的信就到了。', 'During their placement at the Shengdengshan gas field in 1950, Xu Kaili and Ren Tianpei had to send Li a report every ten days. Drawings and observations went in alongside interpretations, unanswered questions and plans. When one report was a few days late, a letter from Li arrived.'],
          ['这些按日期积下的图件，后来成了徐开礼毕业论文的底稿。等他自己带队实习，也让学生隔一段时间就把手头的材料理一遍。老人回想起老师时，说起的是一项自己已经做了一辈子的工作。', 'The drawings and notes, filed by date, became the basis of Xu’s dissertation. When he led his own students into the field, he too asked them to stop and examine what they had gathered. In remembering his teacher, Xu described a habit he had kept throughout his working life.'],
        ],
      },
      {
        heading: ['把先生的文章重新翻开', 'Opening his work again'],
        paragraphs: [
          ['1998年，李承三百年诞辰将至。郭令智等人在成都发起纪念活动，学院学报编了一期专辑。封面上印着李先生的名字，里面除了回忆文章，还有一份他的著作目录。', 'In 1998, as the centenary of Li’s birth approached, Guo Lingzhi and colleagues organised a commemoration in Chengdu. The college journal issued a special number. Li’s name appeared on the cover, and a list of his publications accompanied the reminiscences inside.'],
          ['施雅风选择重读嘉陵江的调查报告。他回到李承三当年画出的阶地，在两级台面之间提出了自己的解释。从前一同做考察的人、后来接着研究的人，用各自熟悉的方式记住了先生。', 'Shi Yafeng chose to reread the Jialing survey. Returning to the terraces Li had drawn, he offered a different reading of the gap between two levels. Former companions and later researchers each found their own way of remembering Li.'],
        ], item: 'centenary-issue',
      },
    ],
    sources: [
      ['成都理工大学 · 师生回忆与承三亭照片', 'University collection of recollections and pavilion photograph', universityProfile],
      ['施雅风的纪念文章', 'Shi Yafeng’s centenary tribute', riverReappraisal],
    ],
  },
];

const localizeStops = (stops, index) => stops.map(([item, zh, en]) => ({item, caption: index ? en : zh}));

export function getArchiveFilm(kind, language = 'zh') {
  const film = archiveFilms[kind];
  const index = language === 'en' ? 1 : 0;
  return {id: film.id, title: film.title[index], stops: localizeStops(film.stops, index)};
}

function selectEdition(chapter, index) {
  return {
    id: chapter.id, number: chapter.number, color: chapter.color, leadItem: chapter.leadItem,
    heroItem: chapter.heroItem, comparison: chapter.comparison,
    title: chapter.title[index], lines: chapter.lines[index], intro: chapter.intro[index],
    posterLines: chapter.posterLines[index], posterIntro: chapter.posterIntro[index],
    stops: localizeStops(chapter.stops, index),
    sections: chapter.sections.map(({heading, paragraphs, item}) => ({
      heading: heading[index], paragraphs: paragraphs.map(pair => pair[index]), item,
    })),
    sources: chapter.sources.map(([zh, en, href]) => ({label: index ? en : zh, href})),
  };
}

export const chapters = editions.map(chapter => selectEdition(chapter, 0));
const englishChapters = editions.map(chapter => selectEdition(chapter, 1));
export const getChapters = lang => lang === 'en' ? englishChapters : chapters;
