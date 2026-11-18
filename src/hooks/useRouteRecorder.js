import { useEffect, useRef } from 'react';
import { useTrackingStore } from '../store/useTrackingStore';
import { haversineDistance } from '../lib/geoUtils';

export function useRouteRecorder() {
  const watchIdRef = useRef(null);

  useEffect(() => {
    const unsub = useTrackingStore.subscribe((state) => {
      if (state.isTracking && !state.isPaused && !watchIdRef.current) {
        watchIdRef.current = navigator.geolocation.watchPosition(
          (pos) => {
            const store = useTrackingStore.getState();
            const newPoint = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              alt: pos.coords.altitude || 0,
              speed: pos.coords.speed || 0,
              accuracy: pos.coords.accuracy || 0,
              ts: pos.timestamp,
            };

            const last = store.points[store.points.length - 1];
            let addedDist = 0;
            
            // নির্ভুলতা ২০ মিটারের নিচে হলেই দূরত্ব হিসাব করবো (GPS Drift কমানোর জন্য)
            if (last && newPoint.accuracy < 30) {
              addedDist = haversineDistance(last.lat, last.lng, newPoint.lat, newPoint.lng) / 1000;
            }

            const distance = store.distance + addedDist;
            const duration = store.startTime ? Math.floor((Date.now() - store.startTime) / 1000) : 0;
            const speed = duration > 0 ? (distance / duration) * 3600 : 0;

            store.addPoint(newPoint);
            store.setStats({
              distance: parseFloat(distance.toFixed(3)),
              duration,
              speed: parseFloat(speed.toFixed(2)),
              accuracy: Math.round(newPoint.accuracy),
              elevation: newPoint.alt,
            });
          },
          (err) => console.error('GPS error:', err),
          { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 }
        );
      }

      if ((!state.isTracking || state.isPaused) && watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    });

    return () => {
      unsub();
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
    };
  }, []);
}