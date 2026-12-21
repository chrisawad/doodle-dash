import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
  blue,
  sky,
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
import { emoji, circle, rect } from './shapes.ts'

const pole = (x: number, y: number) => draw('M' + x + ' ' + y + 'V89', 'none', 6, gray)
const net = repeat(5, (i) => draw('M' + (27 + i * 11) + ' 26v47M24 ' + (28 + i * 11) + 'h52', 'none', 2))
const pose = (x: number, y: number, d: string) => draw(d, 'none', 6) + dot(x, y, 10, tan)
const frame = box(12, 5, 76, 61, white, 4) + box(32, 33, 36, 23, 'none', 1) + oval(50, 54, 28, 6, 'none', red)
const rack = (x: number) => draw('M' + x + ' 31V81', 'none', 7, brown)
const bar = draw('M12 18H88', 'none', 6)
const floor = draw('M8 89H92', 'none', 4, green)
const club = (x: number, y: number) =>
  draw('M' + x + ' ' + y + 'v56', 'none', 4) + box(x - 4, y - 1, 14, 10, gray)
const colors = [red, orange, blue, gold, pink]
const hoops = (i: number) =>
  place(oval(50, 50, 39, 13, 'none', colors[i]), 50, 62 + i * 6, 90, i % 2 ? 8 : -11)
