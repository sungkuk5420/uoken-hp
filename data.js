
export const facility = {
  name: '潮さい市場',
  nameEn: 'SHIOSAI ICHIBA',
  area: '静岡県沼津市・沼津港',
  zip: '410-0845',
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
  support: [],
  steps: [],
};

export const contactTopics = ['施設・店舗について', '出店のご相談', '取材・撮影について', 'その他'];

export const categories = ['食事', 'スイーツ', '体験'];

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

export const plan = {
  wings: {
    west: { w: 24.6, d: 22, offsetX: 0 },
    main: { w: 18.3, d: 19.8, offsetX: 28.6 },
  },
  units: [
    { wing: 'west', floor: 1, kind: 'court', label: 'テラス席', rect: [0, 0, 4, 10.1] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'pudding', label: '101号', rect: [4, 0, 12.9, 7.7] },
    { wing: 'west', floor: 1, kind: 'staff', label: '103号 関係者', rect: [16.9, 0, 7.7, 4.6] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'zin', label: '102号', rect: [16.9, 4.6, 7.7, 11.8] },
    { wing: 'west', floor: 1, kind: 'court', label: '中庭', rect: [4, 7.7, 12.9, 6.7] },
    { wing: 'west', floor: 1, kind: 'stairs', label: '階段', up: 'east', rect: [6.9, 14.4, 3.85, 2.1] },
    { wing: 'west', floor: 1, kind: 'shop', shop: 'crepe', label: null, rect: [11.1, 14.4, 3.5, 2.1] }, // 계단의 위쪽 절반 아래에 있다
    { wing: 'west', floor: 1, kind: 'shop', shop: 'umigohan', label: '屋台村', rect: [4.6, 16.5, 20, 5.5] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '201号', rect: [4, 0, 20.6, 7.7] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '201号', part: true, rect: [16.9, 7.7, 7.7, 2.9] },
    { wing: 'west', floor: 2, kind: 'vacant', label: '202号', rect: [16.9, 10.6, 7.7, 3.8] },
    { wing: 'west', floor: 2, kind: 'staff', label: '倉庫', rect: [16.9, 14.4, 7.7, 2.1] },
    { wing: 'west', floor: 2, kind: 'stairs', label: '階段', up: 'east', rect: [6.9, 14.4, 7.7, 2.1] },
    { wing: 'west', floor: 2, kind: 'passage', label: '通路', rect: [4, 7.7, 12.9, 2.5] },
    { wing: 'west', floor: 2, kind: 'passage', label: '通路', part: true, rect: [14.6, 10.2, 2.3, 6.3] },
    { wing: 'main', floor: 1, kind: 'staff', label: '魚健(卸売)', rect: [0, 0, 6.1, 12.2] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'fuwafuwa', label: null, rect: [6.1, 0, 12.2, 12.2] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'gotetsu', label: null, rect: [0, 16.1, 12, 2.4] },
    { wing: 'main', floor: 1, kind: 'shop', shop: 'gotetsu', label: null, part: true, rect: [0, 18.5, 8, 1.3] }, // 배치도의 붉은 테두리 중 남동쪽 모서리는 계단 자리다
    { wing: 'main', floor: 1, kind: 'shop', shop: 'tsuboimo', label: null, rect: [12.4, 16, 5.9, 2.3] },
    { wing: 'main', floor: 1, kind: 'stairs', label: '階段', up: 'west', rect: [8, 18.5, 4, 1.3] }, // 실제는 남쪽 난간이 둥글게 벌어진다
    { wing: 'main', floor: 1, kind: 'stairs', label: '階段', up: 'turn', rect: [-2.75, 6.2, 2.5, 5.7] },
    { wing: 'main', floor: 2, kind: 'shop', shop: 'fuwafuwa', label: null, rect: [0, 0, 12.7, 12.2] },
    { wing: 'main', floor: 2, kind: 'shop', shop: 'fuwafuwa', label: null, part: true, rect: [0, 12.2, 6.3, 6.1] },
    { wing: 'main', floor: 2, kind: 'passage', label: null, rect: [6.3, 12.2, 1.4, 6.3] },
    { wing: 'main', floor: 2, kind: 'passage', label: null, part: true, rect: [6.3, 18.5, 1.7, 1.3] },
    { wing: 'main', floor: 2, kind: 'stairs', label: '階段', up: 'west', rect: [8, 18.5, 4, 1.3] },
    { wing: 'main', floor: 2, kind: 'stairs', label: '階段', up: 'turn', rect: [-2.75, 6.2, 2.5, 5.7] },
  ],
};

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
