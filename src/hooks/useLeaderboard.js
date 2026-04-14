import { useState, useEffect, useCallback } from 'react';
import { getLeaderboard, getUserLeaderboardEntry } from '../services/leaderboard';

/**
 * Custom hook for leaderboard data and filtering.
 * @param {string} uid - Current user's Firebase UID.
 * @returns {object} Leaderboard state and controls.
 */
export function useLeaderboard(uid) {
  const [entries, setEntries] = useState([]);
  const [userEntry, setUserEntry] = useState(null);
  const [userRank, setUserRank] = useState(null);
  const [activeDomain, setActiveDomain] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchLeaderboard = useCallback(async (domain) => {
    if (!uid) return;
    setLoading(true);
    setError(null);

    try {
      const [board, myEntry] = await Promise.all([
        getLeaderboard(domain),
        getUserLeaderboardEntry(uid),
      ]);

      setEntries(board);
      setUserEntry(myEntry);

      // Find user's rank
      const idx = board.findIndex((e) => e.uid === uid);
      setUserRank(idx >= 0 ? idx + 1 : null);
    } catch (err) {
      console.error('Leaderboard fetch failed:', err);
      setError('Failed to load leaderboard.');
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    fetchLeaderboard(activeDomain);
  }, [activeDomain, fetchLeaderboard]);

  const changeDomain = useCallback((domain) => {
    setActiveDomain(domain);
  }, []);

  return {
    entries,
    userEntry,
    userRank,
    activeDomain,
    changeDomain,
    loading,
    error,
    refresh: () => fetchLeaderboard(activeDomain),
  };
}
