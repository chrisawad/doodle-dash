import { circle, emoji, line, path, rect } from './shapes.ts'

const symbols: Record<string, string> = {
  cat: '🐱', dog: '🐶', mouse: '🐭', rabbit: '🐰', fish: '🐟', shark: '🦈',
  whale: '🐳', octopus: '🐙', snake: '🐍', elephant: '🐘', bear: '🐻', duck: '🦆',
  giraffe: '🦒', cow: '🐄', pig: '🐷', bird: '🐦', butterfly: '🦋', bee: '🐝',
  spider: '🕷️', crab: '🦀', snail: '🐌', turtle: '🐢', penguin: '🐧', owl: '🦉',
  apple: '🍎', banana: '🍌', watermelon: '🍉', grapes: '🍇', cherry: '🍒', strawberry: '🍓',
  carrot: '🥕', cheese: '🧀', pizza: '🍕', egg: '🥚', cake: '🎂', donut: '🍩',
  lollipop: '🍭', 'ice cream': '🍦', cookie: '🍪', hamburger: '🍔', sun: '☀️', moon: '🌙',
  star: '⭐', rainbow: '🌈', cloud: '☁️', snowman: '⛄', mountain: '🏔️', tree: '🌳',
  flower: '🌻', leaf: '🍁', mushroom: '🍄', cactus: '🌵', 'palm tree': '🌴', volcano: '🌋',
  rain: '🌧️', fire: '🔥', house: '🏠', tent: '⛺', castle: '🏰', car: '🚗',
  bus: '🚌', train: '🚂', boat: '⛵', airplane: '✈️', rocket: '🚀', bicycle: '🚲',
  kite: '🪁', balloon: '🎈', ball: '⚽', 'teddy bear': '🧸', gift: '🎁', flag: '🚩',
  hat: '🎩', shoe: '👟', glasses: '👓', crown: '👑', ring: '💍', dress: '👗',
  umbrella: '☂️', hand: '✋', eye: '👁️', nose: '👃', ear: '👂', tooth: '🦷',
  heart: '❤️', ghost: '👻', monster: '👾', book: '📖', pencil: '✏️', clock: '🕒',
  key: '🔑', bed: '🛏️', chair: '🪑', door: '🚪', bottle: '🍼', spoon: '🥄',
  scissors: '✂️', bell: '🔔', candle: '🕯️', hammer: '🔨', brush: '🖌️', camera: '📷',
  phone: '📱', guitar: '🎸',
}

const ink = '#292442'
export const easy: Record<string, string> = {
  ...Object.fromEntries(Object.entries(symbols).map(([word, symbol]) => [word, emoji(symbol)])),
  sock: path('M36 8H76V57Q76 68 62 76L33 91Q10 97 10 76Q10 68 20 61L36 51Z', '#6cc9ff')
    + rect(32, 5, 48, 17, '#ff86a1', 5, ink)
    + path('M76 48Q57 46 59 77Q76 69 76 57Z M16 64Q35 68 34 91Q1 96 12 68Z', '#ff86a1'),
  window: rect(11, 9, 78, 80, '#91ddff', 4, ink, 5)
    + circle(68, 29, 10, '#ffe155')
    + path('M15 72L34 57L57 72L69 66L85 75V86H15Z', '#72cc84', 'none')
    + path('M50 10V89M11 48H89M5 90H95', 'none', ink, 6),
  cup: path('M64 33H80C104 33 94 70 66 65', 'none', ink, 9)
    + path('M10 24H73L67 71Q66 85 53 85H30Q17 85 16 71Z', '#ff818a')
    + path('M10 24C10 6 73 6 73 24S10 42 10 24Z', '#a8e8ff'),
  fork: path('M30 8V31Q30 46 45 48L42 86C42 96 58 96 58 86L55 48Q70 46 70 31V8H62V31H54V8H46V31H38V8Z', '#b4cad9', ink, 3),
  ladder: path('M30 22H76M28 43H74M26 64H72M24 85H70', 'none', '#ab5828', 8)
    + path('M33 7L21 94M79 7L67 94', 'none', '#e3933f', 10),
  lamp: circle(50, 50, 16, '#ffe05c')
    + line(50, 53, 50, 84, ink, 8)
    + path('M28 11H72L88 54H12Z', '#ffd743')
    + rect(23, 81, 54, 10, '#79cdeb', 4, ink),
  bucket: path('M12 32H88L77 83Q50 96 23 83Z', '#4baff6')
    + path('M12 32C12 14 88 14 88 32S12 50 12 32Z', '#2960af')
    + path('M19 38C19 -5 81 -5 81 38', 'none', ink, 5),
  pillow: path('M9 18Q15 13 23 22Q50 14 77 22Q98 10 89 31Q96 50 89 69Q98 90 77 78Q50 86 23 78Q2 90 11 69Q4 50 11 31Q6 22 9 18Z', '#d1c4ff')
    + path('M17 28L27 36M83 28L73 36M17 72L27 64M83 72L73 64', 'none', '#8070bd'),
}
