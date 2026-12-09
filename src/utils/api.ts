/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { decryptKey } from "./crypto";

export const isValidBackendUrl = (url: string | null | undefined): boolean => {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return !parsed.username && !parsed.password && (parsed.protocol === "https:" || parsed.origin === window.location.origin);
  } catch { return false; }
};

export const safeStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("Storage access denied for key:", key, e);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      console.warn("Storage write denied for key:", key, e);
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage removal denied for key:", key, e);
    }
  }
};

export const getApiUrl = (endpoint: string): string => {
  return endpoint;
};

export async function safeFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(input instanceof Request ? input.url : String(input), window.location.href);
  const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
  if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
    for (const [item, header] of [["mai_custom_gemini_key","X-Gemini-Key"]]) {
      const value = safeStorage.getItem(item)?.trim();
      if (value && !value.startsWith("{")) headers.set(header, value);
    }
  }
  return window.fetch(input, {...init, headers, redirect: "error"});
}

export const getGridColsClass = (count: number): string => {
  if (count === 1) return "grid-cols-1 max-w-2xl mx-auto";
  if (count === 2) return "grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto";
  return "grid-cols-1 md:grid-cols-3 gap-6";
};
