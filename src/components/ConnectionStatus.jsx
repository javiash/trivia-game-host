import { useGame } from "../context/GameContext";

export function ConnectionStatus({ className = "" }) {
  const { connection } = useGame();
  const online = connection === "connected";
  const label = online
    ? "Conectado"
    : connection === "connecting"
      ? "Conectando…"
      : "Sin conexión. Reintentando…";
  const dot = online
    ? "bg-green-500"
    : connection === "connecting"
      ? "bg-amber-400"
      : "bg-red-500";

  return (
    <p className={`flex items-center gap-2 text-sm text-gray-600 ${className}`}>
      <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
      {label}
    </p>
  );
}
