import { ConnectionStatus } from "../ConnectionStatus";
import { useGame } from "../../context/GameContext";

export function QuestionPanel() {
  const { gameState, startQuestion, endQuestion, markCorrect, markIncorrect, setMode } =
    useGame();

  const handleLaunchQuestion = () => {
    const number = gameState.isQuestionActive
      ? gameState.questionNumber
      : gameState.questionNumber + 1;
    startQuestion(`Pregunta #${number}`);
  };

  const getMedal = (index) => {
    if (index === 0) return "🥇";
    if (index === 1) return "🥈";
    if (index === 2) return "🥉";
    return `${index + 1}°`;
  };

  const currentTurnIndex = gameState.responses.findIndex(
    (response) => response.status === "waiting"
  );
  const questionLabel = gameState.currentQuestion
    ? `Pregunta #${gameState.questionNumber}`
    : `Siguiente: pregunta #${gameState.questionNumber + 1}`;

  return (
    <div className="party-card p-6">
      <div className="flex items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="party-title text-3xl">Pregunta en curso</h1>
          <ConnectionStatus className="mt-2" />
        </div>
        <button
          onClick={() => setMode("choose")}
          className="press px-4 py-2 bg-gray-200 rounded-xl text-gray-700 hover:bg-gray-300"
        >
          Salir
        </button>
      </div>

      <div className="mb-6">
        <label className="block text-gray-700 font-semibold mb-2">{questionLabel}</label>
        <button
          onClick={handleLaunchQuestion}
          disabled={gameState.isQuestionActive}
          className="press w-full px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-semibold text-lg disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg"
        >
          {gameState.isQuestionActive ? "⏳ Pregunta activa" : "🚀 Iniciar pregunta"}
        </button>
        <p className="text-sm text-gray-500 mt-2">
          Haz la pregunta en voz alta. Quien apriete primero responde primero.
        </p>
      </div>

      {gameState.currentQuestion && (
        <div className="mb-6 p-4 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-lg font-bold text-gray-800">
                Pregunta #{gameState.questionNumber}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                {gameState.isQuestionActive ? "En curso…" : "Finalizada"}
              </p>
            </div>
            {gameState.isQuestionActive ? (
              <button
                onClick={endQuestion}
                className="press px-6 py-3 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600"
              >
                Cancelar pregunta
              </button>
            ) : (
              <span className="px-6 py-3 bg-gray-400 text-white rounded-xl font-semibold text-center">
                Cerrada
              </span>
            )}
          </div>
        </div>
      )}

      {gameState.isQuestionActive && (
        <div>
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mb-3">
            <p className="text-sm font-semibold text-gray-700">Cómo sumar</p>
            <ul className="text-sm text-gray-600 mt-1 ml-4 list-disc">
              <li>
                <strong>+2 pts</strong>: respuesta directa, sin opciones
              </li>
              <li>
                <strong>+1 pt</strong>: respuesta con opciones
              </li>
              <li>
                <strong>Incorrecta</strong>: pasa al siguiente en la cola
              </li>
            </ul>
          </div>

          {gameState.responses.length === 0 ? (
            <p className="text-gray-500 text-center py-4">Esperando respuestas…</p>
          ) : (
            <div className="space-y-2">
              {gameState.responses.map((response, index) => {
                const isCurrentTurn =
                  response.status === "waiting" && index === currentTurnIndex;
                const borderClass =
                  response.status === "correct"
                    ? "bg-green-100 border-green-400"
                    : response.status === "incorrect"
                      ? "bg-red-100 border-red-400"
                      : isCurrentTurn
                        ? "bg-yellow-100 border-yellow-400 animate-pulse"
                        : "bg-gray-50 border-gray-300";

                return (
                  <div
                    key={`${response.name}-${index}`}
                    className={`flex flex-col gap-3 p-3 rounded-xl border-2 sm:flex-row sm:items-center ${borderClass}`}
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <span className="text-2xl font-bold">{getMedal(index)}</span>
                      <span className="font-semibold text-gray-800 truncate">
                        {response.name}
                      </span>
                    </div>

                    {response.status === "waiting" ? (
                      isCurrentTurn ? (
                        <div className="flex flex-wrap gap-2">
                          <span className="text-xs bg-yellow-500 text-white px-2 py-1 rounded-full self-center">
                            Es su turno
                          </span>
                          <button
                            onClick={() => markCorrect(response.name, 2)}
                            className="press px-4 py-2 bg-gradient-to-r from-green-600 to-green-500 text-white rounded-xl font-semibold"
                          >
                            +2 pts
                          </button>
                          <button
                            onClick={() => markCorrect(response.name, 1)}
                            className="press px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-500 text-white rounded-xl font-semibold"
                          >
                            +1 pt
                          </button>
                          <button
                            onClick={() => markIncorrect(response.name)}
                            className="press px-4 py-2 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600"
                          >
                            Incorrecta
                          </button>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-600">Esperando turno…</span>
                      )
                    ) : response.status === "correct" ? (
                      <span className="text-green-600 font-bold">Correcto</span>
                    ) : (
                      <span className="text-red-600 font-bold">Incorrecto</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
