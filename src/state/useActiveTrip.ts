import { useEffect, useState } from 'react';
import { loadTrip, subscribeTrip } from '@/api/tripRunner';
import type { ActiveTrip } from '@/services/trip/tripEngine';

export function useActiveTrip(): { trip: ActiveTrip | null; ready: boolean } {
  const [trip, setTrip] = useState<ActiveTrip | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    loadTrip().then((t) => {
      if (alive) {
        setTrip(t);
        setReady(true);
      }
    });
    const off = subscribeTrip(setTrip);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return { trip, ready };
}
