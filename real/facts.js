
export const colors = {
  stucco:     { name: 'スタッコ(黄土がかった桃色)', sun: '#c1ac9e', shade: '#998277' },
  stuccoText: { name: '壁文字の赤茶', sun: '#8a6a5d', shade: '#6c4a3d' },
  pinkPanel:  { name: '目地のある桃色の外壁', sun: '#cb9b88', shade: '#926555' },
  pinkRiser:  { name: '屋上階段の蹴込み', sun: '#b87c60', shade: '#965f45', est: 'sun' },
  greyWall:   { name: '濃い灰色の壁', sun: '#93969b', shade: '#434247', tone: 0.6 },
  redBrown:   { name: '赤茶の壁と看板板', sun: '#845a56', shade: '#654c48' },
  darkWood:   { name: '焦げ茶の木(階段・手すり)', sun: '#5a453f', shade: '#544748' },
  tread:      { name: '色のさめた踏み板', sun: '#7d7774', shade: '#676264', est: 'sun' },
  stringer:   { name: '階段の桃色の受け', sun: '#ba9497', shade: '#8c6d70', est: 'shade' },
  deck:       { name: '2階のデッキ板', sun: '#d0c5b6', shade: '#847a76' },
  tile:       { name: '中庭のタイル', sun: '#dabea2', shade: '#85756c' },
  asphalt:    { name: 'アスファルト', sun: '#82817d', shade: '#605f5c', est: 'shade' },
  boardWhite: { name: '板壁の白い帯', sun: '#dfd9d2', shade: '#c3b1a2', est: 'sun' },
  boardMid:   { name: '板壁の水色の帯', sun: '#8ba0ae', shade: '#798785' },
  boardDark:  { name: '板壁の濃い青の帯', sun: '#597e9d', shade: '#4a606a', est: 'sun' },
 
  navy:       { name: '紺', sun: '#1f406c', shade: '#040723' },
  clapboard:  { name: '焦げ茶の横板', sun: '#6b5550', shade: '#4d3d3a', est: 'sun shade' },
  cornice:    { name: '白い軒飾り', sun: '#d6d9d9', shade: '#a9abab', est: 'shade' },
  parapet:    { name: '屋上の手すり壁', sun: '#bec4c2', shade: '#969a98', est: 'shade' },
  roof:       { name: '屋上の防水', sun: '#969e9f', shade: '#737a7b', est: 'shade' },
  signCream:  { name: '生成りの看板', sun: '#d1d0bf', shade: '#a9a898', est: 'shade' },
  mortar:     { name: 'モルタル', sun: '#84817a', shade: '#615f59', est: 'shade' },
  awning:     { name: '白い日よけ', sun: '#f0efea', shade: '#c4c5c2', est: 'sun shade' },
  zinSign:    { name: '桃色がかった看板', sun: '#eeb9a6', shade: '#c08d7b', est: 'sun shade' },
  glass:      { name: 'ガラス', sun: '#8fa3ab', shade: '#4c585e', est: 'sun shade' },
  opening:    { name: '開口の暗がり', sun: '#3a3534', shade: '#241f1f', est: 'sun shade' },
  frame:      { name: '本館の格子の枠', sun: '#b69d88', shade: '#94806f', est: 'shade' },
  mainWall:   { name: '本館の壁', sun: '#cbad94', shade: '#a88b74', est: 'shade' },
  mainCream:  { name: '本館の生成りの壁', sun: '#dad9c4', shade: '#b3b19c', est: 'sun shade' },
  archCream:  { name: 'アーチの生成り', sun: '#dad9c4', shade: '#b8b7a4', est: 'shade' },
  archWave:   { name: 'アーチの波', sun: '#0584b1', shade: '#04678a', est: 'shade' },
  archText:   { name: 'アーチの文字', sun: '#48507c', shade: '#363c5e', est: 'shade' },
  yellow:     { name: '黄色い階段の壁', sun: '#d8aa24', shade: '#d29708' },
  yellowLow:  { name: '正面の低い黄色い壁', sun: '#e6c70a', shade: '#b89f08', est: 'shade' },
  stairTile:  { name: '階段の灰色タイル', sun: '#827f7a', shade: '#504b46' },
  knotWood:   { name: '節のある板', sun: '#b98c61', shade: '#8d6a49', est: 'shade' },
  concrete:   { name: 'コンクリート', sun: '#a09a8c', shade: '#77736a', est: 'shade' },
  paving:     { name: '東の歩道のブロック', sun: '#b3aca4', shade: '#7f7a75', est: 'sun shade' },
  steel:      { name: '銀色の換気管', sun: '#c3c8ca', shade: '#8b9092', est: 'sun shade' },
  membrane:   { name: '半透明の屋根', sun: '#e8ecea', shade: '#c4cac8', est: 'sun shade' },
  unseen:     { name: '撮影されていない面', sun: '#c9c4bb', shade: '#a5a098', est: 'sun shade' },
};

export function colorOf(name) {
  const { sun, shade, tone = 0 } = colors[name], at = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return `#${[1, 3, 5].map((i) => Math.round(at(sun, i) + (at(shade, i) - at(sun, i)) * tone).toString(16).padStart(2, '0')).join('')}`;
}

