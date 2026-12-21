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
  tan,
  gray,
  white,
  draw,
  box,
  dot,
  oval,
  place,
  repeat,
} from './tiles.ts'
import { emoji, circle, rect } from './shapes.ts'

const plug = (x: number, y: number) =>
  box(x - 12, y - 11, 24, 23, white, 7) +
  draw('M' + (x - 5) + ' ' + (y - 5) + 'v8m10 -8v8', 'none', 3) +
  dot(x, y + 6, 2)
const screen = box(6, 20, 88, 60, gray, 8) + box(12, 26, 76, 48, ink)
const chip =
  box(27, 24, 46, 52, ink) + repeat(5, (i) => draw('M17 ' + (30 + i * 10) + 'h10m46 0h10', 'none', 3, gold))
const projector =
  box(22, 17, 55, 35, gray, 8) + box(30, 11, 22, 12, ink) + dot(51, 35, 15, blue) + dot(51, 35, 6)
const dots = repeat(3, (i) => dot(37 + 13 * i, 67, 3, green))
const beams = draw('M41 36Q49 27 58 36M35 29Q49 16 65 29M27 20Q49 -1 73 20', 'none', 5, blue)
const knob = dot(50, 50, 20, sky) + draw('M50 50L61 37', 'none', 5)
const lab = box(17, 14, 66, 73, white, 11) + box(22, 20, 56, 60, sky, 3)
const linecord = draw('M15 58Q12 28 43 30Q64 26 40 6', 'none', 5)
export const gadgets = {
  computertower: () =>
    box(26, 6, 48, 87, gray) +
    box(33, 14, 34, 9, ink) +
    box(33, 28, 34, 9, ink) +
    dot(50, 59, 8, blue) +
    draw('M37 76H62M37 83H62'),
  mousepad: () =>
    box(6, 29, 88, 60, plum, 9) + linecord + oval(48, 59, 16, 21, white) + draw('M33 55H64M48 39V55'),
  mousecursor: () => draw('M23 8L81 54H58L73 81L58 90L45 60L23 77Z', white, 5),
  powerstrip: () =>
    draw('M11 50Q1 24 26 12', 'none', 6) +
    box(5, 30, 90, 43, gray, 9) +
    plug(23, 52) +
    plug(51, 52) +
    box(71, 39, 15, 26, red),
  circuitboard: () =>
    box(9, 9, 82, 82, green, 6) +
    chip +
    draw('M15 16H34V24M79 16H61V24M21 82H39V77M57 75V85H85') +
    dot(50, 49, 10, gray),
  memorycard: () =>
    draw('M17 92V28L39 6H82V92Z', ink) +
    box(23, 38, 53, 46, sky) +
    repeat(5, (i) => box(39 + i * 8, 12, 7, 22, gold, 1)),
  flashdrive: () =>
    place(
      box(34, 9, 32, 43, gray) +
        box(38, 18, 8, 10, ink) +
        box(55, 18, 8, 10, ink) +
        box(28, 39, 44, 51, blue, 6) +
        dot(50, 74, 6, white),
      50,
      50,
      104,
      39,
    ),
  harddrive: () =>
    box(18, 7, 64, 86, gray) +
    dot(50, 42, 26, sky) +
    dot(50, 42, 7, gray) +
    draw('M64 84L50 53L75 79Z', gold) +
    dot(69, 78, 6),
  cameratripod: () => projector + draw('M48 53L25 90M48 53L75 90M48 53V86', 'none', 5),
  selfiestick: () =>
    draw('M12 89L62 43', 'none', 6, gray) +
    draw('M11 90L34 66', 'none', 10) +
    place(box(28, 14, 44, 72, ink) + emoji('🙂', 50, 50, 31), 68, 32, 80, 24),
  securitycamera: () =>
    draw('M80 7V47L60 61', 'none', 7) +
    place(
      box(19, 32, 63, 37, gray) +
        box(9, 27, 77, 10, white) +
        oval(18, 53, 11, 19, ink) +
        dot(16, 54, 6, blue),
      44,
      54,
      94,
      -31,
    ),
  drone: () =>
    draw('M20 23L80 73M20 73L80 23', 'none', 6) +
    repeat(4, (i) => oval(i % 2 ? 78 : 22, i < 2 ? 23 : 73, 19, 6, sky)) +
    box(33, 38, 34, 27, gray, 11) +
    dot(50, 52, 8, ink),
  robotvacuum: () =>
    oval(50, 60, 40, 19, ink) +
    oval(50, 47, 40, 23, gray) +
    dot(50, 46, 11, blue) +
    draw('M26 77L12 85M77 77L91 85', 'none', 4),
  router: () => beams + draw('M13 21V60M87 21V60', 'none', 6) + box(6, 51, 88, 27, gray, 9) + dots,
  virtualreality: () =>
    draw('M12 47Q48 -22 88 47', 'none', 7) +
    draw('M8 36H92V70H60L50 59L39 70H8Z', gray) +
    box(15, 41, 70, 17, ink, 7) +
    circle(31, 49, 5, blue) +
    circle(68, 49, 5, blue),
  printer3d: () =>
    lab +
    draw('M22 35H78', 'none', 6) +
    box(40, 27, 20, 17, gray) +
    draw('M50 44V57') +
    box(37, 57, 26, 23, orange) +
    draw('M40 64H60M40 70H60'),
  vendingmachine: () =>
    box(18, 6, 66, 87, red, 7) +
    box(22, 11, 46, 63, sky) +
    repeat(6, (i) =>
      emoji(['🥤', '🍫', '🍎', '🥨', '🍪', '🧃'][i], 34 + (i % 2) * 23, 21 + 20 * Math.floor(i / 2), 17),
    ) +
    box(25, 79, 40, 8, ink) +
    box(72, 35, 8, 18, ink),
  papershredder: () =>
    box(18, 32, 64, 55, gray, 7) +
    box(11, 26, 78, 18, ink) +
    box(31, 6, 39, 26, white) +
    repeat(6, (i) => draw('M' + (29 + 8 * i) + ' 48l' + (i - 2) * 2 + ' 28', 'none', 5, white)),
  barcode: () =>
    box(5, 17, 90, 65, white) +
    [4, 2, 7, 2, 4, 5, 2, 6, 3, 2, 5].map((v, i) => rect(11 + i * 7, 24, v, i % 3 ? 41 : 49, ink)).join(''),
  digitalclock: () =>
    screen +
    draw('M23 40V60M32 40H43V50H32V61H44M59 40H71V60H59ZM77 40H84V60H77Z', 'none', 4, red) +
    dot(51, 45, 2, red) +
    dot(51, 56, 2, red),
  smokedetector: () =>
    oval(49, 38, 38, 19, gray) +
    oval(49, 30, 40, 19, white) +
    draw('M24 26V34M32 23V37M40 22V38') +
    dot(66, 29, 5, red) +
    draw('M35 93Q48 83 38 73T43 57M64 93Q78 77 66 69T69 57', 'none', 5, gray),
  metaldetector: () =>
    draw('M78 10L22 80', 'none', 6) +
    oval(25, 80, 20, 8, gray) +
    place(box(29, 32, 42, 32, ink) + box(34, 38, 30, 15, sky), 59, 29, 80, 32) +
    emoji('🪙', 77, 70, 27),
  handdryer: () =>
    box(24, 8, 52, 44, gray, 10) +
    box(31, 43, 38, 11, ink) +
    draw('M38 60V73M50 60V76M62 60V73', 'none', 4, blue) +
    emoji('🤲', 50, 83, 30),
  toasteroven: () =>
    screen +
    box(18, 49, 49, 12, tan) +
    box(70, 24, 20, 50, white) +
    dot(79, 37, 5, red) +
    dot(79, 61, 6, gray) +
    draw('M20 35H61', 'none', 5, gray),
  radiator: () =>
    repeat(6, (i) => box(9 + 14 * i, 27, 13, 53, gray, 6)) +
    draw('M18 80V87M82 80V87M33 17L40 8M65 17L71 8', 'none', 6, red),
  thermostat: () => box(8, 14, 84, 75, white, 14) + knob + emoji('🌡️', 23, 28, 22) + dot(75, 71, 5, red),
  neonsign: () =>
    box(3, 16, 94, 66, ink, 11) +
    draw('M50 70Q10 42 29 30Q42 22 50 37Q60 20 73 29Q89 46 50 70Z', 'none', 6, pink) +
    draw('M11 40H17M83 40H89', 'none', 4, mint),
  laserpointer: () =>
    draw('M19 81L52 48', 'none', 14) +
    draw('M51 49L83 17', 'none', 3, red) +
    dot(82, 17, 6, red) +
    dot(40, 60, 4, gray),
  radar: () =>
    dot(50, 50, 40, ink) +
    repeat(3, (i) => circle(50, 50, 34 - i * 10, 'none', green, 2)) +
    draw('M50 50L42 15L82 34Z', green) +
    circle(29, 58, 4, white) +
    circle(63, 69, 4, white),
  filecabinet: () =>
    box(20, 6, 60, 88, gray) +
    repeat(3, (i) => box(24, 10 + i * 28, 52, 24, white) + box(41, 17 + i * 28, 18, 9, gray)),
  bankvault: () =>
    box(8, 8, 84, 84, gray, 9) +
    dot(49, 50, 32, white) +
    repeat(3, (i) => place(draw('M50 18V82', 'none', 5), 50, 50, 73, i * 60)) +
    dot(50, 50, 9, gold) +
    box(80, 18, 11, 22, gray) +
    box(80, 58, 11, 22, gray),
}
