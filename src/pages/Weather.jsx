import { useState, useEffect, useRef } from 'react';
import { 
  Cloud, Sun, CloudRain, Wind, Loader2, Search, Navigation, 
  Droplets, Sunrise, Sunset, ThermometerSun, CloudLightning, 
  Snowflake, CloudDrizzle, AlertCircle, RefreshCw, MapPin, 
  Umbrella, Compass, Eye
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Weather() {
  const [city, setCity] = useState('Dhaka');
  const [searchInput, setSearchInput] = useState('');
  const [weather, setWeather] = useState(null);
  const [dailyForecast, setDailyForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  // ✅ Search Suggestions State
  const [searchResults, setSearchResults] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  
  // ✅ Race Condition Fix
  const abortControllerRef = useRef(null);

  const popularCities = ['Dhaka', 'Sylhet', 'Chittagong', "Cox's Bazar", 'Rangamati', 'Bandarban'];

  // ✅ সম্পূর্ণ Weather Code Mapping
  const getWeatherInfo = (code) => {
    const map = {
      0: { icon: 'sun', desc: 'পরিষ্কার আকাশ', color: 'from-blue-400 to-yellow-300' },
      1: { icon: 'cloud', desc: 'আংশিক মেঘলা', color: 'from-blue-300 to-gray-400' },
      2: { icon: 'cloud', desc: 'মেঘলা', color: 'from-gray-400 to-gray-600' },
      3: { icon: 'cloud', desc: 'ঘন মেঘ', color: 'from-gray-500 to-gray-700' },
      45: { icon: 'cloud', desc: 'কুয়াশা', color: 'from-gray-300 to-gray-500' },
      48: { icon: 'cloud', desc: 'ঘন কুয়াশা', color: 'from-gray-400 to-gray-600' },
      51: { icon: 'drizzle', desc: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি', color: 'from-blue-300 to-gray-500' },
      53: { icon: 'drizzle', desc: 'মাঝারি গুঁড়ি গুঁড়ি বৃষ্টি', color: 'from-blue-400 to-gray-600' },
      55: { icon: 'drizzle', desc: 'ঘন গুঁড়ি গুঁড়ি বৃষ্টি', color: 'from-blue-500 to-gray-700' },
      56: { icon: 'drizzle', desc: 'হিমশীতল গুঁড়ি গুঁড়ি বৃষ্টি', color: 'from-blue-200 to-gray-400' },
      57: { icon: 'drizzle', desc: 'ঘন হিমশীতল বৃষ্টি', color: 'from-blue-300 to-gray-500' },
      61: { icon: 'rain', desc: 'হালকা বৃষ্টি', color: 'from-gray-600 to-blue-800' },
      63: { icon: 'rain', desc: 'মাঝারি বৃষ্টি', color: 'from-gray-700 to-blue-900' },
      65: { icon: 'rain', desc: 'ভারী বৃষ্টি', color: 'from-gray-800 to-blue-950' },
      66: { icon: 'rain', desc: 'হিমশীতল বৃষ্টি', color: 'from-blue-300 to-gray-600' },
      67: { icon: 'rain', desc: 'ভারী হিমশীতল বৃষ্টি', color: 'from-blue-400 to-gray-700' },
      71: { icon: 'snow', desc: 'হালকা তুষারপাত', color: 'from-blue-100 to-blue-300 text-gray-800' },
      73: { icon: 'snow', desc: 'মাঝারি তুষারপাত', color: 'from-blue-200 to-blue-400 text-gray-800' },
      75: { icon: 'snow', desc: 'ভারী তুষারপাত', color: 'from-blue-300 to-blue-500 text-gray-800' },
      77: { icon: 'snow', desc: 'Snow Grains', color: 'from-blue-100 to-blue-300 text-gray-800' },
      80: { icon: 'rain', desc: 'হালকা বৃষ্টির ঝাপটা', color: 'from-blue-500 to-gray-700' },
      81: { icon: 'rain', desc: 'মাঝারি বৃষ্টির ঝাপটা', color: 'from-blue-600 to-gray-800' },
      82: { icon: 'rain', desc: 'প্রবল বৃষ্টির ঝাপটা', color: 'from-blue-800 to-gray-900' },
      85: { icon: 'snow', desc: 'হালকা তুষার ঝাপটা', color: 'from-blue-200 to-blue-400 text-gray-800' },
      86: { icon: 'snow', desc: 'প্রবল তুষার ঝাপটা', color: 'from-blue-300 to-blue-500 text-gray-800' },
      95: { icon: 'storm', desc: 'বজ্রঝড়', color: 'from-gray-800 to-purple-900' },
      96: { icon: 'storm', desc: 'শিলাসহ বজ্রঝড়', color: 'from-gray-900 to-purple-950' },
      99: { icon: 'storm', desc: 'প্রবল শিলাসহ বজ্রঝড়', color: 'from-black to-purple-950' },
    };
    return map[code] || { icon: 'sun', desc: 'আবহাওয়া', color: 'from-blue-400 to-green-400' };
  };

  // ✅ Icon Render Function
  const renderIcon = (iconName, size = 64) => {
    switch (iconName) {
      case 'sun': return <Sun size={size} className="mx-auto my-4 text-yellow-300 drop-shadow-md" />;
      case 'cloud': return <Cloud size={size} className="mx-auto my-4 text-gray-200 drop-shadow-md" />;
      case 'rain': return <CloudRain size={size} className="mx-auto my-4 text-blue-200 drop-shadow-md" />;
      case 'drizzle': return <CloudDrizzle size={size} className="mx-auto my-4 text-blue-200 drop-shadow-md" />;
      case 'snow': return <Snowflake size={size} className="mx-auto my-4 text-white drop-shadow-md" />;
      case 'storm': return <CloudLightning size={size} className="mx-auto my-4 text-yellow-400 drop-shadow-md" />;
      default: return <Sun size={size} className="mx-auto my-4 text-yellow-300 drop-shadow-md" />;
    }
  };

  // ✅ Travel Advisory Generator
  const getTravelAdvisory = (code, temp, uv, wind) => {
    if (code >= 95) return { icon: '⛈️', text: 'বজ্রঝড়! বাইরে না যাওয়াই ভালো।', color: 'text-red-600 bg-red-50 dark:bg-red-900/20' };
    if (code >= 80 && code <= 82) return { icon: '🌧️', text: 'ভারী বৃষ্টি! ছাতা বা রেইনকোট সঙ্গে রাখুন।', color: 'text-blue-600 bg-blue-50 dark:bg-blue-900/20' };
    if (code >= 61 && code <= 65) return { icon: '🌧️', text: 'বৃষ্টির সম্ভাবনা। ভ্রমণে সতর্ক থাকুন।', color: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20' };
    if (code >= 45 && code <= 48) return { icon: '🌫️', text: 'কুয়াশা! যাতায়াতে সতর্ক থাকুন।', color: 'text-gray-600 bg-gray-50 dark:bg-gray-800' };
    if (uv >= 8) return { icon: '☀️', text: 'উচ্চ UV! সানস্ক্রিন ব্যবহার করুন।', color: 'text-orange-600 bg-orange-50 dark:bg-orange-900/20' };
    if (wind >= 30) return { icon: '💨', text: 'প্রবল বাতাস! সতর্ক থাকুন।', color: 'text-teal-600 bg-teal-50 dark:bg-teal-900/20' };
    if (temp >= 35) return { icon: '🥵', text: 'অতিরিক্ত গরম! পানি পান করুন।', color: 'text-red-500 bg-red-50 dark:bg-red-900/20' };
    if (temp <= 10) return { icon: '🥶', text: 'অতিরিক্ত ঠান্ডা! গরম কাপড় পরুন।', color: 'text-blue-700 bg-blue-50 dark:bg-blue-900/20' };
    return { icon: '✅', text: 'ভ্রমণের জন্য অনুকূল আবহাওয়া।', color: 'text-green-600 bg-green-50 dark:bg-green-900/20' };
  };

  const fetchWeather = async (lat, lon, name) => {
    // ✅ Race Condition Fix
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoading(true);
    setError(null);
    
    try {
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_probability_max&timezone=auto`,
        { signal: abortControllerRef.current.signal }
      );

      // ✅ API Response Validation
      if (!weatherRes.ok) throw new Error('Weather API request failed');
      
      const data = await weatherRes.json();
      if (!data.current || !data.daily) throw new Error('Invalid weather data');
      
      const currentCode = data.current.weather_code;
      const info = getWeatherInfo(currentCode);
      
      setWeather({
        name,
        temp: Math.round(data.current.temperature_2m),
        feelsLike: Math.round(data.current.apparent_temperature),
        wind: Math.round(data.current.wind_speed_10m),
        humidity: data.current.relative_humidity_2m,
        icon: info.icon,
        desc: info.desc,
        color: info.color,
        uv: Math.round(data.daily.uv_index_max[0] || 0),
        rainChance: data.daily.precipitation_probability_max[0] || 0,
        sunrise: data.daily.sunrise[0].split('T')[1],
        sunset: data.daily.sunset[0].split('T')[1],
      });

      // ✅ Date Parsing Fix
      const parseWeatherDate = (dateString) => {
        const [year, month, day] = dateString.split('-').map(Number);
        return new Date(year, month - 1, day);
      };

      const forecast = data.daily.time.map((time, index) => {
        const dayInfo = getWeatherInfo(data.daily.weather_code[index]);
        return {
          dateStr: time,
          date: parseWeatherDate(time),
          maxTemp: Math.round(data.daily.temperature_2m_max[index]),
          minTemp: Math.round(data.daily.temperature_2m_min[index]),
          icon: dayInfo.icon,
          desc: dayInfo.desc,
          rainChance: data.daily.precipitation_probability_max[index] || 0
        };
      });
      setDailyForecast(forecast);

    } catch (e) {
      if (e.name === 'AbortError') return; // Ignore aborted requests
      console.error(e);
      setError('আবহাওয়া ডাটা আনতে সমস্যা হয়েছে। ইন্টারনেট চেক করুন।');
    } finally {
      setLoading(false);
    }
  };

  // ✅ Search Suggestions ফেচ করা
  const handleSearchInputChange = async (e) => {
    const value = e.target.value;
    setSearchInput(value);

    if (value.trim().length < 2) {
      setSearchResults([]);
      setShowSuggestions(false);
      return;
    }

    try {
      const encodedName = encodeURIComponent(value.trim());
      const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodedName}&count=5&language=bn`);
      const geo = await res.json();
      
      if (geo.results && geo.results.length > 0) {
        setSearchResults(geo.results);
        setShowSuggestions(true);
      } else {
        setSearchResults([]);
        setShowSuggestions(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSuggestionClick = (result) => {
    const { latitude, longitude, name, country } = result;
    setCity(`${name}, ${country || ''}`);
    setShowSuggestions(false);
    setSearchInput('');
    fetchWeather(latitude, longitude, name);
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    
    setLoading(true);
    try {
      const encodedName = encodeURIComponent(searchInput.trim());
      const geocodeRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodedName}&count=1&language=bn`);
      
      if (!geocodeRes.ok) throw new Error('Geocoding failed');
      
      const geo = await geocodeRes.json();
      
      if (!geo.results?.[0]) {
        toast.error('শহরটি খুঁজে পাওয়া যায়নি');
        setLoading(false);
        return;
      }
      
      const { latitude, longitude, name } = geo.results[0];
      setCity(name);
      fetchWeather(latitude, longitude, name);
      setSearchInput('');
    } catch (error) {
      toast.error('সার্চ করতে সমস্যা হয়েছে');
      setLoading(false);
    }
  };

  const handleCityClick = async (c) => {
    setCity(c);
    setLoading(true);
    try {
      const geocodeRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${c}&count=1&language=bn`);
      const geo = await geocodeRes.json();
      if (geo.results?.[0]) {
        const { latitude, longitude, name } = geo.results[0];
        fetchWeather(latitude, longitude, name);
      } else {
        setLoading(false);
      }
    } catch (error) {
      setLoading(false);
    }
  };

  // ✅ Current Location (Error Handling Fix)
  const handleCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error('আপনার ব্রাউজার লোকেশন সাপোর্ট করে না');
    
    toast.loading('লোকেশন খোঁজা হচ্ছে...', { id: 'loc' });
    
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setCity('আমার লোকেশন');
        fetchWeather(latitude, longitude, 'আমার লোকেশন');
        toast.success('লোকেশন পাওয়া গেছে!', { id: 'loc' });
      },
      (error) => {
        switch(error.code) {
          case error.PERMISSION_DENIED:
            toast.error('লোকেশন ব্যবহারের অনুমতি দেওয়া হয়নি', { id: 'loc' });
            break;
          case error.POSITION_UNAVAILABLE:
            toast.error('লোকেশন পাওয়া যাচ্ছে না', { id: 'loc' });
            break;
          case error.TIMEOUT:
            toast.error('লোকেশন খুঁজতে সময় বেশি লাগছে', { id: 'loc' });
            break;
          default:
            toast.error('লোকেশন পাওয়া যায়নি', { id: 'loc' });
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  // প্রাথমিক লোড
  useEffect(() => {
    handleCityClick('Dhaka');
    return () => {
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6 pb-24 pt-20 min-h-screen">
      
      <div className="text-center">
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">আবহাওয়া</h1>
        <p className="text-sm text-brand-stone">গন্তব্যের আবহাওয়া জানুন</p>
      </div>

      {/* Search Bar with Suggestions */}
      <div className="relative max-w-lg mx-auto">
        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="শহরের নাম লিখুন..." 
              value={searchInput}
              onChange={handleSearchInputChange}
              onFocus={() => setShowSuggestions(true)}
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm outline-none focus:ring-2 focus:ring-brand-green/40"
            />
          </div>
          <button type="submit" className="bg-brand-green text-white px-4 rounded-xl hover:bg-green-700 transition" title="Search">
            <Search size={20} />
          </button>
          <button type="button" onClick={handleCurrentLocation} className="bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white px-4 rounded-xl hover:bg-gray-200 transition" title="My Location">
            <Navigation size={20} />
          </button>
        </form>

        {/* Search Suggestions Dropdown */}
        {showSuggestions && searchResults.length > 0 && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl shadow-lg z-50 overflow-hidden">
            {searchResults.map((result, i) => (
              <button
                key={i}
                onClick={() => handleSuggestionClick(result)}
                className="w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800 flex items-center gap-2 border-b border-gray-100 dark:border-gray-800 last:border-0"
              >
                <MapPin size={14} className="text-brand-green" />
                <div>
                  <p className="text-sm font-semibold text-brand-charcoal dark:text-white">{result.name}</p>
                  <p className="text-xs text-gray-500">{result.country} {result.admin1 ? `• ${result.admin1}` : ''}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* City Chips */}
      <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar justify-center">
        {popularCities.map(c => (
          <button 
            key={c} 
            onClick={() => handleCityClick(c)} 
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition ${city === c ? 'bg-brand-green text-white shadow-md' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200'}`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Error State */}
      {error && (
        <div className="card p-6 text-center bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30 rounded-2xl">
          <AlertCircle size={32} className="text-red-500 mx-auto mb-2" />
          <p className="text-red-600 dark:text-red-400 text-sm mb-4">{error}</p>
          <button onClick={() => handleCityClick(city)} className="btn-primary flex items-center gap-2 mx-auto px-4 py-2 text-sm">
            <RefreshCw size={16} /> আবার চেষ্টা করুন
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
      ) : weather && !error && (
        <div className="space-y-6 animate-in fade-in duration-500">
          
          {/* Current Weather Card */}
          <div className={`card p-8 text-center text-white bg-gradient-to-br ${weather.color} shadow-lg relative overflow-hidden`}>
            <div className="absolute top-0 right-0 opacity-10 pointer-events-none">
              <Cloud size={150} />
            </div>
            
            <h2 className="text-2xl font-bold flex items-center justify-center gap-2">
              <MapPin size={20} /> {weather.name}
            </h2>
            <p className="text-sm text-white/80">{new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            
            {renderIcon(weather.icon, 80)}
            
            <p className="text-7xl font-extrabold tracking-tighter mt-2">{weather.temp}°C</p>
            <p className="text-lg opacity-90 mt-1 capitalize">{weather.desc}</p>
            <p className="text-sm opacity-80 flex items-center justify-center gap-1 mt-1">
              <ThermometerSun size={14} /> ফিলস লাইক: {weather.feelsLike}°C
            </p>

            {/* Extra Details Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8 pt-6 border-t border-white/20">
              <div className="flex flex-col items-center">
                <Wind size={20} className="opacity-80 mb-1" />
                <p className="text-[10px] opacity-80">বাতাস</p>
                <p className="font-bold text-sm">{weather.wind} km/h</p>
              </div>
              <div className="flex flex-col items-center">
                <Droplets size={20} className="opacity-80 mb-1" />
                <p className="text-[10px] opacity-80">আর্দ্রতা</p>
                <p className="font-bold text-sm">{weather.humidity}%</p>
              </div>
              <div className="flex flex-col items-center">
                <Sun size={20} className="opacity-80 mb-1" />
                <p className="text-[10px] opacity-80">UV ইনডেক্স</p>
                <p className="font-bold text-sm">{weather.uv}</p>
              </div>
              <div className="flex flex-col items-center">
                <Umbrella size={20} className="opacity-80 mb-1" />
                <p className="text-[10px] opacity-80">বৃষ্টির সম্ভাবনা</p>
                <p className="font-bold text-sm">{weather.rainChance}%</p>
              </div>
            </div>
            
            <div className="flex items-center justify-center gap-4 mt-4 text-xs">
              <span className="flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full"><Sunrise size={12}/> {weather.sunrise}</span>
              <span className="flex items-center gap-1 bg-white/20 px-3 py-1 rounded-full"><Sunset size={12}/> {weather.sunset}</span>
            </div>
          </div>

          {/* ✅ Travel Advisory */}
          {(() => {
            const advisory = getTravelAdvisory(
              parseInt(weather.icon === 'storm' ? 95 : weather.icon === 'rain' ? 65 : 0), 
              weather.temp, 
              weather.uv, 
              weather.wind
            );
            return (
              <div className={`p-4 rounded-2xl flex items-center gap-3 border ${advisory.color}`}>
                <span className="text-2xl">{advisory.icon}</span>
                <div>
                  <p className="font-bold text-sm">ট্রাভেল অ্যাডভাইজরি</p>
                  <p className="text-xs font-medium">{advisory.text}</p>
                </div>
              </div>
            );
          })()}

          {/* 7-Day Forecast */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="font-bold text-brand-charcoal dark:text-white mb-4 flex items-center gap-2">
              <Compass size={18} className="text-brand-green" /> ৭ দিনের পূর্বাভাস
            </h3>
            <div className="flex flex-col gap-2">
              {dailyForecast.map((day) => (
                <div key={day.dateStr} className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition">
                  <div className="w-24">
                    <p className="text-sm font-semibold text-brand-charcoal dark:text-white">
                      {day.date.toLocaleDateString('bn-BD', { weekday: 'long' })}
                    </p>
                    <p className="text-[10px] text-gray-500">{day.date.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' })}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-1 px-4">
                    <div className="scale-75 origin-left">
                      {renderIcon(day.icon, 32)}
                    </div>
                    <span className="text-xs text-gray-500 hidden sm:block">{day.desc}</span>
                    {day.rainChance > 30 && (
                      <span className="text-[10px] text-blue-500 flex items-center gap-0.5"><Umbrella size={10}/> {day.rainChance}%</span>
                    )}
                  </div>
                  
                  <div className="flex items-center gap-3 font-semibold text-sm">
                    <span className="text-brand-charcoal dark:text-white">{day.maxTemp}°</span>
                    <span className="text-gray-400">{day.minTemp}°</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      )}
    </div>
  );
}