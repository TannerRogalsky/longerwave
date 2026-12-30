import { Team, InitialGameState } from "./GameState";
import { createContext } from "react";
import { GameModel } from "./BuildGameModel";

export const GameModelContext = createContext<GameModel>({
  gameState: InitialGameState("en"),
  localPlayer: {
    id: "localPlayer",
    name: "Player",
    team: Team.Unset,
  },
  clueGiver: null,
  spectrumCardX: ["left", "right"],
  spectrumCardY: ["bottom", "top"],
  previousTurn: null,
  dispatch: () => { throw new Error("GameModelContext not provided"); },
  setPlayerName: () => {},
});
