// 영어·한국어·중국어(간체) 안내 페이지. 세 시안이 함께 쓰는 한 장짜리 요약이다.
// 값(주소·시간·전화)은 data.js 에서 읽고, 여기에는 번역문만 둔다. 번역은 원어민 검수 전의 초안이다.
import { facility, shops } from './data.js';
import { esc } from './shared.js';

const T = {
  en: {
    title: 'Shiosai Ichiba | Numazu Port, Shizuoka',
    kicker: 'Numazu Port, Shizuoka, Japan',
    lead: 'A market building at Numazu Port with seafood rice bowls, a casual dining hall, pudding and gelato, and pot-roasted sweet potatoes.',
    draft: 'Design draft. Photos are for illustration only. This translation has not yet been reviewed by a native speaker.',
    about: 'About',
    aboutText: 'Shiosai Ichiba is a commercial facility at Numazu Port (Senbon Minato-cho, Numazu City). Shops are located in two buildings standing side by side: the West Building and the Main Building.',
    shops: 'Shops', hours: 'Hours', place: 'Location', phone: 'Phone', site: 'Website', paused: 'Temporarily closed',
    holiday: 'Closing days differ by shop. Please check with each shop before visiting.',
    wing: { west: 'West Bldg.', main: 'Main Bldg.' }, floor: (n) => `${n}F`, floors12: '1F–2F',
    cat: { 食事: 'Dining', スイーツ: 'Sweets', 体験: 'Activity' },
    shop: {
      pudding: 'Pudding and gelato', zin: 'Seafood rice bowls', umigohan: 'Casual seafood dining',
      crepe: 'Crepes', tsuboimo: 'Pot-roasted sweet potatoes and sweets', gotetsu: 'Tempura rice bowls', fuwafuwa: '"Fureai" (interaction) facility and eatery',
    },
    access: 'Access', address: 'Address', map: 'Open in Google Maps',
    by: ['By car: about 25 minutes from Numazu IC (Tomei Expressway) to Numazu Port (approximate).', 'By bus: about 15 minutes from the south exit of JR Numazu Station to Numazu Port (approximate).', 'By taxi: about 10 minutes from the south exit of JR Numazu Station (approximate).'],
    parking: 'Parking', parkingText: 'There is no dedicated parking lot. Please use the paid multi-storey car park or the free parking lots nearby.',
    facilities: 'Facilities',
    services: ['Restrooms: inside each shop.', 'Elevator: none. Please use the stairs to the second floor.', 'Wheelchair access: partially available. Please contact us for details.', 'Baby changing table: none.', 'Smoking area: none.', 'Wi-Fi: none.', 'Coin lockers: none.'],
    contact: 'Contact', operator: 'Operated by', weekdays: 'Weekdays 8:30–17:00 (Japan time)', japanese: '日本語のページ',
  },
  ko: {
    title: '시오사이 시장(潮さい市場) | 시즈오카현 누마즈항',
    kicker: '시즈오카현 누마즈시 · 누마즈항',
    lead: '누마즈항에 있는 상업 시설입니다. 해산물 덮밥, 식당, 푸딩과 젤라토, 항아리 군고구마 가게가 모여 있습니다.',
    draft: '디자인 시안입니다. 사진은 이미지이며 실제 점포·상품의 사진이 아닙니다. 번역은 아직 원어민 검수를 거치지 않았습니다.',
    about: '시설 소개',
    aboutText: '시오사이 시장은 누마즈항(누마즈시 센본미나토초)에 있는 상업 시설입니다. 나란히 서 있는 서관과 본관, 두 건물에 가게가 있습니다.',
    shops: '점포 안내', hours: '영업시간', place: '위치', phone: '전화', site: '공식 사이트', paused: '휴업 중',
    holiday: '정기 휴일은 점포마다 다릅니다. 방문 전에 각 점포에 확인해 주세요.',
    wing: { west: '서관', main: '본관' }, floor: (n) => `${n}층`, floors12: '1층·2층',
    cat: { 食事: '식사', スイーツ: '디저트', 体験: '체험' },
    shop: {
      pudding: '푸딩과 젤라토', zin: '해산물 덮밥', umigohan: '해산물 식당',
      crepe: '크레이프', tsuboimo: '항아리 군고구마와 디저트', gotetsu: '튀김 덮밥(텐동)', fuwafuwa: '후레아이(교류) 시설·음식점',
    },
    access: '오시는 길', address: '주소', map: 'Google 지도에서 보기',
    by: ['자동차: 도메이 고속도로 누마즈 IC에서 누마즈항까지 약 25분(어림).', '버스: JR 누마즈역 남쪽 출구에서 누마즈항까지 약 15분(어림).', '택시: JR 누마즈역 남쪽 출구에서 약 10분(어림).'],
    parking: '주차', parkingText: '전용 주차장은 없습니다. 가까운 유료 입체 주차장이나 무료 주차장을 이용해 주세요.',
    facilities: '시설 안내',
    services: ['화장실: 각 점포 안에 있습니다.', '엘리베이터: 없습니다. 2층은 계단을 이용해 주세요.', '휠체어: 일부 대응합니다. 자세한 내용은 문의해 주세요.', '기저귀 교환대: 없습니다.', '흡연 장소: 없습니다.', 'Wi-Fi: 없습니다.', '코인 로커: 없습니다.'],
    contact: '문의', operator: '운영', weekdays: '평일 8:30~17:00(일본 시간)', japanese: '日本語のページ',
  },
  zh: {
    title: '潮さい市场（Shiosai Ichiba）｜静冈县沼津港',
    kicker: '日本静冈县沼津市 · 沼津港',
    lead: '位于沼津港的商业设施，汇集了海鲜盖饭、食堂、布丁与意式冰淇淋、壶烤红薯等店铺。',
    draft: '此为设计方案。照片仅为示意，并非实际店铺或商品的照片。译文尚未经母语人士校对。',
    about: '设施介绍',
    aboutText: '潮さい市场是位于沼津港（沼津市千本港町）的商业设施。店铺分布在相邻的西馆和本馆两栋建筑内。',
    shops: '店铺一览', hours: '营业时间', place: '位置', phone: '电话', site: '官方网站', paused: '暂停营业',
    holiday: '各店铺的定休日不同，来店前请向各店铺确认。',
    wing: { west: '西馆', main: '本馆' }, floor: (n) => `${n}楼`, floors12: '1楼·2楼',
    cat: { 食事: '餐饮', スイーツ: '甜品', 体験: '体验' },
    shop: {
      pudding: '布丁与意式冰淇淋', zin: '海鲜盖饭', umigohan: '海鲜食堂',
      crepe: '可丽饼', tsuboimo: '壶烤红薯与红薯甜品', gotetsu: '天妇罗盖饭', fuwafuwa: '交流互动设施·餐饮店',
    },
    access: '交通指南', address: '地址', map: '在 Google 地图中查看',
    by: ['自驾：从东名高速公路沼津 IC 到沼津港约25分钟（大致时间）。', '巴士：从 JR 沼津站南口到沼津港约15分钟（大致时间）。', '出租车：从 JR 沼津站南口约10分钟（大致时间）。'],
    parking: '停车', parkingText: '没有专用停车场。请使用附近的收费立体停车场或免费停车场。',
    facilities: '设施信息',
    services: ['洗手间：设在各店铺内。', '电梯：无。前往2楼请走楼梯。', '轮椅：部分可对应，详情请咨询。', '婴儿护理台：无。', '吸烟处：无。', 'Wi-Fi：无。', '投币储物柜：无。'],
    contact: '联系方式', operator: '运营', weekdays: '工作日 8:30–17:00（日本时间）', japanese: '日本語のページ',
  },
};
const LANGS = [['en', 'English', 'en'], ['ko', '한국어', 'ko'], ['zh', '中文', 'zh-Hans']];

