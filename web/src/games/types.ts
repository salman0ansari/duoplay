export type Vec = { X: number; Y: number };
export type Arena = {
  Frame: number;
  Delay: number;
  Players: Vec[];
  Ball: Vec;
  Boost: number[];
  Trails: number[][];
  Fields: number[][];
  Direction: number[];
};
export type Room = {
  Chat: unknown;
  PairVotes: boolean[];
  Code: string;
  Game: string;
  You: number;
  Turn: number;
  Winner: number;
  Round: number;
  Step: number;
  Rev: number;
  Names: string[];
  Online: boolean[];
  Score: number[];
  Points: number[];
  Locked: boolean[];
  Again: boolean[];
  Choices: string[];
  Reveal: boolean;
  Note: string;
  LastGuess: string;
  Prompt: string;
  Options: string[];
  Word: string;
  Grid: number[];
  Line: number[];
  Hand: number[];
  Photo?: string;
  Cards: { Top: number; Count: number[]; Debt: number };
  City: { Funds: number; Power: number; Population: number; Parks: number };
  Golf: {
    Balls: Vec[];
    Cup: Vec;
    Bumpers: Vec[];
    Player: number;
    Path: Vec[];
    Strokes: number[];
  };
  Live?: Arena;
  Proposal: string;
  From: number;
  ProposalID: number;
};
export type Send = (
  action: string,
  piece?: number,
  text?: string,
  game?: string,
  stroke?: { XY: number[] },
  proposal?: number,
) => boolean;
export type Props = { r: Room; send: Send; active: boolean; mine: boolean };
export type Meta = {
  title: string;
  time: string;
  color?: string;
  art?: string;
  rules: string;
};
