import { describe, expect, it } from "vitest";

import { keepRetryingPolicy } from "./gameHub";

describe("keepRetryingPolicy", () => {
  it("backs off to 30 seconds and never gives up", () => {
    const delays = [0, 1, 2, 3, 4, 500].map((previousRetryCount) =>
      keepRetryingPolicy.nextRetryDelayInMilliseconds({
        previousRetryCount,
        elapsedMilliseconds: 0,
        retryReason: new Error("offline"),
      })
    );

    expect(delays).toEqual([0, 2_000, 10_000, 30_000, 30_000, 30_000]);
  });
});
