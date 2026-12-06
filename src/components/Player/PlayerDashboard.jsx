import { ConnectionStatus } from "../ConnectionStatus";
import { Ranking } from "../Host/Ranking";
import { useGame } from "../../context/GameContext";

export function PlayerDashboard() {
  const {
    playerName,
    beginNameChange,
    gameState,
    hasResponded,
    playerResponse,
    connection,
  } = useGame();

  const myResponse = gameState.responses.find((response) => response.name === playerName);
  const myPosition = gameState.responses.findIndex((response) => response.name === playerName) + 1;

  const handleResponse = () => {
    if (connection !== "connected") return;
    playerResponse(playerName);
  };

  const buzzPending = hasResponded && !myResponse && gameState.isQuestionActive;

  const getStatusIcon = () => {
    if (buzzPending) return "⏳";
    if (!myResponse) return "•";
    if (myResponse.status === "correct") return "✓";
    if (myResponse.status === "incorrect") return "✗";
    if (myPosition === 1) return "🥇";
    if (myPosition === 2) return "🥈";
    if (myPosition === 3) return "🥉";
    return `${myPosition}°`;
  };

  const getStatusText = () => {
    if (buzzPending) return "Enviando timbre…";
    if (!myResponse) return "No llegaste a responder";
    if (myResponse.status === "correct") return "¡Respuesta correcta!";
    if (myResponse.status === "incorrect") return "Respuesta incorrecta";
    return `Posición: ${myPosition}°`;
  };

  const getStatusSubtext = () => {
    if (buzzPending) return "Apenas llegue, vas a ver tu posición";
    if (!myResponse) return "Esperá la siguiente pregunta";
    if (myResponse.status === "waiting" && !gameState.isQuestionActive) {
      return "Se cerró la pregunta";
    }
    if (myResponse.status === "waiting") return "Esperando validación del anfitrión…";
    if (myResponse.status === "correct") return "¡Sumaste puntos!";
    return "Sigue participando";
  };

  const statusTone =
    myResponse?.status === "correct"
      ? "bg-green-500 text-white border-green-600"
      : myResponse?.status === "incorrect"
        ? "bg-red-500 text-white border-red-600"
        : "bg-white text-gray-800 border-blue-500";

  return (
    <div className="party-bg-player flex flex-col gap-4 md:flex-row md:items-start md:justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="party-card p-6 sm:p-8 max-w-md w-full">
        <ConnectionStatus className="justify-center mb-4" />
        <div className="text-center mb-6">
          <h2 className="party-title text-2xl mb-2">Hola, {playerName}</h2>
          <button
            onClick={beginNameChange}
            className="text-sm text-gray-600 hover:text-gray-800 underline-offset-2 hover:underline"
          >
            Cambiar nombre
          </button>
        </div>

        {!gameState.currentQuestion && (
          <div className="text-center py-8">
            <div className="text-6xl mb-4">⚡</div>
            <p className="text-gray-600 text-lg">Esperando la primera pregunta…</p>
          </div>
        )}

        {gameState.currentQuestion && (
          <div className="mb-6 p-4 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-xl">
            <p className="text-sm text-gray-600 mb-1">Pregunta actual</p>
            <p className="party-title text-2xl">{gameState.currentQuestion}</p>
          </div>
        )}

        {gameState.isQuestionActive && !hasResponded ? (
          <button
            onClick={handleResponse}
            disabled={connection !== "connected"}
            className="press w-full min-h-28 bg-gradient-to-r from-green-500 to-emerald-500 text-white py-8 rounded-2xl font-bold text-3xl hover:shadow-2xl disabled:opacity-50"
          >
            ¡RESPONDER!
          </button>
        ) : null}

        {gameState.currentQuestion && (!gameState.isQuestionActive || hasResponded) && (
          <div className="text-center py-6">
            <div
              className={`w-20 h-20 border-2 rounded-full flex items-center justify-center mx-auto mb-4 ${statusTone}`}
            >
              <span className="text-4xl">{getStatusIcon()}</span>
            </div>
            <p className="text-xl font-bold text-gray-800 mb-2">{getStatusText()}</p>
            <p className="text-gray-600">{getStatusSubtext()}</p>
            {!gameState.isQuestionActive && (
              <p className="text-sm text-gray-500 mt-3">Pregunta cerrada. Esperando la siguiente…</p>
            )}
          </div>
        )}

        <div className="mt-6 p-4 bg-purple-100 rounded-xl text-center">
          <p className="text-gray-700 mb-1">Tu puntuación</p>
          <p className="party-title text-4xl text-purple-700">
            {gameState.scores[playerName] || 0} pts
          </p>
        </div>
      </div>
      <div className="party-card p-6 sm:p-8 max-w-md w-full">
        <Ranking isPlayer />
      </div>
    </div>
  );
}
