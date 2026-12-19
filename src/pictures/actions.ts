import { emoji, line, circle, rect, path } from './shapes.ts'

const ink = '#292442'
const white = '#fff'
const red = '#ff555b'
const gold = '#ffca3a'
const orange = '#ff913b'
const leaf = '#66cf62'
const wood = '#b7764f'
const sand = '#ffd591'
const blue = '#288bea'
const water = '#36bdf2'
const ice = '#c9f5ff'
const steel = '#95abc9'
const pink = '#ff7db4'
const violet = '#ae93ff'

const group = (transform: string, inside: string) => '<g transform="' + transform + '">' + inside + '</g>'
const flip = (inside: string) => group('translate(100 0) scale(-1 1)', inside)
const box = (x: number, y: number, w: number, h: number, fill: string, r = 4) =>
  rect(x, y, w, h, fill, r, ink, 3)
const dot = (x: number, y: number, r: number, fill: string) => circle(x, y, r, fill, ink, 3)
const row = (xs: number[], paint: (x: number) => string) => xs.map(paint).join('')
const waves = path('M5 78q9 9 18 0t18 0t18 0t18 0t18 0M17 90q9 6 18 0t18 0t18 0t18 0', 'none', water, 6)
const head = (x: number, y: number, skin = sand) =>
  dot(x, y, 10, skin) + circle(x - 4, y - 2, 1.5, ink) + circle(x + 4, y - 2, 1.5, ink) +
  path('M' + (x - 3) + ' ' + (y + 3) + 'q3 3 6 0', 'none', ink, 2)
const lift = (shirt: string, skin: string) =>
  path('M14 91L24 72L35 91M13 34L17 59H31L39 34', 'none', ink, 6) +
  box(16, 56, 16, 20, shirt) + head(24, 46, skin)
const pull = (shirt: string, skin: string) =>
  path('M11 86L26 65L40 86M18 47L36 57L44 51', 'none', ink, 6) +
  group('rotate(-27 22 56)', box(14, 44, 16, 24, shirt)) + head(13, 34, skin)
const chair = (color: string) =>
  path('M17 64L13 88M39 64L43 88', 'none', ink, 6) +
  box(10, 33, 10, 32, color) + box(10, 58, 35, 10, color)
const pillow = (trim: string) =>
  path('M8 19Q26 25 44 19Q39 37 44 55Q26 50 8 55Q13 37 8 19Z', white, trim, 5) +
  path('M15 27L20 32M32 43L37 48', 'none', trim, 3)
const domino = (x: number, angle: number) =>
  group('translate(' + x + ' 78) rotate(' + angle + ')',
    rect(-7, -42, 14, 42, ink, 3) + line(-5, -21, 5, -21, white, 2) +
    circle(0, -32, 3, white) + circle(-2, -14, 2, white) + circle(2, -7, 2, white))
const runner = (x: number, shirt: string, skin: string) =>
  group('translate(' + x + ' 0)',
    path('M-18 74H-6L-2 57L12 66L18 84M-20 33L-8 42L4 38L18 30', 'none', ink, 6) +
    group('rotate(16 0 47)', box(-7, 34, 15, 26, shirt)) + head(8, 22, skin))
const traffic = (y: number) => emoji('🚗', 19, y, 30) + emoji('🚕', 50, y, 30) + emoji('🚙', 81, y, 30)
const roundaboutArrow = path('M28 31Q43 15 64 25M55 14L65 25L51 29', 'none', white, 4)
const parcel = (x: number) => box(x, 52, 22, 19, orange, 2) + rect(x + 8, 54, 6, 8, sand)
const waveBoat = path('M8 56H92L77 78H24Z', wood) +
  row([33, 50, 67], (x) => dot(x, 67, 4, gold))
const ridge = (d: string) => path(d, 'none', '#23668e', 4)

