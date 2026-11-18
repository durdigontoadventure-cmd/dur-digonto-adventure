import { useState, useEffect } from 'react';
import { 
  Cloud, Sun, CloudRain, Wind, Loader2, Search, Navigation, 
  Droplets, Sunrise, Sunset, ThermometerSun, CloudLightning, Snowflake, CloudDrizzle
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function Weather() {
  const [city, setCity] = useState('Dhaka');
  const [searchInput, setSearchInput] = useState('');
  const [weather, setWeather] = useState(null);
  const [dailyForecast, setDailyForecast] = useState([]);
  const [loading, setLoading] = useState(false);

  const popularCities = ['Dhaka', 'Sylhet', 'Chittagong', "Cox's Bazar", 'Rangamati', 'Bandarban'];

  // ওয়েদার কোড থেকে আইকন ও ডেসক্রিপশন
  const getWeatherInfo = (code) => {
    if (code === 0) return { icon: 'sun', desc: 'পরিষ্কার', color: 'from-blue-400 to-yellow-300' };
    if (code >= 1 && code <= 3) return { icon: 'cloud', desc: 'আংশিক মেঘলা', color: 'from-gray-400 to-gray-600' };
    if (code >= 45 && code <= 48) return { icon: 'cloud', desc: 'কুয়াশা', color: 'from-gray-300 to-gray-500' };
    if (code >= 51 && code <= 55) return { icon: 'drizzle', desc: 'হালকা গুঁড়ি গুঁড়ি বৃষ্টি', color: 'from-blue-300 to-gray-500' };
    if (code >= 61 && code <= 65) return { icon: 'rain', desc: 'বৃষ্টি', color: 'from-gray-600 to-blue-800' };
    if (code >= 71 && code <= 77) return { icon: 'snow', desc: 'তুষারপাত', color: 'from-blue-100 to-blue-300 text-gray-800' };
    if (code >= 80 && code <= 82) return { icon: 'rain', desc: 'ভারী বৃষ্টি', color: 'from-blue-800 to-gray-900' };
    if (code >= 95) return { icon: 'storm', desc: 'বজ্রপাত', color: 'from-gray-800 to-purple-900' };
    return { icon: 'sun', desc: 'আবহাওয়া', color: 'from-blue-400 to-green-400' };
  };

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

  const fetchWeather = async (lat, lon, name) => {
    setLoading(true);
    try {
      // ✅ Open-Meteo API তে Current, Hourly এবং Daily ডাটা রিকোয়েস্ট করা হচ্ছে
      const weatherRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max&timezone=auto`
      );
      const data = await weatherRes.json();
      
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
        uv: data.daily.uv_index_max[0],
        sunrise: data.daily.sunrise[0].split('T')[1],
        sunset: data.daily.sunset[0].split('T')[1],
      });

      // ৭ দিনের ফোরকাস্ট প্রসেস করা
      const forecast = data.daily.time.map((time, index) => {
        const dayInfo = getWeatherInfo(data.daily.weather_code[index]);
        return {
          date: new Date(time),
          maxTemp: Math.round(data.daily.temperature_2m_max[index]),
          minTemp: Math.round(data.daily.temperature_2m_min[index]),
          icon: dayInfo.icon,
          desc: dayInfo.desc
        };
      });
      setDailyForecast(forecast);

    } catch (e) {
      console.error(e);
      toast.error('আবহাওয়া ডাটা আনতে সমস্যা হয়েছে');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    
    setLoading(true);
    try {
      // ✅ যেকোনো শহর সার্চ করার জন্য Geocoding API
      const geocodeRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${searchInput}&count=1&language=bn`);
      const geo = await geocodeRes.json();
      
      if (!geo.results?.[0]) {
        toast.error('শহরটি খুঁজে পাওয়া যায়নি');
        setLoading(false);
        return;
      }
      
      const { latitude, longitude, name } = geo.results[0];
      setCity(name);
      fetchWeather(latitude, longitude, name);
      setSearchInput('');
    } catch (error) {
      toast.error('সার্চ করতে সমস্যা হয়েছে');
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
      }
    } catch (error) {
      setLoading(false);
    }
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) return toast.error('লোকেশন সাপোর্ট করে না');
    
    toast.loading('লোকেশন খোঁজা হচ্ছে...', { id: 'loc' });
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        // লোকেশনের নাম বের করা (Reverse Geocoding)
        try {
          const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=&latitude=${latitude}&longitude=${longitude}`);
          // Open-Meteo reverse geocoding নেই, তাই সাধারণ নাম দেওয়া হচ্ছে
          setCity('আমার লোকেশন');
          fetchWeather(latitude, longitude, 'আমার লোকেশন');
          toast.success('লোকেশন পাওয়া গেছে!', { id: 'loc' });
        } catch (e) {
          fetchWeather(latitude, longitude, 'আমার লোকেশন');
          toast.success('লোকেশন পাওয়া গেছে!', { id: 'loc' });
        }
      },
      () => toast.error('লোকেশন পাওয়া যায়নি', { id: 'loc' })
    );
  };

  // প্রাথমিক লোড
  useEffect(() => {
    handleCityClick('Dhaka');
  }, []);

  return (
    <div className="max-w-3xl mx-auto p-4 space-y-6 pb-24 pt-20">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-brand-charcoal dark:text-white">আবহাওয়া</h1>
        <p className="text-sm text-brand-stone">গন্তব্যের আবহাওয়া জানুন</p>
      </div>

      {/* ✅ Search Bar */}
      <form onSubmit={handleSearch} className="flex gap-2 max-w-lg mx-auto">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="শহরের নাম লিখুন..." 
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm outline-none focus:border-brand-green"
          />
        </div>
        <button type="button" onClick={handleCurrentLocation} className="bg-gray-100 dark:bg-gray-800 text-brand-charcoal dark:text-white px-4 rounded-xl hover:bg-gray-200 transition" title="My Location">
          <Navigation size={20} />
        </button>
      </form>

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

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-brand-green" size={40} /></div>
      ) : weather && (
        <div className="space-y-6 animate-in fade-in duration-500">
          
          {/* ✅ Current Weather Card (Dynamic Background) */}
          <div className={`card p-8 text-center text-white bg-gradient-to-br ${weather.color} shadow-lg relative overflow-hidden`}>
            {/* Background Decoration */}
            <div className="absolute top-0 right-0 opacity-10 pointer-events-none">
              <Cloud size={150} />
            </div>
            
            <h2 className="text-2xl font-bold">{weather.name}</h2>
            <p className="text-sm text-white/80">{new Date().toLocaleDateString('bn-BD', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            
            {renderIcon(weather.icon, 80)}
            
            <p className="text-7xl font-extrabold tracking-tighter mt-2">{weather.temp}°C</p>
            <p className="text-lg opacity-90 mt-1 capitalize">{weather.desc}</p>
            <p className="text-sm opacity-80 flex items-center justify-center gap-1 mt-1">
              <ThermometerSun size={14} /> ফিলস লাইক: {weather.feelsLike}°C
            </p>

            {/* ✅ Extra Details Grid */}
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
              <div className="flex flex-col items-center justify-center gap-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="flex items-center gap-0.5"><Sunrise size={12}/> {weather.sunrise}</span>
                  <span className="flex items-center gap-0.5"><Sunset size={12}/> {weather.sunset}</span>
                </div>
                <p className="text-[10px] opacity-80">সূর্যোদয়/সূর্যাস্ত</p>
              </div>
            </div>
          </div>

          {/* ✅ 7-Day Forecast */}
          <div className="bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border border-gray-100 dark:border-gray-800">
            <h3 className="font-bold text-brand-charcoal dark:text-white mb-4">৭ দিনের পূর্বাভাস</h3>
            <div className="flex flex-col gap-2">
              {dailyForecast.map((day, idx) => (
                <div key={idx} className="flex items-center justify-between p-2 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition">
                  <div className="w-24">
                    <p className="text-sm font-semibold text-brand-charcoal dark:text-white">
                      {idx === 0 ? 'আজ' : day.date.toLocaleDateString('bn-BD', { weekday: 'long' })}
                    </p>
                    <p className="text-[10px] text-gray-500">{day.date.toLocaleDateString('bn-BD', { day: 'numeric', month: 'short' })}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 flex-1 px-4">
                    <div className="scale-75 origin-left text-brand-green">
                      {renderIcon(day.icon, 32).props.children || renderIcon(day.icon, 32)}
                    </div>
                    <span className="text-xs text-gray-500 hidden sm:block">{day.desc}</span>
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