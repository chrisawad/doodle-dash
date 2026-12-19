import { circle, rect, emoji } from './shapes.ts'
import {
  ink, pink, red, orange, gold, green, blue, sky, plum, brown, tan, gray, white, draw,
  box, dot, oval, place, repeat, water, hill, sun,
} from './tiles.ts'

const beach = (level: number) => draw('M4 50H96V93H4Z', tan)
  + box(16, 14, 9, 72, brown) + box(77, 14, 9, 72, brown)
  + draw(`M4 ${level}H96V96H4Z`, blue, 0) + water(level)
const globe = () => dot(50, 50, 41, blue)
  + draw('M14 32Q27 4 56 10L49 25L29 38L41 61L26 64ZM89 45L65 38L53 59L70 83Q91 71 89 45', green)
const arch = (x: number, y: number) => box(x, y, 8, 12, ink, 4)
const tower = box(4, 31, 26, 38, tan) + draw('M4 31V20H10V25H15V20H21V25H25V20H30V31Z', tan)
  + arch(13, 39)

export const science = {
  ripples: () => oval(50, 65, 44, 19, sky) + oval(50, 65, 31, 12, white, blue)
    + oval(50, 65, 14, 6, sky, blue) + draw('M50 8Q24 47 50 49Q76 47 50 8Z', blue),
  rust: () => box(42, 20, 17, 58, gray) + box(23, 12, 54, 19, gray, 9)
    + draw('M42 78L50 94L59 78M42 60L53 51L59 55V78H42ZM23 22L39 15L47 31H31Z', brown)
    + circle(53, 38, 5, brown) + circle(63, 22, 4, orange),
  gauge: () => box(42, 74, 16, 20, gray) + dot(50, 44, 39, white)
    + draw('M21 44Q25 6 58 17', 'none', 6, green) + draw('M58 17Q79 23 79 44', 'none', 6, red)
    + draw('M50 49L68 26', 'none', 5) + dot(50, 49, 5, gold) + box(37, 61, 26, 9, gray),
  hair: () => dot(50, 64, 30, tan)
    + draw('M21 60L3 34L24 42L12 11L37 34L39 4L50 32L65 6L66 36L88 14L77 43L96 39L79 60Q55 40 21 60Z', brown)
    + dot(39, 65, 4) + dot(61, 65, 4) + oval(50, 78, 5, 6, ink),
  panel: () => box(45, 61, 10, 29, gray) + box(25, 86, 50, 7, gray)
    + draw('M19 14H81L96 69H4Z', '#3a63a7') + draw('M35 17L28 67M50 17V67M65 17L72 67M17 32H83M12 50H88', 'none', 3, white),
  cracked: () => draw('M4 28H96V85H4Z', tan)
    + draw('M30 28L37 49L26 70L34 85M37 49L68 59L74 44L96 38M68 59L55 85M4 64L26 70M74 44L65 28M96 76L68 59', 'none', 4, brown),
  hail: () => draw('M19 47C-5 47 3 12 27 20C39-4 74 6 74 24C97 17 106 47 80 47Z', gray)
    + repeat(6, i => dot(12 + i * 15, i % 2 ? 82 : 62, 8, sky)),
  rockslide: () => draw('M5 12L28 21L53 71L89 92H5Z', brown)
    + draw('M39 18L54 12L63 28L52 40L37 31ZM65 55L73 42L89 48L82 67ZM91 73L96 83L83 79Z', gray)
    + draw('M69 11L78 26M84 27L90 35M54 48L57 58'),
  hightide: () => beach(34) + water(59) + water(81),
  lowtide: () => beach(80) + emoji('🐚', 50, 65, 27),
  deepsea: () => rect(4, 10, 92, 84, '#23416f', 8) + water(12) + emoji('🐟', 53, 65, 40)
    + circle(21, 44, 4, sky) + circle(33, 30, 6, blue) + draw('M78 81L84 89L91 77', green),
  orbit: () => sun(50, 50) + place(oval(50, 50, 49, 24, 'none'), 50, 50, 100, -32) + dot(87, 24, 10, blue),
  eclipse: () => rect(4, 5, 92, 90, ink, 10) + circle(23, 20, 3, white) + circle(79, 79, 3, white)
    + circle(50, 50, 31, '#ed8150') + circle(55, 46, 29, '#7b3944'),
  asteroids: () => rect(4, 5, 92, 90, ink, 8) + sun(50, 50)
    + repeat(19, i => circle(50 + 39 * Math.cos(i * .331), 50 + 31 * Math.sin(i * .331), i % 3 + 2, gray)),
  lens: () => draw('M50 6Q18 50 50 94Q82 50 50 6Z', sky)
    + draw('M6 26H47L95 56M6 50H95M6 74H47L95 44', 'none', 3, red),
  soundwaves: () => draw('M7 37H22L40 19V81L22 63H7Z', gold)
    + draw('M50 38Q62 50 50 62M62 26Q86 50 62 74M74 14Q108 50 74 86', 'none', 5, blue),
  parallel: () => draw('M6 69L68 7M32 93L94 31', 'none', 7, blue),
  symmetry: () => draw('M44 45Q1-19 8 45L22 54Q6 93 44 68ZM56 45Q99-19 92 45L78 54Q94 93 56 68Z', plum)
    + dot(26, 40, 7, pink) + dot(74, 40, 7, pink) + draw('M50 5V23M50 31V69M50 77V95', 'none', 4),
  maze: () => draw('M8 25V8H92V74M8 43V92H92M9 57H42V42H25V25H59V42M59 58H75V25H92M25 57V75H59V58H42M75 75V92', 'none', 6)
    + dot(8, 34, 5, green) + dot(92, 83, 5, red),
  poles: () => oval(50, 50, 37, 34, 'none', gray) + oval(50, 50, 34, 24, 'none', gray)
    + box(7, 37, 43, 26, red) + box(50, 37, 43, 26, blue)
    + draw('M22 57V43L34 57V43M77 44C61 39 61 51 72 50C82 50 82 61 65 56', 'none', 3, white),
  equator: () => globe() + draw('M6 50Q50 59 94 50', 'none', 6, red),
  compassrose: () => dot(50, 50, 33, sky) + draw('M50 4L60 40L96 50L60 60L50 96L40 60L4 50L40 40Z', white)
    + draw('M50 4V50L40 40ZM50 50L60 40L96 50ZM50 50L60 60L50 96ZM50 50L40 60L4 50Z', red),
  pyramid: () => sun(80, 22) + draw('M4 77L45 11L96 79L32 91Z', gold) + draw('M45 11L32 91L96 79Z', tan)
    + draw('M41 38L65 35M37 61L78 56M55 37L60 58M47 59L49 87M72 57L81 81', 'none', 2, brown),
  sphinx: () => draw('M30 47Q93 25 91 80H7V69H18V54Z', tan)
    + draw('M15 50Q-2 12 32 11Q60 11 48 52Z', gold) + oval(32, 33, 13, 17, tan)
    + dot(27, 31, 2) + dot(37, 31, 2) + draw('M28 41H36M29 60V71H24Q19 71 20 80M83 63H69Q60 65 61 78'),
  greatwall: () => hill + draw('M14 53L47 29L86 50L42 83L19 85L64 52L47 46L14 69Z', gray)
    + tower + place(tower, 63, 32, 56) + place(tower, 103, 49, 75) + box(19, 73, 27, 17, tan),
  leaningtower: () => place(box(31, 7, 38, 83, white) + box(36, 1, 28, 11, tan)
    + repeat(4, i => box(28, 21 + 18 * i, 44, 6, tan) + arch(38, 27 + 18 * i) + arch(54, 27 + 18 * i)), 50, 50, 92, 13)
    + draw('M17 92H79'),
  eiffel: () => draw('M50 4Q46 52 12 94H31Q50 51 69 94H88Q54 52 50 4Z', gray)
    + box(33, 43, 34, 6, gray) + box(23, 65, 54, 7, gray) + draw('M38 50L60 65M62 50L40 65'),
  goldengate: () => draw('M5 48Q22 43 25 13Q50 80 75 13Q80 42 95 48M25 12V83M75 12V83M5 61H95', 'none', 5, red)
    + draw('M36 36V61M50 47V61M64 36V61', 'none', 2, red) + water(83),
  bigben: () => box(33, 32, 34, 61, tan) + draw('M30 32L50 5L70 32Z', '#42827d') + box(28, 31, 44, 37, gold)
    + dot(50, 49, 16, white) + draw('M50 36V49L61 53M40 74V88M50 74V88M60 74V88'),
  bottleship: () => box(86, 41, 10, 19, brown)
    + draw('M86 39V62H74L61 79H15Q6 79 6 69V30Q6 21 15 21H61L74 39Z', sky)
    + draw('M12 56H60L49 69H24Z', brown) + draw('M34 55V28L56 50H34M29 36L16 51H29Z', white),
}
