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
  tire,
} from './tiles.ts'
import { emoji, circle } from './shapes.ts'

const board =
  box(8, 28, 84, 44, tan, 2) +
  draw('M8 41H41M65 44H91M15 57H30M57 63H87', 'none', 2, brown) +
  oval(45, 55, 8, 4, brown)
const pole = draw('M50 36V79M26 91L50 79L73 91M50 79V94', 'none', 5)
const key = (x: number, y: number, w = 19) => box(x, y, w, 17, gray, 3)
const slide = draw('M7 85H94L94 36Z', gray)
const rod = (i: number) =>
  place(draw('M50 88V16', 'none', 6, tan) + dot(50, 13, 6, tan), 50, 50, 102, i ? 41 : -41)
const star = (x: number, y: number, size: number) => emoji('⭐', x, y, size)
const drum = box(23, 27, 54, 60, red, 10) + oval(50, 31, 27, 8, pink)
export const equipment = {
  drill: () =>
    draw('M12 17H62V48H44L39 86H17L25 48H12Z', orange) +
    box(60, 24, 13, 18, gray) +
    draw('M72 32H94M82 26L79 38M90 26L87 38M22 26V37M31 26V37', 'none', 4) +
    box(11, 78, 35, 12, gray),
  pliers: () =>
    draw('M26 85L60 31V10L73 20V34L41 93Z M73 85L40 31V10L27 20V34L59 93Z', gray) +
    dot(50, 43, 8, gold) +
    draw('M26 85L40 59M73 85L60 59', 'none', 12, red),
  level: () =>
    box(4, 29, 92, 43, gold, 8) +
    box(26, 39, 48, 22, mint, 10) +
    draw('M41 40V61M60 40V61') +
    dot(50, 50, 7, white) +
    dot(15, 50, 4) +
    dot(85, 50, 4),
  sandpaper: () =>
    box(12, 15, 74, 70, brown) +
    repeat(35, (i) => circle(19 + (i % 7) * 10, 23 + Math.floor(i / 7) * 13, 1.9, i % 3 ? ink : tan)) +
    draw('M53 85Q82 84 86 55L54 59Z', tan),
  woodplank: () => place(board, 50, 50, 100, -32),
  pipe: () =>
    draw('M9 23H45Q78 23 78 56V87H50V54Q50 49 45 49H9Z', gray) +
    box(7, 19, 13, 34, blue) +
    box(45, 78, 38, 12, blue) +
    draw('M33 31H55Q67 33 67 46', 'none', 4, white),
  spring: () =>
    repeat(5, (i) => oval(50, 20 + i * 15, 24, 11, 'none')) + draw('M26 20V79M74 20V79', 'none', 2, gray),
  spool: () =>
    box(29, 15, 41, 70, tan) +
    box(18, 9, 64, 12, brown) +
    box(18, 78, 64, 12, brown) +
    box(25, 24, 49, 51, pink, 10) +
    repeat(4, (i) => draw('M26 ' + (34 + i * 10) + 'l46 4')) +
    draw('M73 65Q95 60 87 93', 'none', 4, red),
  keypad: () =>
    box(18, 4, 64, 91, gray, 10) +
    repeat(12, (i) =>
      box(24 + (i % 3) * 18, 11 + Math.floor(i / 3) * 20, 14, 15, i === 11 ? green : white, 4),
    ),
  headset: () =>
    draw('M15 54V42A35 35 0 0 1 85 42V51M85 57V72Q85 88 56 86', 'none', 7) +
    box(8, 35, 21, 36, plum, 8) +
    box(71, 35, 21, 36, plum, 8) +
    box(42, 80, 23, 11, ink, 5),
  powercord: () =>
    draw('M12 15C81 7 1 77 44 85Q84 90 75 53', 'none', 7) +
    box(58, 30, 32, 26, gray, 8) +
    draw('M65 12V30M81 12V30', 'none', 6),
  outlet: () =>
    box(21, 5, 58, 90, white, 9) +
    repeat(2, (i) =>
      place(
        dot(50, 50, 19, gray) + draw('M43 42V51M57 42V51', 'none', 5) + dot(50, 58, 3),
        50,
        29 + i * 42,
        92,
      ),
    ),
  computerkey: () =>
    draw('M12 64L23 21L77 21L88 64V78H12Z', gray) +
    box(21, 15, 58, 47, white, 7) +
    draw('M50 49V26L38 37M50 26L62 37', 'none', 5),
  spacebar: () =>
    box(2, 19, 96, 62, ink, 7) +
    repeat(8, (i) => key(7 + (i % 4) * 22, 25 + Math.floor(i / 4) * 17)) +
    box(17, 61, 65, 14, gold),
  rubberstamp: () =>
    box(17, 60, 66, 15, brown) +
    box(11, 74, 78, 12, red) +
    draw('M37 60Q45 45 35 35C11 -3 89 -3 65 35Q55 45 63 60Z', tan),
  funnel: () => draw('M9 18H91L59 60V82L42 92V60Z', orange) + oval(50, 19, 42, 9, tan),
  lightbeam: () =>
    draw('M4 16L73 39V60L4 87Z', gold, 0) +
    box(68, 37, 26, 26, gray) +
    box(60, 33, 13, 34, ink) +
    draw('M17 35L44 44M13 68L44 56', 'none', 5, white),
  guitarpick: () => draw('M12 30C10 5 91 6 88 30Q83 64 50 90Q15 66 12 30Z', plum) + star(50, 39, 37),
  drumsticks: () => rod(0) + rod(1),
  pianokeys: () =>
    box(6, 15, 88, 70, white) +
    repeat(
      5,
      (i) => draw('M' + (20 + 15 * i) + ' 16V85') + (i === 2 ? '' : box(15 + i * 15, 15, 10, 41, ink, 1)),
    ),
  cymbals: () =>
    place(oval(50, 50, 36, 12, gold) + oval(50, 46, 12, 9, orange), 39, 33, 94, 24) +
    place(oval(50, 50, 36, 12, gold) + oval(50, 45, 12, 9, orange), 60, 67, 96, -21),
  harmonica: () =>
    place(
      box(8, 35, 84, 34, gray, 6) +
        box(8, 45, 84, 16, tan) +
        repeat(8, (i) => box(11 + i * 10, 48, 5, 10, ink, 1)),
      50,
      50,
      109,
      -26,
    ),
  musicstand: () =>
    pole + draw('M13 53L21 8H79L87 53Z', white) + box(8, 51, 84, 7, ink) + emoji('🎶', 50, 30, 35),
  stage: () =>
    box(7, 10, 86, 62, '#4b3a78') +
    draw('M12 12L68 72H19Z M88 12L34 72H79Z', gold, 0) +
    box(5, 70, 90, 13, brown) +
    box(25, 82, 50, 9, tan) +
    emoji('🎤', 50, 54, 37),
  stagecurtain: () =>
    box(7, 9, 86, 81, '#524273') +
    draw('M5 11H47Q44 48 21 59L34 90H5Z M95 11H53Q56 48 79 59L66 90H95Z', red) +
    box(5, 53, 19, 7, gold) +
    box(76, 53, 19, 7, gold) +
    draw('M4 8H96V24Q76 37 50 22Q28 38 4 22Z', red),
  inkbottle: () =>
    box(28, 16, 44, 19, brown) +
    box(20, 32, 60, 54, plum, 12) +
    box(21, 48, 58, 36, ink, 11) +
    emoji('✒️', 68, 31, 46),
  passport: () =>
    box(20, 9, 63, 84, blue, 7) + draw('M29 10V90M41 77H68', 'none', 4) + emoji('🌐', 56, 44, 43),
  crutch: () =>
    draw('M24 16L42 63H57L76 16M50 63V88M32 38H68', 'none', 7, gray) +
    box(15, 7, 70, 13, tan, 6) +
    box(41, 84, 18, 9, ink),
  stretcher: () =>
    draw('M9 34H91M19 38L75 74M81 38L25 74', 'none', 6) +
    box(12, 23, 76, 12, sky) +
    box(16, 14, 25, 10, white) +
    tire(23, 78) +
    tire(77, 78),
  skipole: () =>
    draw('M24 13L72 91M20 18L32 10M56 81L72 71M77 13L30 91M70 9L82 17M29 71L45 81', 'none', 5) +
    draw('M22 13L33 30M78 13L68 30', 'none', 9, blue),
  fishingline: () =>
    draw('M8 83L47 12', 'none', 7, brown) +
    draw('M47 12Q76 10 76 38V75Q76 93 62 77L61 67L68 73') +
    dot(76, 49, 7, red) +
    water(61),
  spotlight: () =>
    draw('M37 28L89 83L15 83Z', gold, 0) +
    oval(53, 83, 37, 7, tan) +
    place(box(31, 27, 38, 42, gray) + box(24, 60, 52, 16, ink), 29, 29, 80, -28),
  oilcan: () =>
    box(31, 34, 52, 48, red, 9) +
    draw('M32 47L7 23V36L31 69Z', gray) +
    box(43, 23, 26, 11, gray) +
    draw('M56 11V23M45 10H67M83 44Q107 55 82 68', 'none', 5) +
    emoji('💧', 56, 58, 25),
  hinge: () =>
    box(9, 18, 82, 64, gold, 7) +
    repeat(3, (i) => box(42, 16 + 23 * i, 16, 22, gray, 5)) +
    [23, 76].map((x) => dot(x, 33, 5) + dot(x, 68, 5)).join(''),
  wheelchairramp: () => slide + emoji('♿', 56, 32, 37),
  foldingchair: () =>
    draw('M18 9L39 53L76 90M74 54L24 90', 'none', 7, gray) +
    place(box(42, 30, 17, 39, blue), 28, 30, 95, -27) +
    box(28, 46, 52, 13, blue),
  pocketknife: () =>
    box(8, 62, 84, 24, red, 12) +
    draw('M15 63L27 9Q45 24 30 61Z M42 62L81 16L90 23L61 62Z', gray) +
    dot(22, 74, 5) +
    draw('M70 73H82M76 68V79', 'none', 4, white),
  airhorn: () =>
    drum +
    draw('M32 12H63L92 5V42L64 33H32Z', blue) +
    box(17, 9, 21, 28, red) +
    draw('M27 52H72M27 63H72', 'none', 4, white),
}
