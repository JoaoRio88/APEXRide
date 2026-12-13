import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { useSession } from '@/api/auth';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { useMyStats } from '@/api/stats';
import { BadgeState, EMPTY_STATS, evaluateBadges, nextBadge, RiderStats } from '@/data/badges';
import { RiderLevel, riderLevel } from '@/services/riderLevel';

export type RiderProgress = {
  stats: RiderStats;
  badges: BadgeState[];
  earned: number;
  next: BadgeState | null;
  level: RiderLevel;
};

/**
 * Selos e nível do motard. Usa my_stats do servidor; se ainda não existir,
 * faz as contas com as voltas da comunidade que são dele.
 */
export function useRiderProgress(): RiderProgress & { mine: ReturnType<typeof useCommunityRoutes>['routes'] } {
  const { session } = useSession();
  const userId = session?.user.id;
  const [refresh, setRefresh] = useState(0);
  useFocusEffect(useCallback(() => setRefresh((n) => n + 1), []));
  const server = useMyStats(userId, refresh);
  const { routes, source } = useCommunityRoutes();
  const mine = useMemo(() => (source === 'supabase' ? routes.filter((r) => r.mine) : []), [routes, source]);

  return useMemo(() => {
    const local: RiderStats = {
      ...EMPTY_STATS,
      rides: mine.length,
      publicRides: mine.filter((r) => r.visibility === 'publica').length,
      km: Math.round(mine.reduce((a, r) => a + r.distanceKm, 0)),
      longestRide: Math.round(mine.reduce((a, r) => Math.max(a, r.distanceKm), 0)),
      countries: new Set(mine.map((r) => r.country)).size,
    };
    const stats = server ?? local;
    const badges = evaluateBadges(stats);
    const earned = badges.filter((b) => b.earned).length;
    return { stats, badges, earned, next: nextBadge(badges), level: riderLevel(stats.km, earned), mine };
  }, [server, mine]);
}
