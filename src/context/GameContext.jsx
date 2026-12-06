import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const GameContext = createContext();

const STORAGE_NAME = "triviaPlayerName";
const STORAGE_ID = "triviaPlayerId";

function readStorage(key) {
  try {
    return sessionStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

function writeStorage(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch {
    // El navegador puede bloquear sessionStorage.
  }
}

function createPlayerId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

const initialGameState = {
  currentQuestion: "",
  isQuestionActive: false,
  responses: [],
  scores: {},
  questionNumber: 0,
  players: [],
  online: {},
  currentTurnIndex: 0,
};

export function GameProvider({ children }) {
  const [gameState, setGameState] = useState(initialGameState);
  const [mode, setMode] = useState("choose");
  const [playerName, setPlayerNameState] = useState(() => readStorage(STORAGE_NAME));
  const [previousPlayerName, setPreviousPlayerName] = useState("");
  const [pendingBuzz, setPendingBuzz] = useState(false);
  const [isHostAuthenticated, setIsHostAuthenticated] = useState(false);
  const [hostAuthError, setHostAuthError] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [connection, setConnection] = useState("connecting");
  const [nameError, setNameError] = useState("");
  const [playerId] = useState(() => {
    const existing = readStorage(STORAGE_ID);
    if (existing) return existing;
    const id = createPlayerId();
    writeStorage(STORAGE_ID, id);
    return id;
  });

  const socketRef = useRef(null);
  const playerNameRef = useRef(playerName);
  const playerIdRef = useRef(playerId);
  const modeRef = useRef(mode);
  const gameStateRef = useRef(gameState);
  const hostPasswordRef = useRef("");
  const pendingHostPasswordRef = useRef("");
  const pendingBuzzRef = useRef(false);
  const questionNumberRef = useRef(0);

  playerNameRef.current = playerName;
  playerIdRef.current = playerId;
  modeRef.current = mode;
  gameStateRef.current = gameState;

  const setPlayerName = (value) => {
    setPlayerNameState((current) => {
      const next = typeof value === "function" ? value(current) : value;
      if (next) writeStorage(STORAGE_NAME, next);
      return next;
    });
  };

  const forgetPlayerName = () => {
    setPlayerNameState("");
    setPreviousPlayerName("");
    writeStorage(STORAGE_NAME, "");
    socketRef.current?.emit("leavePlayer");
  };

  const beginNameChange = () => {
    setPreviousPlayerName(playerNameRef.current);
    setPlayerNameState("");
    setNameError("");
  };

  useEffect(() => {
    const socketUrl = import.meta.env.PROD ? window.location.origin : undefined;
    const socket = io(socketUrl, { autoConnect: false });
    socketRef.current = socket;

    const registerSavedPlayer = () => {
      const name = playerNameRef.current;
      if (!name) return;
      socket.emit("registerPlayer", {
        name,
        playerId: playerIdRef.current,
      });
    };

    socket.on("connect", () => {
      setConnection("connected");
      registerSavedPlayer();
      if (hostPasswordRef.current) {
        socket.emit("hostAuth", hostPasswordRef.current);
      }
    });

    socket.on("disconnect", () => {
      setConnection("disconnected");
    });

    socket.on("connect_error", () => {
      setConnection("disconnected");
    });

    socket.on("gameState", (state) => {
      setGameState(state);
      const answered = state.responses.some(
        (response) => response.name === playerNameRef.current
      );
      if (state.questionNumber !== questionNumberRef.current || !state.isQuestionActive || answered) {
        questionNumberRef.current = state.questionNumber;
        pendingBuzzRef.current = false;
        setPendingBuzz(false);
      }
    });

    socket.on("playerNameChanged", ({ playerId: changedId, newName }) => {
      if (changedId === playerIdRef.current) {
        setPlayerName(newName);
        setNameError("");
      }
    });

    socket.on("registerOk", ({ name }) => {
      setPlayerName(name);
      setNameError("");
    });

    socket.on("registerError", ({ reason }) => {
      if (playerNameRef.current && reason === "nameTaken") {
        setPlayerNameState("");
        writeStorage(STORAGE_NAME, "");
      }
      setNameError(
        reason === "nameTaken"
          ? "Ese nombre ya está en la partida"
          : "No se pudo entrar a la partida"
      );
    });

    socket.on("updatePlayerResult", ({ ok, reason, name }) => {
      if (!ok) {
        setNameError(
          reason === "nameTaken"
            ? "Ese nombre ya está en la partida"
            : "No se pudo cambiar el nombre"
        );
        return;
      }
      if (modeRef.current === "player" && name && playerNameRef.current !== name) {
        setPlayerName(name);
        setNameError("");
      }
    });

    socket.on("hostAuthResult", ({ ok }) => {
      if (ok) {
        hostPasswordRef.current = pendingHostPasswordRef.current;
        setIsHostAuthenticated(true);
        setHostAuthError(false);
      } else {
        pendingHostPasswordRef.current = "";
        hostPasswordRef.current = "";
        setIsHostAuthenticated(false);
        setHostAuthError(true);
      }
    });

    socket.connect();

    return () => {
      socket.removeAllListeners();
      socket.close();
      socketRef.current = null;
    };
  }, []);

  const hasResponded =
    pendingBuzz ||
    (gameState.isQuestionActive &&
      gameState.responses.some((response) => response.name === playerName));

  const authenticateHost = (password) => {
    setHostAuthError(false);
    pendingHostPasswordRef.current = password;
    socketRef.current?.emit("hostAuth", password);
  };

  const registerPlayer = (name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setNameError("");
    socketRef.current?.emit("registerPlayer", {
      name: trimmed,
      playerId: playerIdRef.current,
    });
  };

  const playerResponse = (name) => {
    const state = gameStateRef.current;
    if (!state.isQuestionActive || !name) return;
    if (
      state.responses.some((response) => response.name === name) ||
      pendingBuzzRef.current
    ) {
      return;
    }
    pendingBuzzRef.current = true;
    setPendingBuzz(true);
    try {
      navigator.vibrate?.(40);
    } catch {
      // Algunos navegadores no permiten vibrar.
    }
    socketRef.current?.emit("playerResponse");
  };

  const value = {
    gameState,
    mode,
    setMode,
    playerName,
    setPlayerName,
    previousPlayerName,
    setPreviousPlayerName,
    forgetPlayerName,
    beginNameChange,
    hasResponded,
    isHostAuthenticated,
    setIsHostAuthenticated,
    hostAuthError,
    setHostAuthError,
    authenticateHost,
    isEditMode,
    setIsEditMode,
    editingPlayer,
    setEditingPlayer,
    connection,
    nameError,
    setNameError,
    startQuestion: (text) => socketRef.current?.emit("startQuestion", text),
    endQuestion: () => socketRef.current?.emit("endQuestion"),
    playerResponse,
    markCorrect: (name, points) =>
      socketRef.current?.emit("markCorrect", { name, points }),
    markIncorrect: (name) => socketRef.current?.emit("markIncorrect", name),
    resetGame: () => socketRef.current?.emit("resetGame"),
    removeAllPlayers: () => socketRef.current?.emit("removeAllPlayers"),
    removePlayer: (name) => socketRef.current?.emit("removePlayer", name),
    updatePlayer: (oldName, newName, newScore) =>
      socketRef.current?.emit("updatePlayer", { oldName, newName, newScore }),
    registerPlayer,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within GameProvider");
  }
  return context;
}
