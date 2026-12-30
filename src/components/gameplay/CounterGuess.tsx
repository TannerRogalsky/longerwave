import React, { useContext } from "react";
import { TeamReverse, TeamName } from "../../state/GameState";
import { Spectrum } from "../common/Spectrum";
import { CenteredColumn, CenteredRow } from "../common/LayoutElements";
import { Button } from "../common/Button";
import { GameModelContext } from "../../state/GameModelContext";

import { useTranslation } from "react-i18next";

export function CounterGuess() {
  const { t } = useTranslation();

  const {
    gameState,
    localPlayer,
    clueGiver,
    spectrumCardX,
    spectrumCardY,
    dispatch,
  } = useContext(GameModelContext);

  if (!clueGiver) {
    return null;
  }

  const notMyTurn = clueGiver.team === localPlayer.team;
  const counterGuessTeamString = TeamName(TeamReverse(clueGiver.team), t);

  if (notMyTurn) {
    return (
      <div>
        <Spectrum
          spectrumCardX={spectrumCardX}
          spectrumCardY={spectrumCardY}
          guessingValue={gameState.guess}
        />
        <CenteredColumn>
          <div>
            {t("counterguess.players_clue", { givername: clueGiver.name })}:{" "}
            <strong>{gameState.clue}</strong>
          </div>
          <div>
            {t("counterguess.waiting_guess_team", {
              guessteam: counterGuessTeamString,
            })}
          </div>
        </CenteredColumn>
      </div>
    );
  }

  return (
    <div>
      <Spectrum
        spectrumCardX={spectrumCardX}
        spectrumCardY={spectrumCardY}
        guessingValue={gameState.guess}
      />
      <CenteredColumn>
        <div>
          {t("counterguess.players_clue", { givername: clueGiver.name })}:{" "}
          <strong>{gameState.clue}</strong>
        </div>
      </CenteredColumn>
      <CenteredRow style={{ flexWrap: "wrap", maxWidth: 420, margin: "0 auto" }}>
        <Button
          text={t("counterguess.more_up_left")}
          onClick={() => dispatch({ type: "counter", direction: "up-left" })}
        />
        <Button
          text={t("counterguess.more_up_right")}
          onClick={() => dispatch({ type: "counter", direction: "up-right" })}
        />
        <Button
          text={t("counterguess.more_down_left")}
          onClick={() => dispatch({ type: "counter", direction: "down-left" })}
        />
        <Button
          text={t("counterguess.more_down_right")}
          onClick={() => dispatch({ type: "counter", direction: "down-right" })}
        />
      </CenteredRow>
    </div>
  );
}
