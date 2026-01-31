'use client';

import { useEffect, useState } from 'react';
import { Cloud, Droplets, Wind, Thermometer } from 'lucide-react';

interface WeatherData {
  location: string;
  temperature: number;
  humidity: number;
  rainfall: number;
  wind_speed: number;
  weather_condition: string;
  weather_description: string;
}

interface WeatherCardProps {
  district: string;
  state?: string;
}

export function WeatherCard({ district, state = 'India' }: WeatherCardProps) {
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWeather();
    // Refresh weather every 30 minutes
    const interval = setInterval(fetchWeather, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [district, state]);

  const fetchWeather = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = new URLSearchParams({
        district,
        ...(state && { state })
      });
      
      const response = await fetch(`/api/weather?${params}`);
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch weather');
      }
      
      const data = await response.json();
      setWeather(data);
    } catch (err) {
      console.error('Weather fetch error:', err);
      setError(err instanceof Error ? err.message : 'Failed to load weather');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Cloud className="w-5 h-5 text-blue-600" />
          <h2 className="text-lg font-semibold text-gray-800">
            Today&apos;s Weather
          </h2>
        </div>
        <div className="animate-pulse space-y-4">
          <div className="h-20 bg-blue-200 rounded"></div>
          <div className="h-20 bg-blue-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-2">
          <Cloud className="w-5 h-5 text-red-600" />
          <h2 className="text-lg font-semibold text-gray-800">
            Today&apos;s Weather
          </h2>
        </div>
        <p className="text-red-600 text-sm">{error}</p>
        <button 
          onClick={fetchWeather}
          className="mt-3 text-sm text-blue-600 hover:text-blue-700 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!weather) return null;

  return (
    <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        <Cloud className="w-5 h-5 text-blue-600" />
        <h2 className="text-lg font-semibold text-gray-800">
          Today&apos;s Weather - {weather.location}
        </h2>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Temperature */}
        <div className="bg-white rounded-lg p-4 text-center shadow-sm">
          <div className="flex justify-center mb-2">
            <Thermometer className="w-8 h-8 text-orange-500" />
          </div>
          <div className="text-3xl font-bold text-gray-800">
            {weather.temperature}°C
          </div>
          <div className="text-sm text-gray-600 mt-1">Temperature</div>
        </div>

        {/* Humidity */}
        <div className="bg-white rounded-lg p-4 text-center shadow-sm">
          <div className="flex justify-center mb-2">
            <Droplets className="w-8 h-8 text-blue-500" />
          </div>
          <div className="text-3xl font-bold text-gray-800">
            {weather.humidity}%
          </div>
          <div className="text-sm text-gray-600 mt-1">Humidity</div>
        </div>

        {/* Rainfall */}
        <div className="bg-white rounded-lg p-4 text-center shadow-sm">
          <div className="flex justify-center mb-2">
            <Cloud className="w-8 h-8 text-blue-600" />
          </div>
          <div className="text-3xl font-bold text-gray-800">
            {weather.rainfall}mm
          </div>
          <div className="text-sm text-gray-600 mt-1">Rainfall Today</div>
        </div>

        {/* Wind Speed */}
        <div className="bg-white rounded-lg p-4 text-center shadow-sm">
          <div className="flex justify-center mb-2">
            <Wind className="w-8 h-8 text-gray-600" />
          </div>
          <div className="text-3xl font-bold text-gray-800">
            {weather.wind_speed}km/h
          </div>
          <div className="text-sm text-gray-600 mt-1">Wind Speed</div>
        </div>
      </div>

      <div className="mt-4 text-center">
        <p className="text-sm text-gray-600 capitalize">
          {weather.weather_description}
        </p>
      </div>
    </div>
  );
}