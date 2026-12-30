import React from "react";
import { useNavigate } from "react-router-dom";
import { RandomFourCharacterString } from "../../state/RandomFourCharacterString";
import { CenteredColumn, CenteredRow } from "./LayoutElements";
import { Button } from "./Button";
import { LongwaveAppTitle } from "./Title";

import { useTranslation } from "react-i18next";
import { allLanguages } from "../../i18n";
import { faLanguage } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Popover } from "./Popover";

export function LandingPage() {
  const { t } = useTranslation();

  const navigate = useNavigate();
  return (
    <CenteredColumn>
      <LongwaveAppTitle />
      <CenteredRow>
        <Button
          text={t("landingpage.create_room")}
          onClick={() => {
            navigate("/" + RandomFourCharacterString());
          }}
        />
        <LanguageMenu />
      </CenteredRow>
      <p style={{ margin: 8 }}>
        <strong>{t("landingpage.longwave")}</strong>{" "}
        {t("landingpage.adaptation")} <em>{t("landingpage.wavelength")}</em>.{" "}
        {t("landingpage.best_enjoyed")}
      </p>
    </CenteredColumn>
  );
}

function LanguageMenu() {
  return (
    <Popover content={<Languages />} placement="bottom" trigger="click">
      <div tabIndex={0} style={{ padding: 8, cursor: "pointer" }}>
        <FontAwesomeIcon size="lg" icon={faLanguage} />
      </div>
    </Popover>
  );
}

function Languages() {
  const { i18n } = useTranslation();

  return (
    <CenteredColumn
      style={{
        backgroundColor: "white",
        border: "1px solid black",
        padding: 6,
      }}
    >
      {allLanguages.map((language) => {
        return (
          <div
            key={language}
            style={{ cursor: "pointer" }}
            tabIndex={0}
            onClick={() => {
              i18n.changeLanguage(language);
            }}
          >
            {language}
          </div>
        );
      })}
    </CenteredColumn>
  );
}
