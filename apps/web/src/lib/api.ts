import type {
  User,
  WatchlistToken,
  DigestContent,
  JupiterToken,
  TrendingData,
  TraderType,
} from '@solbrief/shared';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8787';

async function fetchWithAuth<T>(
  path: string,
  token: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(error.error || `Request failed: ${res.status}`);
  }

  const data = await res.json();
  return data.data;
}

// User API
export async function getUser(token: string): Promise<User> {
  return fetchWithAuth<User>('/api/user', token);
}

export async function createUser(token: string, email: string): Promise<User> {
  return fetchWithAuth<User>('/api/user', token, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function updateUser(
  token: string,
  data: { traderType?: TraderType }
): Promise<User> {
  return fetchWithAuth<User>('/api/user', token, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

// Watchlist API
export async function getWatchlist(token: string): Promise<WatchlistToken[]> {
  return fetchWithAuth<WatchlistToken[]>('/api/watchlist', token);
}

export async function addToWatchlist(
  token: string,
  tokenData: { tokenAddress: string; tokenSymbol: string; tokenName: string }
): Promise<WatchlistToken> {
  return fetchWithAuth<WatchlistToken>('/api/watchlist', token, {
    method: 'POST',
    body: JSON.stringify(tokenData),
  });
}

export async function removeFromWatchlist(
  token: string,
  tokenAddress: string
): Promise<void> {
  await fetchWithAuth<{ success: boolean }>(
    `/api/watchlist/${encodeURIComponent(tokenAddress)}`,
    token,
    { method: 'DELETE' }
  );
}

// Digest API
export async function getDigest(token: string): Promise<DigestContent | null> {
  try {
    return await fetchWithAuth<DigestContent>('/api/digest', token);
  } catch {
    return null;
  }
}

export async function getWatchlistDigest(
  token: string
): Promise<DigestContent | null> {
  try {
    return await fetchWithAuth<DigestContent | null>('/api/digest/watchlist', token);
  } catch {
    return null;
  }
}

export async function generateWatchlistDigest(
  token: string
): Promise<DigestContent> {
  return fetchWithAuth<DigestContent>('/api/digest/watchlist', token, {
    method: 'POST',
  });
}

// Historical Digests API
export async function getDigestHistory(token: string): Promise<string[]> {
  return fetchWithAuth<string[]>('/api/digest/history', token);
}

export async function getDigestByDate(
  token: string,
  date: string
): Promise<DigestContent | null> {
  try {
    return await fetchWithAuth<DigestContent>(`/api/digest/history/${date}`, token);
  } catch {
    return null;
  }
}

// Token Search (no auth required)
export async function searchTokens(query: string): Promise<JupiterToken[]> {
  const res = await fetch(`${API_URL}/api/tokens/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) {
    throw new Error('Token search failed');
  }
  const data = await res.json();
  return data.data;
}

// Trending Tokens (no auth required)
export async function getTrending(): Promise<TrendingData> {
  const res = await fetch(`${API_URL}/api/trending`);
  if (!res.ok) {
    throw new Error('Failed to fetch trending tokens');
  }
  const data = await res.json();
  return data.data;
}
