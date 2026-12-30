import React, { useContext } from "react";
import { GetScore } from "../../state/GetScore";
import { CenteredColumn, CenteredRow } from "../common/LayoutElements";
import { Spectrum } from "../common/Spectrum";
import { Button } from "../common/Button";
import {
  GameType,
  Team,
  TeamName,
  TeamReverse,
} from "../../state/GameState";
import { GameModelContext } from "../../state/GameModelContext";
import { nextTeam } from "../../state/Play";
import { IsCounterGuessCorrect } from "../../state/ScoreRound";
import { Info } from "../common/Info";

import { Trans, useTranslation } from "react-i18next";

export function ViewScore() {
  const { t } = useTranslation();
  const { gameState, clueGiver, spectrumCardX, spectrumCardY } =
    useContext(GameModelContext);

  if (!clueGiver || !gameState.spectrumTarget) {
    return null;
  }

  let score = GetScore(gameState.spectrumTarget, gameState.guess);
  let bonusCoopTurn = false;
  if (gameState.gameType === GameType.Cooperative && score === 4) {
    score = 3;
    bonusCoopTurn = true;
  }

  const wasCounterGuessCorrect = IsCounterGuessCorrect(
    gameState.spectrumTarget,
    gameState.guess,
    gameState.counterGuess
  );

  return (
    <div>
      <Spectrum
        spectrumCardX={spectrumCardX}
        spectrumCardY={spectrumCardY}
        handleValue={gameState.guess}
        targetValue={gameState.spectrumTarget}
      />
      <CenteredColumn>
        <div>
          {t("viewscore.player_clue", { givername: clueGiver.name })}:{" "}
          <strong>{gameState.clue}</strong>
        </div>
        <div>
          {t("viewscore.score")}: {score} {t("viewscore.points")}!
        </div>
        {gameState.gameType === GameType.Teams && (
          <div>
            {TeamName(TeamReverse(clueGiver.team), t)} {t("viewscore.got")}{" "}
            {wasCounterGuessCorrect
              ? t("viewscore.1_point_correct_guess")
              : t("viewscore.0_point_wrong_guess")}
          </div>
        )}
        {bonusCoopTurn && (
          <Trans
            i18nKey={t("viewscore.bonus_turn") as string}
            components={{
              strong: <strong />,
            }}
          />
        )}
        <NextTurnOrEndGame />
      </CenteredColumn>
    </div>
  );
}

function NextTurnOrEndGame() {
  const { t } = useTranslation();
  const { gameState, localPlayer, clueGiver, dispatch } =
    useContext(GameModelContext);

  if (!clueGiver) {
    return null;
  }

  const resetButton = (
    <Button
      text={t("viewscore.reset_game")}
      onClick={() => dispatch({ type: "reset", keepDeck: true })}
    />
  );

  if (gameState.leftScore >= 10 && gameState.leftScore > gameState.rightScore) {
    return (
      <>
        <div>
          {t("viewscore.winning_team", { winnerteam: TeamName(Team.Left, t) })}
        </div>
        {resetButton}
      </>
    );
  }

  if (
    gameState.rightScore >= 10 &&
    gameState.rightScore > gameState.leftScore
  ) {
    return (
      <>
        <div>
          {t("viewscore.winning_team", { winnerteam: TeamName(Team.Right, t) })}
        </div>
        {resetButton}
      </>
    );
  }

  if (
    gameState.gameType === GameType.Cooperative &&
    gameState.turnsTaken >= 7 + gameState.coopBonusTurns
  ) {
    return (
      <>
        <div>{t("viewscore.game_finished")}</div>
        <div>
          {t("viewscore.final_score_team")}:{" "}
          <strong>
            {gameState.coopScore} {t("viewscore.points")}
          </strong>
        </div>
        {resetButton}
      </>
    );
  }

  const scoringTeamString = TeamName(clueGiver.team, t);
  const next = nextTeam(gameState);
  const bonusTurn = gameState.gameType === GameType.Teams && next === clueGiver.team;
  const eligibleToDraw = clueGiver.id !== localPlayer.id && localPlayer.team === next;

  return (
    <>
      {bonusTurn && (
        <CenteredRow>
          <div>
            {t("viewscore.catching_up", { scoringteam: scoringTeamString })}
          </div>
          <Info>{t("viewscore.catching_up_info") as string}</Info>
        </CenteredRow>
      )}
      {eligibleToDraw && (
        <Button
          text={t("viewscore.draw_next_card")}
          onClick={() => dispatch({ type: "draw" })}
        />
      )}
    </>
  );
}