export const actions: Record<string, string> = {
  teamwork:
    box(10, 8, 80, 26, orange) + line(14, 13, 86, 13, gold, 4) +
    lift(blue, sand) + flip(lift(red, '#d99160')) + emoji('⭐', 50, 22, 20),
  luck: emoji('🍀'),
  silence: emoji('🤫'),
  speed:
    path('M5 37H32M14 48H24M5 59H19M11 71H27', 'none', orange, 5) +
    path('M23 44H39L50 29H65L77 46L91 51L95 67H23Z', red) +
    path('M41 45L51 31H64L75 45Z', ice) + line(22, 35, 22, 49) + line(15, 34, 30, 34) +
    row([39, 78], (x) => circle(x, 67, 11, ink) + circle(x, 67, 5, steel)),
  balance: emoji('⚖️'),
  danger: emoji('⚠️'),
  victory: emoji('🏆', 50, 53, 69) + emoji('✨', 16, 29, 26) + emoji('✨', 85, 62, 23),
  freedom:
    circle(69, 30, 7, 'none', ink) + path('M45 88V57C45 28 93 28 93 57V88Z', ice) +
    path('M69 38V87M81 43V87M45 59H92') + box(42, 85, 53, 7, blue) +
    path('M45 59L26 52V83L45 88Z', white) + line(35, 56, 35, 85) + emoji('🕊️', 29, 27, 48),
  'hide and seek':
    emoji('🧒', 47, 51, 37) + emoji('🌳', 67, 47, 60) + emoji('🙈', 26, 72, 43),
  'tug of war':
    pull(blue, sand) + flip(pull(red, '#d99160')) + line(6, 51, 94, 51, wood, 6) +
    path('M45 49H55V68L50 63L45 68Z', red, ink, 2) + path('M44 24L39 13M56 24L61 13', 'none', orange, 5),
  'musical chairs': chair(red) + flip(chair(blue)) + emoji('🎶', 50, 27, 44),
  'pillow fight':
    emoji('😆', 23, 73, 37) + emoji('😝', 77, 73, 37) +
    path('M34 16L48 23L55 6L59 26L75 21L62 40L51 56L43 38Z', gold, orange, 3) +
    group('rotate(23 26 37)', pillow(blue)) + flip(group('rotate(23 26 37)', pillow(pink))),
  blindfold:
    dot(46, 51, 38, gold) + path('M29 63Q46 83 63 63Q47 69 29 63Z', white) +
    path('M8 33Q45 42 83 33V54Q45 60 8 54ZM81 44L94 29L93 45L84 47L96 59L86 68Z', ink) +
    path('M17 40L36 43M54 49L73 47', 'none', '#615e83', 3),
  juggling: emoji('🤹'),
  'arm wrestling':
    box(6, 76, 88, 13, wood) + path('M4 52L24 67L48 32M96 52L76 67L52 32', 'none', ink, 22) +
    path('M4 52L24 67L48 32', 'none', sand, 15) + path('M96 52L76 67L52 32', 'none', '#d99160', 15) +
    box(38, 19, 23, 23, sand, 8) + path('M49 27H61M49 34H59', 'none', ink, 3) +
    path('M22 15L30 23M17 30L27 33M78 15L70 23M83 30L73 33', 'none', blue, 4),
  'domino effect':
    path('M15 27Q39 9 61 19L54 9M61 19L48 24', 'none', red, 5) +
    domino(88, 0) + domino(68, 14) + domino(48, 34) + domino(28, 53) + domino(8, 73),
  skydiving: circle(50, 50, 45, ice) + emoji('☁️', 22, 69, 31) + emoji('🪂', 55, 49, 74),
  'scuba diving':
    circle(50, 50, 44, ice) + circle(16, 27, 6, white, water) + circle(28, 13, 4, white, water) +
    emoji('🤿', 53, 44, 63) + emoji('🐠', 30, 78, 30),
  'rock climbing':
    path('M58 95L72 70L59 50L73 29L66 5H94V95Z', steel, 'none') +
    path('M61 91L73 72M76 22L83 13', 'none', ink, 4) + emoji('🧗', 44, 51, 74),
  'horse racing': emoji('🏇'),
  'ice fishing':
    rect(4, 52, 92, 40, water, 8) + box(4, 45, 37, 13, ice) + box(71, 45, 25, 13, ice) +
    path('M9 40Q25 10 55 17', 'none', wood, 6) + path('M55 17V69Q55 80 46 71', 'none', ink, 3) +
    circle(55, 51, 5, red) + emoji('🐟', 33, 75, 32) + emoji('❄️', 80, 24, 30),
  'relay race':
    rect(5, 77, 90, 15, '#ffc1a2', 4) + line(9, 84, 91, 84, white, 2) +
    runner(25, blue, sand) + runner(73, red, '#d99160') + line(40, 24, 56, 38, ink, 9) +
    line(40, 24, 56, 38, gold, 5),
  'bungee jumping':
    path('M5 8H94M6 22H94M8 9L22 22L36 9L50 22L64 9L78 22L92 9', 'none', ink, 5) +
    path('M49 22C21 27 73 34 45 43', 'none', blue, 4) + path('M45 42L49 56L65 45M26 82L40 65H58L73 82', 'none', ink, 6) +
    box(41, 51, 16, 20, red) + group('rotate(180 49 82)', head(49, 82)) +
    path('M16 42V61M83 38V57', 'none', water, 4),
  'crowd surfing':
    row([15, 38, 61, 84], (x) =>
      group('translate(' + x + ' 0)', path('M-9 43L-6 70H6L9 43', 'none', ink, 5) +
        box(-9, 72, 18, 20, x % 2 ? blue : pink) + head(0, 65, x % 2 ? sand : '#d99160'))) +
    path('M37 37L54 15M60 37L86 21M58 38H91', 'none', ink, 7) +
    head(20, 36) + box(31, 28, 31, 17, gold, 7) + emoji('🎵', 19, 13, 20),
  'traffic jam': emoji('🚥', 50, 19, 39) + traffic(47) + flip(traffic(76)),
  'flat tire':
    path('M15 67C-4 3 87-6 80 63L91 74Q95 83 83 83H12Q2 82 7 74Z', ink) +
    circle(46, 46, 24, steel) + dot(46, 46, 13, white) + circle(46, 46, 5, ink) +
    path('M19 73H74', 'none', '#68677c', 4) + path('M75 22L84 10M81 29L94 24M84 37H93', 'none', water, 5),
  'car wash':
    box(11, 12, 78, 11, blue) + box(7, 22, 17, 59, water, 8) + box(76, 22, 17, 59, water, 8) +
    row([33, 50, 67], (x) => line(x, 29, x - 3, 40, blue, 4)) + emoji('🚗', 50, 64, 60) +
    circle(30, 48, 9, white, water) + circle(41, 53, 7, white, water) + circle(77, 67, 10, white, water),
  'road trip':
    circle(75, 22, 13, gold) + path('M5 54L30 14L55 43L68 30L95 54Z', leaf) +
    path('M42 53H57L87 92H12Z', '#65658a', 'none') + path('M49 58V65M49 76V87', 'none', white) +
    emoji('🚙', 67, 69, 44) + emoji('🌲', 15, 55, 29),
  'missed flight':
    path('M9 41Q32 41 58 21', 'none', water, 4) + emoji('🛫', 69, 28, 52) +
    emoji('😢', 30, 65, 52) + emoji('🧳', 70, 75, 36),
  'rush hour': emoji('🏙️', 31, 35, 46) + emoji('🕔', 67, 34, 54) + traffic(76),
  roundabout:
    path('M50 5V95M5 50H95', 'none', '#59617d', 26) + circle(50, 50, 40, '#59617d') + dot(50, 50, 16, leaf) +
    roundaboutArrow + group('rotate(120 50 50)', roundaboutArrow) + group('rotate(240 50 50)', roundaboutArrow),
  'driving test':
    box(41, 12, 51, 69, sand) + rect(46, 18, 41, 57, white) + box(54, 6, 25, 12, steel) +
    path('M53 39L62 48L80 28', 'none', '#17ae71', 7) + emoji('🚗', 35, 66, 57),
  'family tree':
    circle(31, 48, 27, '#b7ef86') + circle(69, 48, 27, '#b7ef86') + circle(50, 34, 30, '#b7ef86') +
    path('M50 39V82L38 92H62L50 82', wood, wood, 8) + path('M31 23H69M50 23V50M17 65V50H83V65', 'none', wood, 5) +
    emoji('👴', 31, 23, 26) + emoji('👵', 69, 23, 26) +
    emoji('👧', 17, 64, 26) + emoji('👦', 50, 64, 26) + emoji('👧', 83, 64, 26),
  'wedding proposal':
    path('M9 89H23V76H40V89M25 63L47 56M68 89L75 65L84 89M74 47L56 57', 'none', ink, 6) +
    box(15, 55, 16, 22, blue) + head(23, 44) + path('M74 36L60 67H89Z', pink) + head(75, 27, '#d99160') +
    emoji('💍', 49, 46, 26) + emoji('❤️', 42, 17, 24),
  graduation: emoji('🎓', 46, 42, 72) + emoji('📜', 66, 73, 37),
  'job interview':
    box(9, 57, 21, 27, blue) + head(20, 45) + box(69, 57, 21, 27, violet) + head(80, 45, '#d99160') +
    box(6, 69, 88, 11, wood) + emoji('💼', 50, 81, 30) +
    path('M31 9H69V32H47L35 41V32H31Z', ice, ink, 3) + row([40, 50, 60], (x) => circle(x, 21, 3, ink)),
  'surprise party': emoji('🎈', 20, 37, 38) + emoji('🎉', 72, 33, 47) + emoji('🥳', 47, 61, 56),
  'field trip':
    emoji('🏛️', 63, 34, 54) + box(5, 46, 59, 32, gold, 6) + box(55, 58, 22, 20, gold) +
    row([11, 26, 41], (x) => box(x, 52, 11, 11, ice, 2)) + dot(19, 79, 7, ink) + dot(62, 79, 7, ink) +
    emoji('🎒', 82, 75, 30),
  'camping trip': emoji('🌙', 26, 21, 28) + emoji('🌲', 73, 40, 56) + emoji('⛺', 38, 62, 61) + emoji('🔥', 77, 77, 31),
  'food fight':
    path('M10 57Q35 17 68 26M91 49Q72 30 48 47', 'none', orange, 4) +
    emoji('🍅', 69, 26, 31) + emoji('🍕', 40, 46, 29) + emoji('😆', 24, 73, 41) + emoji('😝', 75, 73, 41),
  recycling: emoji('♻️'),
  'assembly line':
    box(6, 70, 88, 18, steel, 9) + row([16, 33, 50, 67, 84], (x) => circle(x, 79, 4, ink)) +
    row([10, 39, 68], parcel) + path('M21 10V30L50 19V37', 'none', ink, 15) +
    path('M21 10V30L50 19V37', 'none', blue, 9) + dot(21, 30, 7, gold) +
    path('M33 54V45L50 37L67 45V54', 'none', ink, 5),
  'power outage':
    rect(5, 5, 90, 90, ink, 15) + path('M36 63C36 51 23 48 23 34C23 2 77 2 77 34C77 48 64 51 64 63Z', '#535371', steel) +
    path('M45 62L39 40L50 47L61 40L55 62M38 71H62M43 80H57', 'none', steel, 5) + line(18, 82, 82, 18, red, 8),
  'chain reaction':
    path('M15 50L45 31L82 12M45 31L82 38M15 50L45 69L82 62M45 69L82 88', 'none', orange, 5) +
    dot(15, 50, 11, red) + dot(45, 31, 10, gold) + dot(45, 69, 10, gold) +
    row([12, 38, 62, 88], (y) => dot(82, y, 8, leaf)) +
    path('M36 14L31 7M47 11V5M36 85L30 92M47 88V95', 'none', red, 4),
  fingerprint:
    ridge('M22 18Q48 -3 77 17M11 53C9 5 82 0 89 42M89 52Q89 69 82 78') +
    ridge('M13 72Q21 60 20 46C19 11 80 10 80 47Q80 74 69 87') +
    ridge('M20 81Q32 66 29 46C27 24 65 18 70 43M71 54Q71 76 57 93') +
    ridge('M30 87Q37 77 38 64M39 54C33 34 61 29 61 50Q62 74 44 93M49 47Q53 62 42 80'),
  'optical illusion':
    rect(5, 5, 90, 90, ink, 12) +
    path('M24 13H76V19Q61 22 61 34L65 38L55 50L62 53L59 58L63 61L60 65Q58 73 70 72L78 86H22L30 72Q42 73 40 65L37 61L41 58L38 53L45 50L35 38L39 34Q39 22 24 19Z', white, 'none'),
  'secret handshake': emoji('🤝', 50, 60, 70) + emoji('🔒', 50, 24, 38),
  password:
    emoji('🔒', 50, 34, 53) + box(8, 60, 84, 26, ice, 8) + row([23, 41, 59, 77], (x) => circle(x, 73, 5, ink)),
  'message in a bottle':
    group('rotate(35 50 48)', box(42, 4, 16, 18, wood, 2) +
      path('M39 15H61V30Q73 37 73 45V80Q73 87 66 87H34Q27 87 27 80V45Q27 37 39 30Z', '#69dfd0') +
      box(34, 44, 32, 27, '#fff3be') + path('M35 46L50 59L65 46', 'none', wood, 3) + circle(50, 59, 4, red)) + waves,
  'pot of gold':
    emoji('🌈', 50, 35, 60) + path('M17 49Q-1 91 50 91Q101 91 83 49Z', '#464362') +
    row([27, 50, 73], (x) => circle(x, 44, 10, gold, '#ba6b16')) +
    row([38, 62], (x) => circle(x, 36, 10, gold, '#ba6b16')) + box(11, 47, 78, 10, ink) +
    path('M24 64Q22 73 33 79', 'none', steel, 5),
  'treasure hunt':
    path('M10 16L39 8L62 16L90 8V79L62 87L39 79L10 87Z', '#ffe2a0') +
    path('M39 12V75M62 20V83', 'none', '#edbe76', 3) +
    '<path d="M18 62C33 17 51 84 74 34" fill="none" stroke="#784c38" stroke-width="4" stroke-dasharray="6 4"/>' +
    path('M66 23L82 39M82 23L66 39', 'none', red, 6) + emoji('🔍', 35, 67, 48),
  'needle in a haystack':
    path('M5 87L14 63L11 57L23 58Q24 21 46 27L54 19L57 30Q77 30 79 56L89 51L86 68L95 87Z', gold) +
    path('M15 81L29 62M34 54L43 37M44 80L51 65M62 51L76 82M64 77L56 54', 'none', '#d47a1e', 5) +
    path('M77 15L26 81', 'none', ink, 7) + line(76, 17, 32, 73, steel, 3) +
    group('rotate(39 76 18)', box(70, 7, 12, 22, white, 6)) + path('M76 17Q96 10 91 38', 'none', red, 4),
  shipwreck:
    group('rotate(26 49 65)', waveBoat + path('M45 55V26L35 31L32 12') +
      path('M48 24L75 46L65 44L61 50L56 44L48 48Z', '#e3decb', ink, 3) +
      path('M49 57L43 65L52 68L48 78', 'none', ink, 5)) +
    path('M5 78Q14 87 23 78T41 78T59 78T77 78T95 78V94H5Z', ice, 'none') + waves,
  'desert island':
    circle(77, 20, 13, gold) + path('M6 78Q43 44 93 78Q55 92 6 78Z', sand) +
    emoji('🌴', 31, 41, 58) + line(70, 70, 70, 41, wood) +
    path('M70 41L92 49L70 56Z', red) + waves,
  'pirate ship':
    line(50, 7, 50, 56) + path('M52 7L76 12L52 18Z', red, red, 2) +
    path('M24 21H76Q85 36 76 50H24Q34 36 24 21Z', ink) + emoji('💀', 51, 35, 25) + waveBoat + waves,
  'buried treasure':
    path('M5 63Q26 55 47 62T95 59V94H5Z', '#dba06c', 'none') +
    path('M73 66L86 16M80 10L94 14L86 24Z', 'none', ink, 5) + path('M62 57L83 62L70 80Z', steel) +
    box(13, 25, 52, 54, wood, 12) + box(13, 48, 52, 30, wood) +
    row([19, 53], (x) => rect(x, 29, 6, 42, gold, 2)) + box(33, 42, 13, 16, gold) + circle(39, 49, 3, ink) +
    path('M5 78Q19 59 43 69T94 68V94H5Z', sand, 'none') + emoji('✨', 20, 22, 30),
}
