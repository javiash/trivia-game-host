import { useEffect, useState } from "react";
import { ConnectionStatus } from "../ConnectionStatus";
import { useGame } from "../../context/GameContext";

export function HostLogin() {
  const {
    authenticateHost,
    hostAuthError,
    setHostAuthError,
    setMode,
    setIsHostAuthenticated,
    connection,
  } = useGame();
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!hostAuthError) return undefined;
    const timeout = setTimeout(() => setHostAuthError(false), 3000);
    return () => clearTimeout(timeout);
  }, [hostAuthError, setHostAuthError]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (connection !== "connected") return;
    authenticateHost(password);
    setPassword("");
  };

  return (
    <div className="party-bg flex items-center justify-center p-4">
      <div className="party-card p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <div className="text-6xl mb-4">🔐</div>
          <h2 className="party-title text-3xl mb-2">Acceso de Anfitrión</h2>
          <p className="text-gray-600">Ingresa la contraseña para continuar</p>
        </div>

        {hostAuthError && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded-xl text-sm text-center">
            Contraseña incorrecta
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="Contraseña"
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-xl mb-4 focus:border-purple-500 focus:outline-none text-lg"
            autoFocus
          />

          <button
            type="submit"
            disabled={connection !== "connected"}
            className="press w-full bg-gradient-to-r from-purple-600 to-pink-600 text-white py-3 rounded-xl font-semibold text-lg hover:shadow-lg disabled:opacity-50"
          >
            Entrar
          </button>
        </form>

        <button
          onClick={() => {
            setMode("choose");
            setIsHostAuthenticated(false);
            setHostAuthError(false);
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
