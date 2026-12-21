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
  hill,
  tire,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const frame = box(18, 37, 64, 54, tan, 0) + draw('M7 39L50 8L93 39Z', red)
const slats = (y: number) => repeat(4, (i) => box(25, y + i * 10, 50, 10, gray, 1))
const door = box(25, 9, 50, 82, tan, 1)
const boards = repeat(5, (i) => box(12 + i * 16, 26, 13, 52, tan, 0))
const chimney =
  box(34, 30, 32, 62, red) +
  box(28, 18, 44, 13, brown) +
  draw('M34 52H66M34 72H66M51 31V52M45 52V72M57 72V91')
const sill = box(25, 20, 50, 62, sky, 1) + draw('M50 21V81M25 49H75')
const rail =
  box(8, 46, 84, 10, brown, 0) +
  box(8, 76, 84, 10, brown, 0) +
  repeat(6, (i) => draw('M' + (15 + 14 * i) + ' 55v21'))
const trunk = draw('M36 10H65Q53 52 78 86H23Q48 54 36 10Z', brown)
const stem = draw('M50 85V30M50 66L24 52M50 74L81 48', 'none', 6, green)
const drawer = (y: number) => box(18, y, 64, 21, tan) + dot(50, y + 10, 3)
const cushion = box(13, 34, 74, 19, brown, 5) + draw('M21 53L16 87M79 53L84 87', 'none', 7)

const yard = draw('M5 84Q50 76 95 84', 'none', 6, green)
const gardenTools = (handle: string) =>
  place(draw('M50 40V94', 'none', 7, brown) + draw(handle, gray), 50, 50, 95, 32)
const broom = draw('M50 5V67', 'none', 7, brown)
const legs = draw('M19 49V88M80 49V88', 'none', 7, brown)
const ring = dot(50, 50, 33, white) + dot(50, 50, 23, white)
const cloth =
  box(13, 11, 74, 76, blue) +
  repeat(9, (i) =>
    box(15 + (i % 3) * 24, 13 + Math.floor(i / 3) * 25, 22, 23, [pink, sky, gold, mint][i % 4], 1),
  )