const code = document.documentElement.dataset.lang;
const t = T[code];
document.title = t.title;

// 해외에서 걸 수 있게 국제 전화 형식으로 잇는다(0545… → +81 545…)
const telHref = (tel) => `tel:+81${tel.replace(/\D/g, '').slice(1)}`;
const place = (s) => `${t.wing[s.wing]} ${s.floorNote ? t.floors12 : t.floor(s.floor)}`;
const shopCard = (s) => `
  <li>
    <p class="type">${esc(t.cat[s.category])}</p>
    <h3 lang="ja">${esc(s.name)}</h3>
    <p>${esc(t.shop[s.id])}</p>
    <dl>
      <dt>${t.hours}</dt><dd>${s.paused ? t.paused : `${s.open}–${s.close}`}</dd>
      <dt>${t.place}</dt><dd>${esc(place(s))}</dd>
      ${s.tel ? `<dt>${t.phone}</dt><dd><a href="${telHref(s.tel)}">${esc(s.tel)}</a></dd>` : ''}
      ${s.url ? `<dt>${t.site}</dt><dd><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(new URL(s.url).hostname.replace(/^www\./, ''))}</a></dd>` : ''}
    </dl>
  </li>`;

document.body.innerHTML = `
  <header class="head">
    <nav class="langs" aria-label="Language">
      <a href="../" lang="ja" hreflang="ja">${t.japanese}</a>
      ${LANGS.map(([dir, label, tag]) => `<a href="../${dir}/" lang="${tag}" hreflang="${tag}"${dir === code ? ' aria-current="page"' : ''}>${label}</a>`).join('')}
    </nav>
    <p class="kicker">${esc(t.kicker)}</p>
    <h1><span lang="ja">${esc(facility.name)}</span> <small>${esc(facility.nameEn)}</small></h1>
    <p class="lede">${esc(t.lead)}</p>
    <p class="draft">${esc(t.draft)}</p>
  </header>
  <main>
    <section class="sec"><h2>${t.about}</h2><p>${esc(t.aboutText)}</p></section>
    <section class="sec">
      <h2>${t.shops}</h2>
      <ul class="shoplist">${shops.map(shopCard).join('')}</ul>
      <p class="small">${esc(t.holiday)}</p>
    </section>
    <section class="sec">
      <h2>${t.access}</h2>
      <dl class="rows">
        <dt>${t.address}</dt>
        <dd><span lang="ja">〒${esc(facility.zip)} ${esc(facility.address)}</span><br><a href="${esc(facility.mapUrl)}" target="_blank" rel="noopener">${t.map}</a></dd>
        <dt>${t.access}</dt><dd>${t.by.map(esc).join('<br>')}</dd>
        <dt>${t.parking}</dt><dd>${esc(t.parkingText)}</dd>
      </dl>
    </section>
    <section class="sec"><h2>${t.facilities}</h2><ul class="plain">${t.services.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></section>
    <section class="sec">
      <h2>${t.contact}</h2>
      <dl class="rows">
        <dt>${t.phone}</dt><dd><a href="${telHref(facility.tel)}">${esc(facility.tel)}</a><br>${esc(t.weekdays)}</dd>
        <dt>Email</dt><dd><a href="mailto:${esc(facility.email)}">${esc(facility.email)}</a></dd>
        <dt>${t.operator}</dt><dd lang="ja">${esc(facility.operator.name)}</dd>
      </dl>
    </section>
  </main>
  <footer class="foot"><p lang="ja">${esc(facility.name)}　〒${esc(facility.zip)} ${esc(facility.address)}</p></footer>`;
