import { useState, useEffect } from 'react';
import { 
  Cloud, Sun, CloudRain, CloudSnow, CloudLightning, Wind, Droplets, 
  Eye, Gauge, Sunrise, Sunset, MapPin, Search, Loader2, RefreshCw,
  AlertTriangle, Thermometer, Umbrella, Shirt, Compass, Navigation
} from 'lucide-react';
import toast from 'react-hot-toast';

// WMO Weather interpretation codes
const WEATHER_CODES = {
  0: { label: 'পরিষ্কার আকাশ', icon: Sun, color: 'text-yellow-500' },
  1: { label: 'প্রায় পরিষ্কার', icon: Sun, color: 'text-yellow-400' },
  2: { label: 'আংশিক মেঘলা', icon: Cloud, color: 'text-gray-400' },
  3: { label: 'মেঘলা', icon: Cloud, color: 'text-gray-500' },
  45: { label: 'কুয়াশা', icon: Cloud, color: 'text-gray-400' },
  48: { label: 'জমাট কুয়াশা', icon: Cloud, color: 'text-gray-400' },
  51: { label: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি', icon: CloudRain, color: 'text-blue-400' },
  53: { label: 'মাঝারি গুঁড়ি গুঁড়ি বৃষ্টি', icon: CloudRain, color: 'text-blue-500' },
  55: { label: 'ঘন গুঁড়ি গুঁড়ি বৃষ্টি', icon: CloudRain, color: 'text-blue-600' },
  61: { label: 'হালকা বৃষ্টি', icon: CloudRain, color: 'text-blue-400' },
  63: { label: 'মাঝারি বৃষ্টি', icon: CloudRain, color: 'text-blue-500' },
  65: { label: 'ভারী বৃষ্টি', icon: CloudRain, color: 'text-blue-700' },
  71: { label: 'হালকা তুষারপাত', icon: CloudSnow, color: 'text-blue-200' },
  73: { label: 'মাঝারি তুষারপাত', icon: CloudSnow, color: 'text-blue-300' },
  75: { label: 'ভারী তুষারপাত', icon: CloudSnow, color: 'text-blue-400' },
  80: { label: 'হালকা বৃষ্টির ঝাপটা', icon: CloudRain, color: 'text-blue-400' },
  81: { label: 'মাঝারি বৃষ্টির ঝাপটা', icon: CloudRain, color: 'text-blue-500' },
  82: { label: 'ভারী বৃষ্টির ঝাপটা', icon: CloudRain, color: 'text-blue-700' },
  95: { label: 'বজ্রঝড়', icon: CloudLightning, color: 'text-purple-600' },
  96: { label: 'বজ্রঝড় ও শিলাবৃষ্টি', icon: CloudLightning, color: 'text-purple-700' },
  99: { label: 'ভারী বজ্রঝড় ও শিলাবৃষ্টি', icon: CloudLightning, color: 'text-purple-800' },
};

const DEFAULT_LOCATIONS = [
  { name: 'ঢাকা', lat: 23.8103, lng: 90.4125 },
  { name: 'চট্টগ্রাম', lat: 22.3569, lng: 91.7832 },
  { name: 'কক্সবাজার', lat: 21.4272, lng: 92.0058 },
  { name: 'সিলেট', lat: 24.8949, lng: 91.8687 },
  { name: 'রাঙ্গামাটি', lat: 22.6533, lng: 92.1735 },
  { name: 'সাজেক', lat: 23.3833, lng: 92.2833 },
];

export default function Weather() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedLocation, setSelectedLocation] = useState(DEFAULT_LOCATIONS[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [currentPos, setCurrentPos] = useState(null);
  const [showSearch, setShowSearch] = useState(false);

  // ✅ GPS লোকেশন
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCurrentPos({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => console.log('GPS not available')
      );
    }
  }, []);

  // ✅ আবহাওয়া লোড
  const fetchWeather = async (lat, lng, name = '') => {
    setLoading(true);
    setError(null);
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,wind_direction_10m,surface_pressure,visibility,uv_index&hourly=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max&timezone=auto&forecast_days=7`;
      
      const res = await fetch(url);
      const data = await res.json();
      
      if (data.error) throw new Error(data.error);
      
      setWeather({ ...data, locationName: name });
    } catch (err) {
      console.error(err);
      setError('আবহাওয়া লোড করতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedLocation) {
      fetchWeather(selectedLocation.lat, selectedLocation.lng, selectedLocation.name);
    }
  }, [selectedLocation]);

  // ✅ লোকেশন সার্চ (Open-Meteo Geocoding API)
  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setSearching(true);
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchQuery)}&count=5&language=bn&format=json`
      );
      const data = await res.json();
      setSearchResults(data.results || []);
      if (!data.results?.length) {
        toast.error('কোনো স্থান পাওয়া যায়নি');
      }
    } catch (err) {
      toast.error('সার্চ করতে সমস্যা হয়েছে');
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (result) => {
    setSelectedLocation({
      name: result.name,
      lat: result.latitude,
      lng: result.longitude,
    });
    setShowSearch(false);
    setSearchResults([]);
    setSearchQuery('');
  };

  const useCurrentLocation = () => {
    if (!currentPos) return toast.error('GPS লোকেশন পাওয়া যায়নি');
    setSelectedLocation({
      name: 'আমার লোকেশন',
      lat: currentPos.lat,
      lng: currentPos.lng,
    });
    setShowSearch(false);
  };

  // ✅ ভ্রমণ পরামর্শ
  const getTravelAdvice = () => {
    if (!weather?.current) return null;
    const temp = weather.current.temperature_2m;
    const code = weather.current.weather_code;
    const wind = weather.current.wind_speed_10m;
    const uv = weather.current.uv_index || 0;
    const precip = weather.current.precipitation || 0;

    const advice = [];
    
    if (precip > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
      advice.push({ icon: Umbrella, text: 'ছাতা বা রেইনকোট সাথে রাখুন', color: 'text-blue-500' });
    }
    if (temp > 32) {
      advice.push({ icon: Thermometer, text: 'গরম বেশি, হালকা পোশাক পরুন ও পানি পান করুন', color: 'text-red-500' });
    } else if (temp < 15) {
      advice.push({ icon: Shirt, text: 'ঠান্ডা, গরম কাপড় পরুন', color: 'text-blue-600' });
    } else {
      advice.push({ icon: Shirt, text: 'আরামদায়ক পোশাক যথেষ্ট', color: 'text-green-500' });
    }
    if (wind > 30) {
      advice.push({ icon: Wind, text: 'বাতাস বেশি, সতর্ক থাকুন', color: 'text-orange-500' });
    }
    if (uv >= 8) {
      advice.push({ icon: Sun, text: 'UV ইনডেক্স বেশি, সানস্ক্রিন ব্যবহার করুন', color: 'text-red-500' });
    }
    if ([95, 96, 99].includes(code)) {
      advice.push({ icon: AlertTriangle, text: 'বজ্রঝড়! বাইরে বেরোনো এড়িয়ে চলুন', color: 'text-red-600' });
    }
    if (advice.length === 0) {
      advice.push({ icon: Compass, text: 'আজ বাইরে বেরোনোর জন্য উপযুক্ত', color: 'text-green-500' });
    }
    return advice;
  };

  const getWeatherInfo = (code) => WEATHER_CODES[code] || WEATHER_CODES[0];
  const WeatherIcon = weather ? getWeatherInfo(weather.current.weather_code).icon : Cloud;
  const weatherInfo = weather ? getWeatherInfo(weather.current.weather_code) : null;
  const travelAdvice = getTravelAdvice();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy flex items-center justify-center pt-20">
        <Loader2 className="animate-spin text-brand-green" size={48} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f7f8f7] dark:bg-brand-navy pb-24 pt-20 font-sans">
      <div className="max-w-4xl mx-auto px-4">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white flex items-center gap-2">
              <Cloud className="text-blue-500" /> আবহাওয়া
            </h1>
            <p className="text-sm text-gray-500 mt-1">ভ্রমণের আগে আবহাওয়া দেখে নিন</p>
          </div>
          
          <div className="flex gap-2">
            <button
              onClick={() => setShowSearch(!showSearch)}
              className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 px-4 py-2.5 rounded-xl text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition flex items-center gap-2"
            >
              <Search size={16} /> স্থান পরিবর্তন
            </button>
            <button
              onClick={() => fetchWeather(selectedLocation.lat, selectedLocation.lng, selectedLocation.name)}
              className="bg-brand-green text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-green-700 transition flex items-center gap-2"
            >
              <RefreshCw size={16} /> রিফ্রেশ
            </button>
          </div>
        </div>

        {/* Search Modal */}
        {showSearch && (
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-lg border border-gray-200 dark:border-gray-800 mb-6">
            <form onSubmit={handleSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="শহর বা স্থানের নাম লিখুন..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm outline-none focus:ring-2 focus:ring-brand-green dark:text-white"
                />
              </div>
              <button type="submit" disabled={searching} className="bg-brand-green text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-green-700 transition disabled:opacity-50">
                {searching ? <Loader2 size={16} className="animate-spin" /> : 'খুঁজুন'}
              </button>
            </form>

            {currentPos && (
              <button
                onClick={useCurrentLocation}
                className="mt-3 w-full flex items-center justify-center gap-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-100 transition"
              >
                <Navigation size={16} /> আমার বর্তমান লোকেশন ব্যবহার করুন
              </button>
            )}

            {searchResults.length > 0 && (
              <div className="mt-3 space-y-2">
                {searchResults.map((result, idx) => (
                  <button
                    key={idx}
                    onClick={() => selectSearchResult(result)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition text-left"
                  >
                    <MapPin size={18} className="text-brand-green" />
                    <div>
                      <p className="font-semibold text-sm text-gray-800 dark:text-white">{result.name}</p>
                      <p className="text-xs text-gray-500">
                        {[result.admin1, result.country].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick Locations */}
        <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide mb-6">
          {DEFAULT_LOCATIONS.map((loc) => (
            <button
              key={loc.name}
              onClick={() => setSelectedLocation(loc)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                selectedLocation.name === loc.name
                  ? 'bg-brand-green text-white shadow-md'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:border-brand-green'
              }`}
            >
              {loc.name}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-2xl p-6 text-center">
            <AlertTriangle size={32} className="text-red-500 mx-auto mb-2" />
            <p className="text-red-600 dark:text-red-400 text-sm">{error}</p>
            <button
              onClick={() => fetchWeather(selectedLocation.lat, selectedLocation.lng, selectedLocation.name)}
              className="mt-3 bg-red-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-red-600 transition"
            >
              আবার চেষ্টা করুন
            </button>
          </div>
        )}

        {weather && !error && (
          <>
            {/* Current Weather Card */}
            <div className="bg-gradient-to-br from-blue-500 to-blue-700 dark:from-blue-800 dark:to-blue-950 rounded-2xl p-6 text-white shadow-lg mb-6 relative overflow-hidden">
              <div className="absolute top-0 right-0 opacity-10">
                <WeatherIcon size={200} />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-4">
                  <MapPin size={18} />
                  <span className="font-semibold">{weather.locationName || selectedLocation.name}</span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-start">
                      <span className="text-7xl font-extrabold">{Math.round(weather.current.temperature_2m)}</span>
                      <span className="text-2xl mt-2">°C</span>
                    </div>
                    <p className="text-lg mt-1 opacity-90">{weatherInfo?.label}</p>
                    <p className="text-sm opacity-75 mt-1">
                      অনুভূত: {Math.round(weather.current.apparent_temperature)}°C
                    </p>
                  </div>
                  <WeatherIcon size={80} className="opacity-80" />
                </div>

                {/* Weather Details Grid */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs opacity-80">
                      <Droplets size={14} /> আর্দ্রতা
                    </div>
                    <p className="text-lg font-bold mt-1">{weather.current.relative_humidity_2m}%</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs opacity-80">
                      <Wind size={14} /> বাতাস
                    </div>
                    <p className="text-lg font-bold mt-1">{weather.current.wind_speed_10m} km/h</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs opacity-80">
                      <Gauge size={14} /> চাপ
                    </div>
                    <p className="text-lg font-bold mt-1">{weather.current.surface_pressure} hPa</p>
                  </div>
                  <div className="bg-white/10 backdrop-blur-sm rounded-xl p-3">
                    <div className="flex items-center gap-2 text-xs opacity-80">
                      <Sun size={14} /> UV
                    </div>
                    <p className="text-lg font-bold mt-1">{weather.current.uv_index || 0}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Travel Advice */}
            {travelAdvice && travelAdvice.length > 0 && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                  <Compass size={20} className="text-brand-green" /> ভ্রমণ পরামর্শ
                </h2>
                <div className="space-y-2">
                  {travelAdvice.map((advice, idx) => (
                    <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl">
                      <advice.icon size={20} className={advice.color} />
                      <span className="text-sm text-gray-700 dark:text-gray-300">{advice.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Hourly Forecast */}
            {weather.hourly && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                  <Thermometer size={20} className="text-brand-green" /> ঘণ্টাভিত্তিক পূর্বাভাস
                </h2>
                <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                  {weather.hourly.time.slice(0, 24).map((time, idx) => {
                    const hour = new Date(time).getHours();
                    const temp = weather.hourly.temperature_2m[idx];
                    const code = weather.hourly.weather_code[idx];
                    const info = getWeatherInfo(code);
                    const Icon = info.icon;
                    const precipProb = weather.hourly.precipitation_probability?.[idx] || 0;
                    
                    return (
                      <div key={idx} className="flex flex-col items-center min-w-[70px] p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                        <span className="text-xs text-gray-500">{hour}:00</span>
                        <Icon size={24} className={`my-2 ${info.color}`} />
                        <span className="text-sm font-bold text-gray-800 dark:text-white">{Math.round(temp)}°</span>
                        {precipProb > 0 && (
                          <span className="text-[10px] text-blue-500 mt-1">💧{precipProb}%</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Daily Forecast */}
            {weather.daily && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
                <h2 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                  <Cloud size={20} className="text-brand-green" /> ৭ দিনের পূর্বাভাস
                </h2>
                <div className="space-y-2">
                  {weather.daily.time.map((date, idx) => {
                    const dayName = new Date(date).toLocaleDateString('bn-BD', { weekday: 'long' });
                    const dateStr = new Date(date).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' });
                    const maxTemp = weather.daily.temperature_2m_max[idx];
                    const minTemp = weather.daily.temperature_2m_min[idx];
                    const code = weather.daily.weather_code[idx];
                    const info = getWeatherInfo(code);
                    const Icon = info.icon;
                    const precipProb = weather.daily.precipitation_probability_max?.[idx] || 0;
                    
                    return (
                      <div key={idx} className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 dark:bg-gray-800">
                        <div className="w-24">
                          <p className="font-semibold text-sm text-gray-800 dark:text-white">{dayName}</p>
                          <p className="text-xs text-gray-500">{dateStr}</p>
                        </div>
                        <Icon size={24} className={info.color} />
                        <div className="flex-1">
                          <p className="text-xs text-gray-500">{info.label}</p>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-bold text-gray-800 dark:text-white">{Math.round(maxTemp)}°</span>
                          <span className="text-gray-400">/</span>
                          <span className="text-gray-500">{Math.round(minTemp)}°</span>
                        </div>
                        {precipProb > 0 && (
                          <span className="text-xs text-blue-500">💧{precipProb}%</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sunrise/Sunset */}
            {weather.daily?.sunrise && (
              <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800 mb-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-900/20 dark:to-yellow-900/20 rounded-xl">
                    <Sunrise size={28} className="text-orange-500" />
                    <div>
                      <p className="text-xs text-gray-500">সূর্যোদয়</p>
                      <p className="text-lg font-bold text-gray-800 dark:text-white">
                        {new Date(weather.daily.sunrise[0]).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 rounded-xl">
                    <Sunset size={28} className="text-purple-500" />
                    <div>
                      <p className="text-xs text-gray-500">সূর্যাস্ত</p>
                      <p className="text-lg font-bold text-gray-800 dark:text-white">
                        {new Date(weather.daily.sunset[0]).toLocaleTimeString('bn-BD', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}