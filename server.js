import express from "express";
import http from "node:http";
import { Server as socketIo } from "socket.io";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const HOST_PASSWORD = process.env.HOST_PASSWORD || "Marco";
const MAX_NAME_LENGTH = 40;
const isProduction = process.env.NODE_ENV === "production";

const app = express();
const server = http.createServer(app);
const io = new socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

app.use(cors());
app.use(express.json());

if (isProduction) {
  app.use(express.static(join(__dirname, "dist")));
  app.get("*", (req, res) => {
    res.sendFile(join(__dirname, "dist", "index.html"));
  });
} else {
  app.get("/", (_req, res) => {
    res.type("html").send(`<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Trivia de Cumpleaños</title>
  </head>
  <body style="font-family: sans-serif; max-width: 36rem; margin: 3rem auto; padding: 0 1rem;">
    <h1>Servidor de la trivia</h1>
    <p>Este puerto solo lleva el tiempo real. La interfaz está en Vite.</p>
    <p>Abrí <a href="http://localhost:5173">http://localhost:5173</a> en esta computadora, o <strong>http://TU_IP:5173</strong> desde el celular (misma WiFi).</p>
  </body>
</html>`);
  });
}

const question = {
  currentQuestion: "",
  isQuestionActive: false,
  responses: [],
  scores: {},
  questionNumber: 0,
  currentTurnIndex: 0,
};

const roster = new Map();
const hostSockets = new Set();

function namesMatch(a, b) {
  return a.localeCompare(b, "es", { sensitivity: "accent" }) === 0;
}

function findByName(name) {
  for (const [id, player] of roster) {
    if (namesMatch(player.name, name)) return [id, player];
  }
  return null;
}

function snapshot() {
  const players = [];
  const online = {};
  for (const player of roster.values()) {
    players.push(player.name);
    online[player.name] = Boolean(player.socketId);
  }
  return {
    currentQuestion: question.currentQuestion,
    isQuestionActive: question.isQuestionActive,
    responses: question.responses,
    scores: question.scores,
    questionNumber: question.questionNumber,
    players,
    online,
    currentTurnIndex: question.currentTurnIndex,
  };
}

function broadcast() {
  io.emit("gameState", snapshot());
}

function isHost(socket) {
  return hostSockets.has(socket.id);
}

function toScore(value, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.round(number);
}

function detachSocket(socketId, exceptPlayerId) {
  for (const [id, player] of roster) {
    if (player.socketId === socketId && id !== exceptPlayerId) {
      player.socketId = null;
    }
  }
}

