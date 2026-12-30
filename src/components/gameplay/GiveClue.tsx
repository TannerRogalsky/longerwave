import React, { useRef, useContext, useState } from "react";

import { GameType } from "../../state/GameState";
import { Spectrum } from "../common/Spectrum";
import { CenteredColumn, CenteredRow } from "../common/LayoutElements";
import { Button } from "../common/Button";
import { GameModelContext } from "../../state/GameModelContext";
import { Info } from "../common/Info";
import { Animate } from "../common/Animate";
import { useTranslation } from "react-i18next";

export function GiveClue() {
  const { t } = useTranslation();
  const {
    gameState,
    localPlayer,
    clueGiver,
    spectrumCardX,
    spectrumCardY,
    dispatch,
  } = useContext(GameModelContext);
  const inputElement = useRef<HTMLInputElement>(null);
  const [disableSubmit, setDisableSubmit] = useState(
    !inputElement.current?.value?.length
  );

  if (!clueGiver) {
    return null;
  }

  if (localPlayer.id !== clueGiver.id) {
    return (
      <div>
        <Animate animation="wipe-reveal-right">
          <Spectrum
            spectrumCardX={spectrumCardX}
            spectrumCardY={spectrumCardY}
          />
        </Animate>
        <CenteredColumn>
          <div>
            {t("giveclue.waiting_for_clue", { givername: clueGiver.name })}
          </div>
        </CenteredColumn>
      </div>
    );
  }

  const submit = () => {
    if (!inputElement.current?.value.trim()) {
      return false;
    }

    dispatch({ type: "clue", clue: inputElement.current.value });
  };

  const redrawCard = () => dispatch({ type: "redraw" });

  return (
    <div>
      {gameState.gameType !== GameType.Cooperative && (
        <CenteredColumn style={{ alignItems: "flex-end" }}>
          <Button text={t("giveclue.draw_other_hand")} onClick={redrawCard} />
        </CenteredColumn>
      )}
      <Animate animation="wipe-reveal-right">
        <Spectrum
          targetValue={gameState.spectrumTarget}
          spectrumCardX={spectrumCardX}
          spectrumCardY={spectrumCardY}
        />
      </Animate>
      <CenteredColumn>
        <CenteredRow>
          <input
            type="text"
            maxLength={256}
            placeholder={t("giveclue.clue")}
            ref={inputElement}
            onKeyDown={(event) => {
              if (event.key !== "Enter") {
                return true;
              }
              submit();
            }}
            onChange={() =>
              setDisableSubmit(!inputElement.current?.value.trim())
            }
          />
          <Info>
            <div>
              {t("giveclue.instructions")}
              <ul>
                <li>{t("giveclue.focus1")}</li>
                <li>{t("giveclue.focus2")}</li>
                <li>{t("giveclue.focus3")}</li>
                <li>{t("giveclue.focus4")}</li>
              </ul>
            </div>
          </Info>
        </CenteredRow>
        <Button
          text={t("giveclue.give_clue")}
          onClick={submit}
          disabled={disableSubmit}
        />
      </CenteredColumn>
    </div>
  );
}
