import {
  ink,
  pink,
  red,
  orange,
  gold,
  green,
  mint,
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
} from './tiles.ts'
import { emoji } from './shapes.ts'

const tail = (color: string, tip: string) =>
  draw('M8 87C59 85 20 15 92 8Q78 28 80 54Q79 98 8 87Z', color) +
  draw('M41 41L54 38L54 51L67 47L67 59L80 54Q78 29 92 8Q58 10 41 41Z', tip)
const tuft = draw(
  'M50 65Q23 53 19 12M24 33L6 24M36 53L34 21M50 65Q77 53 81 12M76 33L94 24M64 53L66 21',
  'none',
  6,
  brown,
)
const snout = (c: string) => oval(50, 69, 24, 16, c) + dot(40, 67, 3) + dot(60, 67, 3)
const eyes = dot(38, 49, 3) + dot(62, 49, 3)
const mole = draw('M7 88Q50 29 93 88Z', brown)
const ears = (c: string) => dot(26, 29, 12, c) + dot(74, 29, 12, c)
const stripe = (color: string) =>
  box(8, 16, 84, 68, color, 12) +
  repeat(4, (i) => place(draw('M42 15L52 64L56 15Z', ink), 23 + 18 * i, 50, 90, i % 2 ? 180 : 0))
const paw = (c: string) =>
  oval(50, 66, 27, 19, c) + repeat(4, (i) => oval(16 + i * 22, i % 3 ? 30 : 42, 9, 13, c))

