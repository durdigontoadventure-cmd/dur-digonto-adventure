import { useState, useEffect } from 'react';
import TrackingMap from '../components/TrackingMap';
import TrackingControls from '../components/TrackingControls';
import NavigationSearch from '../components/NavigationSearch';
import { useGeoLocation } from '../hooks/useGeoLocation';
import { useRouteRecorder } from '../hooks/useRouteRecorder';
import { useTrackingStore } from '../store/useTrackingStore';
import { 
  AlertTriangle, Navigation, CloudSun, CloudRain, 
  Loader2, RefreshCw, MapPin, Wind, Droplets, LocateFixed
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Tracking() {
  const { position, error, accuracy } = useGeoLocation();
  const { points, isTracking, waypoints } = useTrackingStore();
  useRouteRecorder();

  const [navRoute, setNavRoute] = useState(null);
  const [destination, setDestination] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);

  // ✅ Dynamic Weather
  useEffect(() => {
    if (!position?.lat || !position?.lng) return;

    const fetchWeather = async () => {
      setWeatherLoading(true);
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${position.lat}&longitude=${position.lng}&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`
        );
        if (!res.ok) throw new Error('Weather fetch failed');
        const data = await res.json();
        const code = data.current.weather_code;
        
        let icon = 'sun'; let desc = 'পরিষ্কার';
        if (code >= 1 && code <= 3) { icon = 'cloud'; desc = 'মেঘলা'; }
        else if (code >= 51 && code <= 65) { icon = 'rain'; desc = 'বৃষ্টি'; }
        else if (code >= 95) { icon = 'storm'; desc = 'বজ্রপাত'; }
        
        setWeather({
          temp: Math.round(data.current.temperature_2m),
          wind: Math.round(data.current.wind_speed_10m),
          humidity: data.current.relative_humidity_2m,
          desc, icon
        });
      } catch (err) {
        console.error(err);
      } finally {
        setWeatherLoading(false);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [position?.lat, position?.lng]);

  // ✅ GPS Status
  const getGPSStatus = () => {
    if (error) return { text: 'GPS Error', color: 'text-red-500', bg: 'bg-red-500' };
    if (!position) return { text: 'Searching...', color: 'text-yellow-500', bg: 'bg-yellow-500' };
    if (accuracy > 50) return { text: `Weak (±${Math.round(accuracy)}m)`, color: 'text-orange-500', bg: 'bg-orange-500' };
    return { text: `Active (±${Math.round(accuracy || 0)}m)`, color: 'text-brand-green', bg: 'bg-brand-green' };
  };
  const gpsStatus = getGPSStatus();

  const handleRouteFound = (data) => {
    setNavRoute(data.coords);
    setDestination(data.destination);
    toast.success('রুট পাওয়া গেছে!');
  };

  const clearNavigation = () => {
    setNavRoute(null);
    setDestination(null);
  };

  const getWeatherIcon = () => {
    if (weatherLoading) return <Loader2 size={20} className="animate-spin text-brand-green" />;
    if (!weather) return <CloudSun size={20} className="text-gray-400" />;
    switch (weather.icon) {
      case 'cloud': return <CloudSun size={20} className="text-gray-500" />;
      case 'rain': return <CloudRain size={20} className="text-blue-500" />;
      case 'storm': return <CloudRain size={20} className="text-purple-500" />;
      default: return <CloudSun size={20} className="text-yellow-500" />;
    }
  };

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden bg-brand-cloud">
      
      {/* Map */}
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

      {/* Navigation Search */}
      <NavigationSearch 
        currentPos={position} 
        onRouteFound={handleRouteFound} 
        onClear={clearNavigation} 
      />

      {/* Weather Overlay */}
      {position && (
        <div className="absolute top-20 left-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-2 rounded-xl shadow-md flex items-center gap-2 border dark:border-gray-800">
          {getWeatherIcon()}
          <div>
            {weatherLoading ? (
              <p className="text-xs text-gray-500">লোড হচ্ছে...</p>
            ) : weather ? (
              <>
                <p className="text-xs font-bold text-brand-charcoal dark:text-white">{weather.temp}°C, {weather.desc}</p>
                <p className="text-[10px] text-gray-500 flex items-center gap-2">
                  <span className="flex items-center gap-0.5"><Wind size={10} /> {weather.wind} km/h</span>
                  <span className="flex items-center gap-0.5"><Droplets size={10} /> {weather.humidity}%</span>
                </p>
              </>
            ) : (
              <p className="text-xs text-gray-500">আবহাওয়া পাওয়া যায়নি</p>
            )}
          </div>
        </div>
      )}

      {/* ✅ Error Message with Retry (শুধু আসল এরর হলে দেখাবে) */}
      {error && (
        <div className="absolute top-32 left-4 right-4 z-20 bg-red-100/95 dark:bg-red-900/95 text-red-600 dark:text-red-300 backdrop-blur px-4 py-3 rounded-xl text-sm flex items-start gap-2 shadow-lg border border-red-200 dark:border-red-800">
          <AlertTriangle size={18} className="shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-1 text-xs font-bold flex items-center gap-1 hover:underline"
            >
              <RefreshCw size={12} /> আবার চেষ্টা করুন
            </button>
          </div>
        </div>
      )}

      {/* GPS Status */}
      <div className="absolute top-4 right-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-1.5 rounded-full shadow-md flex items-center gap-2 border dark:border-gray-800">
        {position ? (
          <LocateFixed size={14} className={`${gpsStatus.color} animate-pulse`} />
        ) : (
          <Navigation size={14} className={gpsStatus.color} />
        )}
        <span className={`text-xs font-bold ${gpsStatus.color}`}>{gpsStatus.text}</span>
      </div>

      {/* Navigation Info */}
      {destination && (
        <div className="absolute top-32 right-4 z-10 bg-white/90 dark:bg-gray-900/90 backdrop-blur px-3 py-2 rounded-xl shadow-md border dark:border-gray-800 max-w-xs">
          <p className="text-xs font-bold text-brand-charcoal dark:text-white flex items-center gap-1">
            <MapPin size={12} className="text-brand-green" /> {destination.name || 'গন্তব্য'}
          </p>
          <button onClick={clearNavigation} className="text-[10px] text-red-500 font-bold mt-1 hover:underline">ক্লিয়ার করুন</button>
        </div>
      )}

      {/* Bottom Controls */}
      <div className="absolute bottom-4 left-4 right-4 z-10 md:bottom-8 md:left-auto md:right-8 md:w-96">
        <TrackingControls />
      </div>
    </div>
  );
}