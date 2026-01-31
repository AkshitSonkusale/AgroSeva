import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';

interface WeatherData {
  temperature: number;
  humidity: number;
  rainfall: number;
  wind_speed: number;
}

interface CropData {
  crop_type: string;
  current_stage: string;
  sowing_date: string;
}

export async function generateAdvisories(
  cropId: string, 
  cropData: CropData, 
  weatherData: WeatherData
) {
  const supabase = createClientComponentClient();
  const advisories = [];

  // Rule 1: High humidity + warm weather = Fungal disease risk
  if (weatherData.humidity > 80 && weatherData.temperature > 25) {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'disease',
      title: '⚠️ Fungal Disease Risk',
      description: `High humidity (${weatherData.humidity}%) and warm temperature detected. Apply fungicide preventively. Monitor for leaf spots and discoloration.`,
      priority: 'high'
    });
  }

  // Rule 2: Heavy rainfall warning
  if (weatherData.rainfall > 20) {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'weather',
      title: '🌧️ Heavy Rainfall Alert',
      description: `Heavy rainfall (${weatherData.rainfall}mm) expected. Postpone irrigation and pesticide spraying. Ensure proper drainage.`,
      priority: 'critical'
    });
  }

  // Rule 3: Low humidity = Irrigation needed
  if (weatherData.humidity < 40 && weatherData.rainfall < 5) {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'irrigation',
      title: '💧 Irrigation Recommended',
      description: `Low humidity (${weatherData.humidity}%) detected. Irrigate your crop to maintain soil moisture.`,
      priority: 'medium'
    });
  }

  // Rule 4: Stage-specific fertilizer
  if (cropData.current_stage === 'Tillering' || cropData.current_stage === 'Vegetative') {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'fertilizer',
      title: '🌱 Apply Nitrogen Fertilizer',
      description: `Your crop is in ${cropData.current_stage} stage. Apply nitrogen-rich fertilizer (Urea) for healthy growth.`,
      priority: 'medium'
    });
  }

  // Rule 5: Flowering stage care
  if (cropData.current_stage === 'Flowering') {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'fertilizer',
      title: '🌸 Flowering Stage Care',
      description: `Crop is flowering. Apply potassium-rich fertilizer. Avoid excessive nitrogen. Monitor for pest attacks.`,
      priority: 'high'
    });
  }

  // Rule 6: Harvest readiness
  if (cropData.current_stage === 'Maturity') {
    advisories.push({
      crop_id: cropId,
      advisory_type: 'harvest',
      title: '✅ Harvest Ready',
      description: `Your crop has reached maturity. Check grain moisture and plan harvest within 7-10 days.`,
      priority: 'critical'
    });
  }

  // Insert advisories into database
  if (advisories.length > 0) {
    await supabase.from('advisories').insert(advisories);
  }

  return advisories;
}