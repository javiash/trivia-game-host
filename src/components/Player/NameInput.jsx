import { useState } from "react";
import { ConnectionStatus } from "../ConnectionStatus";
import { useGame } from "../../context/GameContext";

export function NameInput() {
  const {
    setPlayerName,
    setPreviousPlayerName,
    setMode,
    registerPlayer,
    updatePlayer,
    previousPlayerName,
    nameError,
    setNameError,
    connection,
    forgetPlayerName,
  } = useGame();
  const [name, setName] = useState(previousPlayerName || "");

  const handleSubmit = (event) => {
    event.preventDefault();
    const newName = name.trim();
    if (!newName || connection !== "connected") return;

    if (previousPlayerName && previousPlayerName !== newName) {
      updatePlayer(previousPlayerName, newName);
      return;
    }

    if (previousPlayerName === newName) {
      setPlayerName(newName);
      setPreviousPlayerName("");
      return;
    }

    registerPlayer(newName);
  };

  return (
    <div className="party-bg-player flex items-center justify-center p-4">
      <div className="party-card p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">👤</div>
          <h2 className="party-title text-3xl mb-2">¡Bienvenido!</h2>
          <p className="text-gray-600">Ingresa tu nombre para jugar</p>
        </div>

        {nameError && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-xl text-sm text-center">
            {nameError}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (nameError) setNameError("");
            }}
            placeholder="Tu nombre"
            maxLength={40}
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl mb-4 focus:border-blue-500 focus:outline-none text-lg"
            autoFocus
          />

          <button
            type="submit"
            disabled={connection !== "connected"}
            className="press w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-3 rounded-xl font-semibold text-lg hover:shadow-lg disabled:opacity-50"
          >
            Entrar al juego
          </button>
        </form>

        <button
          onClick={() => {
            setMode("choose");
            forgetPlayerName();
            setNameError("");
          }}
          className="press w-full mt-3 px-4 py-2 bg-gray-200 rounded-xl text-gray-700 hover:bg-gray-300"
        >
          Volver
        </button>

        <ConnectionStatus className="justify-center mt-6" />
      </div>
    </div>
  );
}
