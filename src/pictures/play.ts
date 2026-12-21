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
import { emoji } from './shapes.ts'

const mail = box(8, 19, 84, 62, white) + draw('M49 25V74M56 52H83M56 63H83')
const teeth = repeat(
  5,
  (i) =>
    dot(14 + 18 * i, 9, 4, white) +
    dot(14 + 18 * i, 90, 4, white) +
    dot(8, 14 + 18 * i, 4, white) +
    dot(92, 14 + 18 * i, 4, white),
)
const ball = (c: string) => dot(50, 50, 32, c) + draw('M24 38Q53 40 67 76M29 73Q30 44 76 34')
const colors = [gold, pink, blue, green, red]
const marble = (i: number) =>
  place(
    dot(50, 50, 22, colors[i]) + draw('M37 49Q37 40 49 37', 'none', 5, white),
    [30, 69, 50][i],
    [65, 65, 29][i],
    90,
  )
const blades = repeat(4, (i) => place(draw('M50 50L51 8L15 16Z', colors[i]), 50, 41, 79, i * 90))

const plate = box(13, 27, 74, 46, white, 8)
const woods = repeat(4, (i) => box(13 + i * 19, 20, 18, 60, brown, 6))
const grid = repeat(4, (i) => draw('M' + (29 + i * 14) + ' 22v56M22 ' + (29 + i * 14) + 'h56', 'none', 2))
const goal = draw('M18 8V59H82V8M50 59V92', 'none', 8, gold)
const block = (x: number, y: number, c: string) => box(x, y, 36, 36, c)
const truck = box(13, 45, 74, 32, red, 8) + tire(27, 76, 11) + tire(73, 76, 11)
const windowPair = box(15, 28, 70, 24, sky) + draw('M50 29V52')
const seat = box(22, 33, 57, 41, blue, 13)
const road = draw('M9 93L39 10H61L91 93Z', gray) + draw('M50 15V26M50 37V51M50 66V85', 'none', 4, white)

