import {
  ink,
  pink,
  red,
  gold,
  blue,
  sky,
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

const head = (x: number, y: number) => dot(x, y, 10, tan)
const pose = (x: number, y: number, body: string) => draw(body, 'none', 7) + head(x, y)
const crate = box(70, 38, 25, 48, tan) + draw('M72 40L93 84M93 40L72 84')
const foot = draw('M27 8V48C16 72 19 85 34 85H78C95 85 89 68 74 66L54 51V8Z', tan)
const point = (x: number, y: number, r: number) => circle(x, y, r, 'none', red, 5)
const teeth = (gap = false) =>
  oval(50, 50, 44, 26, red) +
  oval(50, 50, 40, 19, ink) +
  repeat(6, (i) => (gap && i === 2 ? '' : box(17 + 11 * i, 35, 11, 17, white, 4)))
const face = dot(50, 50, 39, tan) + dot(35, 49, 4) + dot(65, 49, 4) + draw('M37 65Q50 75 64 65')
const hand = draw(
  'M34 91V73L9 42Q6 33 16 35L32 49V19Q38 8 44 18V40V10Q51 2 57 11V39V16Q63 10 69 17V42V26Q75 17 81 26V57Q80 66 68 74V91Z',
  tan,
)
const teethTop = repeat(5, (i) => draw('M' + (10 + i * 16) + ' 28l8 33l10 -33Z', white))
const shine = draw('M30 38L43 24M32 46L50 28', 'none', 4, white)
export const gestures = {
  crawling: () => pose(78, 35, 'M72 46L28 47L24 74L8 74M31 47L43 64H30M61 47V76H73M67 47L81 66H92'),
  tiptoe: () =>
    pose(47, 19, 'M47 30V57L35 79V91M48 57L62 77L72 68M47 38L22 51M46 38L74 47') +
    draw('M15 95H79M18 73L11 66M17 83H8', 'none', 4, red),
  falling: () =>
    pose(69, 67, 'M60 64L34 51L31 18M33 50L12 33M60 62L70 32M56 62L35 77') +
    draw('M47 12L50 30M79 16V24M18 85H93', 'none', 4, blue),
  pouring: () =>
    place(draw('M22 13H80L72 86H28Z', blue) + draw('M75 31Q100 25 91 50L73 70', 'none', 6), 33, 30, 64, 51) +
    draw('M64 32Q84 46 76 75', 'none', 7, blue) +
    draw('M58 65H92L87 91H63Z', sky),
  biting: () =>
    draw('M88 24Q41 6 8 39L78 53L14 68Q51 96 90 74', pink) +
    draw('M22 37L36 56L48 40M21 70L34 55L47 65', white) +
    emoji('🍎', 76, 52, 44),
  diving: () => pose(62, 48, 'M61 53L37 27L12 14M41 32L7 31M52 48L78 76M62 37L88 65') + water(84),
  pushing: () => crate + pose(42, 34, 'M43 45L30 66L9 86M31 65L48 65L52 86M42 46L67 49M39 54L66 58'),
  pulling: () =>
    crate + draw('M35 46L72 56') + pose(16, 24, 'M22 34L39 62L25 85M39 62L51 84M22 34L43 47M24 43L36 48'),
  bending: () =>
    pose(75, 42, 'M64 42H30V87H43M64 42L62 82M50 42L53 78') +
    draw('M24 11Q64 12 69 26L57 22M69 26L77 13', 'none', 4, blue),
  stretching: () => pose(55, 28, 'M50 41L43 60L24 89M43 61L68 89M50 41L32 27L48 9L76 11M50 41L82 36'),
  pushup: () =>
    pose(78, 34, 'M71 43L29 62L8 73V65M66 48L56 75L71 75M59 51L44 73H49') +
    draw('M5 80H95M49 35V10L40 19M49 10L58 19', 'none', 4, blue),
  vampireteeth: () => teeth() + draw('M20 41L26 77L36 42Z M64 42L74 77L80 41Z', white),
  goldtooth: () => teeth() + box(39, 35, 11, 17, gold) + emoji('✨', 58, 25, 32),
  ankle: () => foot + point(35, 54, 15),
  wrist: () => hand + point(51, 79, 16),
  thumb: () => hand + point(21, 46, 17),
  palm: () => hand + draw('M41 65Q46 48 65 46M45 59Q52 60 53 69') + point(54, 54, 18),
  forehead: () => face + point(50, 28, 14),
  sharkteeth: () =>
    draw('M6 20H94V76Q50 108 6 76Z', pink) +
    draw('M10 28H90V68Q50 90 10 68Z', ink) +
    teethTop +
    place(teethTop, 50, 51, 82, 180),
  spacehelmet: () =>
    dot(50, 47, 41, white) +
    box(5, 37, 12, 24, gray) +
    box(82, 37, 12, 24, gray) +
    box(25, 80, 50, 12, blue) +
    box(17, 21, 66, 48, '#484971', 19) +
    shine +
    emoji('⭐', 65, 45, 21),
  wrinkles: () =>
    face +
    draw('M33 25Q50 30 67 25M28 34Q50 39 72 34M20 45L27 49L20 54M79 45L73 49L79 54M33 59L25 71M68 59L74 70'),
  gaptooth: () => teeth(true),
  jaw: () => face + draw('M12 57Q30 109 77 78L87 59', 'none', 7, red),
  heel: () => foot + point(30, 75, 14),
  teardrop: () =>
    draw('M8 33Q49 -5 93 33Q54 71 8 33Z', white) +
    dot(50, 33, 16, blue) +
    dot(50, 33, 8) +
    draw('M65 51Q38 93 65 93Q90 93 65 51Z', blue),
}
