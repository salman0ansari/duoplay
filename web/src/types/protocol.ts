import { z } from "zod";
const n = z.number(),
  s = z.string(),
  b = z.boolean(),
  nums = n.array(),
  pair = b.array().length(2),
  vec = z.object({ X: n, Y: n }),
  list = nums.nullish().transform((v) => v ?? []);
const quote = z.object({ ID: n, Player: n, Text: s });
const message = quote.extend({
  SentAt: n,
  Hearts: pair,
  Reply: quote.optional(),
});
const record = z.object({ Wins: nums, Draws: n, Together: n, Matches: n });
const stroke = z.object({ XY: nums.length(4), Color: n, Width: n });
const arena = z.object({
  Frame: n,
  Delay: n,
  Players: vec.array(),
  Ball: vec,
  Boost: nums,
  Trails: list.array(),
  Fields: list.array(),
  Direction: nums,
});
const rink = z.object({ Pads: nums.array(), X: n, Y: n, Delay: n });
const history = z.object({
  Player: n,
  Die: n,
  Pawn: n,
  Pieces: nums.array(),
  Note: s,
});
export const snapshot = z.object({
  Code: s.regex(/^[A-Z2-7]{8}$/),
  Game: s,
  You: n.min(0).max(1),
  Names: s.array().length(2),
  Online: pair,
  Turn: n,
  Winner: n,
  Round: n,
  Step: n,
  Rev: n,
  Score: nums,
  Points: nums,
  Locked: pair,
  Again: pair,
  Choices: s.array(),
  Reveal: b,
  Note: s,
  LastGuess: s,
  Prompt: s,
  Options: s
    .array()
    .nullable()
    .transform((v) => v ?? []),
  Word: s,
  Grid: nums,
  Line: list,
  Hand: list,
  Photo: s.optional(),
  Proposal: s,
  From: n,
  ProposalID: n,
  SaveError: b,
  PairVotes: pair,
  PauseVotes: pair,
  TimerSeconds: n,
  Deadline: n,
  Avatars: nums,
  ServerTime: n,
  Delivered: nums,
  Seen: nums,
  Totals: z
    .record(s, record)
    .nullish()
    .transform((v) => v ?? {}),
  Chat: message
    .array()
    .nullable()
    .transform((v) => v ?? []),
  Die: n,
  Sixes: n,
  Pieces: nums.array(),
  Legal: list,
  History: history.array().default([]),
  Jumps: z.record(s, n).nullable(),
  Scans: nums.array(),
  Fleet: nums,
  Boxes: nums,
  Ink: stroke
    .array()
    .nullable()
    .transform((v) => v ?? []),
  Moves: list,
  Until: n.default(0),
  Live: arena.optional(),
  Rink: rink.optional(),
  Table: z
    .object({ Balls: vec.extend({ Down: b }).array(), Groups: nums })
    .optional(),
  Motion: nums.array().array().optional(),
  Cards: z.object({ Top: n, Count: nums, Debt: n }).optional(),
  City: z.object({ Funds: n, Power: n, Population: n, Parks: n }).optional(),
  Golf: z
    .object({
      Balls: vec.array(),
      Cup: vec,
      Bumpers: vec
        .array()
        .nullable()
        .transform((v) => v ?? []),
      Player: n,
      Path: vec
        .array()
        .nullable()
        .transform((v) => v ?? []),
      Strokes: nums,
    })
    .optional(),
});
export const delta = z.object({
  Frame: arena.optional(),
  Round: n.optional(),
  Step: n.optional(),
  Points: nums.optional(),
  Signal: s.optional(),
  Ice: rink.optional(),
  Error: s.optional(),
  SaveError: b.optional(),
  Ack: s.optional(),
  Accepted: b.optional(),
  Receipt: b.optional(),
  Delivered: nums.optional(),
  Seen: nums.optional(),
  Update: message.nullish(),
  Message: message.optional(),
  Reaction: message.optional(),
  Typing: b.optional(),
  Guess: s.optional(),
  Rev: n.optional(),
  Stroke: stroke.optional(),
  Subscribed: b.optional(),
});
export type Room = z.output<typeof snapshot>;
export type Arena = z.output<typeof arena>;
export type Message = z.output<typeof message>;
export type Vec = z.output<typeof vec>;