export const heightsEst = {
  court: 0.4,
  deckUnder: 3.4,
  floor2: 4.3,
  northTop: 9.4,
  eastTop: 9.7,
  towerEave: 8.4,
  towerPeak: 9.2,
  roofWest: 8.8,
  mainFloor2: 3.8,
  mainTop: 10,
  frameBeam: 9,
  archBase: 3, archSpring: 3.7, archTop: 5.6,
  creamTop: 5.1,
};

export const west = {
  stairs: { x: [6.9, 14.6], y: [14.4, 16.5], lowerEst: 16, upper: 6, landingEst: 0.9 },
  roofStairs: { yEst: [14.6, 16.3], xEst: [17.3, 22.3], stepsEst: 25 },
  roofOpeningEst: { y: [14.75, 16.15], h: [4.3, 7.3] },
};
export const westEst = {
  steps: { x: [4, 4.45, 4.9], y: [10.6, 16.5] },
  ramp: { x: [0, 4.9], y: [7.7, 10.4] },
  blueDeck: { x: [1.5, 4], y: [0, 7.6], h: 0.45, step: { x: [0.9, 1.5], y: [3.3, 5.9] } },
  awning: { x: [1.7, 4], y: [0.05, 7.6], h: [2.55, 3.65] },
  northFront: { band: [3.65, 4.5], clapboard: [4.5, 6.85], windows: { y: [1.55, 6.35], h: [5.05, 6.55], cols: [0.75, 1.75, 1.75, 0.55] }, sign: [6.85, 8.75], cornice: [8.75, 9.4] },
  boardWall: { h: [0.4, 3.4], signWindow: { x: [11.4, 15.5], h: [1.32, 2.77] }, door: { x: [9, 9.9], h: [0.4, 2.5] }, cornerDoor: { x: [15.9, 16.7], h: [0.4, 2.5] }, opening: { x: [5.6, 7.9], h: [0.4, 2.6] }, stripe: 0.17 },
  north2f: { glass: { x: [7.4, 11.4], h: [4.4, 6.9] }, glass2: { x: [12.6, 15.4], h: [4.4, 6.9] }, cornice: [8.2, 9.4] },
  east2f: { glass: { y: [8.3, 12.4], h: [4.4, 6.8] }, door: { y: [12.9, 13.9], h: [4.3, 6.6] }, cornice: [8.5, 9.7] },
  north1f: { boards: [[0, 1.25], [6.95, 7.7]], window: { y: [1.35, 4], h: [0.95, 2.75] }, door: { y: [4.1, 6.3], h: [0.45, 2.75] } },
  zin: { sign: { y: [10.4, 13.9], h: [3.5, 4.12] }, noren: { y: [10.6, 12.3], h: [2, 2.75] }, post: [8.5, 8.7] },
  pergola: { x: [4.2, 7, 9.8], y: 9.95, h: 6.7 },
  deckPosts: [4.35, 8.5, 12.7],
  tower: { y: [16.5, 19.5], front: [[16.5, 8.4], [17, 8.4], [17.5, 8.55], [18, 9], [18.5, 8.55], [19, 8.4], [19.5, 8.4]], cornice: 0.32 },
  slope: { y: [19.5, 22], h: [5.85, 5] },
  diamond: { y: 18, h: [5.55, 8], half: 0.75 },
  umigohanSign: { y: [16.6, 21.7], h: [4.25, 5.2] },
  umigohanWindows: { y: [17.3, 21.7], h: [3.75, 4.25] },
  canopy: { x: [2, 4.6], y: [16.7, 22], h: [3, 3.75] },
  umigohanDoor: { y: [17.4, 19.25], h: [0, 2.5] }, umigohanWindow: { y: [19.95, 21.3], h: [0.7, 2.3] },
  wallText: { x: 5.7, h: [2.9, 8] },
};

export const main = {
  passage: { y: [12.2, 16.1] },
};
export const mainEst = {
  frame: { front: [17.5, 18.3], columns: [[0, 0.95], [5.7, 6.5], [11.6, 12.3], [17.4, 18.3]], backX: [12.4, 13.1] },
  arch: { x: 17.95, y: [12.35, 17.65] },
  wheel: { y: 16.35, h: 3.75, r: 0.55 },
  creamWall: { x: 17.3, y: [5.9, 17.6], h: [3.7, 5.1] },
  greenSign: { y: [0.95, 11.6], h: [3, 3.7] },
  yellowLow: { y: [0.6, 5], h: 0.95, rail: 1.7 },
  windows2f: { x: 12.7, list: [[1, 1.7, 6.9, 8.6], [1, 1.7, 4.9, 6.2]] },
  tsuboFrontX: 14.6,
  container: { x: [18.6, 21], y: [8.6, 13.1], h: [0.25, 3] },
  disc: { x: 18.1, y: 5.9, h: 4.05, r: [1.35, 1.2] },
};

export const tex = {
  boards: { file: 'boards.webp', wing: 'west', wall: { y: 7.7 }, x: [10.9, 16.9], h: [0.4, 3.4] },
  mainEntrance: { file: 'main-entrance.webp', wing: 'main', wall: { x: 18.1 }, y: [18.38, 11.63], h: [0, 5.83] },
  westFront: { file: 'west-front.webp', wing: 'west', wall: { x: 4 }, y: [-0.3, 22.25], h: [0, 9.8] },
};

export const linkRoofEst = { x: [24.6, 28.6], y: [11.9, 16.3], h: [3.5, 4.5] };
