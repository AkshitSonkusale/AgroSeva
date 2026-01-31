'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Users, AlertTriangle } from 'lucide-react';

export default function CommunityPage() {
  const [alerts, setAlerts] = useState<any[]>([]);
  const [newAlert, setNewAlert] = useState({
    alertType: 'pest_attack',
    cropType: 'rice',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const supabase = createClient();

  useEffect(() => {
    loadAlerts();

    // Subscribe to real-time alerts
    const channel = supabase
      .channel('community-alerts')
      .on('postgres_changes', 
        { event: 'INSERT', schema: 'public', table: 'community_alerts' },
        (payload) => {
          setAlerts(prev => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadAlerts = async () => {
    const { data: userData } = await supabase.auth.getUser();
    
    if (!userData.user) return;
    
    // Get user's district
    const { data: userProfile } = await supabase
      .from('users')
      .select('district')
      .eq('id', userData.user.id)
      .single();

    // Get alerts from same district (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const { data } = await supabase
      .from('community_alerts')
      .select('*, users(full_name)')
      .eq('district', userProfile?.district)
      .gte('created_at', sevenDaysAgo.toISOString())
      .order('created_at', { ascending: false });

    setAlerts(data || []);
  };

  const handleSubmitAlert = async () => {
    if (!newAlert.description.trim()) {
      alert('Please enter a description');
      return;
    }

    setLoading(true);

    const { data: userData } = await supabase.auth.getUser();
    const { data: userProfile } = await supabase
      .from('users')
      .select('district')
      .eq('id', userData.user?.id)
      .single();

    const { error } = await supabase.from('community_alerts').insert({
      user_id: userData.user?.id,
      alert_type: newAlert.alertType,
      crop_type: newAlert.cropType,
      description: newAlert.description,
      district: userProfile?.district,
      severity: 'medium'
    });

    if (error) {
      alert('Error posting alert: ' + error.message);
    } else {
      setNewAlert({ alertType: 'pest_attack', cropType: 'rice', description: '' });
      alert('Alert posted successfully!');
    }

    setLoading(false);
  };

  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'critical': return 'bg-red-500';
      case 'high': return 'bg-orange-500';
      default: return 'bg-yellow-500';
    }
  };

  const getAlertIcon = (type: string) => {
    switch(type) {
      case 'pest_attack': return '🐛';
      case 'disease_outbreak': return '🦠';
      case 'weather_warning': return '⚠️';
      default: return '📢';
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">🌐 Community Alerts</h1>

      {/* Create Alert Form */}
      <Card>
        <CardHeader>
          <CardTitle>Report an Issue</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Alert Type</label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={newAlert.alertType}
              onChange={(e) => setNewAlert({...newAlert, alertType: e.target.value})}
            >
              <option value="pest_attack">Pest Attack</option>
              <option value="disease_outbreak">Disease Outbreak</option>
              <option value="weather_warning">Weather Warning</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Crop Type</label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={newAlert.cropType}
              onChange={(e) => setNewAlert({...newAlert, cropType: e.target.value})}
            >
              <option value="rice">Rice</option>
              <option value="wheat">Wheat</option>
              <option value="cotton">Cotton</option>
              <option value="sugarcane">Sugarcane</option>
              <option value="maize">Maize</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Description</label>
            <Textarea
              placeholder="Describe the issue in detail..."
              value={newAlert.description}
              onChange={(e) => setNewAlert({...newAlert, description: e.target.value})}
              rows={4}
            />
          </div>

          <Button onClick={handleSubmitAlert} className="w-full" disabled={loading}>
            {loading ? 'Posting...' : 'Submit Alert'}
          </Button>
        </CardContent>
      </Card>

      {/* Alerts Feed */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Alerts in Your Area</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {alerts.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p className="text-gray-500">No alerts yet in your area.</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div 
                key={alert.id} 
                className="border-l-4 pl-4 py-3 bg-gray-50 rounded-r-lg" 
                style={{borderLeftColor: getSeverityColor(alert.severity).replace('bg-', '')}}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{getAlertIcon(alert.alert_type)}</span>
                  
                  <div className="flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <div>
                        <p className="font-semibold capitalize">
                          {alert.alert_type.replace('_', ' ')} - {alert.crop_type}
                        </p>
                        <p className="text-xs text-gray-500">
                          Reported by {alert.users?.full_name || 'Anonymous'}
                        </p>
                      </div>
                      <Badge className={getSeverityColor(alert.severity)}>
                        {alert.severity}
                      </Badge>
                    </div>
                    
                    <p className="text-sm text-gray-700 mb-2">{alert.description}</p>
                    
                    <p className="text-xs text-gray-400">
                      {new Date(alert.created_at).toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}