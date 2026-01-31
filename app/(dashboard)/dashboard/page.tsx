'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getCurrentStage, getStageProgress } from '@/lib/utils/crop-stages';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { 
  Droplets, 
  Wind, 
  Thermometer, 
  CloudRain, 
  AlertTriangle,
  TrendingUp,
  Calendar,
  MapPin,
  Plus,
  Sparkles,
  RefreshCw
} from 'lucide-react';

const LocationMap = dynamic(() => import('@/components/LocationMap'), { ssr: false });

export default function DashboardPage() {
  const [crops, setCrops] = useState<any[]>([]);
  const [weather, setWeather] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [risks, setRisks] = useState<any[]>([]);
  const [recentAdvisories, setRecentAdvisories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [generatingAdvisories, setGeneratingAdvisories] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('users')
        .select('*')
        .eq('id', userData.user.id)
        .single();

      setUserProfile(profile);

      const { data: cropData } = await supabase
        .from('crops')
        .select('*')
        .eq('user_id', userData.user.id)
        .order('created_at', { ascending: false });

      if (cropData && cropData.length > 0) {
        const updatedCrops = cropData.map(crop => {
          const stage = getCurrentStage(new Date(crop.sowing_date), crop.crop_type);
          return { ...crop, currentStageInfo: stage };
        });
        setCrops(updatedCrops);

        if (profile?.district) {
          try {
            const weatherResponse = await fetch(`/api/weather?district=${profile.district}`);
            const weatherData = await weatherResponse.json();
            setWeather(weatherData);
          } catch (error) {
            console.error('Weather fetch error:', error);
          }
        }

        calculateRisks(updatedCrops, weather);
        loadRecentAdvisories(cropData);
      }

      setLoading(false);
    } catch (error) {
      console.error('Dashboard load error:', error);
      setLoading(false);
    }
  };

  const loadRecentAdvisories = async (crops: any[]) => {
    if (!crops || crops.length === 0) return;

    const cropIds = crops.map(c => c.id);
    
    const { data: advisories } = await supabase
      .from('advisories')
      .select('*, crops(crop_type)')
      .in('crop_id', cropIds)
      .order('created_at', { ascending: false })
      .limit(5);

    setRecentAdvisories(advisories || []);
  };

  const handleGenerateAdvisories = async () => {
    setGeneratingAdvisories(true);
    
    try {
      const response = await fetch('/api/advisories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        throw new Error(`HTTP error! status: ${response.status}, message: ${errorData.error}, details: ${errorData.details}`);
      }

      const data = await response.json();

      if (data.success) {
        const count = data.advisories?.length ?? 0;
        if (count > 0) {
          alert(`✅ Generated ${count} new advisories!`);
          loadDashboardData(); // Reload to show new advisories
        } else {
          alert(data.message || 'No new advisories (you may already have recent ones from the last 7 days).');
        }
      } else {
        alert('No new advisories generated. You may already have recent recommendations.');
      }
    } catch (error) {
      console.error('Advisory generation error:', error);
      alert(`Failed to generate advisories: ${error instanceof Error ? error.message : String(error)}`);
    } finally {
      setGeneratingAdvisories(false);
    }
  };

  const calculateRisks = (crops: any[], weatherData: any) => {
    const detectedRisks: any[] = [];

    crops.forEach(crop => {
      if (weatherData?.rainfall > 50 && crop.currentStageInfo?.name === 'Flowering') {
        detectedRisks.push({
          type: 'weather',
          severity: 'high',
          title: `Heavy Rainfall Risk - ${crop.crop_type}`,
          description: 'Excessive rainfall during flowering can damage flowers and reduce yield',
          cropId: crop.id
        });
      }

      if (weatherData?.temperature > 35 && crop.currentStageInfo?.name === 'Maturity') {
        detectedRisks.push({
          type: 'weather',
          severity: 'medium',
          title: `Heat Stress - ${crop.crop_type}`,
          description: 'High temperatures can affect grain filling and quality',
          cropId: crop.id
        });
      }

      if (weatherData?.humidity < 40 && crop.currentStageInfo?.name === 'Vegetative') {
        detectedRisks.push({
          type: 'irrigation',
          severity: 'medium',
          title: `Low Humidity - ${crop.crop_type}`,
          description: 'Increase irrigation frequency to compensate for low humidity',
          cropId: crop.id
        });
      }
    });

    setRisks(detectedRisks);
  };

  const getExpectedYield = (crop: any) => {
    const yieldPerAcre: any = {
      rice: { min: 20, max: 30, unit: 'quintals' },
      wheat: { min: 15, max: 25, unit: 'quintals' },
      cotton: { min: 8, max: 12, unit: 'quintals' },
      sugarcane: { min: 300, max: 450, unit: 'quintals' },
      maize: { min: 18, max: 28, unit: 'quintals' }
    };

    const cropYield = yieldPerAcre[crop.crop_type] || { min: 10, max: 20, unit: 'quintals' };
    const minYield = (cropYield.min * crop.land_size).toFixed(1);
    const maxYield = (cropYield.max * crop.land_size).toFixed(1);

    return { min: minYield, max: maxYield, unit: cropYield.unit };
  };

  const getRiskColor = (severity: string) => {
    switch(severity) {
      case 'high': return 'bg-red-500';
      case 'medium': return 'bg-orange-500';
      default: return 'bg-yellow-500';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      case 'medium': return 'bg-yellow-500';
      default: return 'bg-blue-500';
    }
  };

  const getAdvisoryIcon = (type: string) => {
    switch(type) {
      case 'irrigation': return '💧';
      case 'fertilizer': return '🌱';
      case 'pest': return '🐛';
      case 'disease': return '🦠';
      case 'weather': return '🌤️';
      case 'harvest': return '🌾';
      default: return '📋';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="text-4xl mb-4 animate-bounce">🌾</div>
          <p className="text-lg text-gray-600">Loading your farm data...</p>
        </div>
      </div>
    );
  }

  if (crops.length === 0) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          {userProfile && (
            <Card className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">
                      Welcome, {userProfile.full_name}! 🌾
                    </h2>
                    <div className="flex items-center gap-2 mt-2 text-gray-600">
                      <MapPin className="w-4 h-4" />
                      <span>{userProfile.district}{userProfile.village ? `, ${userProfile.village}` : ''}</span>
                    </div>
                  </div>
                  <Link href="/crops/new">
                    <Button size="lg" className="bg-green-600 hover:bg-green-700">
                      <Plus className="w-5 h-5 mr-2" />
                      Add Your First Crop
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}

          {weather && !weather.error && (
            <Card className="mb-6">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  🌤️ Today's Weather - {userProfile?.district}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  <div className="text-center">
                    <Thermometer className="w-8 h-8 mx-auto mb-2 text-orange-500" />
                    <p className="text-3xl font-bold text-gray-800">{Math.round(weather.temperature)}°C</p>
                    <p className="text-sm text-gray-500">Temperature</p>
                  </div>
                  <div className="text-center">
                    <Droplets className="w-8 h-8 mx-auto mb-2 text-blue-500" />
                    <p className="text-3xl font-bold text-gray-800">{weather.humidity}%</p>
                    <p className="text-sm text-gray-500">Humidity</p>
                  </div>
                  <div className="text-center">
                    <CloudRain className="w-8 h-8 mx-auto mb-2 text-blue-600" />
                    <p className="text-3xl font-bold text-gray-800">{weather.rainfall || 0}mm</p>
                    <p className="text-sm text-gray-500">Rainfall</p>
                  </div>
                  <div className="text-center">
                    <Wind className="w-8 h-8 mx-auto mb-2 text-gray-600" />
                    <p className="text-3xl font-bold text-gray-800">{weather.wind_speed}m/s</p>
                    <p className="text-sm text-gray-500">Wind Speed</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">
            Welcome back, {userProfile?.full_name}! 👋
          </h1>
          <div className="flex items-center gap-2 mt-1 text-gray-600">
            <MapPin className="w-4 h-4" />
            <span>{userProfile?.district}{userProfile?.village ? `, ${userProfile?.village}` : ''}</span>
          </div>
        </div>
        <div className="flex gap-3">
          <Button 
            onClick={handleGenerateAdvisories}
            disabled={generatingAdvisories}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {generatingAdvisories ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Advisories
              </>
            )}
          </Button>
          <Link href="/crops/new">
            <Button className="bg-green-600 hover:bg-green-700">
              <Plus className="w-4 h-4 mr-2" />
              Add New Crop
            </Button>
          </Link>
        </div>
      </div>

  
      {/* Weather Card */}
      {weather && !weather.error && (
        <Card className="bg-gradient-to-r from-blue-50 to-cyan-50 border-blue-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🌤️ Today's Weather - {userProfile?.district}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="text-center">
                <Thermometer className="w-10 h-10 mx-auto mb-2 text-orange-500" />
                <p className="text-4xl font-bold text-gray-800">{Math.round(weather.temperature)}°C</p>
                <p className="text-sm text-gray-600 mt-1">Temperature</p>
              </div>
              <div className="text-center">
                <Droplets className="w-10 h-10 mx-auto mb-2 text-blue-500" />
                <p className="text-4xl font-bold text-gray-800">{weather.humidity}%</p>
                <p className="text-sm text-gray-600 mt-1">Humidity</p>
              </div>
              <div className="text-center">
                <CloudRain className="w-10 h-10 mx-auto mb-2 text-blue-600" />
                <p className="text-4xl font-bold text-gray-800">{weather.rainfall || 0}mm</p>
                <p className="text-sm text-gray-600 mt-1">Rainfall Today</p>
              </div>
              <div className="text-center">
                <Wind className="w-10 h-10 mx-auto mb-2 text-gray-600" />
                <p className="text-4xl font-bold text-gray-800">{weather.wind_speed}m/s</p>
                <p className="text-sm text-gray-600 mt-1">Wind Speed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent Advisories */}
      {recentAdvisories.length > 0 && (
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                ✨ Recent Advisories
              </CardTitle>
              <Link href="/advisories">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentAdvisories.slice(0, 3).map((advisory) => (
              <div 
                key={advisory.id}
                className="flex items-start gap-3 p-4 bg-white rounded-lg border-l-4"
                style={{ borderLeftColor: getPriorityColor(advisory.priority).replace('bg-', '') }}
              >
                <span className="text-2xl">{getAdvisoryIcon(advisory.advisory_type)}</span>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold text-gray-800">{advisory.title}</h3>
                      <p className="text-xs text-gray-500 capitalize mt-1">
                        {advisory.crops?.crop_type} • {advisory.advisory_type}
                      </p>
                    </div>
                    <Badge className={getPriorityColor(advisory.priority)}>
                      {advisory.priority}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mt-2">{advisory.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Risks & Alerts */}
      {risks.length > 0 && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-orange-800">
              <AlertTriangle className="w-5 h-5" />
              Active Risks & Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {risks.map((risk, index) => (
              <div 
                key={index}
                className="flex items-start gap-3 p-4 bg-white rounded-lg border-l-4"
                style={{ borderLeftColor: getRiskColor(risk.severity).replace('bg-', '') }}
              >
                <span className="text-2xl">⚠️</span>
                <div className="flex-1">
                  <div className="flex items-start justify-between">
                    <h3 className="font-semibold text-gray-800">{risk.title}</h3>
                    <Badge className={getRiskColor(risk.severity)}>
                      {risk.severity.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">{risk.description}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Crops Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {crops.map((crop) => {
          const progress = getStageProgress(new Date(crop.sowing_date), crop.crop_type);
          const expectedYield = getExpectedYield(crop);
          const daysPlanted = Math.floor(
            (new Date().getTime() - new Date(crop.sowing_date).getTime()) / (1000 * 60 * 60 * 24)
          );

          return (
            <Card key={crop.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-2xl capitalize flex items-center gap-2">
                      🌾 {crop.crop_type}
                    </CardTitle>
                    <div className="flex items-center gap-2 mt-2 text-sm text-gray-500">
                      <Calendar className="w-4 h-4" />
                      <span>Planted {daysPlanted} days ago</span>
                    </div>
                  </div>
                  <Badge variant={crop.is_active ? 'default' : 'secondary'} className="bg-green-600">
                    Active
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-sm font-medium text-gray-700">Growth Progress</span>
                    <span className="text-sm font-bold text-green-600">{Math.round(progress)}%</span>
                  </div>
                  <Progress value={progress} className="h-3" />
                </div>

                {crop.currentStageInfo && (
                  <div className="flex items-center gap-3 p-3 bg-green-50 rounded-lg">
                    <span className="text-3xl">{crop.currentStageInfo.icon}</span>
                    <div>
                      <p className="font-semibold text-gray-800">{crop.currentStageInfo.name}</p>
                      <p className="text-xs text-gray-600">{crop.currentStageInfo.description}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-blue-600" />
                  <div>
                    <p className="text-xs text-gray-600">Expected Yield</p>
                    <p className="font-bold text-gray-800">
                      {expectedYield.min} - {expectedYield.max} {expectedYield.unit}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3 border-t">
                  <div>
                    <p className="text-xs text-gray-500">Sowing Date</p>
                    <p className="font-medium text-gray-800">
                      {new Date(crop.sowing_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Land Size</p>
                    <p className="font-medium text-gray-800">{crop.land_size} acres</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}