// One way to download, for every source. Error messages never include the address: it may hold a key.
const userAgent = "AirAware (https://github.com/Zay2K43/AirAware)";

export function createDownload(fetcher: typeof fetch = fetch, pauseMs = 2_000) {
  async function once(url: string): Promise<string> {
    let body: string;
    try {
      const response = await fetcher(url, { headers: { "User-Agent": userAgent }, signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw new Failure(`HTTP ${response.status}`);
      body = await response.text();
    } catch (error) {
      if (error instanceof Failure) throw error;
      throw new Failure((error as Error).name === "TimeoutError" ? "timed out after 20 seconds" : "could not connect");
    }
    if (!body.trim()) throw new Failure("empty response");
    if (body.trimStart().startsWith("<")) throw new Failure("got a web page instead of data");
    return body;
  }

  return async function download(url: string): Promise<string> {
    for (let attempt = 1; ; attempt++) {
      try {
        return await once(url);
      } catch (error) {
        if (attempt === 3) throw new Error(`${(error as Error).message} (${new URL(url).host})`);
        await new Promise((resolve) => setTimeout(resolve, pauseMs));
      }
    }
  };
}

class Failure extends Error {}