const dog = draw('M22 16Q10 16 5 56Q7 79 31 52M78 16Q90 16 95 56Q93 79 69 52', brown)
const antlers = place(tuft, 50, 32, 93)
const brownHead = dot(50, 59, 31, brown) + eyes
const pocket = draw('M13 52Q50 84 87 52Q85 97 50 96Q16 97 13 52Z', tan)
export const creatures = {
  donkey: () =>
    oval(33, 28, 10, 24, gray) +
    oval(67, 28, 10, 24, gray) +
    oval(50, 56, 29, 30, gray) +
    eyes +
    snout(white),
  mousehole: () => draw('M6 84H94M24 84V57A26 26 0 0 1 76 57V84Z', ink) + emoji('🐭', 51, 61, 37),
  rabbittail: () => emoji('🐇', 44, 50, 70) + dot(76, 63, 13, white),
  catwhiskers: () =>
    emoji('🐱', 50, 41, 68) + draw('M35 51L5 38M35 57L5 59M35 63L8 80M65 51L95 38M65 57L95 59M65 63L92 80'),
  dogbowl: () => draw('M19 35H81L95 78H5Z', red) + oval(50, 34, 31, 9, brown) + emoji('🦴', 50, 62, 29),
  dogcollar: () =>
    oval(50, 44, 40, 20, red) + oval(50, 38, 37, 13, white) + dot(50, 71, 16, gold) + emoji('🐾', 50, 71, 17),
  leash: () =>
    oval(21, 24, 12, 18, red) + draw('M24 42Q30 89 62 69T88 74', 'none', 6, red) + dot(87, 82, 8, gray),
  dogears: () => oval(50, 48, 32, 35, tan) + eyes + dot(50, 65, 8) + dog,
  guineapig: () =>
    oval(48, 56, 43, 29, white) +
    oval(27, 54, 21, 26, brown) +
    dot(69, 55, 26, tan) +
    dot(63, 33, 9, brown) +
    dot(75, 48, 4) +
    dot(91, 60, 4, pink),
  horseshoe: () =>
    draw('M14 10H34Q12 70 50 70T66 10H86Q110 92 50 92T14 10Z', gray) +
    repeat(6, (i) => dot([21, 19, 28, 79, 81, 72][i], [25, 48, 71][i % 3], 3)),
  mudpuddle: () =>
    draw('M10 49Q2 30 28 34Q48 15 64 37C111 25 94 61 81 62Q69 86 43 69C0 86 0 56 10 49Z', brown) +
    draw('M19 51Q24 45 34 46M49 58H73', 'none', 4, tan) +
    dot(28, 17, 5, brown),
  horsetail: () => emoji('🐎', 42, 50, 74) + draw('M60 40Q85 16 90 68Q77 45 68 52Z', brown),
  mane: () =>
    dot(50, 50, 38, brown) +
    repeat(12, (i) => place(dot(50, 15, 8, brown), 50, 50, 92, i * 30)) +
    dot(50, 50, 23, gold) +
    eyes +
    dot(50, 60, 5),
  hoof: () => draw('M28 5H72L74 64H21Z', tan) + draw('M22 60H74L87 87H13Z', brown) + draw('M51 87V67'),
  bearpaw: () => paw(brown) + repeat(4, (i) => draw('M' + (15 + 22 * i) + ' ' + (i % 3 ? 13 : 24) + 'l3 -7')),
  elephanttrunk: () =>
    emoji('🐘', 51, 35, 62) +
    draw('M34 40Q20 90 61 84Q87 80 82 62L66 65Q53 82 54 43', gray) +
    draw('M38 60H52M45 72L52 69'),
  tusks: () => emoji('🐘', 53, 42, 65) + draw('M29 48Q22 73 5 68Q22 92 45 51Z', white),
  tigerstripes: () => stripe(orange),
  zebrastripes: () => stripe(white),
  monkeytail: () =>
    emoji('🐒', 31, 48, 54) + draw('M41 62C91 96 104 18 69 22C43 28 71 56 78 35', 'none', 7, brown),
  moose: () => antlers + oval(50, 62, 25, 29, brown) + eyes + snout(tan),
  antlers: () => tuft + draw('M38 78L50 63L62 78', 'none', 7, brown),
  reindeer: () => antlers + brownHead + dot(50, 70, 12, red),
  bunnynose: () =>
    emoji('🐰', 50, 44, 78) +
    draw('M36 52H64L50 66Z', pink) +
    draw('M50 66V73Q40 82 33 72M50 73Q60 82 67 72'),
  foxtail: () => tail(orange, white),
  gopher: () => place(ears(tan) + brownHead + snout(white) + box(44, 73, 12, 10, white), 50, 40, 82) + mole,
  mole: () =>
    mole +
    oval(50, 48, 25, 27, gray) +
    eyes +
    dot(50, 57, 7, pink) +
    oval(26, 69, 12, 6, tan) +
    oval(74, 69, 12, 6, tan),
  kangaroopouch: () =>
    oval(50, 53, 41, 42, brown) +
    oval(39, 23, 5, 16, tan) +
    oval(61, 23, 5, 16, tan) +
    dot(50, 46, 21, tan) +
    eyes +
    dot(50, 56, 5) +
    pocket +
    oval(32, 64, 6, 9, tan) +
    oval(68, 64, 6, 9, tan),
  skunktail: () => tail(ink, white) + draw('M34 76Q53 73 61 51', 'none', 6, white),
  cobra: () =>
    oval(50, 80, 35, 12, green) +
    draw('M39 77Q44 62 25 38C0 -6 100 -6 75 38Q56 62 61 77Z', green) +
    dot(41, 22, 3) +
    dot(59, 22, 3) +
    draw('M50 35V53L44 59M50 53L56 59', 'none', 3, red),
  alligator: () =>
    draw('M4 26L32 41L45 28L54 42H88L96 52L60 65H22Z', green) +
    dot(57, 36, 8, green) +
    dot(58, 36, 3) +
    draw('M56 53H91M63 53L67 60L72 53L77 58L82 53', white) +
    draw('M30 66L25 75H34M52 66L48 75H58', 'none', 6),
  turtleshell: () =>
    oval(50, 50, 44, 34, green) +
    draw(
      'M28 51L41 32H62L74 51L61 69H41ZM28 51H6M74 51H94M41 32L32 20M62 32L70 20M41 69L32 80M61 69L70 80',
      mint,
    ),
  tadpole: () =>
    draw('M37 51C67 84 64 16 94 31C70 38 79 96 26 66Z', mint) + dot(29, 49, 21, green) + dot(22, 44, 5),
  toad: () =>
    oval(50, 61, 36, 23, tan) +
    dot(31, 39, 13, green) +
    dot(69, 39, 13, green) +
    dot(32, 40, 6) +
    dot(68, 40, 6) +
    draw('M23 62Q50 74 77 62') +
    dot(16, 54, 4, brown) +
    dot(84, 54, 4, brown),
  snailshell: () =>
    dot(50, 50, 39, orange) +
    draw('M84 68C89 14 19 10 25 56C31 86 72 75 65 49C60 33 40 40 46 53L53 54', 'none', 5, brown),
}
