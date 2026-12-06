import { ConnectionStatus } from "./ConnectionStatus";
import { useGame } from "../context/GameContext";

export function ChooseMode() {
  const { setMode, setIsHostAuthenticated } = useGame();

  const handleHostClick = () => {
    setMode("host");
    setIsHostAuthenticated(false);
  };

  const handlePlayerClick = () => {
    setMode("player");
  };

  return (
    <div className="party-bg flex items-center justify-center p-4">
      <div className="party-card p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="party-title text-4xl mb-2">¡Bienvenido a la trivia!</h1>
          <p className="text-gray-600">Elige tu rol para comenzar</p>
        </div>

        <div className="space-y-4">
          <button
            onClick={handleHostClick}
            className="press w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-4 rounded-xl font-semibold text-lg hover:shadow-lg"
          >
            🎤 Soy el Anfitrión
          </button>

          <button
            onClick={handlePlayerClick}
            className="press w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white py-4 rounded-xl font-semibold text-lg hover:shadow-lg"
          >
            🎮 Soy un Jugador
          </button>
        </div>

        <ConnectionStatus className="justify-center mt-6" />
      </div>
    </div>
  );
}
