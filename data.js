// 게재 내용의 원본. 고객 회신(2026-12, 確認事項・別紙1 テナント調査一覧・別紙2 店舗配置図)을 옮겨 적었다.
// 회신에 없는 것은 지어내지 않고 "確認中" 으로 적는다. 점포 소개문은 점포 확인 전의 임시 문장이다.
// 영업시간·휴일은 여기 한 곳에만 적는다(여러 페이지에 따로 적으면 서로 어긋난다).

export const facility = {
  name: '潮さい市場',
  // 읽는 법과 영문 표기는 회신에 없다. 확인되면 바꾼다
  nameEn: 'SHIOSAI ICHIBA',
  area: '静岡県沼津市・沼津港',
  zip: '410-0845',
  // 건물 주소는 123, 別紙1 의 점포 주소는 124 로 적혀 있다. 확인이 필요하다
  address: '静岡県沼津市千本港町123',
  mapUrl: 'https://maps.app.goo.gl/RbGWXd235J9ZKRWa7',
  tel: '0545-30-8716',
  telHours: '平日 8:30〜17:00',
  email: 'mnext.office@gmail.com',
  operator: { name: 'M-NEXTホールディングス株式会社', rep: '代表取締役社長 森 秀幸' },
  hours: '店舗により異なります',
  hoursNote: '営業時間は店舗ごとに異なります。定休日は各店舗にご確認ください。',
  copy: '沼津港で、食べる、ひと休みする。',
  lead: '海鮮丼も、甘いものも。沼津港の潮さい市場へ、ようこそ。',
  about: [
    '潮さい市場は、沼津港(沼津市千本港町)にある商業施設です。西館と本館の2つの建物に、海鮮丼、食堂、プリンとジェラート、壺焼き芋の店などが集まっています。',
    '港を歩く途中に、食べて、ひと休みして。お目当ての店の場所と営業時間を、このホームページで確かめてからお越しください。',
  ],
  // 建物は2つ
  wings: [
    { id: 'west', name: '西館', text: '中庭をかこむ2階建て。1階に海鮮丼、食堂、プリンとジェラートの店があります。' },
    { id: 'main', name: '本館', text: '西館のとなりの建物。壺焼き芋の店と、ふれあい施設「ふわふわ」があります。' },
  ],
  floors: [
    { floor: 2, name: '2階', text: '本館の2階に「ふわふわ」があります。西館の2階は、出店者を募集している区画です。階段でお上がりください。' },
    { floor: 1, name: '1階', text: '海鮮丼、食堂、プリンとジェラート、壺焼き芋。お店のほとんどは1階にあります。' },
  ],
  parking: '専用の駐車場はありません。近くの有料立体駐車場、無料駐車場をご利用ください。',
  access: [
    // 시간은 누마즈항까지의 어림값이다(회신에 없다). 건물까지의 시간이 확인되면 바꾼다
    { by: 'お車', text: '東名高速道路 沼津ICから沼津港まで約25分(目安)', note: '休日の昼どきは港周辺の道路が混み合います。時間に余裕をもってお越しください。' },
    { by: 'バス', text: 'JR沼津駅 南口から沼津港まで約15分(目安)', note: '「沼津港」方面行きのバスをご利用ください。のりばと時刻は確認中です。' },
    { by: 'タクシー', text: 'JR沼津駅 南口から沼津港まで約10分(目安)', note: '' },
  ],
  services: [
    { name: 'トイレ', text: '各店舗の中にあります。' },
    { name: 'エレベーター', text: 'ありません。2階へは階段をご利用ください。' },
    { name: '車いす対応', text: '一部で対応しています。詳しくはお問い合わせください。' },
    { name: 'おむつ交換台', text: 'ありません。' },
    { name: '喫煙場所', text: 'ありません。' },
    { name: 'Wi-Fi', text: 'ありません。' },
    { name: 'コインロッカー', text: 'ありません。' },
    { name: 'ペット同伴', text: '店舗にご確認ください(確認中)。' },
  ],
};

export const faq = [
  { q: '駐車場はありますか。', a: '専用の駐車場はありません。近くの有料立体駐車場、無料駐車場をご利用ください。' },
  { q: '営業時間と定休日を教えてください。', a: '店舗ごとに異なります。営業時間は各店舗のページに載せています。定休日は各店舗にご確認ください。' },
  { q: 'エレベーターはありますか。', a: 'ありません。2階へは階段をご利用ください。' },
  { q: 'トイレはどこにありますか。', a: '各店舗の中にあります。' },
];

