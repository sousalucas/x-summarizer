import type { RawThreadData } from "./x-api.service";

export const THREAD_FETCHER = Symbol("THREAD_FETCHER");

export interface ThreadFetcher {
  fetchThread(url: string): Promise<RawThreadData>;
}