export const athletics = {
  boxingring: () =>
    box(8, 64, 84, 18, blue) +
    draw('M10 23V66M90 23V66', 'none', 8) +
    repeat(3, (i) => draw('M11 ' + (29 + 14 * i) + 'h78', 'none', 5, i % 2 ? blue : red)) +
    emoji('🥊', 49, 47, 38),
  catchermask: () =>
    draw('M18 17Q50 4 82 17L87 49L66 88H34L13 49Z', orange) +
    box(20, 21, 60, 55, gray, 10) +
    net +
    box(24, 31, 52, 12, ink),
  footballfield: () =>
    box(5, 19, 90, 62, green) +
    repeat(7, (i) => rect(19 + i * 10, 21, 2, 58, white)) +
    emoji('🏈', 50, 50, 40),
  backboard: () => frame + draw('M29 58L39 90H62L71 58M38 58L57 89M63 58L42 89', 'none', 3, gray),
  cricketwicket: () =>
    rack(35) + rack(50) + rack(65) + box(28, 22, 44, 10, tan) + floor + dot(17, 71, 10, red),
  pickleball: () =>
    place(box(44, 50, 12, 43, brown) + box(19, 8, 62, 55, blue, 16), 42, 48, 98, -27) +
    dot(73, 74, 18, gold) +
    repeat(5, (i) => place(dot(50, 37, 4), 73, 74, 79, 72 * i)),
  tetherball: () => pole(40, 9) + draw('M40 10L76 36') + dot(76, 46, 14, gold) + floor,
  golfbag: () =>
    place(
      club(36, 9) +
        club(58, 20) +
        club(48, 25) +
        box(24, 40, 49, 54, green, 13) +
        box(16, 53, 20, 33, tan, 7) +
        box(24, 41, 49, 9, white),
      50,
      50,
      99,
      18,
    ),
  pooltable: () =>
    box(4, 16, 92, 68, brown, 8) +
    box(10, 21, 80, 58, green) +
    repeat(3, (i) => dot(13 + 37 * i, 25, 5) + dot(13 + 37 * i, 75, 5)) +
    dot(26, 43, 5, white) +
    dot(58, 48, 6) +
    dot(70, 54, 5, gold) +
    dot(70, 42, 5, red),
  poolcue: () =>
    draw('M9 86L74 23L16 93Z', brown) +
    draw('M8 86L29 68', 'none', 7, ink) +
    dot(80, 18, 12, white) +
    dot(72, 63, 14),
  punchingbag: () =>
    draw('M37 27L50 6L62 27') +
    box(27, 23, 46, 69, red, 14) +
    box(28, 31, 44, 11, ink) +
    box(28, 73, 44, 9, ink),
  sumowrestler: () =>
    draw('M39 66L20 72V90H10M60 66L82 71V90H91M30 47L9 41M65 47L90 40', 'none', 11, brown) +
    oval(50, 53, 31, 26, tan) +
    dot(50, 24, 15, tan) +
    dot(50, 9, 8) +
    draw('M24 62H77L70 73H56V83H44V73H30Z', ink) +
    dot(44, 24, 2) +
    dot(56, 24, 2),
  balancebeam: () =>
    box(4, 55, 92, 10, tan) +
    draw('M21 66L13 90M78 65L87 90', 'none', 6, gray) +
    pose(50, 12, 'M50 24V51M50 39L69 50M29 28H72'),
  unevenbars: () =>
    pole(19, 13) +
    pole(51, 13) +
    pole(62, 43) +
    pole(87, 43) +
    draw('M12 13H57M56 43H94', 'none', 6, brown) +
    floor,
  gymrings: () =>
    draw('M26 9V50M74 9V50', 'none', 5) +
    circle(26, 67, 18, 'none', brown, 6) +
    circle(74, 67, 18, 'none', brown, 6) +
    bar,
  pommelhorse: () =>
    draw('M24 45V26H38V45M62 45V26H76V45M25 60L16 88M71 60L81 88', 'none', 6, gray) +
    box(9, 39, 82, 25, tan, 8),
  bobsled: () =>
    draw('M6 53Q75 48 94 72H18Z', blue) +
    repeat(3, (i) => dot(24 + 18 * i, 42 + i * 2, 11, i % 2 ? gold : red)) +
    draw('M14 83H87L95 77', 'none', 5),
  snowshoe: () =>
    place(
      draw('M50 94Q-10 -9 50 7Q104 -3 50 94Z', tan) + place(net, 50, 42, 75) + box(33, 31, 34, 22, blue),
      50,
      50,
      106,
      27,
    ) + emoji('❄️', 20, 23, 26),
  halfpipe: () => draw('M6 18H20C19 87 81 87 80 18H94V89H6Z', sky) + emoji('🛹', 50, 30, 38),
  windsurfing: () =>
    water(83) +
    oval(49, 74, 40, 6, orange) +
    draw('M32 68L47 9L82 60Z', red) +
    draw('M39 42L65 41L73 51L36 55Z', gold) +
    pose(20, 37, 'M20 48L21 57L33 70M21 52H41'),
  waterwings: () =>
    emoji('🧒', 50, 35, 43) +
    box(29, 51, 41, 29, sky) +
    box(7, 50, 25, 24, orange, 8) +
    box(69, 50, 25, 24, orange, 8) +
    water(75),
  hurdles: () =>
    floor +
    repeat(2, (i) =>
      place(
        draw('M26 80V24H74V80', 'none', 6) + box(20, 13, 60, 15, white) + box(40, 13, 20, 15, red),
        31 + i * 40,
        58 + i * 7,
        76,
      ),
    ),
  jumpingjacks: () => pose(50, 22, 'M50 35V57L21 86M50 57L79 86M50 41L16 13M50 41L84 13'),
  situp: () =>
    floor +
    pose(30, 41, 'M34 51L54 81L74 56L84 83H93M40 59L57 42L35 38M38 60L21 59L24 38') +
    draw('M10 74Q5 36 49 19L34 15M49 19L42 30', 'none', 4, blue),
  squat: () =>
    floor +
    pose(41, 24, 'M40 36L28 55L60 59L50 85H70M40 41H85M45 34L85 35') +
    draw('M13 12V47L5 37M13 47L21 37', 'none', 4, red),
  chinup: () =>
    bar +
    draw('M12 8V94M88 8V94', 'none', 5, gray) +
    pose(50, 23, 'M50 36V66L43 86M50 66L58 86M50 41L24 41V18M50 41L76 41V18'),
  leapfrog: () =>
    pose(69, 60, 'M57 62H32L23 86M59 64V86') +
    draw('M50 34V55M13 23L47 32L86 18', 'none', 6, blue) +
    dot(50, 17, 10, tan),
  limbo: () =>
    pole(14, 37) +
    pole(86, 37) +
    draw('M14 37H86', 'none', 6, red) +
    pose(31, 51, 'M41 54L55 71L72 60L69 87M44 59L28 76') +
    floor,
  ringtoss: () =>
    box(12, 82, 76, 9, brown) +
    box(44, 15, 12, 68, tan) +
    repeat(3, hoops) +
    place(oval(50, 50, 29, 13, 'none', green), 48, 13, 85, -18),
  beanbagtoss: () =>
    draw('M20 37H79L94 88H7Z', tan) +
    oval(50, 53, 14, 9, ink) +
    place(box(26, 28, 44, 42, red, 7), 42, 18, 50, 29) +
    place(box(26, 28, 44, 42, blue, 7), 66, 72, 44, 11),
  walkingonstilts: () =>
    pose(51, 16, 'M51 29V42L32 51M51 43L67 51M30 33H70') +
    draw('M26 22L26 91M73 22L73 91M26 55H39M60 55H73', 'none', 5, brown),
  standingononeleg: () => pose(50, 17, 'M21 38H80M50 29V55L31 68L50 76M50 55V87H64') + floor,
  touchingtoes: () => pose(67, 46, 'M24 86H44M24 86V43Q36 6 58 41M59 43L42 82') + floor,
  piggybackride: () =>
    pose(61, 20, 'M60 32L49 60L42 89M49 60L65 86M58 40L78 57M58 41L42 56') +
    draw('M31 31L32 55L61 58L69 68M31 37L63 37', 'none', 7, blue) +
    dot(29, 17, 10, tan),
  stickfigure: () => pose(50, 19, 'M50 30V57L28 89M50 57L72 89M26 42L50 38L74 42'),
}