// 출점 안내. 조건(면적·임대료)의 공개는 회신에서 "保留" 이라 적지 않는다
export const tenant = {
  lead: '沼津港の潮さい市場で、お店をひらきませんか。',
  pending: '募集の条件(面積・賃料など)は調整中です。くわしくはお問い合わせください。',
  points: [
    { title: '沼津港にある商業施設', text: '沼津港(千本港町)にあり、海鮮丼や甘いものの店が並ぶ建物です。' },
    { title: '西館と本館の2つの建物', text: '中庭をかこむ西館と、となりの本館に、飲食の店を中心に入居しています。' },
  ],
  spaces: [
    { wing: 'west', floor: 2, name: '201号', area: null, use: null, status: '空き区画' },
    { wing: 'west', floor: 2, name: '202号', area: null, use: null, status: '空き区画' },
  ],
  // 입점 점포에 제공할 것과 출점 절차는 회신에 없다(確認事項 15 保留, 16 무응답). 비어 있으면 화면에서 그 절을 숨긴다
  support: [],
  steps: [],
};

// 문의 폼의 종류
export const contactTopics = ['施設・店舗について', '出店のご相談', '取材・撮影について', 'その他'];

export const categories = ['食事', 'スイーツ', '体験'];

// wing: 'west'(西館) | 'main'(本館), unit: 호수·구획 이름(없으면 null)
// open·close 는 'HH:MM' 두 자리씩(9시는 '09:00'). 형식은 data.test.js 가 검사한다.
// paused: true 는 휴업 중(시간 없음). closedWeekdays 는 0=日 … 6=土.
// 정기 휴일은 회신에 없다. closedNote 가 있으면 "無休" 대신 그 글을 보여 준다.
// photo 는 photos/ 의 파일 이름(이미지 사진이고 그 점포의 사진이 아니다). 없으면 null.
// seats·pay·menu 는 회신에 없어 비워 둔다. 비어 있으면 화면에서 그 칸을 숨긴다.
// shortcut: 자정을 넘기는 영업(예 17:00〜02:00)은 판정하지 못한다, 그런 점포가 확인되면 hours.js 를 고친다.
const HOLIDAY = '定休日は店舗にご確認ください';
const blank = { lastOrder: null, closedWeekdays: [], closedDates: [], closedNote: HOLIDAY, seats: null, pay: [], menu: [], tags: [] };
export const shops = [
  {
    ...blank, id: 'pudding', name: '沼津深海プリン工房', sub: '青とプリンとジェラートと', category: 'スイーツ',
    wing: 'west', floor: 1, unit: '101号',
    lead: 'プリンとジェラートの店。',
    text: '西館1階にある、プリンとジェラートの店です。(紹介文は確認前の仮の文です)',
    photo: 'pudding', open: '10:00', close: '17:00',
    tel: '055-957-4223', url: 'https://numazu-pudding.com/shinkai-cafe',
  },
  {
    ...blank, id: 'zin', name: '海鮮丼工房 尽', sub: null, category: '食事',
    wing: 'west', floor: 1, unit: '102号',
    lead: '朝9時からひらく、海鮮丼の店。',
    text: '西館1階にある、海鮮丼の店です。(紹介文は確認前の仮の文です)',
    photo: 'don', open: '09:00', close: '16:00',
    tel: '055-960-7772', url: 'https://kaisendon-zin.net/',
  },
  {
    ...blank, id: 'umigohan', name: '沼津魚健 海ごはん食堂', sub: null, category: '食事',
    wing: 'west', floor: 1, unit: '屋台村',
    lead: '西館の屋台村にある食堂。',
    text: '西館1階の屋台村にある食堂です。(紹介文は確認前の仮の文です)',
    photo: 'teishoku', open: '11:00', close: '17:00',
    tel: '055-939-8755', url: 'https://numazu-umigohan.com/',
  },
  {
    ...blank, id: 'crepe', name: 'クレープ', sub: '店名は確認中です', category: 'スイーツ',
    wing: 'west', floor: 1, unit: null, paused: true,
    lead: 'ただいま休業中です。',
    text: '西館1階、階段のそばにあるクレープの店です。ただいま休業しています。',
    photo: 'crepe', open: null, close: null, closedNote: null,
    tel: null, url: null,
  },
  {
    ...blank, id: 'tsuboimo', name: '壺いもとバター', sub: null, category: 'スイーツ',
    wing: 'main', floor: 1, unit: null,
    lead: '壺焼き芋と、焼き芋のスイーツ。',
    text: '本館1階にある、壺焼き芋と焼き芋スイーツの店です。(紹介文は確認前の仮の文です)',
    photo: 'yakiimo', open: '11:00', close: '15:00',
    tel: '055-963-3373', url: 'https://numazuminato.com/shop/tsuboimo/',
  },
  {
    ...blank, id: 'gotetsu', name: '沼津天丼五鉄', sub: '天丼五鉃 沼津本店', category: '食事',
    wing: 'main', floor: 1, unit: null, paused: true,
    lead: 'ただいま休業中です。',
    text: '本館1階にある、天丼の専門店です。ただいま休業しています。',
    photo: 'tendon', open: null, close: null, closedNote: null,
    tel: '055-957-8170', url: 'https://numazu-tendon-gotetsu.com/',
  },
  {
    ...blank, id: 'fuwafuwa', name: 'ふわふわ', sub: null, category: '体験',
    wing: 'main', floor: 1, floorNote: '1階・2階', unit: null,
    lead: '本館の1階と2階にある、ふれあい施設。',
    text: '本館の1階と2階にある、ふれあい施設と飲食の店です。(紹介文は確認前の仮の文です)',
    photo: null, open: '10:30', close: '16:00',
    tel: '055-957-9400', url: 'https://www.instagram.com/fuwafuwa_2960',
  },
];

