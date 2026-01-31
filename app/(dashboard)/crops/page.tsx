'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Plus, Leaf } from 'lucide-react';
import { getCurrentStage } from '@/lib/utils/crop-stages';

export default function CropsPage() {
  const [crops, setCrops] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const supabase = createClient();

  useEffect(() => {
    loadCrops();
  }, []);

  const loadCrops = async () => {
    const { data: userData } = await supabase.auth.getUser();
    
    if (!userData.user) {
      setLoading(false);
      return;
    }

    const { data } = await supabase
      .from('crops')
      .select('*')
      .eq('user_id', userData.user.id)
      .order('created_at', { ascending: false });

    setCrops(data || []);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Loading crops...</p>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">My Crops</h1>
        <Link href="/crops/new">
          <Button>
            <Plus className="w-4 h-4 mr-2" />
            Add New Crop
          </Button>
        </Link>
      </div>

      {crops.length === 0 ? (
        <Card>
          <CardContent className="text-center py-12">
            <Leaf className="w-16 h-16 mx-auto mb-4 text-gray-400" />
            <h3 className="text-xl font-semibold mb-2">No crops yet</h3>
            <p className="text-gray-600 mb-4">Start by adding your first crop</p>
            <Link href="/crops/new">
              <Button>Add Crop</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {crops.map((crop) => {
            const stage = getCurrentStage(new Date(crop.sowing_date), crop.crop_type);
            return (
              <Card key={crop.id}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-xl">
                      🌾 {crop.crop_type.charAt(0).toUpperCase() + crop.crop_type.slice(1)}
                    </CardTitle>
                    <Badge variant={crop.is_active ? 'default' : 'secondary'}>
                      {crop.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{stage?.icon}</span>
                    <div>
                      <p className="text-sm font-medium">{stage?.name}</p>
                      <p className="text-xs text-gray-500">{stage?.description}</p>
                    </div>
                  </div>
                  
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Sowing Date:</span>
                      <span className="font-medium">
                        {new Date(crop.sowing_date).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Land Size:</span>
                      <span className="font-medium">{crop.land_size} acres</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Location:</span>
                      <span className="font-medium">{crop.district}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}