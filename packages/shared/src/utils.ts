import { THREAD_URL_REGEX } from "./constants";

export function parseThreadUrl(url: string): {
  username: string;
  tweetId: string;
} | null {
  const match = url.match(THREAD_URL_REGEX);
  if (!match) return null;
  return { username: match[1], tweetId: match[2] };
}

export function isValidThreadUrl(url: string): boolean {
  return THREAD_URL_REGEX.test(url);
}

export function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}