export const home = {
  frontporch: () =>
    frame +
    box(40, 42, 20, 35, brown) +
    draw('M12 48H88M15 48V86M85 48V86M8 86H92', 'none', 6) +
    box(24, 79, 52, 6, gray) +
    box(19, 86, 62, 8, gray),
  chimney: () => chimney,
  smoke: () =>
    repeat(3, (i) =>
      place(draw('M35 89C78 69 4 35 53 10', 'none', 9, gray), 26 + i * 24, 52 - (i % 2) * 10, 78),
    ),
  garage: () => frame + slats(48) + draw('M43 82H57'),
  shed: () => frame + box(30, 45, 40, 46, brown) + draw('M31 46L68 90M69 46L31 90', 'none', 4, white),
  attic: () => frame + box(44, 21, 12, 11, gold) + draw('M52 79V47L39 59M52 47L64 59', 'none', 6),
  basement: () =>
    place(frame, 50, 32, 61) +
    box(23, 62, 54, 28, brown) +
    draw('M51 43V81L42 72M51 81L60 72', 'none', 5, gold),
  fencepost: () => draw('M5 40H95V56H5ZM5 69H95V83H5Z', tan) + draw('M36 91V18L50 6L64 18V91Z', brown),
  gate: () =>
    boards +
    draw('M14 72L84 31M14 32L84 72', 'none', 5, brown) +
    box(4, 20, 10, 66, brown) +
    box(86, 20, 10, 66, brown),
  path: () => hill + draw('M29 93C89 49 27 59 49 24C49 54 100 53 72 93Z', tan),
  doorknob: () => door + dot(60, 54, 11, brown) + dot(67, 50, 12, gold),
  keyhole: () => box(17, 8, 66, 84, gold, 23) + draw('M42 49A16 16 0 1 1 58 49L67 77H33Z', ink),
  keyring: () => place(ring, 53, 32, 76) + emoji('🔑', 43, 62, 50) + emoji('🗝️', 68, 58, 35),
  opendoor: () =>
    door + box(31, 16, 39, 74, sky) + draw('M30 16L59 28V93L30 89Z', brown) + dot(51, 56, 4, gold),
  shutters: () =>
    sill +
    repeat(
      2,
      (i) =>
        box(6 + i * 69, 20, 19, 62, green, 1) +
        repeat(5, (j) => draw('M' + (10 + i * 69) + ' ' + (31 + j * 10) + 'h11')),
    ),
  curtains: () => sill + draw('M5 13H95M12 15V88H32L23 58Q43 44 43 15ZM88 15H57Q57 44 77 58L68 88H88Z', pink),
  tiles: () =>
    repeat(16, (i) => box(10 + (i % 4) * 20, 10 + Math.floor(i / 4) * 20, 19, 19, i % 3 ? sky : blue, 1)),
  wall: () =>
    repeat(
      4,
      (i) =>
        box(6, 14 + i * 18, 88, 18, red, 1) +
        draw('M' + (22 + 15 * (i % 2)) + ' ' + (14 + i * 18) + 'v18m29 -18v18'),
    ),
  fireplace: () =>
    box(14, 21, 72, 63, red) +
    box(8, 15, 84, 12, brown) +
    box(26, 35, 48, 49, ink) +
    emoji('🔥', 50, 59, 42) +
    box(10, 84, 80, 8, tan),
  balcony: () => sill + rail + draw('M18 87L29 94V87M82 87L71 94V87'),
  vine: () =>
    draw('M49 4C1 44 96 46 42 97', 'none', 5, green) +
    repeat(4, (i) =>
      place(oval(50, 50, 19, 8, green), [53, 27, 76, 40][i], 16 + i * 22, 91, i % 2 ? 40 : -44),
    ),
  hedge: () =>
    box(5, 31, 90, 42, green, 15) +
    repeat(8, (i) => circle(15 + i * 10, 31 + (i % 2) * 9, 9, green)) +
    draw('M21 75V84M74 75V84', 'none', 6, brown),
  treestump: () =>
    place(trunk, 50, 56, 89) +
    oval(50, 22, 27, 10, tan) +
    oval(50, 22, 13, 5, brown) +
    draw('M15 88L34 66M84 88L65 70', 'none', 8, brown),
  treebranch: () =>
    draw('M7 77L89 24M42 54L28 23M62 42L88 56', 'none', 8, brown) +
    emoji('🍃', 29, 23, 28) +
    emoji('🍃', 78, 22, 24),
  flowerstem: () => stem + emoji('🌼', 50, 24, 39) + draw('M80 72H59L68 65M59 72L68 79', 'none', 4, red),
  steppingstones: () => yard + repeat(4, (i) => oval(42 + (i % 2) * 22, 20 + i * 19, 9 + 3 * i, 6, gray)),
  sandbox: () =>
    box(9, 30, 82, 53, brown) + box(15, 35, 70, 39, tan) + emoji('🏰', 47, 38, 45) + draw('M10 70H90'),
  shovel: () =>
    place(
      broom + draw('M35 65H65Q67 89 50 96Q31 85 35 65Z', gray) + box(38, 4, 24, 13, orange),
      50,
      50,
      92,
      30,
    ),
  rake: () => gardenTools('M13 36H87V45H13ZM15 36V13M33 36V13M51 36V13M69 36V13M85 36V13'),
  gardenfork: () => gardenTools('M28 7V29L50 45L72 29V7L64 24H54L50 5L45 24H36Z'),
  lawnmower: () =>
    box(28, 58, 65, 20, red) +
    box(47, 42, 30, 17, gray) +
    draw('M35 58L15 18H5', 'none', 6) +
    tire(37, 79, 11) +
    tire(81, 79),
  swingonly: () => draw('M10 8H90M26 8V74M74 8V74') + box(16, 71, 68, 12, red),
  slide: () =>
    draw('M28 23Q52 24 65 58Q71 72 93 71V82Q59 84 48 61Q36 35 23 35Z', red) +
    draw('M29 10V83M11 83V10M11 25H28M11 43H28M11 63H28', 'none', 5),
  sprinkler: () =>
    box(30, 73, 40, 12, green) +
    box(44, 49, 12, 26, gray) +
    draw('M50 48Q19 0 7 50M50 48Q26 17 41 7M50 48Q59 4 80 14M50 48Q85 21 96 56', 'none', 4, blue),
  clothespin: () =>
    place(
      draw('M28 5H43L50 39L57 5H72L60 78L62 95H38L40 78Z', tan) + dot(50, 52, 9, gray) + draw('M50 64V93'),
      50,
      50,
      90,
      38,
    ),
  closet: () =>
    box(16, 6, 68, 88, brown) + box(21, 10, 57, 78, tan) + draw('M50 9V90') + dot(41, 52, 4) + dot(59, 52, 4),
  drawer: () =>
    box(11, 20, 78, 37, brown) +
    draw('M18 27L7 57H93L81 27Z', tan) +
    box(7, 54, 86, 22, tan) +
    dot(50, 65, 4),
  dresser: () => box(13, 13, 74, 74, brown) + repeat(3, (i) => drawer(17 + i * 23)),
  stool: () => cushion + draw('M22 69H80', 'none', 5),
  bench: () => legs + box(5, 23, 90, 21, brown) + box(4, 51, 92, 12, tan),
  officechair: () =>
    box(21, 8, 58, 49, plum, 12) +
    box(17, 51, 66, 14, plum) +
    draw('M50 65V82M18 84H82M22 54L12 34M78 54L88 34', 'none', 5) +
    tire(22, 88, 6) +
    tire(78, 88, 6),
  quilt: () => cloth,
  vase: () =>
    draw('M31 10H69C45 43 100 36 69 87Q50 95 31 87C0 36 55 43 31 10Z', blue) +
    draw('M24 54H76M24 64H76', 'none', 5, white),
  candleholder: () =>
    box(40, 25, 20, 41, pink) +
    emoji('🔥', 50, 16, 24) +
    draw('M13 63H87Q80 76 54 76V83L73 93H27L46 83V76Q20 77 13 63Z', gold),
  chandelier: () =>
    draw('M50 5V82M16 54Q50 98 84 54', 'none', 6, brown) +
    repeat(3, (i) => dot(16 + i * 34, i % 2 ? 80 : 48, 12, gold)),
  bakingtray: () =>
    box(5, 19, 90, 63, gray, 6) +
    box(11, 25, 78, 51, sky) +
    repeat(6, (i) => dot(26 + (i % 3) * 24, i < 3 ? 39 : 61, 9, tan)),
  stove: () =>
    box(19, 10, 62, 82, gray) +
    repeat(4, (i) => dot(36 + 28 * (i % 2), 24 + 23 * Math.floor(i / 2), 10)) +
    box(26, 66, 48, 18, ink),
  sink: () =>
    draw('M49 54V19C49 1 75 7 75 31', 'none', 7, gray) +
    box(6, 48, 88, 40, gray) +
    box(15, 55, 70, 26, sky, 11) +
    dot(50, 69, 5),
  faucet: () =>
    draw('M10 35H62Q86 35 86 63H68V53H10Z', gray) +
    box(31, 18, 10, 17, gray) +
    box(17, 12, 38, 7, red) +
    emoji('💧', 77, 79, 25),
  cuttingboard: () =>
    box(9, 22, 65, 56, tan, 9) +
    box(72, 40, 23, 18, tan, 7) +
    dot(86, 49, 4) +
    draw('M26 33L19 50M35 55L31 70M53 45L49 55'),
  spatula: () =>
    place(
      box(45, 47, 11, 45, red) + box(29, 8, 42, 45, gray, 8) + draw('M40 18V43M50 18V43M60 18V43'),
      50,
      50,
      90,
      29,
    ),
  whisk: () =>
    place(
      oval(50, 34, 19, 30, white) + oval(50, 34, 7, 30, white) + box(44, 61, 12, 34, pink),
      50,
      50,
      96,
      25,
    ),
  kettle: () =>
    draw('M21 54C8 -8 91 -8 76 54', 'none', 7) +
    draw('M30 36H67L76 46L94 32L85 61Q89 88 73 88H23Q8 57 30 36Z', mint) +
    dot(50, 31, 7),
  ladle: () => draw('M31 69L81 8H94', 'none', 8, brown) + draw('M7 65H65Q36 120 7 65Z', gray),
  measuringcup: () =>
    draw('M70 29Q107 17 90 57L65 67', 'none', 6) +
    draw('M6 18H73V86H22L19 33Z', sky) +
    repeat(5, (i) => draw('M22 ' + (32 + i * 10) + 'h' + (i % 2 ? 12 : 22))),
  mug: () => box(56, 32, 35, 36, white, 12) + box(10, 18, 57, 67, plum, 7) + emoji('❤️', 39, 52, 29),
  napkin: () => draw('M9 78L73 16L85 78ZM34 63L87 32L71 76Z', sky),
  cookiecutter: () =>
    draw('M50 6L63 34L94 38L71 58L78 90L50 75L22 90L29 58L6 38L37 34Z', gray) + emoji('⭐', 50, 51, 39),
  dishwasher: () =>
    box(13, 8, 74, 83, gray) +
    dot(27, 20, 4) +
    dot(39, 20, 4) +
    box(19, 30, 62, 37, sky) +
    repeat(5, (i) => oval(28 + i * 11, 52, 6, 12, white)) +
    box(10, 68, 80, 17, gray),
  tablecloth: () =>
    legs + draw('M15 20H85L95 64L73 56L61 65L40 56L30 65L5 56Z', pink) + draw('M11 36H89', 'none', 5, white),
  trashbag: () =>
    draw('M28 9L50 16L74 9L60 31Q122 93 50 91Q-20 93 40 31Z', gray) +
    draw('M36 30H65', 'none', 6, red) +
    draw('M42 44L30 71M54 45L68 66'),
  mop: () =>
    broom +
    repeat(7, (i) => draw('M50 56L' + (13 + 12 * i) + ' 90', 'none', 8, blue)) +
    box(37, 52, 26, 13, gray),
  dustpan: () => draw('M12 80L25 40H75L88 80Z', blue) + box(44, 11, 12, 33, blue) + draw('M12 72H88'),
  dustbunny: () =>
    emoji('🐇', 50, 47, 52) + repeat(10, (i) => place(dot(50, 15, 6, gray), 50, 50, 94, 36 * i)),
  hairdryer: () =>
    draw('M40 44L45 92H63V37Z', gray) +
    draw('M8 27L65 14A23 24 0 1 1 65 61L8 50Z', pink) +
    dot(70, 37, 14, gray),
  showerhead: () =>
    draw('M64 37V28Q70 7 92 18', 'none', 7) +
    draw('M13 44L51 19L78 42L28 68Z', gray) +
    repeat(4, (i) => draw('M' + (28 + i * 16) + ' ' + (76 - 7 * i) + 'l-10 15', 'none', 5, blue)),
  toothpaste: () =>
    place(
      draw('M31 9H69L62 76H38Z', sky) + box(38, 76, 24, 15, red) + emoji('🦷', 50, 44, 24),
      50,
      50,
      100,
      28,
    ),
  floss: () =>
    box(15, 37, 64, 51, sky, 12) +
    dot(46, 63, 17, white) +
    dot(46, 63, 7, blue) +
    draw('M45 38Q48 10 66 17T91 9'),
  tissuebox: () =>
    draw('M31 56Q34 34 17 21L37 6L50 18L71 9L59 57Z', white) +
    box(10, 49, 80, 37, mint) +
    draw('M23 49H71', 'none', 6),
  perfume: () =>
    box(37, 8, 26, 17, gold) +
    box(23, 25, 54, 63, pink, 20) +
    box(31, 42, 38, 22, white) +
    draw('M70 13L95 6M70 18L93 28', 'none', 4, plum),
  cleaningspray: () =>
    draw('M13 20H62L79 31L61 35L54 51H30L36 32H13Z', red) +
    draw('M30 47H54L72 79V93H17V75Z', sky) +
    draw('M24 32L17 49M9 18L3 12M9 24H3', 'none', 4),
}
