'use client';

import { useEffect, useState, useMemo } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCurrentStage } from '@/lib/utils/crop-stages';
import {
  Bell,
  Thermometer,
  Droplets,
  Wind,
  CloudRain,
  Filter,
  RefreshCw,
  Leaf,
  Cloud
} from 'lucide-react';
import Link from 'next/link';

type Crop = {
  id: string;
  crop_type: string;
  sowing_date: string;
  land_size?: number;
  currentStageInfo?: ReturnType<typeof getCurrentStage>;
};

type Advisory = {
  id: string;
  crop_id: string;
  advisory_type: string;
  title: string;
  description: string;
  priority: string;
  created_at: string;
  crops: { id: string; crop_type: string; sowing_date: string; land_size?: number } | null;
};

type Weather = {
  temperature?: number;
  humidity?: number;
  wind_speed?: number;
  rainfall?: number;
  weather_condition?: string;
  date?: string;
};

export default function AdvisoriesPage() {
  const [advisories, setAdvisories] = useState<Advisory[]>([]);
  const [crops, setCrops] = useState<Crop[]>([]);
  const [weather, setWeather] = useState<Weather | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterCropId, setFilterCropId] = useState<string>('all');
  const [filterSource, setFilterSource] = useState<string>('all'); // 'all' | 'stage' | 'weather'
  const [filterPriority, setFilterPriority] = useState<string>('all');

  const supabase = createClient();

  const loadData = async () => {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setLoading(false);
      return;
    }

    const userId = userData.user.id;

    // User profile for district
    const { data: profile } = await supabase
      .from('users')
      .select('district')
      .eq('id', userId)
      .single();

    // Crops with full details for stage computation
    const { data: cropsData } = await supabase
      .from('crops')
      .select('id, crop_type, sowing_date, land_size')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    const cropsWithStage: Crop[] = (cropsData || []).map((c) => ({
      ...c,
      currentStageInfo: getCurrentStage(new Date(c.sowing_date), c.crop_type),
    }));
    setCrops(cropsWithStage);

    // Weather for user's district
    if (profile?.district) {
      try {
        const res = await fetch(`/api/weather?district=${encodeURIComponent(profile.district)}`);
        if (res.ok) {
          const w = await res.json();
          setWeather(w);
        }
      } catch {
        setWeather(null);
      }
    } else {
      setWeather(null);
    }

    if (!cropsData?.length) {
      setAdvisories([]);
      setLoading(false);
      return;
    }

    const cropIds = cropsData.map((c) => c.id);
    const { data: advisoriesData } = await supabase
      .from('advisories')
      .select('*, crops(id, crop_type, sowing_date, land_size)')
      .in('crop_id', cropIds)
      .order('created_at', { ascending: false })
      .limit(100);

    setAdvisories(advisoriesData || []);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  const isWeatherAdvisory = (advisory: Advisory) => advisory.advisory_type === 'weather';

  const filteredAdvisories = useMemo(() => {
    return advisories.filter((a) => {
      if (filterCropId !== 'all' && a.crop_id !== filterCropId) return false;
      if (filterSource === 'stage' && isWeatherAdvisory(a)) return false;
      if (filterSource === 'weather' && !isWeatherAdvisory(a)) return false;
      if (filterPriority !== 'all' && a.priority !== filterPriority) return false;
      return true;
    });
  }, [advisories, filterCropId, filterSource, filterPriority]);

  const advisoriesByCrop = useMemo(() => {
    const map = new Map<string, { crop: Crop; advisories: Advisory[] }>();
    for (const crop of crops) {
      map.set(crop.id, { crop, advisories: [] });
    }
    for (const a of filteredAdvisories) {
      const cropRecord = map.get(a.crop_id);
      if (cropRecord) cropRecord.advisories.push(a);
      else {
        const stageInfo = a.crops
          ? getCurrentStage(new Date(a.crops.sowing_date), a.crops.crop_type)
          : null;
        map.set(a.crop_id, {
          crop: {
            id: a.crop_id,
            crop_type: a.crops?.crop_type || 'Unknown',
            sowing_date: a.crops?.sowing_date || '',
            land_size: a.crops?.land_size,
            currentStageInfo: stageInfo ?? undefined,
          },
          advisories: [a],
        });
      }
    }
    return Array.from(map.values()).filter((g) => g.advisories.length > 0);
  }, [crops, filteredAdvisories]);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'bg-red-500 text-white';
      case 'high':
        return 'bg-orange-500 text-white';
      case 'medium':
        return 'bg-amber-500 text-white';
      default:
        return 'bg-slate-500 text-white';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'irrigation':
        return '💧';
      case 'fertilizer':
        return '🌱';
      case 'pest':
        return '🐛';
      case 'disease':
        return '🦠';
      case 'weather':
        return '🌤️';
      case 'harvest':
        return '✅';
      default:
        return '📋';
    }
  };

  const getTypeLabel = (type: string) =>
    type === 'weather' ? 'Weather-based' : 'Stage-based';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-slate-500">Loading advisories...</p>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl md:text-3xl font-bold text-slate-800">
          Crop Advisories
        </h1>
        <Link href="/dashboard">
          <Button variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </Link>
      </div>

      {/* Weather context */}
      {weather && (
        <Card className="mb-6 border-sky-100 bg-sky-50/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Cloud className="w-5 h-5 text-sky-600" />
              Current weather (used for advisories)
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            {weather.temperature != null && (
              <div className="flex items-center gap-2">
                <Thermometer className="w-4 h-4 text-slate-500" />
                <span className="font-medium">{Math.round(weather.temperature)}°C</span>
              </div>
            )}
            {weather.humidity != null && (
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4 text-slate-500" />
                <span className="font-medium">{weather.humidity}% humidity</span>
              </div>
            )}
            {weather.wind_speed != null && (
              <div className="flex items-center gap-2">
                <Wind className="w-4 h-4 text-slate-500" />
                <span className="font-medium">{weather.wind_speed} m/s wind</span>
              </div>
            )}
            {weather.rainfall != null && weather.rainfall > 0 && (
              <div className="flex items-center gap-2">
                <CloudRain className="w-4 h-4 text-slate-500" />
                <span className="font-medium">{weather.rainfall} mm rain</span>
              </div>
            )}
            {weather.weather_condition && (
              <Badge variant="secondary">{weather.weather_condition}</Badge>
            )}
          </CardContent>
        </Card>
      )}

      {/* Filters */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-wrap items-center gap-3">
            <Filter className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-medium text-slate-600">Filters:</span>
            <select
              className="border border-slate-200 rounded-md px-3 py-1.5 text-sm bg-white"
              value={filterCropId}
              onChange={(e) => setFilterCropId(e.target.value)}
            >
              <option value="all">All crops</option>
              {crops.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.crop_type} {c.currentStageInfo ? `(${c.currentStageInfo.name})` : ''}
                </option>
              ))}
            </select>
            <select
              className="border border-slate-200 rounded-md px-3 py-1.5 text-sm bg-white"
              value={filterSource}
              onChange={(e) => setFilterSource(e.target.value)}
            >
              <option value="all">All sources</option>
              <option value="stage">Stage-based only</option>
              <option value="weather">Weather-based only</option>
            </select>
            <select
              className="border border-slate-200 rounded-md px-3 py-1.5 text-sm bg-white"
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
            >
              <option value="all">All priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {advisories.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Bell className="w-16 h-16 mx-auto mb-4 text-slate-300" />
            <h3 className="text-xl font-semibold mb-2 text-slate-700">
              No advisories yet
            </h3>
            <p className="text-slate-600 mb-4">
              Advisories are generated from your crop stage and current weather.
              Add a crop and use &quot;Generate advisories&quot; on the dashboard.
            </p>
            <Link href="/dashboard">
              <Button>Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      ) : filteredAdvisories.length === 0 ? (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-slate-600">No advisories match the selected filters.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {advisoriesByCrop.map(({ crop, advisories: cropAdvisories }) => (
            <Card key={crop.id}>
              <CardHeader className="pb-2 border-b bg-slate-50/50">
                <div className="flex flex-wrap items-center gap-2">
                  <Leaf className="w-5 h-5 text-green-600" />
                  <CardTitle className="text-lg capitalize">
                    {crop.crop_type}
                  </CardTitle>
                  {crop.currentStageInfo && (
                    <Badge variant="outline" className="font-normal">
                      {crop.currentStageInfo.icon} {crop.currentStageInfo.name}
                    </Badge>
                  )}
                  {crop.sowing_date && (
                    <span className="text-sm text-slate-500">
                      Sown {new Date(crop.sowing_date).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pt-4">
                <ul className="space-y-4">
                  {cropAdvisories.map((advisory) => (
                    <li
                      key={advisory.id}
                      className="flex items-start gap-4 p-4 rounded-lg border border-slate-100 hover:bg-slate-50/50"
                    >
                      <div className="text-2xl shrink-0">
                        {getTypeIcon(advisory.advisory_type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-start justify-between gap-2 mb-1">
                          <h3 className="font-semibold text-slate-800">
                            {advisory.title}
                          </h3>
                          <div className="flex items-center gap-2 shrink-0">
                            <Badge
                              variant="secondary"
                              className="text-xs capitalize"
                            >
                              {getTypeLabel(advisory.advisory_type)}
                            </Badge>
                            <Badge className={getPriorityColor(advisory.priority)}>
                              {advisory.priority}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-slate-600 text-sm mb-2">
                          {advisory.description}
                        </p>
                        <p className="text-xs text-slate-400">
                          {new Date(advisory.created_at).toLocaleString()}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}