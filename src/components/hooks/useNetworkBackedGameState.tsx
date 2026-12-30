import { useState, useEffect } from "react";
import { onValue, ref, set } from "firebase/database";
import { database } from "../../firebase";
import { GameState, InitialGameState, Team } from "../../state/GameState";
import { useTranslation } from "react-i18next";

export function useNetworkBackedGameState(
  roomId: string,
  playerId: string,
  playerName: string
): [GameState, (newState: Partial<GameState>) => void] {
  const { i18n } = useTranslation("spectrum-cards");
  const [gameState, setGameState] = useState<GameState>(
    InitialGameState(i18n.language)
  );

  useEffect(() => {
    const dbRef = ref(database, "rooms/" + roomId);

    const unsubscribe = onValue(dbRef, (snapshot) => {
      const networkGameState: GameState = snapshot.val();
      const completeGameState: GameState = {
        ...InitialGameState(i18n.language),
        ...networkGameState,
      };

      if (networkGameState?.roundPhase === undefined) {
        void set(dbRef, completeGameState);
        return;
      }

      if (completeGameState.players[playerId] === undefined) {
        completeGameState.players[playerId] = {
          name: playerName,
          team: Team.Unset,
        };
        void set(dbRef, completeGameState);
        return;
      }

      setGameState(completeGameState);
    });
    return () => unsubscribe();
  }, [playerId, playerName, roomId, i18n]);

  return [
    gameState,
    (newState: Partial<GameState>) => {
      void set(ref(database, "rooms/" + roomId), {
        ...gameState,
        ...newState,
      });
    },
  ];
}
