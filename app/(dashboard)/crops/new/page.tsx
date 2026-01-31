'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function NewCropPage() {
  const [formData, setFormData] = useState({
    cropType: 'rice',
    sowingDate: '',
    landSize: ''
  });
  const [loading, setLoading] = useState(false);

  const supabase = createClient();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();

    if (!userData.user) {
      alert('Please login first');
      router.push('/login');
      return;
    }

    // Get user's district
    const { data: userProfile } = await supabase
      .from('users')
      .select('district')
      .eq('id', userData.user.id)
      .single();

    const { error } = await supabase.from('crops').insert({
      user_id: userData.user.id,
      crop_type: formData.cropType,
      sowing_date: formData.sowingDate,
      land_size: parseFloat(formData.landSize),
      district: userProfile?.district,
      current_stage: 'Germination',
      is_active: true
    });

    if (error) {
      alert('Error adding crop: ' + error.message);
      setLoading(false);
      return;
    }

    router.push('/dashboard');
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>🌱 Add New Crop</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Crop Type *</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={formData.cropType}
                onChange={(e) => setFormData({...formData, cropType: e.target.value})}
                required
              >
                <option value="rice">Rice</option>
                <option value="wheat">Wheat</option>
                <option value="cotton">Cotton</option>
                <option value="sugarcane">Sugarcane</option>
                <option value="maize">Maize</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Sowing Date *</label>
              <Input
                type="date"
                value={formData.sowingDate}
                onChange={(e) => setFormData({...formData, sowingDate: e.target.value})}
                required
                max={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Land Size (acres) *</label>
              <Input
                type="number"
                step="0.1"
                placeholder="e.g., 2.5"
                value={formData.landSize}
                onChange={(e) => setFormData({...formData, landSize: e.target.value})}
                required
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Adding Crop...' : 'Add Crop'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}