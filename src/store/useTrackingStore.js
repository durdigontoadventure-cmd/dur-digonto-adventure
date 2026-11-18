import { create } from 'zustand';

export const useTrackingStore = create((set, get) => ({
  isTracking: false,
  isPaused: false,
  points: [],
  waypoints: [],
  startTime: null,
  duration: 0,
  distance: 0,
  speed: 0,
  maxSpeed: 0,
  accuracy: 0,
  altitude: 0, // ✅ নতুন
  battery: 100, // ✅ নতুন
  routeName: '',
  routeDescription: '',

  start: () => set({ isTracking: true, isPaused: false, points: [], startTime: Date.now(), duration: 0, distance: 0, maxSpeed: 0 }),
  pause: () => set({ isPaused: true }),
  resume: () => set({ isPaused: false }),
  stop: () => set({ isTracking: false }),
  reset: () => set({ isTracking: false, isPaused: false, points: [], waypoints: [], startTime: null, duration: 0, distance: 0, speed: 0, maxSpeed: 0, routeName: '', routeDescription: '' }),
  
  // ✅ নতুন অ্যাকশন
  setAltitude: (alt) => set({ altitude: alt }),
  setBattery: (bat) => set({ battery: bat }),
  
  setRouteName: (name) => set({ routeName: name }),
  setRouteDescription: (desc) => set({ routeDescription: desc }),
  
  addPoint: (point) => {
    const { points, distance, maxSpeed, speed } = get();
    let newDistance = distance;
    if (points.length > 0) {
      const last = points[points.length - 1];
      const R = 6371; // km
      const dLat = (point.lat - last.lat) * Math.PI / 180;
      const dLon = (point.lng - last.lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(last.lat * Math.PI/180) * Math.cos(point.lat * Math.PI/180) * Math.sin(dLon/2) * Math.sin(dLon/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      newDistance += R * c;
    }
    set({ 
      points: [...points, point], 
      distance: newDistance,
      maxSpeed: Math.max(maxSpeed, speed) 
    });
  },

  addWaypoint: (wp) => set((state) => ({ waypoints: [...state.waypoints, wp] })),
  setSpeed: (speed) => set({ speed }),
  setAccuracy: (acc) => set({ accuracy: acc }),
  setDuration: (dur) => set({ duration: dur }),
}));