// 평면 배치(別紙2 店舗配置図 를 보고 옮긴 어림 치수, 단위 m). 원점은 각 건물의 북서쪽 모서리, x 는 동쪽, y 는 남쪽.
// kind: 'shop'(shop 에 점포 id) | 'vacant'(빈 구획) | 'staff'(관계자 구역, 손님이 들어가지 않는다) | 'court'(중정·테라스) | 'stairs'
// part: true 는 ㄱ자 구획의 나머지 조각이다. 바로 앞의 같은 구획(같은 label·shop)에 붙여 한 칸으로 보이게 그리고, 이름·번호는 다시 쓰지 않는다.
// 점포가 있는 층(1·2층)만 싣는다.
export const plan = {
  // 서쪽에 西館, 그 동쪽에 本館 이 나란히 있다
  wings: {
    west: { w: 24.6, d: 22, offsetX: 0 },
    main: { w: 18.3, d: 18.3, offsetX: 27 },
  },
  units: [
    { wing: 'west', floor: 1, kind: 'court', label: 'テラス席', rect: [0, 0, 4, 14.4] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'pudding', label: '101号', rect: [4, 0, 12.9, 7.7] },
    { wing: 'west', floor: 1, kind: 'staff', label: '103号 関係者', rect: [16.9, 0, 7.7, 4.6] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'zin', label: '102号', rect: [16.9, 4.6, 7.7, 11.8] },
    { wing: 'west', floor: 1, kind: 'court', label: '中庭', rect: [4, 7.7, 12.9, 6.7] },
    { wing: 'west', floor: 1, kind: 'stairs', label: '階段', rect: [8, 14.4, 3.6, 2.1] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'crepe', label: null, rect: [11.8, 14.4, 2.8, 2.1] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'umigohan', label: '屋台村', rect: [4.6, 16.5, 20, 5.5] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '201号', rect: [4, 0, 20.6, 7.7] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '201号', part: true, rect: [16.9, 7.7, 7.7, 5.8] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '202号', rect: [16.9, 13.5, 7.7, 2.9] },
    { wing: 'west', floor: 2, kind: 'stairs', label: '階段', rect: [8, 14.4, 3.6, 2.1] },
    { wing: 'main', floor: 1, kind: 'staff', label: '魚健(卸売)', rect: [0, 0, 6.1, 12.2] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'fuwafuwa', label: null, rect: [6.1, 0, 12.2, 12.2] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'gotetsu', label: null, rect: [0, 15.2, 12, 3.1] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'tsuboimo', label: null, rect: [12.4, 15.2, 5.9, 2.1] },
    { wing: 'main', floor: 2, kind: 'shop', shop: 'fuwafuwa', label: null, rect: [0, 0, 12.7, 12.2] },
    { wing: 'main', floor: 2, kind: 'shop', shop: 'fuwafuwa', label: null, part: true, rect: [0, 12.2, 6.3, 6.1] },
  ],
};

// 새 것이 위로 오게 적는다(맨 위 한 건이 첫 화면에 나온다). tag 는 newsTags 중 하나.
// 아직 실제 소식이 없어 전부 샘플이다.
export const newsTags = ['お知らせ', 'イベント', '営業案内'];
export const news = [
  {
    id: 'open-site', date: '2027-03-01', tag: 'お知らせ', title: 'ホームページを公開しました(サンプル)',
    body: ['潮さい市場のホームページを公開しました。各店舗の営業時間、フロアガイド、アクセスをご案内しています。', 'お出かけの前に、営業時間をご確認ください。(お知らせ本文のサンプルです)'],
  },
  {
    id: 'spring-fair', date: '2027-02-20', tag: 'イベント', title: '春の催しのお知らせ(サンプル)',
    body: ['イベント情報のサンプルです。開催日、時間、場所、参加方法がここに入ります。', '雨天の場合の扱いと、当日の駐車場のご案内もあわせて掲載します。'],
  },
  {
    id: 'closed-0215', date: '2027-02-10', tag: '営業案内', title: '臨時休業のお知らせ(サンプル)',
    body: ['臨時休業のお知らせのサンプルです。休業する日と対象の店舗がここに入ります。'],
  },
  {
    id: 'year-end', date: '2026-12-20', tag: '営業案内', title: '年末年始の営業時間について(サンプル)',
    body: ['年末年始の営業時間のサンプルです。店舗ごとの営業日と時間を、表にして掲載します。'],
  },
];
