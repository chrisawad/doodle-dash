import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
  mint,
  blue,
  sky,
  plum,
  brown,
  tan,
  gray,
  white,
  draw,
  box,
  dot,
  oval,
  place,
  repeat,
  water,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const seal =
  dot(50, 46, 37, brown) +
  dot(37, 34, 4) +
  dot(63, 34, 4) +
  oval(37, 58, 20, 16, tan) +
  oval(63, 58, 20, 16, tan) +
  dot(50, 45, 8)
const whiskers = draw('M28 51L4 46M28 60L5 65M72 51L96 46M72 60L95 65')
const fish = draw('M67 50L93 29V71Z', red) + oval(41, 49, 34, 18, pink) + dot(20, 46, 3)
const grid = repeat(5, (i) => draw('M' + (18 + i * 15) + ' 19v60M18 ' + (19 + i * 15) + 'h60', 'none', 2))

const rim =
  dot(50, 50, 41, red) +
  repeat(4, (i) => place(draw('M39 12H61V34H39Z', white), 50, 50, 96, i * 90)) +
  dot(50, 50, 20, sky)
const fin = (x: number) =>
  place(
    draw('M30 20Q50 9 70 20L89 88L11 88Z', blue) +
      oval(50, 32, 17, 26, sky) +
      draw('M37 67L32 88M63 67L68 88'),
    x,
    50,
    55,
    x < 50 ? 9 : -9,
  )
const bird = (body: string, beak: string) =>
  draw('M36 59L8 69L30 77Z', ink) +
  oval(45, 59, 29, 22, body) +
  dot(63, 36, 18, body) +
  dot(69, 34, 4) +
  draw('M79 35L97 42L79 46Z', beak) +
  draw('M47 81L43 90H52')
const wings = (c: string) =>
  repeat(
    2,
    (i) =>
      '<g transform="' +
      (i ? 'translate(100 0) scale(-1 1)' : '') +
      '">' +
      draw('M49 53Q9 -21 7 31Q8 49 22 52Q1 88 39 86Z', c) +
      dot(23, 33, 7, gold) +
      dot(32, 68, 6, pink) +
      '</g>',
  )
