import { easy } from './easy.ts'
import { medium } from './medium.ts'
import { ideas } from './ideas.ts'
import { actions } from './actions.ts'
import { moreEasy, moreMedium, moreHard, type Clue } from '../extraWords.ts'
import { easyPrompts } from '../wordPacks/easy.ts'
import { mediumPrompts } from '../wordPacks/medium.ts'
import { hardPrompts } from '../wordPacks/hard.ts'
import { basics } from './basics.ts'
import { outdoors } from './outdoors.ts'
import { places } from './places.ts'
import { things } from './things.ts'
import { science } from './science.ts'
import { moments } from './moments.ts'
import { people } from './people.ts'
import { creatures } from './creatures.ts'
import { shore } from './shore.ts'
import { pantry } from './pantry.ts'
import { patterns } from './patterns.ts'
import { closet } from './closet.ts'
import { home } from './home.ts'
import { play } from './play.ts'
import { nature } from './nature.ts'
import { equipment } from './equipment.ts'
import { kitchen } from './kitchen.ts'
import { gestures } from './gestures.ts'
import { costumes } from './costumes.ts'
import { wildlife } from './wildlife.ts'
import { country } from './country.ts'
import { travel } from './travel.ts'
import { athletics } from './athletics.ts'
import { school } from './school.ts'
import { showtime } from './showtime.ts'
import { cookery } from './cookery.ts'
import { gadgets } from './gadgets.ts'
import { furnishings } from './furnishings.ts'
import { curiosities } from './curiosities.ts'
import { concepts } from './concepts.ts'
import { emoji, circle } from './shapes.ts'
import { draw, place, white } from './tiles.ts'

// Never interpolate incoming room data into SVG markup.
const pictures = new Map(Object.entries({ ...easy, ...medium, ...ideas, ...actions }))
const clues = new Map<string, Clue>(Object.entries({
  ...moreEasy, ...moreMedium, ...moreHard,
  ...easyPrompts, ...mediumPrompts, ...hardPrompts,
}))
const drawings = new Map<string, () => string>(Object.entries({
  ...basics, ...outdoors, ...places, ...things, ...science, ...moments,
  ...people, ...creatures, ...shore, ...pantry, ...patterns, ...closet,
  ...home, ...play, ...nature, ...equipment, ...kitchen, ...gestures,
  ...costumes, ...wildlife, ...country, ...travel, ...athletics, ...school,
  ...showtime, ...cookery, ...gadgets, ...furnishings, ...curiosities, ...concepts,
}))

// Compose only the picture that was requested. A named part can also use an
// existing illustration, for example the basketball hoop in "slam dunk".
function part(name: string, x: number, y: number, size: number) {
  if (!/^[a-z]/.test(name)) return emoji(name, x, y, size * .76)
  const art = drawings.get(name)?.() ?? pictures.get(name)
  if (!art) throw new Error(`Missing picture part: ${name}`)
  return place(art, x, y, size)
}

function compose(clue: Clue) {
  if (typeof clue === 'string') return part(clue, 50, 50, 100)
  const [layout, a, b] = clue
  switch (layout) {
    case 'group': {
      const [, , , c, d] = clue
      if (!c) return part(a, 25, 49, 54) + part(b, 75, 51, 54)
      if (d) return part(a, 25, 25, 52) + part(b, 75, 25, 52) + part(c, 25, 75, 52) + part(d, 75, 75, 52)
      return part(a, 19, 60, 41) + part(b, 50, 33, 44) + part(c, 81, 60, 41)
    }
    case 'badge': return part(a, 40, 41, 81) + circle(74, 74, 25, white) + part(b, 74, 74, 48)
    case 'sky': return part(a, 50, 22, 47) + part(b, 50, 68, 66)
    case 'on': return part(b, 50, 66, 71) + part(a, 50, 26, 49)
    case 'wear': return b === 'wings'
      ? part(b, 50, 50, 100) + part(a, 50, 60, 62)
      : part(a, 50, 63, 75) + part(b, 50, 25, 56)
    case 'change': return part(a, 19, 50, 40) + draw('M39 50H61L52 41M61 50L52 59') + part(b, 81, 50, 40)
    case 'trail': return part(b, 78, 42, 46) + part(a, 35, 55, 74)
    case 'hide': return part(b, 22, 41, 50) + part(a, 51, 50, 72) + part(b, 75, 67, 54)
  }
}

export function pictureFor(word: string) {
  const clue = clues.get(word)
  const art = clue ? compose(clue) : pictures.get(word)
  if (!art) return ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, emoji">${art}</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
