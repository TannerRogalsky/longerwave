import { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useStorageBackedState } from "../hooks/useStorageBackedState";
import { useNetworkBackedGameState } from "../hooks/useNetworkBackedGameState";
import { useSpectrumDeck } from "../hooks/useSpectrumDeck";
import { GameModelContext } from "../../state/GameModelContext";
import { BuildGameModel } from "../../state/BuildGameModel";
import { RoomIdHeader } from "../common/RoomIdHeader";
import { ActiveGame } from "./ActiveGame";
import { FakeRooms } from "./FakeRooms";
import { InputName } from "./InputName";

export function GameRoom() {
  const { roomId } = useParams();
  const params = new URLSearchParams(window.location.search);
  const suggested = params.get("rocketcrab") ? params.get("name") : "";
  const [name, setName] = useStorageBackedState("", "name");
  useEffect(() => {
    if (suggested?.trim()) setName(suggested.trim());
  }, [suggested]);

  if (roomId === "MULTIPLAYER_TEST") return <FakeRooms />;
  if (!roomId || !/^[a-zA-Z0-9_-]{1,64}$/.test(roomId)) return <p>Invalid room code.</p>;
  if (!name.trim()) return <InputName setName={setName} />;

  return (
    <ConnectedRoom
      key={`${roomId}:${name}`}
      roomId={roomId.toUpperCase()}
      name={name.trim().slice(0, 64)}
      setName={setName}
    />
  );
}

function ConnectedRoom({ roomId, name, setName }: {
  roomId: string;
  name: string;
  setName: (name: string) => void;
}) {
  const { i18n } = useTranslation();
  const { connection, status } = useNetworkBackedGameState(roomId, name, i18n.resolvedLanguage || "en");
  const language = connection?.snapshot.game.deckLanguage;
  const revision = connection?.snapshot.game.deckRevision;
  const { deck, error, retry } = useSpectrumDeck(language, revision);
  useEffect(() => {
    if (language && i18n.language !== language) void i18n.changeLanguage(language);
  }, [language, i18n]);

  if (!connection || i18n.language !== language) return <p role="status">{status}</p>;
  if (error) {
    return (
      <div>
        <p role="alert">{error}</p>
        <button type="button" onClick={retry}>
          Retry
        </button>
      </div>
    );
  }
  if (!deck) return <p role="status">Loading cards…</p>;
  const { snapshot, dispatch } = connection;
  const model = BuildGameModel(snapshot.game, dispatch, snapshot.playerId, deck, setName);
  return (
    <GameModelContext.Provider value={model}>
      <RoomIdHeader />
      <ActiveGame />
    </GameModelContext.Provider>
  );
}
