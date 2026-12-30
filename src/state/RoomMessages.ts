import { z } from "zod";
import { GameType, GameView, Team } from "./GameState";
import { allLanguages } from "./Languages";

const coordinate = z.int().min(0).max(20);
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("setup"), gameType: z.enum(GameType) }),
  z.object({ type: z.literal("team"), team: z.literal([Team.Left, Team.Right]) }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("redraw") }),
  z.object({ type: z.literal("clue"), clue: z.string().trim().min(1).max(256) }),
  z.object({ type: z.literal("move"), guess: z.object({ x: coordinate, y: coordinate }) }),
  z.object({ type: z.literal("submit") }),
  z.object({
    type: z.literal("counter"),
    direction: z.enum(["up-left", "up-right", "down-left", "down-right"]),
  }),
  z.object({ type: z.literal("draw") }),
  z.object({ type: z.literal("reset"), keepDeck: z.boolean() }),
  z.object({ type: z.literal("remove"), playerId: z.uuid() }),
]);

export const clientMessage = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("join"),
    token: z.uuid(),
    name: z.string().trim().min(1).max(64),
    language: z.enum(allLanguages),
  }),
  z.object({ type: z.literal("play"), step: z.int(), action }),
]);

export type GameAction = z.infer<typeof action>;
export type ClientMessage = z.infer<typeof clientMessage>;
export type Snapshot = { playerId: string; game: GameView; step: number };