const net = oval(49, 31, 32, 22, sky) + draw('M18 32L40 75H60L81 32M49 51V76M32 49L46 74M66 49L53 74')
const track = draw('M50 82V10M50 57L21 35M50 57L79 35', 'none', 8)
const head = dot(44, 45, 21, white) + dot(50, 41, 3)
export const shore = {
  walrus: () => seal + whiskers + draw('M30 62H42L37 96ZM58 62H70L64 96Z', white),
  sealion: () =>
    place(seal + whiskers, 50, 65, 74) + dot(50, 18, 15, blue) + draw('M41 8L59 28', 'none', 6, gold),
  sharkfin: () => draw('M16 68Q48 39 41 10Q75 24 81 68Z', gray) + water(66) + water(81),
  sharktooth: () =>
    draw('M8 39L26 14H75L92 39L73 42L46 91L31 42Z', white) + draw('M9 38Q50 50 91 38L77 14H26Z', tan),
  salmon: () => fish + draw('M35 32L57 21L58 35M36 54L58 49L48 60Z', red) + water(77),
  angelfish: () =>
    draw('M74 49L95 24V77ZM7 50L62 6L77 49L62 94Z', gold) +
    dot(24, 48, 4) +
    draw('M40 27V71M55 18V85', 'none', 7),
  fishtail: () =>
    draw('M6 41Q39 44 84 10L75 49L94 90Q42 61 6 60Z', blue) + draw('M37 52L70 34M37 52L64 53M37 52L72 71'),
  fishbones: () =>
    draw('M5 50Q12 27 33 28V72Q12 72 5 50ZM31 50H75L93 29V71L75 50M44 25V75M55 29V71M66 34V66', white) +
    dot(22, 45, 4),
  fishhook: () => dot(63, 13, 8, white) + draw('M63 21V65C63 98 17 98 17 59V42L33 58', 'none', 7),
  fishnet: () => box(15, 15, 67, 67, sky) + emoji('🐟', 52, 51, 53) + grid,
  stingray: () => draw('M47 54Q45 94 83 89M6 42L51 8L94 42L50 68Z', blue) + dot(43, 24, 3) + dot(58, 24, 3),
  crabclaw: () => draw('M30 89L42 69C2 62 4 21 26 6L50 41L83 12C97 48 79 72 61 70L52 95Z', red),
  pearl: () =>
    draw('M11 60Q2 33 20 26Q25 13 41 15Q50 4 59 15Q78 12 80 27Q96 31 89 60Z', pink) +
    draw('M8 59Q50 74 92 59Q53 115 8 59Z', plum) +
    dot(50, 50, 20, white) +
    circle(42, 45, 6, sky),
  tentacle: () =>
    draw('M10 93Q22 -12 74 14C107 27 83 75 59 53Q52 40 72 35Q49 21 43 93Z', plum) +
    repeat(4, (i) => dot(32 + i * 4, 83 - i * 14, 5, pink)),
  sand: () =>
    draw('M4 77Q46 9 96 77Z', tan) + repeat(9, (i) => circle(22 + i * 7, 68 - (i % 3) * 7, 2, brown)),
  bubble: () =>
    dot(50, 50, 38, sky) +
    draw('M24 48Q25 30 43 25', 'none', 8, white) +
    circle(69, 65, 8, white) +
    circle(58, 75, 4, white),
  coral: () =>
    draw(
      'M48 88L48 31M49 65Q13 60 13 25M48 76Q79 77 88 33M22 49L31 24M49 50L68 19M72 67V43',
      'none',
      10,
      red,
    ) + oval(50, 88, 35, 6, tan),
  poolfloat: () => rim,
  rubberduck: () =>
    oval(48, 63, 38, 22, gold) +
    dot(66, 39, 21, gold) +
    dot(71, 35, 4) +
    draw('M80 44L96 40L92 51H79Z', orange) +
    draw('M19 53Q40 51 50 62Q33 82 19 53Z', gold) +
    water(79),
  lilypad: () =>
    draw('M51 49L84 28A42 33 0 1 0 89 60Z', green) +
    draw('M45 46L27 28M48 55L32 67M57 59L63 73', 'none', 3, mint) +
    water(83),
  swimfins: () => fin(29) + fin(71),
  goggles: () =>
    box(6, 35, 88, 21, blue) +
    box(12, 28, 32, 42, sky, 14) +
    box(56, 28, 32, 42, sky, 14) +
    draw('M21 48L31 36M65 48L75 36', 'none', 5, white),
  seagull: () => bird(white, orange) + draw('M18 53Q32 4 48 9L51 57Z', gray) + water(90),
  sail: () => draw('M49 6V82H9ZM57 29L91 82H57Z', white) + draw('M5 89H95', 'none', 5, brown),
  paddle: () =>
    place(
      draw('M49 4V68', 'none', 8, brown) +
        draw('M42 49H57L66 86Q50 95 32 86Z', orange) +
        draw('M39 5H60', 'none', 6),
      50,
      50,
      96,
      39,
    ),
  sanddollar: () =>
    dot(50, 50, 40, tan) + repeat(5, (i) => place(oval(50, 32, 4, 12, white), 50, 50, 90, i * 72)),
  beachchair: () =>
    draw('M12 82L92 52L80 66L27 10H10L41 59H90M17 52L79 90', 'none', 6, brown) +
    draw('M11 12L36 12L63 57H38Z', red) +
    draw('M23 16L47 51', 'none', 6, white),
  robin: () => bird(brown, gold) + oval(59, 64, 13, 15, red),
  toucan: () =>
    oval(35, 63, 18, 30, ink) +
    dot(39, 32, 19, ink) +
    dot(41, 30, 8, white) +
    dot(42, 30, 3) +
    draw('M56 21Q99 17 91 58L54 41Z', orange) +
    draw('M79 30L88 49', 'none', 7),
  beak: () =>
    head + draw('M61 38L94 55H61Z', orange) + draw('M65 16L75 34L64 28M75 34L78 23', 'none', 4, red),
  wing: () =>
    draw('M87 8Q67 22 26 32C-9 45 15 91 39 88Q61 83 52 71Q73 69 68 56Q90 45 81 36Q95 22 87 8Z', white) +
    draw('M81 36L38 52M68 56L33 67M52 71L34 79'),
  peacockfeather: () =>
    draw('M19 92L71 13', 'none', 4, green) +
    place(oval(50, 45, 21, 40, green) + dot(50, 30, 17, blue) + dot(50, 30, 10, plum), 55, 43, 89, 33),
  duckfeet: () =>
    repeat(2, (i) =>
      place(
        draw('M50 10V46L10 82L39 74L50 90L71 74L91 81L50 46Z', orange, 5),
        26 + i * 48,
        53,
        51,
        i ? 24 : -24,
      ),
    ),
  birdbath: () =>
    draw('M10 52H90Q89 67 56 67V82L68 90H32L44 82V67Q16 67 10 52Z', gray) +
    oval(50, 49, 40, 6, blue) +
    emoji('🐦', 56, 30, 39),
  birdfeeder: () =>
    draw('M48 6V27M17 37L48 17L79 37Z', red) +
    box(29, 38, 40, 44, tan) +
    dot(49, 59, 12) +
    draw('M15 82H91', 'none', 6, brown) +
    emoji('🐦', 80, 69, 27),
  batwings: () =>
    draw(
      'M50 52Q23 10 5 22Q20 29 8 58Q24 51 31 74Q40 60 50 78Q60 60 69 74Q76 51 92 58Q80 29 95 22Q77 10 50 52Z',
      plum,
    ) + draw('M31 74L20 34M69 74L80 34'),
  birdtracks: () => place(track, 32, 61, 61, 26) + place(track, 72, 29, 52, 15),
  mosquitonet: () => emoji('🦟', 49, 49, 77) + grid + box(15, 16, 68, 66, 'none'),
  moth: () => wings(tan) + draw('M49 30V74', 'none', 7, brown) + draw('M50 32L34 10M50 32L66 10'),
  butterflywings: () => wings(plum),
  bugjar: () => box(21, 20, 58, 68, sky, 12) + box(20, 10, 60, 15, gray) + emoji('🐞', 50, 54, 39),
  butterflynet: () =>
    place(net + draw('M82 30V95', 'none', 7, brown), 48, 51, 87, -34) + emoji('🦋', 37, 25, 32),
  flyswatter: () =>
    place(
      box(25, 6, 50, 50, red, 10) + place(grid, 50, 31, 65) + draw('M50 56V92', 'none', 8),
      50,
      50,
      94,
      29,
    ) + emoji('🪰', 25, 37, 24),
  dirt: () =>
    draw('M5 73Q16 54 26 55Q44 22 70 52Q80 52 95 73Z', brown) +
    dot(37, 62, 4, tan) +
    dot(54, 51, 6, tan) +
    dot(68, 66, 2),
  dragonwings: () =>
    draw('M51 44L21 9L3 71L22 59L35 81L50 65L65 81L78 59L97 71L79 9Z', green) +
    draw('M22 59L21 9L35 81M78 59L79 9L65 81'),
}
