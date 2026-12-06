import { useState } from "react";
import { useGame } from "../../context/GameContext";

export function PlayersList() {
  const {
    gameState,
    isEditMode,
    setIsEditMode,
    editingPlayer,
    setEditingPlayer,
    updatePlayer,
    removePlayer,
    nameError,
    setNameError,
  } = useGame();

  const [editName, setEditName] = useState("");
  const [editScore, setEditScore] = useState(0);

  const handleStartEdit = (player) => {
    setNameError("");
    setEditingPlayer(player);
    setEditName(player);
    setEditScore(gameState.scores[player] || 0);
  };

  const handleSaveEdit = (oldName) => {
    if (editName.trim()) {
      updatePlayer(oldName, editName.trim(), editScore);
      setEditingPlayer(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingPlayer(null);
  };

  const handleDelete = (name) => {
    if (window.confirm(`¿Eliminar a ${name}?`)) {
      removePlayer(name);
    }
  };

  return (
    <>
      <div className="flex items-center justify-between mb-4 gap-2">
        <h3 className="party-title text-xl">Jugadores</h3>
        <button
          onClick={() => {
            setNameError("");
            setIsEditMode(!isEditMode);
            setEditingPlayer(null);
          }}
          className={`press px-3 py-1 ${
            isEditMode ? "bg-orange-500" : "bg-blue-500"
          } text-white rounded-xl text-sm font-semibold`}
        >
          {isEditMode ? "Bloquear" : "Editar"}
        </button>
      </div>
      {nameError && <p className="text-sm text-red-600 mb-3">{nameError}</p>}
      {gameState.players.length === 0 ? (
        <p className="text-gray-500 text-center py-4 text-sm">Nadie se anotó todavía</p>
      ) : (
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {gameState.players.map((player) => {
            const isEditing = editingPlayer === player;
            const isOnline = Boolean(gameState.online?.[player]);

            if (isEditing) {
              return (
                <div
                  key={player}
                  className="p-3 bg-orange-50 border-2 border-orange-400 rounded-xl"
                >
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      className="w-full px-2 py-1 border-2 border-orange-300 rounded-lg focus:border-orange-500 focus:outline-none text-sm"
                      placeholder="Nombre"
                    />
                    <input
                      type="number"
                      value={editScore}
                      onChange={(event) => setEditScore(parseInt(event.target.value, 10) || 0)}
                      className="w-full px-2 py-1 border-2 border-orange-300 rounded-lg focus:border-orange-500 focus:outline-none text-sm"
                      placeholder="Puntos"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleSaveEdit(player)}
                        className="press flex-1 px-3 py-1 bg-green-500 text-white rounded-lg text-sm font-semibold"
                      >
                        Guardar
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="press flex-1 px-3 py-1 bg-gray-400 text-white rounded-lg text-sm font-semibold"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div key={player} className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isOnline ? "bg-green-500" : "bg-gray-300"
                      }`}
                      title={isOnline ? "Conectado" : "Desconectado"}
                    />
                    <span className="font-semibold text-gray-800 truncate">{player}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-purple-600 font-bold">
                      {gameState.scores[player] || 0} pts
                    </span>
                    {isEditMode && (
                      <>
                        <button
                          onClick={() => handleStartEdit(player)}
                          className="press px-2 py-1 bg-blue-500 text-white rounded-lg text-xs"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(player)}
                          className="press px-2 py-1 bg-red-500 text-white rounded-lg text-xs"
                        >
                          Quitar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
