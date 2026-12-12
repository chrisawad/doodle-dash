import { emoji, line, circle, rect, path } from './shapes.ts'

const ink = '#292442'
const sky = '#c7f0ff'
const blue = '#2289e7'
const pink = '#ff6589'
const gold = '#ffce39'
const mint = '#39d9af'
const sand = '#ffdb85'
const purple = '#8861df'
const peach = '#ffc18e'

const oval = (x: number, y: number, rx: number, ry: number, fill: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
const spark = (x: number, y: number, size: number, color = 'white') =>
  `<path transform="translate(${x} ${y}) scale(${size / 10})" fill="${color}" d="M0 -10Q1 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10"/>`
const night =
  rect(3, 3, 94, 94, '#24204d', 18) + spark(16, 21, 6) + spark(82, 78, 6) +
  circle(72, 12, 1.8, 'white') + circle(27, 83, 2, 'white') + circle(89, 36, 1.5, gold)
const ground = oval(50, 83, 46, 9, '#8edc80')
const mountain = path('M4 82L44 13L65 49L77 31L97 82Z', '#586097', ink, 3) +
  path('M26 47L44 16L60 45L47 37L39 45L36 39Z', 'white', 'none')
const thought = (symbol: string) =>
  circle(54, 56, 3, 'white', ink, 2) + circle(66, 49, 5, 'white', ink, 2) +
  path('M44 40C27 39 28 18 41 17C41 5 58 1 65 9C76 0 89 9 88 18C102 26 93 43 81 40Z', 'white', ink, 3) +
  emoji(symbol, 63, 24, 28)
const sleepyFace =
  circle(34, 64, 27, gold, ink) + path('M16 59q6 7 12 0M40 59q6 7 12 0', 'none', ink, 3.5)
const pain = path('M7 38L22 5L23 21L36 15L20 43L20 31Z', '#ff5648', '#b52c35', 2)
const painRight = `<g transform="translate(100 0) scale(-1 1)">${pain}</g>`
const shivers = path('M12 33L6 42L13 49L6 58L12 67M88 33L94 42L87 49L94 58L88 67', 'none', blue, 4)
const planetPanel =
  rect(7, 21, 22, 58, '#426de4', 3, 'white', 2) +
  path('M18 22V78M8 36H28M8 50H28M8 64H28', 'none', '#97e3ff', 2)
const reflected = emoji('🌲', 36, 29, 40) + emoji('☀️', 72, 24, 29)

export const ideas: Record<string, string> = {
  gravity:
    ground + emoji('🌳', 35, 49, 59) + emoji('🍎', 76, 25, 28) +
    path('M76 45V76M65 65L76 76L87 65', 'none', '#ec4158', 6),
  reflection:
    rect(4, 4, 92, 92, sky, 15) + reflected +
    path('M4 50H96V80Q96 96 80 96H20Q4 96 4 80Z', '#83dafa', 'none') +
    `<g opacity=".6" transform="translate(0 100) scale(1 -1)">${reflected}</g>` +
    path('M7 50H93M13 67H43M28 76H58M60 62H85M58 85H78', 'none', 'white', 3),
  echo:
    path('M72 93L82 68L73 46L85 10H96V93Z', '#a08fcb') + emoji('📣', 24, 34, 35) +
    path('M47 26Q56 34 47 42M59 19Q74 34 59 49', 'none', blue, 5) +
    path('M66 66Q59 73 66 80M54 59Q42 73 54 87M40 54Q22 73 40 92', 'none', purple, 5),
  shadow:
    ground + emoji('☀️', 18, 19, 26) +
    path('M30 74L58 76C51 64 73 66 78 71C94 71 100 82 84 86C84 94 57 91 61 83L30 79Z', '#42405b', 'none') +
    emoji('🌳', 33, 52, 49),
  electricity:
    path('M18 64V82Q18 90 27 90H74Q82 90 82 82V69', 'none', ink, 5) +
    emoji('🔌', 21, 53, 32) + emoji('⚡', 46, 34, 52) + emoji('💡', 77, 50, 38),
  magnetism:
    path('M58 17H36A33 33 0 0 0 36 83H58V61H36A11 11 0 0 1 36 39H58Z', '#fe5b61', ink, 3) +
    rect(45, 17, 14, 22, '#b8dfff', 1, ink, 3) + rect(45, 61, 14, 22, '#b8dfff', 1, ink, 3) +
    path('M66 23H75M66 34L73 37M66 66L73 63M66 77H75', 'none', blue, 3) +
    emoji('📎', 84, 48, 27),
  evaporation:
    emoji('☀️', 78, 21, 32) +
    path('M6 73Q20 64 34 73T62 73T94 73L87 92H13Z', '#5ccaff', blue, 3) +
    [21, 47, 74].map((x, i) => {
      const y = [31, 14, 45][i]
      return path(`M${x} 65C${x + 13} 53 ${x - 12} ${y + 18} ${x} ${y}m-9 7l9 -7l6 10`, 'none', blue, 4)
    }).join(''),
  friction:
    rect(6, 66, 88, 21, '#d89c60', 4, ink) + emoji('📦', 49, 43, 42) +
    path('M30 13H80L71 5M80 13L71 21', 'none', blue, 5) +
    path('M67 76H21L29 68M21 76L29 84', 'none', '#bb282f', 5) +
    path('M23 60L10 53M25 53L20 43M73 60L88 53M74 52L80 42', 'none', '#ff8521', 4),
  'solar eclipse':
    night + circle(50, 50, 38, '#854967') + circle(50, 50, 34, '#ff9731') +
    circle(50, 50, 31, '#fff191') + circle(52, 51, 29, '#100d29') + spark(29, 28, 15),
  'black hole':
    night + `<g transform="rotate(-22 50 50)">` +
    circle(50, 50, 28, '#090617', '#f06447', 7) + circle(50, 50, 26, '#090617', '#ffc443', 3) +
    path('M18 45Q-8 51 28 56Q54 61 83 54Q99 49 82 45', 'none', '#ff834c', 8) +
    path('M11 49Q46 63 90 49', 'none', '#fff7bb', 4) + '</g>',
  'milky way': emoji('🌌', 50, 50, 78),
  'shooting star': emoji('🌠', 50, 50, 78),
  'space station':
    night + path('M3 73Q45 75 70 97H21Q3 97 3 78Z', blue, 'none') +
    `<g transform="rotate(-24 50 50)">` + rect(13, 45, 74, 10, '#bbcae5', 2, ink, 2) +
    planetPanel + `<g transform="translate(64 0)">${planetPanel}</g>` +
    rect(41, 14, 18, 72, '#d6e4ff', 8, ink, 3) + rect(32, 39, 36, 22, 'white', 6, ink, 3) +
    circle(50, 50, 6, blue, ink, 2) + path('M42 28H58M42 73H58', 'none', '#7d8bc5', 4) + '</g>',
  satellite: night + emoji('🛰️', 50, 50, 63),
  constellation:
    night + path('M13 39L30 31L45 38L55 54L78 43L87 65L63 74L55 54', 'none', '#83d6ff', 3) +
    [[13, 39], [30, 31], [45, 38], [55, 54], [78, 43], [87, 65], [63, 74]]
      .map(([x, y]) => circle(x, y, 4, gold) + spark(x, y, 8)).join(''),
  'solar system':
    night + circle(48, 50, 35, 'none', '#908bd3', 2) + circle(48, 50, 21, 'none', '#908bd3', 2) +
    emoji('☀️', 48, 50, 27) + emoji('🌎', 27, 51, 18) + circle(57, 31, 5, pink) +
    circle(25, 23, 7, '#ffa968') + circle(37, 83, 5, mint) + emoji('🪐', 79, 62, 27),
  earthquake:
    `<g transform="rotate(-12 50 50)">${emoji('🏠', 50, 42, 51)}</g>` +
    path('M5 70L52 65L38 79L48 81L34 95H5ZM95 70L61 68L51 76L60 80L47 95H95Z', '#d38b58', ink, 3) +
    path('M15 26L7 35L15 42L8 51M87 21L94 30L86 38L93 47', 'none', '#ef5143', 5),
  avalanche:
    rect(4, 5, 92, 90, sky, 16) + mountain + emoji('🌲', 19, 74, 29) +
    path('M45 25Q34 47 54 58L43 61Q33 72 54 74Q44 90 67 90H91Q101 75 84 70Q87 57 73 54Z', 'white', '#82bee3', 3) +
    circle(81, 51, 6, 'white', '#82bee3', 2) + circle(38, 49, 5, 'white', '#82bee3', 2) +
    path('M54 42L63 55M62 66L76 78', 'none', '#a2d4f3', 4),
  quicksand:
    oval(50, 71, 47, 23, sand) + oval(50, 68, 39, 16, '#ce8953') +
    path('M33 64L18 40M67 64L82 40', 'none', '#df8c51', 9) +
    emoji('✋', 15, 32, 22) + emoji('✋', 85, 32, 22) + emoji('😧', 50, 49, 44) +
    path('M12 67Q45 57 72 66Q92 73 57 76', 'none', '#ffdf8f', 8) +
    path('M43 82L50 91L57 82', 'none', '#8e4f37', 4),
  'northern lights':
    night +
    path('M4 13Q34 81 66 27Q83 6 96 29V55Q79 24 65 49Q31 88 4 35Z', '#635cd4', 'none') +
    path('M4 26Q35 74 60 35Q83 2 96 33V48Q78 20 64 46Q35 82 4 41Z', mint, 'none') +
    path('M7 43Q35 82 64 46Q78 23 94 47', 'none', '#b3ff95', 3) +
    path('M4 75L26 55L48 78L74 57L96 77Q96 96 77 96H22Q4 96 4 75Z', '#43508d', 'none') +
    path('M13 67L26 55L40 69L28 65L23 69L21 64ZM60 68L74 57L88 70L74 65Z', 'white', 'none'),
  mirage:
    rect(4, 5, 92, 90, '#ffe9b5', 16) + emoji('☀️', 22, 22, 29) +
    path('M4 58Q20 46 49 58T96 56V80Q96 95 81 95H19Q4 95 4 80Z', '#eeb566', 'none') +
    `<g opacity=".76">${oval(55, 65, 32, 8, '#42daee')}${emoji('🌴', 57, 44, 43)}</g>` +
    path('M15 57Q29 51 42 57T69 57T93 57M8 73Q29 66 45 73T90 73', 'none', '#fff7d2', 4),
  whirlpool:
    circle(50, 50, 45, '#2fbaf2', blue, 3) + circle(50, 50, 30, '#307cdc') + circle(50, 50, 15, '#273774') +
    path('M87 31C64 -4 8 17 13 58C18 101 85 94 84 50C84 17 31 15 27 49C24 78 69 78 69 51C69 34 44 34 44 50',
      'none', '#d6fcff', 5),
  fossil:
    path('M6 37L26 11L69 6L92 27L96 65L72 91L24 93L5 69Z', sand, '#af6841', 4) +
    path('M25 52L75 50L86 38V64L75 50M39 52L46 36M39 52L48 68M55 52L63 36M55 52L64 67',
      'none', '#914d32', 5) +
    path('M34 33Q-1 51 34 70Z', '#914d32', 'none') + circle(25, 47, 3, 'white') +
    circle(29, 23, 4, '#d59555') + circle(73, 76, 5, '#d59555') + circle(65, 20, 3, '#d59555'),
  'coral reef':
    rect(4, 4, 92, 92, '#7fe5ff', 16) + oval(50, 86, 41, 10, sand) +
    path('M30 85V43M29 69Q14 68 14 54M30 58Q44 58 44 47', 'none', '#ec4a64', 9) +
    path('M73 86V58M73 73Q86 72 86 62M73 80Q58 79 58 68', 'none', purple, 8) +
    emoji('🐠', 63, 31, 41) + circle(28, 25, 5, 'none', 'white', 3) + circle(17, 13, 3, 'white'),
  invisibility:
    ground + rect(6, 53, 88, 10, '#a8e6ff', 5) +
    '<g stroke-dasharray="5 6">' +
    path('M35 20Q27 35 41 44Q18 46 17 71L27 73L34 59L32 91H45L50 69L55 91H68L66 59L73 73L83 71Q82 46 59 44Q73 35 65 20Z',
      'none', '#57508e', 3) + '</g>' +
    path('M29 19H71M35 18L39 6H60L65 18', purple, ink, 3) + emoji('👓', 50, 32, 28) +
    spark(82, 31, 12, gold) + spark(16, 23, 8, mint),
  'time travel':
    circle(49, 49, 28, sky, blue) + path('M49 30V49L62 56', 'none', ink, 5) +
    path('M10 46Q24 1 64 10L56 4M64 10L55 18M90 54Q76 99 36 90L44 96M36 90L45 82', 'none', purple, 4) +
    emoji('🦕', 23, 73, 37) + emoji('🚀', 78, 26, 35),
  teleportation:
    night + oval(24, 53, 19, 36, '#346aa2') + oval(76, 53, 19, 36, '#7650ba') +
    oval(24, 82, 18, 5, '#79f7ff') + oval(76, 82, 18, 5, '#e1bbff') +
    '<g opacity=".55">' + emoji('🏃', 24, 56, 34) + '</g>' + emoji('🏃', 76, 56, 34) +
    path('M36 30H63L55 22M63 30L55 38', 'none', 'white', 4) +
    spark(16, 34, 9) + spark(40, 61, 9) + spark(83, 29, 9) + spark(61, 73, 6),
  superpower: emoji('🦸', 47, 54, 69) + emoji('⚡', 81, 23, 30) + spark(15, 25, 12, gold),
  'magic trick':
    path('M18 56L25 91H72L79 56Z', '#4b416e') + rect(23, 69, 50, 9, pink, 2) +
    oval(48, 55, 42, 10, ink) + emoji('🐰', 47, 32, 43) +
    path('M9 56Q48 70 87 56', 'none', ink, 7) +
    line(76, 28, 94, 52, ink, 6) + line(74, 25, 79, 32, purple, 6) +
    spark(77, 14, 10, gold) + spark(14, 28, 10, pink),
  'fortune teller':
    path('M10 84L21 33Q27 5 50 5Q73 5 79 33L90 84Z', purple, ink, 3) +
    circle(50, 37, 22, peach, ink) + path('M27 29Q49 28 57 12L74 29Q68 3 50 5Q33 5 27 29Z', pink, ink, 3) +
    circle(50, 21, 5, mint, ink, 2) + path('M35 37Q40 42 44 37M56 37Q60 42 65 37', 'none', ink, 3) +
    emoji('🔮', 50, 70, 48) + circle(25, 75, 7, peach, ink, 2) + circle(75, 75, 7, peach, ink, 2) +
    spark(14, 43, 10, gold) + spark(86, 31, 10, gold),
  'haunted house':
    night + emoji('🌙', 24, 24, 28) +
    path('M11 87L16 55H8L35 22L46 44L56 34L76 62H69L76 87Z', '#6759a2', '#130e31', 4) +
    path('M21 57L32 55V67L20 69ZM42 56L53 58L54 69L43 67Z', gold, ink, 2) +
    path('M31 87V79Q36 69 43 78V87Z', '#130e31', 'none') + emoji('👻', 72, 30, 38),
  nightmare:
    night + sleepyFace + path('M25 79Q34 66 43 79M18 52L26 55M49 52L41 55', 'none', ink, 3) +
    emoji('💧', 15, 47, 16) + thought('👹'),
  sleepwalking:
    night + emoji('🌙', 77, 21, 23) +
    path('M40 65L29 83L20 83M50 65L62 83H72', 'none', '#80bdff', 10) +
    path('M33 40H54L57 66H30Z', '#80bdff', '#293a7c', 2) +
    path('M39 46L37 65M48 46L49 65', 'none', 'white', 3) +
    path('M55 44H83M38 55H76', 'none', '#7ee1ff', 8) + circle(85, 44, 5, peach) + circle(79, 55, 5, peach) +
    circle(44, 27, 17, peach, ink, 2) + path('M37 28q4 5 8 0M51 28q4 5 8 0', 'none', ink, 2.5) +
    path('M24 24Q21 0 49 10Q57 12 59 20H29L17 30Z', '#8baaff', ink, 2) + circle(17, 30, 5, 'white'),
  snoring:
    night + rect(4, 28, 63, 65, '#ffeef3', 15) + sleepyFace + oval(37, 76, 7, 9, ink) +
    path('M49 68Q59 75 49 82M62 58Q82 75 62 89M75 47Q104 73 79 91', 'none', mint, 5) +
    emoji('🌙', 79, 24, 26),
  daydreaming:
    sleepyFace + path('M24 73Q34 83 44 73', 'none', ink, 3.5) + thought('🏝️') +
    spark(16, 21, 12, gold) + spark(84, 66, 10, pink),
  'brain freeze':
    emoji('🥶', 40, 54, 61) + emoji('🍦', 76, 67, 37) + emoji('❄️', 47, 18, 28) +
    path('M8 30L4 22M21 22L17 12M69 23L78 15', 'none', blue, 4),
  'jet lag':
    rect(4, 4, 92, 92, sky, 15) +
    path('M50 4H80Q96 4 96 19V81Q96 96 81 96H50Z', '#24204d', 'none') +
    emoji('☀️', 20, 22, 24) + emoji('🌙', 80, 22, 23) + emoji('✈️', 50, 27, 37) +
    emoji('🥱', 35, 66, 48) + emoji('🕒', 74, 69, 31),
  hunger:
    emoji('🤤', 33, 66, 53) + thought('🍕') +
    path('M70 67L83 60L78 74L92 69M67 82L77 80L74 90L87 88', 'none', '#eb733c', 4),
  thirst:
    emoji('🥵', 35, 54, 53) + emoji('💧', 76, 23, 28) +
    path('M60 45H93L89 88H64Z', '#e8fbff', ink, 3) +
    path('M64 56Q69 51 76 56T89 56L86 85H67Z', '#4ec6ff', 'none') + line(70, 62, 71, 73, 'white', 3),
  sunburn:
    emoji('☀️', 76, 24, 35) +
    path('M6 91Q10 69 39 69Q68 69 72 91Z', '#ff796c', ink, 3) +
    circle(39, 53, 30, '#ff766d', ink) + rect(14, 42, 23, 15, peach, 7) + rect(41, 42, 23, 15, peach, 7) +
    path('M20 48L28 51L20 54M58 48L50 51L58 54M29 70Q39 59 49 70', 'none', ink, 3) +
    emoji('💧', 66, 58, 17) + path('M81 85q-6 -7 0 -14t0 -15M91 73q-6 -7 0 -14t0 -15', 'none', '#ec5145', 3),
  sneeze: emoji('🤧'),
  hiccups:
    path('M22 93L28 67Q50 50 72 67L78 93Z', mint, ink, 3) + circle(50, 37, 27, gold, ink) +
    circle(39, 33, 4, ink) + circle(61, 33, 4, ink) + oval(50, 49, 6, 8, ink) +
    path('M50 84V66M43 73L50 66L57 73', 'none', 'white', 5) +
    path('M8 87L17 80L7 73L17 65M92 87L83 80L93 73L83 65', 'none', '#e84455', 5) +
    path('M12 42L6 36M19 26L12 17M88 42L94 36M81 26L88 17', 'none', purple, 4),
  headache: emoji('😣', 50, 58, 66) + pain + painRight,
  toothache: emoji('🦷', 46, 56, 67) + circle(58, 39, 7, '#6a4577', ink, 2) + painRight +
    path('M78 44L92 40M77 54L92 58M72 64L82 75', 'none', '#e04153', 4),
  goosebumps:
    path('M20 93L23 39Q25 7 50 7Q75 7 77 39L80 93', peach, ink, 3) +
    [[40, 33], [61, 40], [33, 56], [54, 62], [42, 80], [67, 83]].map(([x, y]) =>
      circle(x, y, 5, '#ffe6bc', '#d28757', 2) + line(x, y - 3, x - 3, y - 12, '#7a402d', 2)
    ).join('') + shivers + emoji('❄️', 81, 19, 27),
  dizziness:
    emoji('😵', 50, 59, 62) +
    path('M20 37C-16 20 47 4 79 19C116 35 44 48 20 29', 'none', purple, 4) +
    emoji('⭐', 23, 21, 24) + emoji('⭐', 80, 31, 25) + spark(53, 12, 9, pink),
  tickling:
    path('M16 94Q15 61 43 61Q71 61 70 94Z', mint, ink, 3) +
    path('M60 72Q81 69 82 47', 'none', peach, 10) + emoji('😆', 39, 39, 50) +
    emoji('👈', 77, 82, 33) + path('M49 73L43 66M45 81L36 80M49 88L43 94', 'none', purple, 4) +
    path('M7 24L12 16M64 16L71 9M70 25L80 22', 'none', pink, 4),
  yawning: emoji('🥱'),
  friendship: ground + emoji('👫', 50, 58, 65) + emoji('❤️', 50, 16, 23),
  jealousy:
    emoji('😊', 73, 41, 39) + emoji('🏆', 74, 73, 36) +
    circle(30, 61, 25, '#a6df5c', ink) + circle(23, 59, 7, 'white') + circle(43, 59, 7, 'white') +
    circle(26, 58, 3.5, ink) + circle(46, 58, 3.5, ink) +
    path('M14 47L29 54M37 54L49 46M24 76Q33 68 42 73', 'none', ink, 3.5) +
    spark(52, 13, 9, gold) + spark(87, 13, 7, pink),
  surprise:
    emoji('😲', 50, 60, 62) +
    path('M11 34L5 25M26 23L18 12M50 19V5M74 23L82 12M89 34L95 25', 'none', '#f28722', 5),
  courage:
    ground + emoji('🐲', 67, 40, 53) + emoji('🐭', 22, 67, 30) +
    path('M29 64L42 59L55 64Q55 82 42 88Q29 82 29 64Z', blue, ink, 3) +
    emoji('❤️', 42, 72, 15),
  embarrassment: emoji('😳'),
  boredom:
    emoji('🕓', 77, 22, 33) + circle(39, 54, 30, gold, ink) +
    path('M18 48H32M43 48H57M30 68H45', 'none', ink, 3) +
    circle(25, 52, 3, ink) + circle(50, 52, 3, ink) +
    path('M57 86L54 70Q49 63 54 57L63 46Q69 44 69 52L67 64L75 86Z', peach, ink, 3) +
    rect(6, 86, 88, 9, '#b98562', 3, ink, 3),
  confusion:
    emoji('🤔', 42, 61, 58) +
    path('M41 22C43 2 70 1 66 18C61 38 39 18 61 13C90 7 84 38 72 31C60 24 92 12 92 32', 'none', purple, 4),
  patience:
    ground + emoji('😌', 32, 57, 48) + emoji('⏳', 75, 57, 39) +
    emoji('🌱', 53, 22, 25) + spark(19, 23, 8, gold) + spark(81, 22, 7, gold),
}
