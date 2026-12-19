import { emoji, line, circle, rect, path } from './shapes.ts'

const ink = '#292442'
const white = '#fff'
const red = '#ff555b'
const gold = '#ffca3a'
const orange = '#ff913b'
const leaf = '#66cf62'
const mint = '#b7ef86'
const wood = '#b7764f'
const sand = '#ffd591'
const water = '#36bdf2'
const ice = '#c9f5ff'
const steel = '#95abc9'
const pink = '#ff7db4'
const violet = '#ae93ff'

const row = (xs: number[], paint: (x: number) => string) => xs.map(paint).join('')
const box = (x: number, y: number, w: number, h: number, fill: string, r = 4) =>
  rect(x, y, w, h, fill, r, ink, 3)
const dot = (x: number, y: number, r: number, fill: string) => circle(x, y, r, fill, ink, 3)
const eye = (x: number, y: number, r = 5) => dot(x, y, r, white) + circle(x + 1, y, r / 2, ink)
const waves = path('M5 84q9 8 18 0t18 0t18 0t18 0t18 0', 'none', water, 6)
const bubbles = dot(17, 21, 6, ice) + dot(24, 35, 3, ice)
const cottage =
  box(28, 34, 44, 35, sand) + box(43, 45, 14, 24, wood) +
  path('M20 36L50 11L80 36Z', red)