io.on("connection", (socket) => {
  socket.emit("gameState", snapshot());

  socket.on("hostAuth", (password) => {
    if (password === HOST_PASSWORD) {
      hostSockets.add(socket.id);
      socket.emit("hostAuthResult", { ok: true });
    } else {
      hostSockets.delete(socket.id);
      socket.emit("hostAuthResult", { ok: false });
    }
  });

  socket.on("registerPlayer", (data) => {
    const name = String(data?.name || "").trim();
    const playerId = String(data?.playerId || "").trim();
    if (!name || !playerId || name.length > MAX_NAME_LENGTH) {
      socket.emit("registerError", { reason: "invalid" });
      return;
    }

    const sameName = findByName(name);
    if (sameName && sameName[0] !== playerId) {
      socket.emit("registerError", { reason: "nameTaken" });
      return;
    }

    detachSocket(socket.id, playerId);

    const current = roster.get(playerId);
    if (current && !namesMatch(current.name, name)) {
      const oldName = current.name;
      current.name = name;
      current.socketId = socket.id;
      const score = question.scores[oldName] || 0;
      delete question.scores[oldName];
      question.scores[name] = score;
      question.responses.forEach((response) => {
        if (response.name === oldName) response.name = name;
      });
      broadcast();
      io.emit("playerNameChanged", { oldName, newName: name, playerId });
      socket.emit("registerOk", { name, playerId });
      return;
    }

    roster.set(playerId, { name: current?.name || name, socketId: socket.id });
    if (question.scores[name] == null) question.scores[name] = 0;
    broadcast();
    socket.emit("registerOk", { name: current?.name || name, playerId });
  });

  socket.on("playerResponse", () => {
    if (!question.isQuestionActive) return;
    let playerName = null;
    for (const player of roster.values()) {
      if (player.socketId === socket.id) {
        playerName = player.name;
        break;
      }
    }
    if (!playerName) return;
    if (question.responses.some((response) => response.name === playerName)) return;

    question.responses.push({
      name: playerName,
      timestamp: Date.now(),
      status: "waiting",
    });
    question.responses.sort((a, b) => a.timestamp - b.timestamp);
    broadcast();
  });

  socket.on("startQuestion", (text) => {
    if (!isHost(socket)) return;
    const questionText = String(text || "").trim();
    if (!questionText) return;
    question.questionNumber += 1;
    question.currentQuestion = questionText;
    question.isQuestionActive = true;
    question.responses = [];
    question.currentTurnIndex = 0;
    broadcast();
  });

  socket.on("markCorrect", (data) => {
    if (!isHost(socket)) return;
    const response = question.responses.find((item) => item.name === data?.name);
    if (!response || response.status !== "waiting") return;
    response.status = "correct";
    const points = data?.points === 2 ? 2 : 1;
    question.scores[data.name] = (question.scores[data.name] || 0) + points;
    question.isQuestionActive = false;
    question.currentTurnIndex = 0;
    broadcast();
  });

  socket.on("markIncorrect", (name) => {
    if (!isHost(socket)) return;
    const response = question.responses.find((item) => item.name === name);
    if (!response || response.status !== "waiting") return;
    response.status = "incorrect";
    question.currentTurnIndex += 1;
    broadcast();
  });

  socket.on("endQuestion", () => {
    if (!isHost(socket)) return;
    question.isQuestionActive = false;
    question.currentTurnIndex = 0;
    broadcast();
  });

  socket.on("resetGame", () => {
    if (!isHost(socket)) return;
    question.currentQuestion = "";
    question.isQuestionActive = false;
    question.responses = [];
    question.scores = {};
    question.questionNumber = 0;
    question.currentTurnIndex = 0;
    for (const player of roster.values()) {
      question.scores[player.name] = 0;
    }
    broadcast();
  });

  socket.on("removeAllPlayers", () => {
    if (!isHost(socket)) return;
    roster.clear();
    question.scores = {};
    question.responses = [];
    question.isQuestionActive = false;
    question.currentQuestion = "";
    question.questionNumber = 0;
    question.currentTurnIndex = 0;
    broadcast();
  });

  socket.on("removePlayer", (name) => {
    if (!isHost(socket)) return;
    const found = findByName(String(name || ""));
    if (!found) return;
    roster.delete(found[0]);
    delete question.scores[found[1].name];
    question.responses = question.responses.filter(
      (response) => response.name !== found[1].name
    );
    broadcast();
  });

  socket.on("updatePlayer", (data) => {
    const oldName = String(data?.oldName || "").trim();
    const newName = String(data?.newName || "").trim();
    const found = findByName(oldName);
    if (!found || !newName || newName.length > MAX_NAME_LENGTH) {
      socket.emit("updatePlayerResult", { ok: false, reason: "invalid" });
      return;
    }

    const [playerId, player] = found;
    const host = isHost(socket);
    const self = player.socketId === socket.id;
    if (!host && !self) {
      socket.emit("updatePlayerResult", { ok: false, reason: "forbidden" });
      return;
    }

    if (!namesMatch(oldName, newName)) {
      const taken = findByName(newName);
      if (taken && taken[0] !== playerId) {
        socket.emit("updatePlayerResult", { ok: false, reason: "nameTaken" });
        return;
      }
      const currentScore = question.scores[player.name] || 0;
      delete question.scores[player.name];
      question.scores[newName] = host
        ? toScore(data?.newScore, currentScore)
        : currentScore;
      question.responses.forEach((response) => {
        if (response.name === player.name) response.name = newName;
      });
      const previousName = player.name;
      player.name = newName;
      broadcast();
      io.emit("playerNameChanged", { oldName: previousName, newName, playerId });
      socket.emit("updatePlayerResult", { ok: true, name: newName });
      return;
    }

    if (host && data?.newScore !== undefined) {
      question.scores[player.name] = toScore(data.newScore, question.scores[player.name] || 0);
    }
    broadcast();
    socket.emit("updatePlayerResult", { ok: true, name: player.name });
  });

  socket.on("leavePlayer", () => {
    for (const player of roster.values()) {
      if (player.socketId === socket.id) player.socketId = null;
    }
    broadcast();
  });

  socket.on("disconnect", () => {
    hostSockets.delete(socket.id);
    for (const player of roster.values()) {
      if (player.socketId === socket.id) player.socketId = null;
    }
    broadcast();
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  if (isProduction) {
    console.log(`
Trivia lista en el puerto ${PORT}

Desde otros dispositivos, en la misma WiFi:
1. Windows: ipconfig (IPv4). Mac/Linux: ipconfig o ip addr
2. Abrí http://TU_IP:${PORT}
`);
    return;
  }

  console.log(`
Servidor de tiempo real en el puerto ${PORT}
La interfaz de React está en http://TU_IP:5173 (npm run dev).
Este puerto no sirve la app.
`);
});
