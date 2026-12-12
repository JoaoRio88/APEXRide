import { useEffect, useState } from 'react';
import { loadRecording, subscribeRecording } from '@/api/recordingRunner';
import type { Recording } from '@/services/recording/recorder';

export function useRecording(): { recording: Recording | null; ready: boolean } {
  const [recording, setRecording] = useState<Recording | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    loadRecording().then((r) => {
      if (alive) {
        setRecording(r);
        setReady(true);
      }
    });
    const off = subscribeRecording(setRecording);
    return () => {
      alive = false;
      off();
    };
  }, []);
  return { recording, ready };
}
