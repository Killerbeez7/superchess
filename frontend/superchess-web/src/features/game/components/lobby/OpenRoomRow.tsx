import { Button } from "@/components/ui/Button";
import type { GameResponse } from "@/types/game";

type OpenRoomRowProps = {
  game: GameResponse;
  isJoining: boolean;
  onJoin: (gameId: string) => void;
  onOpen: (gameId: string) => void;
};

function timeControl(game: GameResponse) {
  const minutes = Math.round(game.initialClockMs / 60000);
  const increment = Math.round(game.incrementMs / 1000);
  return increment ? `${minutes}+${increment}` : `${minutes} min`;
}

export function OpenRoomRow({ game, isJoining, onJoin, onOpen }: OpenRoomRowProps) {
  return (
    <li className="rise flex items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{game.whitePlayer.displayName}</p>
        <p className="text-small text-ink-muted">
          {timeControl(game)}, {game.timeControlType}, {game.isRated ? "rated" : "casual"}
        </p>
      </div>
      <Button variant="quiet" onClick={() => onOpen(game.id)} aria-label={`View ${game.whitePlayer.displayName}'s room`}>
        View
      </Button>
      <Button variant="primary" onClick={() => onJoin(game.id)} disabled={isJoining}>
        Join
      </Button>
    </li>
  );
}