export const medium: Record<string, string> = {
  chameleon:
    line(6, 84, 93, 70, wood, 9) +
    path('M36 42C4 19 0 75 22 64C32 59 25 47 18 54', 'none', ink, 12) +
    path('M36 42C4 19 0 75 22 64C32 59 25 47 18 54', 'none', leaf, 6) +
    path('M27 55Q27 16 65 32L78 17Q95 31 91 50Q80 64 27 55Z', leaf) +
    path('M38 56L35 76H44M62 57L67 72H75M76 46Q78 51 91 46') +
    eye(76, 34, 9) + dot(42, 43, 4, gold) + dot(56, 43, 4, gold) +
    path('M87 48L96 50', 'none', pink, 5),
  seahorse:
    bubbles + path('M64 37L82 35L79 55L60 49Z', orange) +
    path('M34 27L45 23Q47 10 59 14L68 8L68 17L78 17L70 26Q74 36 58 44' +
      'Q41 54 60 60C85 66 69 100 46 88C30 79 46 64 53 76Q42 77 54 82' +
      'Q73 80 52 70Q18 58 47 33L34 36Z', gold) +
    eye(55, 24) + path('M39 49L48 51M41 59L49 58', 'none', orange, 4),
  jellyfish:
    row([23, 41, 59, 77], (x) => path(`M${x} 45c-18 21 12 26 0 44`, 'none', violet, 7)) +
    path('M12 49C13 0 87 0 88 49Q79 62 69 50Q59 62 50 50Q40 62 31 50Q22 62 12 49Z', pink) +
    circle(36, 34, 4, ink) + circle(64, 34, 4, ink) + path('M45 40Q50 46 55 40', 'none', ink, 3),
  flamingo: emoji('🦩'),
  kangaroo: emoji('🦘'),
  hedgehog: emoji('🦔'),
  koala: emoji('🐨'),
  lobster: emoji('🦞'),
  woodpecker:
    box(74, 4, 19, 92, wood) + path('M81 7V19M86 42V59M81 76V91', 'none', sand, 4) +
    path('M42 32L11 87L39 73Q70 67 56 38Z', white) +
    path('M43 36Q59 51 42 61L12 88Z', ink) +
    path('M34 27L20 13Q50 4 59 24Z', red) + dot(46, 30, 12, white) +
    path('M57 26L75 32L57 35Z', gold) + circle(49, 28, 3, ink) +
    path('M52 61L72 60M47 68L71 73M64 14L68 20M88 24L84 29'),
  ostrich:
    path('M33 60L27 88H39M54 62L61 88H73', 'none', orange, 6) +
    path('M56 51Q73 54 69 23', 'none', ink, 13) +
    path('M56 51Q73 54 69 23', 'none', sand, 7) +
    path('M16 43L6 24L24 31Q54 22 64 47Q60 71 31 63Q14 60 16 43Z', ink) +
    path('M47 42Q47 59 17 48L9 35L25 40L20 32Z', white, steel, 2) +
    dot(70, 18, 11, sand) + circle(74, 16, 3, ink) + path('M81 17L94 23H81Z', orange, ink, 3),
  peacock: emoji('🦚'),
  raccoon: emoji('🦝'),
  ladybug: emoji('🐞'),
  squirrel: emoji('🐿️'),
  crocodile: emoji('🐊'),
  bat: emoji('🦇'),
  birdhouse:
    line(50, 62, 50, 94, wood, 10) + box(22, 32, 55, 48, gold) +
    path('M10 37L50 7L90 37L83 45L50 21L17 45Z', red) +
    circle(49, 48, 12, ink) + line(34, 69, 63, 69, wood, 6) + emoji('🐦', 73, 60, 30),
  'spider web': emoji('🕸️'),
  beehive:
    box(33, 15, 35, 20, gold, 10) + box(23, 29, 55, 20, orange, 10) +
    box(16, 43, 69, 21, gold, 10) + box(11, 58, 79, 22, orange, 10) +
    box(9, 74, 83, 13, gold, 6) + circle(50, 63, 12, ink) + emoji('🐝', 82, 21, 28),
  'fish tank':
    box(8, 19, 84, 62, ice) + rect(10, 66, 80, 13, sand) +
    path('M23 70Q5 32 26 58Q32 20 33 54Q46 45 29 70Z', leaf, ink, 2) +
    emoji('🐠', 61, 47, 38) + circle(39, 37, 4, water) + circle(34, 29, 3, water) +
    box(5, 11, 90, 10, steel) + box(5, 79, 90, 9, steel),
  dinosaur: emoji('🦕'),
  dragon: emoji('🐉'),
  mermaid: emoji('🧜‍♀️'),
  unicorn: emoji('🦄'),
  pirate:
    dot(50, 55, 33, sand) +
    path('M21 32L8 48L20 48L13 63L28 49Z', red) +
    path('M15 40Q17 5 50 6Q83 7 85 40Z', red) + emoji('☠️', 50, 24, 24) +
    eye(36, 53) + line(46, 41, 79, 60) + dot(62, 52, 9, ink) +
    path('M37 69Q50 80 63 69') + circle(83, 68, 7, 'none', gold, 5),
  astronaut: emoji('👨‍🚀'),
  magician:
    emoji('🐰', 44, 36, 49) + path('M17 46H73L66 85H24Z', ink) +
    rect(23, 65, 44, 10, red) + box(10, 44, 69, 9, violet) +
    line(72, 59, 91, 22, ink, 7) + line(87, 30, 91, 22, gold, 7) + emoji('✨', 78, 15, 22),
  chef: emoji('👨‍🍳'),
  detective: emoji('🕵️'),
  firefighter: emoji('👨‍🚒'),
  dentist: emoji('👩‍⚕️', 40, 49, 71) + emoji('🦷', 72, 68, 42),
  clown: emoji('🤡'),
  'roller skates': emoji('🛼', 36, 44, 55) + emoji('🛼', 61, 61, 55),
  surfboard:
    path('M17 82Q19 33 83 10Q85 53 32 91Z', gold) +
    path('M26 83L76 18', 'none', red, 7) + path('M34 67L57 55L37 78Z', water, ink, 3) + waves,
  skateboard: emoji('🛹'),
  snowboard:
    '<g transform="rotate(37 50 50)">' + rect(33, 1, 34, 98, water, 17, ink) +
    path('M35 62L65 46V55L35 71Z', gold, 'none') +
    rect(38, 24, 24, 13, white, 5, ink) + rect(38, 67, 24, 13, white, 5, ink) + '</g>',
  'basketball hoop':
    box(18, 9, 70, 48, ice) + rect(39, 27, 31, 23, white, 0, red, 4) +
    path('M31 51L42 87H68L79 51ZM33 56L66 84M75 56L44 84M45 52L70 71M65 52L39 71', 'none', ink, 3) +
    line(26, 50, 83, 50, red, 7) + emoji('🏀', 25, 28, 35),
  trampoline:
    path('M13 63V83M87 63V83M50 72V91', 'none', steel, 7) +
    '<ellipse cx="50" cy="63" rx="43" ry="14" fill="#292442" stroke="#36bdf2" stroke-width="7"/>' +
    dot(50, 12, 8, gold) + path('M50 20V34L37 46M50 34L63 46M32 17L50 28L68 17') +
    path('M24 29L21 40M76 29L79 40', 'none', red, 4),
  bowling: emoji('🎳'),
  golf: emoji('⛳'),
  waterfall:
    path('M7 75V21L25 10L80 16L94 28V78Z', steel) +
    path('M7 23L19 8L84 11L94 29L70 26L47 34L22 24Z', leaf) +
    path('M25 20H69Q79 20 76 46L88 84H14L29 42Q34 26 25 20Z', water) +
    path('M42 28L34 66M58 35L65 72', 'none', white, 5) +
    row([22, 42, 62, 80], (x) => circle(x, 77, 11, ice)) + waves,
  tornado: emoji('🌪️'),
  lightning: emoji('⚡'),
  campfire:
    line(20, 68, 80, 86, wood, 14) + line(80, 68, 20, 86, wood, 14) +
    dot(20, 86, 7, sand) + dot(80, 86, 7, sand) + emoji('🔥', 50, 40, 62),
  igloo:
    path('M6 76C6 1 91 1 91 76Z', ice) +
    path('M11 56H87M20 37H78M49 20V37M30 37V56M67 37V56M20 56V76', 'none', steel, 3) +
    path('M37 77V67C37 40 78 40 78 67V77Z', white) +
    path('M47 76V67C47 53 68 53 68 67V76Z', ink),
  island: emoji('🏝️'),
  desert: emoji('🏜️'),
  iceberg:
    path('M6 49H94L68 83L45 94L31 74Z', water) +
    path('M10 47L27 26L37 31L59 7L71 30L79 25L91 47Z', ice) +
    path('M59 13L46 43L67 39ZM38 55L50 84L58 60Z', white, 'none') +
    line(5, 48, 95, 48, '#2576b8', 5),
  lighthouse:
    path('M40 27H60L73 85H27Z', white) + path('M37 42L62 34L65 48L34 56ZM31 70L68 60L71 74L28 84Z', red, 'none') +
    path('M38 18L6 10V33L38 25M62 18L94 10V33L62 25', gold, 'none') +
    box(37, 14, 26, 17, gold) + path('M32 15L50 4L68 15ZM31 31H69', red) + waves,
  windmill:
    path('M37 32H63L76 89H24Z', sand) + box(43, 70, 14, 19, wood) +
    row([0, 90, 180, 270], (a) => `<g transform="rotate(${a} 50 40)">` +
      path('M50 40L15 15L25 6L47 28Z', white, ink, 3) + '</g>') + dot(50, 40, 7, red),
  treehouse:
    box(41, 53, 18, 41, wood) + row([22, 50, 77], (x) => dot(x, 40, 19, leaf)) +
    cottage + line(18, 69, 82, 69, wood, 5) + path('M22 71V94M35 71V94M22 79H35M22 88H35', 'none', ink, 3),
  drawbridge:
    rect(6, 76, 88, 16, ice) + waves +
    row([0, 1], (side) => (side ? '<g transform="translate(100 0) scale(-1 1)">' : '<g>') +
      path('M7 74V17H14V24H21V17H27V74Z', steel, ink, 3) +
      line(23, 32, 44, 42, ink, 3) + line(24, 71, 43, 42, wood, 9) +
      dot(23, 70, 5, gold) + '</g>'),
  skyscraper:
    line(50, 5, 50, 24) + box(37, 17, 26, 14, steel) + box(29, 26, 42, 64, water) +
    row([37, 54], (x) => row([34, 49, 64, 79], (y) => rect(x, y, 9, 7, ice))) +
    box(6, 59, 21, 31, violet) + box(73, 52, 21, 38, gold) + line(5, 91, 95, 91),
  'swimming pool':
    box(6, 29, 88, 59, sand, 12) + box(12, 35, 76, 47, water, 8) +
    path('M21 27V17C21 6 34 6 34 17V55M43 27V17C43 6 56 6 56 17V55M34 29H56M34 43H56') +
    path('M22 67q7 7 14 0t14 0', 'none', white, 4) +
    circle(69, 59, 12, 'none', white, 8) + path('M69 47V47.1M69 71V71.1M57 59V59.1M81 59V59.1', 'none', red, 8),
  fountain: emoji('⛲'),
  playground:
    path('M8 84H94', 'none', leaf, 8) + path('M12 80V28H41V80M12 45H41M12 59H41') +
    path('M5 29L26 8L48 29Z', red) +
    path('M31 33H43C65 35 61 73 91 68V80C53 86 58 46 31 45Z', gold) +
    path('M56 22H92V81M63 22V53M82 22V53', 'none', ink, 3) + box(59, 51, 27, 6, water),
  'hot air balloon':
    path('M35 62L42 82H58L65 62') +
    path('M36 70C-28 -14 128 -14 64 70Z', red) +
    path('M42 69C2 -12 98 -12 58 69Z', gold, ink, 3) +
    path('M48 68Q36 10 50 10Q64 10 52 68Z', water, 'none') + box(39, 79, 22, 14, wood),
  submarine:
    path('M42 40V17H56', 'none', ink, 11) + path('M42 40V17H56', 'none', gold, 5) +
    box(30, 31, 31, 12, orange) + path('M78 56L93 40V77L78 63Z', red) +
    box(8, 40, 75, 38, gold, 19) + row([26, 45, 64], (x) => dot(x, 58, 7, ice)) +
    dot(71, 25, 4, ice) + dot(82, 12, 6, ice),
  helicopter: emoji('🚁'),
  tractor: emoji('🚜'),
  ambulance: emoji('🚑'),
  'fire truck': emoji('🚒'),
  taxi: emoji('🚕'),
  parachute: emoji('🪂'),
  'traffic light': emoji('🚦'),
  railroad: emoji('🛤️'),
  'gas station':
    box(13, 23, 74, 53, ice) + box(5, 11, 90, 15, red) +
    path('M7 84H93') + emoji('⛽', 48, 56, 55),
  crosswalk:
    rect(4, 15, 92, 72, '#475168', 5) +
    row([19, 37, 55, 73], (x) => rect(x, 22, 10, 58, white)) +
    emoji('🚶', 47, 43, 57),
  'parking lot':
    rect(4, 12, 92, 76, '#475168', 6) + row([8, 36, 64, 92], (x) => line(x, 15, x, 56, white, 3)) +
    row([12, 68], (x) => box(x, 18, 20, 35, x === 12 ? gold : red, 6) + rect(x + 2, 25, 16, 7, ice, 2) +
      rect(x + 2, 42, 16, 5, ice, 2)) + path('M15 71H35M44 71H64M73 71H85', 'none', gold, 4),
  suitcase: emoji('🧳'),
  backpack: emoji('🎒'),
  mailbox: emoji('📬'),
  pancakes: emoji('🥞'),
  popcorn: emoji('🍿'),
  pineapple: emoji('🍍'),
  avocado: emoji('🥑'),
  cupcake: emoji('🧁'),
  taco: emoji('🌮'),
  sandwich: emoji('🥪'),
  spaghetti: emoji('🍝'),
  headphones: emoji('🎧'),
  laptop: emoji('💻'),
  'video game':
    rect(5, 7, 90, 57, ink, 8) + rect(12, 14, 76, 42, ice, 4) +
    path('M12 52H36V43H63V34H88V56H12Z', leaf, 'none') +
    emoji('🏃', 31, 39, 24) + emoji('⭐', 72, 24, 18) + emoji('🎮', 50, 75, 44),
  microphone: emoji('🎤'),
  piano:
    box(9, 20, 82, 48, '#4e446d') + box(5, 45, 90, 23, white) +
    row([17, 28, 39, 50, 61, 72, 83], (x) => line(x, 46, x, 67, ink, 2)) +
    row([17, 28, 50, 61, 72], (x) => rect(x - 4, 45, 8, 14, ink)) +
    row([16, 76], (x) => rect(x, 68, 8, 21, ink)) + line(33, 33, 67, 33, gold, 4),
  trumpet: emoji('🎺'),
  'drum kit':
    row([19, 81], (x) => line(x, 22, x, 83, ink, 3) +
      box(x - 14, 18, 28, 7, gold) + box(x - 12, 42, 24, 20, red)) +
    box(33, 28, 34, 21, orange) + dot(50, 66, 24, red) + dot(50, 66, 17, white) +
    path('M35 14L61 30M65 14L39 30', 'none', wood, 4),
  violin: emoji('🎻'),
  toothbrush:
    path('M15 85L72 28', 'none', ink, 16) + path('M15 85L72 28', 'none', water, 10) +
    path('M15 85L42 58', 'none', leaf, 10) +
    row([0, 6, 12, 18], (x) => line(56 + x, 40 - x, 44 + x, 28 - x, steel, 5)) +
    path('M45 24Q27 10 62 7Q57 9 61 12Z', mint, ink, 3),
  'washing machine':
    box(17, 8, 66, 84, steel, 6) + box(17, 8, 66, 19, ice) + dot(69, 17, 5, red) +
    line(26, 18, 44, 18) + dot(50, 58, 24, white) + dot(50, 58, 18, water) +
    path('M35 57Q42 49 51 57T65 57', 'none', white, 4),
  toaster:
    path('M30 53V28C10 2 79 2 61 28V53Z', sand, wood, 5) +
    box(12, 39, 71, 43, red, 10) + line(24, 46, 70, 46) +
    dot(67, 66, 7, white) + path('M84 56H93M24 82V88M71 82V88', 'none', ink, 6),
  refrigerator:
    box(22, 7, 56, 85, ice, 6) + line(22, 39, 78, 39) + path('M31 19V30M31 49V64', 'none', ink, 5) +
    emoji('❄️', 57, 23, 21) + rect(52, 53, 15, 18, gold, 2) + circle(59, 54, 4, red),
  'vacuum cleaner':
    path('M27 54C-17 9 60 -11 66 29L77 74', 'none', ink, 11) +
    path('M27 54C-17 9 60 -11 66 29L77 74', 'none', steel, 5) +
    box(7, 47, 48, 32, red, 13) + dot(20, 73, 11, ink) + circle(20, 73, 6, steel) +
    box(59, 75, 36, 12, water) + line(66, 28, 77, 72, ink, 7),
  blender:
    box(58, 25, 26, 31, ice, 9) + box(64, 32, 12, 15, white) +
    path('M18 18H71L62 65H34Z', ice) + path('M30 36Q46 43 64 36L59 63H36Z', pink, 'none') +
    path('M39 55L47 60L56 54M42 13V7H52V13') + box(19, 12, 54, 8, ink) +
    box(24, 63, 48, 26, water) + dot(48, 76, 6, white),
  bathtub: emoji('🛁'),
  'alarm clock': emoji('⏰'),
  flashlight: emoji('🔦'),
  telescope: emoji('🔭'),
  compass: emoji('🧭'),
  wheelbarrow:
    path('M14 72L76 37L92 32M46 56L57 81L66 54', 'none', ink, 6) +
    path('M7 26H73L60 55H25Z', red) + dot(21, 73, 13, ink) + circle(21, 73, 6, steel),
  binoculars:
    box(21, 15, 20, 28, ink) + box(59, 15, 20, 28, ink) + box(35, 34, 30, 22, steel) +
    row([27, 73], (x) => path(`M${x - 18} 61l7 -33h22l7 33Z`, steel) +
      dot(x, 64, 20, ink) + circle(x, 64, 14, water) + circle(x - 5, 59, 5, white)),
  'treasure chest':
    path('M11 52V28Q11 12 27 12H73Q89 12 89 28V52Z', wood) + box(13, 30, 74, 31, ink) +
    row([22, 39, 56, 73], (x) => dot(x, 47, 9, gold)) + emoji('💎', 53, 35, 24) +
    box(10, 52, 80, 33, wood) + row([20, 73], (x) => rect(x, 53, 7, 31, gold)) +
    box(41, 52, 18, 18, gold) + circle(50, 61, 3, ink) + emoji('✨', 84, 17, 26),
  hourglass: emoji('⏳'),
  'magnifying glass': emoji('🔍'),
  snowflake: emoji('❄️'),
  sandcastle:
    path('M6 86L10 37H18V45H26V37H34V57H66V37H74V45H82V37H90L94 86Z', sand) +
    path('M32 85L36 26H44V34H56V26H64L68 85Z', gold) +
    path('M42 85V69C42 57 58 57 58 69V85Z', wood) +
    line(50, 32, 50, 6, ink, 3) + path('M51 6L75 13L51 20Z', red, ink, 3) + line(5, 88, 95, 88, sand, 6),
  'snow globe':
    dot(50, 42, 36, ice) + emoji('⛄', 50, 47, 43) +
    row([26, 55, 69], (x) => circle(x, 22, 4, white)) + circle(74, 42, 4, white) +
    path('M26 69H74L84 89H16Z', red) + line(38, 79, 62, 79, gold, 4),
  'birthday party': emoji('🎈', 21, 32, 37) + emoji('🎉', 77, 26, 37) + emoji('🎂', 50, 59, 60),
  'ferris wheel': emoji('🎡'),
  puppet:
    path('M14 12H86M35 5L65 19', 'none', wood, 7) +
    path('M17 15V55M50 15V30M83 15V55', 'none', ink, 2) +
    path('M17 54L34 66L44 54M83 54L66 66L56 54M45 69L33 88M55 69L67 88', 'none', wood, 7) +
    box(37, 48, 26, 26, red) + dot(50, 36, 15, sand) +
    circle(45, 34, 2, ink) + circle(55, 34, 2, ink) + path('M45 41Q50 46 55 41', 'none', ink, 2),
  fireworks: emoji('🎆'),
  'fishing rod': emoji('🎣'),
}
