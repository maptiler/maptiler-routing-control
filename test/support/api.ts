import { config, type RoutingResponse } from "@maptiler/sdk";
import type { Route } from "../../src/directions/types";

type FetchFunction = NonNullable<typeof config.fetch>;

/**
 * Answers routing requests without a network, through the fetch the SDK is told to use. `config.fetch` reads
 * back as `null` when it has never been set, which the client takes to mean the global one - so that is what
 * restoring puts back.
 */
function replaceFetch(fetch: FetchFunction): () => void {
  const original = config.fetch;
  const originalKey = config.apiKey;

  config.fetch = fetch;
  // The client refuses to ask for anything without a key, before any fetch of ours would be reached.
  config.apiKey = "test-key";

  return () => {
    config.fetch = original ?? (globalThis.fetch.bind(globalThis) as FetchFunction);
    config.apiKey = originalKey;
  };
}

function respond(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

/**
 * The API finding the routes given. With `defer`, it waits to be released, so that what the element does while
 * it is still asking can be looked at.
 */
export function stubRouting(routes: Route[], { defer = false } = {}) {
  const requests: Array<RequestInit | undefined> = [];
  const urls: URL[] = [];
  let release: () => void = () => {
    // replaced below, once the promise hands over the way to settle it
  };
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });

  const restore = replaceFetch((async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(init);
    urls.push(new URL(input instanceof Request ? input.url : input));

    if (defer) await released;

    return respond({ route: routes[0], alternates: routes.slice(1) } satisfies Partial<RoutingResponse>);
  }) as FetchFunction);

  return {
    requests,
    urls,
    release: () => {
      release();
    },
    restore,
  };
}

/** The API refusing, in the shape a refusal reaches the element in: a failing response carrying a code. */
export function stubRoutingError(code: string, status = 400) {
  return { restore: replaceFetch((() => Promise.resolve(respond({ code, message: code }, status))) as FetchFunction) };
}

/** Nothing answering at all, which is what being offline looks like from here. */
export function stubRoutingNetworkError() {
  return {
    restore: replaceFetch((() => Promise.reject(new TypeError("Failed to fetch"))) as FetchFunction),
  };
}
