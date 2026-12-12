import { easy } from './easy.ts'
import { medium } from './medium.ts'
import { ideas } from './ideas.ts'
import { actions } from './actions.ts'

// Never interpolate incoming room data into SVG markup.
const pictures = new Map(Object.entries({ ...easy, ...medium, ...ideas, ...actions }))

export function pictureFor(word: string) {
  const art = pictures.get(word)
  if (!art) return ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" font-family="Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, emoji">${art}</svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}
