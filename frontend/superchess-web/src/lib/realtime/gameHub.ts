import {
  HubConnection,
  HubConnectionBuilder,
  LogLevel,
  type IRetryPolicy,
} from "@microsoft/signalr";

const HUB_URL = process.env.NEXT_PUBLIC_GAME_HUB_URL ?? "http://localhost:5199/gamehub";

const RETRY_DELAYS_MS = [0, 2_000, 10_000];
const MAX_RETRY_DELAY_MS = 30_000;

// SignalR's default policy gives up after four attempts (about 42 seconds), which
// would strand an open game after a longer outage such as a sleeping laptop.
export const keepRetryingPolicy: IRetryPolicy = {
  nextRetryDelayInMilliseconds: ({ previousRetryCount }) =>
    RETRY_DELAYS_MS[previousRetryCount] ?? MAX_RETRY_DELAY_MS,
};

export function createGameHubConnection(): HubConnection {
  return new HubConnectionBuilder()
    .withUrl(HUB_URL)
    .withAutomaticReconnect(keepRetryingPolicy)
    .configureLogging(LogLevel.Information)
    .build();
}
