import type {
  GroupJoin, GroupRequest, GroupResponse, GroupRole,
} from '@chrisawad/multiplayer/group'
import type { Action, Game, GameSettings } from './game.ts'
export type Role = GroupRole
export type Stroke = { color: string; width: number; points: number[] } // hex #rrggbb, width 1..100, x,y pairs in [0,1000] x [0,750]
export type Ink =
  | { type: 'stroke'; stroke: Stroke }
  | { type: 'extend'; points: number[] }
  | { type: 'undo' }
  | { type: 'clear' }

// The local WebSocket server and the static Pages client speak the same game protocol.
export type Board = { game: Game | null; strokes: Stroke[] }
export type DoodleRoom = {
  player: { name: string }
  settings: Pick<Game, 'difficulty' | 'rounds' | 'turnSeconds'>
  state: Board
  view: Board
  action: Action
  stream: { type: 'ink'; ink: Ink }
  event: { type: 'miss'; text: string }
}

// A legacy create message can omit the duration. Matching and new settings
// always include it, so two different timer lengths never share a lobby.
type WithTimer<T> = T extends { type: 'joinPublic' }
  ? T & GameSettings
  : T extends { type: 'replay' }
    ? { type: 'replay'; settings?: GameSettings }
    : T
export type Join = WithTimer<GroupJoin<DoodleRoom>>
export type Request = WithTimer<GroupRequest<DoodleRoom>>
export type Response = GroupResponse<DoodleRoom>
