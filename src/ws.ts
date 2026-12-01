import type { Server as HttpServer } from "node:http";
import { Server } from "socket.io";
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  StudyFinishPayload,
} from "./shared/types.ts";

const MAX_TITLE_LENGTH = 80;
const FALLBACK_TITLE = "a deck";

function parseStudyFinishPayload(
  raw: unknown,
): { accuracy: number; collectionTitle: string } | null {
  if (typeof raw !== "object" || raw === null) {
    return null;
  }

  const candidate = raw as Partial<StudyFinishPayload>;
  if (
    typeof candidate.accuracy !== "number" ||
    !Number.isFinite(candidate.accuracy) ||
    typeof candidate.collectionTitle !== "string"
  ) {
    return null;
  }

  const accuracy = Math.round(Math.min(100, Math.max(0, candidate.accuracy)));
  const trimmed = candidate.collectionTitle.trim().slice(0, MAX_TITLE_LENGTH);
  const collectionTitle = trimmed.length > 0 ? trimmed : FALLBACK_TITLE;

  return { accuracy, collectionTitle };
}

export function attachSocketServer(
  httpServer: HttpServer,
): Server<ClientToServerEvents, ServerToClientEvents> {
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer);

  const broadcastPresence = (): void => {
    io.emit("study:presence", { count: io.sockets.sockets.size });
  };

  io.on("connection", (socket) => {
    broadcastPresence();

    socket.on("study:finish", (payload) => {
      const parsed = parseStudyFinishPayload(payload);
      if (!parsed) return;

      socket.broadcast.emit("study:activity", {
        text: `A student finished ${parsed.collectionTitle} (${parsed.accuracy}% accuracy)`,
      });
    });

    socket.on("disconnect", () => {
      broadcastPresence();
    });
  });

  return io;
}
