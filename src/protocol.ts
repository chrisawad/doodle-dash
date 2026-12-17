import type { Action, Difficulty, Game, GameSettings } from './game.ts'
export type Role = number | 'tv' | 'mirror'
export type Stroke = { color: string; width: number; points: number[] } // hex #rrggbb, width 1..100, x,y pairs in [0,1000] x [0,750]
export type Ink =
  | { type: 'stroke'; stroke: Stroke }
  | { type: 'extend'; points: number[] }
  | { type: 'undo' }
  | { type: 'clear' }
export type Join =
  | { type: 'create'; name: string; difficulty: Difficulty; rounds: number; turnSeconds?: number; public?: boolean }
  | { type: 'joinPublic'; name: string; difficulty: Difficulty; rounds: number; turnSeconds: number; code?: string }
  | { type: 'join'; code: string; name: string; invited?: boolean }
  | { type: 'watch'; code: string }
  | { type: 'mirror' }
  | { type: 'resume'; code: string; token: string }
export type Request =
  | Join
  | { type: 'sync'; probe: number }
  | { type: 'action'; action: Action }
  | { type: 'ink'; ink: Ink }
  | { type: 'castAudio'; active: boolean }
  | { type: 'publish'; now?: number; game: Game | null; strokes: Stroke[]; invite?: string }
  | { type: 'replay'; settings?: GameSettings }
  | { type: 'leave' }
export type Response =
  | { type: 'welcome'; code: string; role: Role; token: string; public?: boolean }
  | { type: 'state'; game: Game | null; strokes: Stroke[]; now: number; seat?: number; invite?: string; castAudio?: boolean; probe?: number }
  | { type: 'presence'; players: boolean[]; viewers: number; castAudio?: boolean }
  | { type: 'ink'; ink: Ink } // all except sender
  | { type: 'miss'; text: string } // wrong guess (active players only)
  | { type: 'error'; message: string; fatal: boolean }
