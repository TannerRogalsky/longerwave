import { ReactNode, Suspense } from "react";
import { vi } from "vitest";
import { GameState } from "../../state/GameState";
import { BuildGameModel, GameModel } from "../../state/BuildGameModel";
import { GameModelContext } from "../../state/GameModelContext";
import { I18nextProvider } from "react-i18next";
import i18n from "./i18nForTests";

export function TestContext(props: {
  gameState: GameState;
  playerId: string;
  children: ReactNode;
  dispatch?: GameModel["dispatch"];
}) {
  return (
    <GameModelContext.Provider
      value={BuildGameModel(
        props.gameState,
        props.dispatch || vi.fn(),
        props.playerId,
        i18n.getFixedT("en", "spectrum-cards"),
        () => {}
      )}
    >
      <Suspense fallback={<div>Loading...</div>}>
        <I18nextProvider i18n={i18n}>{props.children}</I18nextProvider>
      </Suspense>
    </GameModelContext.Provider>
  );
}
