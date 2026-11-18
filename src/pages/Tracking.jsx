import { useState } from 'react';
import TrackingMap from '../components/TrackingMap';
import TrackingControls from '../components/TrackingControls';
import NavigationSearch from '../components/NavigationSearch';
import { useGeoLocation } from '../hooks/useGeoLocation';
import { useRouteRecorder } from '../hooks/useRouteRecorder';
import { useTrackingStore } from '../store/useTrackingStore';
import { AlertTriangle, Navigation, CloudSun } from 'lucide-react';

export default function Tracking() {
  const { position, error } = useGeoLocation();
  const { points, isTracking, waypoints } = useTrackingStore();
  useRouteRecorder();

  const [navRoute, setNavRoute] = useState(null);
  const [destination, setDestination] = useState(null);

  const handleRouteFound = (data) => {
    setNavRoute(data.coords);
    setDestination(data.destination);
  };

  const clearNavigation = () => {
    setNavRoute(null);
    setDestination(null);
  };

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden bg-brand-cloud">
      
      {/* Full Screen Map */}
      <div className="absolute inset-0 z-0">
        <TrackingMap 
          points={points} 
          current={position} 
          follow={isTracking} 
          navRoute={navRoute} 
          destination={destination} 
          waypoints={waypoints} 
        />
      </div>

      {/* Navigation Search Bar */}
      <NavigationSearch 
        currentPos={position} 
        onRouteFound={handleRouteFound} 
        onClear={clearNavigation} 
      />

      {/* ✅ Weather Overlay */}
      <div className="absolute top-20 left-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-2 rounded-xl shadow-md flex items-center gap-2 border dark:border-gray-800">
        <CloudSun size={20} className="text-yellow-500" />
        <div>
          <p className="text-xs font-bold text-brand-charcoal dark:text-white">30°C, Sunny</p>
          <p className="text-[10px] text-gray-500">Wind: 12 km/h</p>
        </div>
      </div>

      {/* Floating Warning */}
      {error && (
        <div className="absolute top-36 left-4 right-4 z-10 bg-red-100/90 text-red-600 backdrop-blur px-4 py-2 rounded-xl text-sm flex items-center gap-2 shadow-lg border border-red-200">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Floating GPS Status */}
      <div className="absolute top-4 right-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-1.5 rounded-full shadow-md flex items-center gap-2 border dark:border-gray-800">
        <Navigation size={14} className={position ? "text-brand-green animate-pulse" : "text-red-500"} />
        <span className="text-xs font-bold text-brand-charcoal dark:text-white">
          {position ? 'GPS Active' : 'Searching...'}
        </span>
      </div>

      {/* Bottom Controls Panel */}
      <div className="absolute bottom-4 left-4 right-4 z-10 md:bottom-8 md:left-auto md:right-8 md:w-96">
        <TrackingControls />
      </div>
    </div>
  );
}