const rim = dot(50, 50, 39, ink) + dot(50, 50, 26, gray) + dot(50, 50, 10)
const mast = draw('M48 10V91', 'none', 7, brown)
export const play = {
  postcard: () => mail + emoji('🏖️', 28, 50, 36) + box(72, 25, 14, 17, pink),
  stamp: () => box(8, 9, 84, 82, red) + teeth + emoji('🌷', 50, 48, 49) + draw('M23 74H77'),
  paperbag: () =>
    draw('M20 11L30 19L40 11L50 19L60 11L70 19L80 11V91H20Z', tan) + draw('M68 21V76H21M68 76L80 91'),
  paperchain: () =>
    repeat(4, (i) =>
      place(
        oval(50, 50, 27, 17, colors[i]) + oval(50, 50, 16, 7, white),
        20 + i * 20,
        50,
        74,
        i % 2 ? 25 : -25,
      ),
    ),
  paperhat: () => draw('M9 67L51 17L92 67M51 17V69M6 62H94L81 80H18Z', sky),
  tape: () => dot(41, 47, 33, gold) + dot(41, 47, 17, white) + draw('M41 80H87L93 66H71Q67 74 41 80Z', gold),
  gluebottle: () =>
    box(25, 34, 50, 57, white, 9) +
    box(35, 21, 30, 15, orange) +
    draw('M43 21L50 4L57 21Z', orange) +
    box(33, 47, 34, 27, blue),
  marker: () =>
    place(
      box(39, 19, 22, 71, red) + box(39, 60, 22, 32, ink) + draw('M42 19V12L57 5V19Z', ink),
      50,
      50,
      98,
      -35,
    ),
  chalk: () => repeat(3, (i) => place(box(42, 18, 16, 65, [white, sky, pink][i]), 29 + 22 * i, 50, 98, 23)),
  measuringtape: () =>
    box(7, 28, 48, 48, gold, 11) +
    dot(30, 51, 11, gray) +
    box(48, 61, 46, 14, gold) +
    draw('M57 61V69M67 61V66M77 61V70M91 58V80'),
  toyblocks: () => block(12, 52, blue) + block(52, 52, red) + block(32, 13, gold),
  bouncyball: () => place(ball(pink), 39, 36, 80) + draw('M56 60L70 84L88 52M77 58L88 52L90 65'),
  marbles: () => repeat(3, marble),
  ballpit: () =>
    repeat(13, (i) =>
      dot(18 + (i % 5) * 16 + (i > 9 ? 16 : 0), 58 - 17 * Math.floor(i / 5), 10, colors[i % 4]),
    ) + draw('M8 54H92L83 84H17Z', plum),
  balloondog: () =>
    oval(26, 25, 7, 16, pink) +
    oval(38, 26, 7, 17, pink) +
    oval(21, 43, 16, 8, pink) +
    oval(33, 55, 7, 13, pink) +
    oval(78, 46, 7, 18, pink) +
    oval(54, 60, 24, 8, pink) +
    oval(36, 78, 8, 14, pink) +
    oval(72, 78, 8, 14, pink) +
    dot(24, 40, 2),
  hulahoop: () =>
    dot(50, 16, 10, tan) +
    draw('M50 26V64L31 92M50 64L66 92M18 38H83', 'none', 5) +
    oval(50, 55, 43, 10, 'none', red),
  pogostick: () =>
    draw('M50 8V94M27 18H73M29 73H71', 'none', 7) +
    box(41, 31, 18, 43, red) +
    repeat(3, (i) => draw('M43 ' + (80 + i * 5) + 'h14')),
  slinky: () => repeat(9, (i) => oval(50, 19 + i * 8, 35, 11, 'none', colors[i % 5])),
  pinwheel: () => draw('M50 40V92', 'none', 5, brown) + blades + dot(50, 41, 5, white),
  wagon: () => place(truck, 58, 57, 81) + draw('M27 55L12 18H5', 'none', 5),
  tricycle: () =>
    tire(69, 64, 24) + tire(19, 76, 13) + draw('M19 75L33 41L67 64L55 17H72M19 41H41', 'none', 5, red),
  domino: () =>
    place(
      box(27, 7, 46, 86, white, 5) + draw('M27 50H73') + dot(39, 21, 5) + dot(60, 37, 5) + dot(50, 72, 5),
      50,
      50,
      91,
      24,
    ),
  bingo: () =>
    box(10, 10, 80, 80, white) +
    grid +
    repeat(5, (i) => dot(24 + i * 13, 24 + i * 13, 5, red)) +
    dot(66, 26, 5, gold),
  spinningtop: () =>
    draw('M50 91L14 43Q50 12 86 43Z', red) +
    box(43, 10, 14, 25, gold) +
    draw('M22 48H78M32 61H67', 'none', 6, blue) +
    draw('M14 31Q-8 52 16 57M85 30Q106 50 86 57'),
  playdough: () =>
    draw('M14 37H61L55 86H21Z', gold) +
    box(9, 28, 56, 13, red) +
    oval(75, 78, 19, 13, green) +
    oval(64, 63, 21, 10, plum),
  golfclub: () =>
    draw('M77 6L34 81', 'none', 6) +
    draw('M62 30L77 6', 'none', 11, brown) +
    box(12, 71, 32, 18, gray, 8) +
    dot(58, 80, 8, white),
  tennisball: () =>
    dot(50, 50, 40, '#bde353') + draw('M24 22Q58 47 22 77M76 22Q42 47 78 77', 'none', 5, white),
  tennisracket: () =>
    place(
      oval(50, 34, 23, 30, mint) + place(grid, 50, 34, 76) + draw('M50 64V93', 'none', 8, brown),
      48,
      50,
      95,
      36,
    ),
  bowlingball: () => dot(50, 50, 39, plum) + dot(43, 30, 6) + dot(65, 33, 6) + dot(50, 47, 7),
  whistle: () =>
    draw('M32 27H93V47L61 53A28 28 0 1 1 32 27Z', red) +
    dot(33, 54, 12, white) +
    draw('M49 29H60V38H49Z', ink),
  pompoms: () =>
    repeat(12, (i) => place(draw('M50 50L38 10L61 24L50 50Z', colors[i % 3], 2), 50, 49, 99, i * 30)) +
    dot(50, 49, 12, orange),
  hockeypuck: () => draw('M10 40H90V65Q50 94 10 65Z', gray) + oval(50, 40, 40, 17, ink),
  goalpost: () => draw('M18 8V59H82V8M50 59V92', 'none', 12) + goal,
  poolnoodle: () =>
    draw('M16 25Q18 85 55 79T84 16', 'none', 17, mint) + dot(84, 16, 8, mint) + dot(84, 16, 3),
  sidewalk: () =>
    place(road, 32, 50, 94) + draw('M51 10H65L95 89H77Z', white) + draw('M59 33H74M66 54H81M72 73H89'),
  tire: () => rim + repeat(6, (i) => place(draw('M50 25V42'), 50, 50, 100, i * 60)),
  cardoor: () => draw('M14 87V18H63L86 51V87Z', red) + draw('M23 47V26H58L74 47Z', sky) + draw('M23 60H41'),
  licenseplate: () =>
    plate +
    dot(21, 33, 2) +
    dot(78, 33, 2) +
    draw('M23 48L28 43V60M39 44Q58 37 42 56L40 61H53M62 44Q82 42 69 52Q82 61 62 61'),
  carseat: () =>
    box(36, 9, 28, 19, blue) +
    seat +
    box(12, 65, 76, 22, gray, 10) +
    draw('M30 36L49 62L70 36', 'none', 7) +
    box(43, 55, 13, 15, red),
  seatbelt: () => seat + draw('M78 22L25 74H79', 'none', 9) + box(19, 65, 19, 14, red),
  speedlimit: () =>
    mast +
    box(20, 7, 60, 60, white) +
    draw('M33 22H46M33 23V36Q55 34 45 50H32', 'none', 4) +
    oval(60, 36, 7, 15, white),
  traincar: () =>
    box(12, 22, 76, 45, green) +
    windowPair +
    box(5, 13, 90, 11, gray) +
    tire(26, 74) +
    tire(74, 74) +
    draw('M4 84H96'),
  glider: () =>
    draw('M4 62L50 17L96 62L50 49Z', gold) + draw('M50 17V80M22 43L50 80L78 43') + dot(50, 64, 6, tan),
  jetpack: () =>
    repeat(2, (i) => box(18 + 34 * i, 13, 29, 49, gray, 13) + emoji('🔥', 32 + 34 * i, 77, 29)) +
    box(11, 29, 78, 16, red),
  firehydrant: () =>
    box(28, 23, 44, 66, red) +
    dot(50, 26, 21, red) +
    box(23, 28, 54, 10, red) +
    box(13, 47, 74, 16, gray) +
    dot(50, 55, 16, red) +
    box(20, 82, 60, 10, red),
  policehat: () =>
    draw('M20 64Q18 21 50 20T80 64H20Z', blue) +
    draw('M14 74Q50 39 86 74Q50 92 14 74Z', ink) +
    emoji('⭐', 50, 38, 21),
  camper: () =>
    box(7, 20, 76, 53, white, 13) +
    box(16, 30, 29, 19, sky) +
    box(56, 31, 19, 42, tan) +
    draw('M8 58H55M83 68H94', 'none', 5, red) +
    tire(32, 76, 12),
  handlebars: () =>
    draw('M50 90V47M10 23H24Q23 49 50 49T76 23H90', 'none', 7, gray) +
    draw('M4 22H24M76 22H96', 'none', 10) +
    dot(50, 49, 7, blue),
  sailorhat: () =>
    draw('M8 45Q50 -17 92 45L82 77H17Z', white) + draw('M12 57H88V76H12Z', blue) + emoji('⚓', 50, 39, 29),
  dock: () =>
    water(82) +
    draw('M16 95L32 29H67L86 95Z', tan) +
    repeat(4, (i) => draw('M' + (31 - i * 4) + ' ' + (40 + 14 * i) + 'h' + (39 + i * 8))) +
    box(12, 15, 10, 49, brown) +
    box(76, 15, 10, 49, brown),
  raft: () => place(woods, 50, 60, 78, 74) + water(83) + draw('M44 56V7L78 41H44Z', white),
  goldbar: () => draw('M5 62L51 29L85 32L94 51L45 78L5 72Z', gold) + draw('M6 61L43 64L84 33M43 64L45 78'),
  bicyclepedal: () => dot(32, 34, 23, gray) + draw('M32 34L66 73', 'none', 9) + box(43, 66, 48, 14, gold),
  signpost: () => mast + draw('M10 15H75L91 30L75 45H10ZM88 50H24L8 64L24 77H88Z', gold),
  flagpole: () => draw('M24 91V7M9 91H40', 'none', 6) + draw('M26 15Q54 29 86 12V47Q62 64 26 50Z', blue),
  jumpramp: () => draw('M6 82Q55 78 91 27V82Z', gray) + draw('M30 58L75 15H57M75 15V33', 'none', 6, red),
  buoy: () =>
    draw('M32 67L38 27H62L68 67Z', white) +
    box(25, 58, 50, 19, red) +
    box(36, 35, 28, 11, red) +
    dot(50, 19, 8, red) +
    water(78),
  divingboard: () => draw('M15 78V27M5 27H88M42 27L15 60', 'none', 8) + water(82),
  golftee: () =>
    draw('M31 44H69L55 57L50 94L44 57Z', red) + dot(50, 26, 18, white) + draw('M5 94H95', 'none', 5, green),
  homeplate: () => box(5, 5, 90, 90, tan) + draw('M19 22H81V58L50 82L19 58Z', white),
}
