import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { INDIAN_STATES_DISTRICTS } from '@/lib/constants/states-districts';

const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY;

// Map districts to major cities that OpenWeather recognizes
const DISTRICT_TO_CITY_MAP: Record<string, string> = {
  // Gujarat
  'gir somnath': 'Veraval',
  'girsomnath': 'Veraval',
  'ahmedabad': 'Ahmedabad',
  'gandhinagar': 'Gandhinagar',
  'surat': 'Surat',
  'vadodara': 'Vadodara',
  'rajkot': 'Rajkot',
  'bhavnagar': 'Bhavnagar',
  'jamnagar': 'Jamnagar',
  'junagadh': 'Junagadh',
  'amreli': 'Amreli',
  'anand': 'Anand',
  'mehsana': 'Mehsana',
  'surendranagar': 'Surendranagar',
  'bharuch': 'Bharuch',
  'navsari': 'Navsari',
  'valsad': 'Valsad',
  'banaskantha': 'Palanpur',
  'sabarkantha': 'Himmatnagar',
  'kheda': 'Nadiad',
  'panchmahal': 'Godhra',
  'dahod': 'Dahod',
  'kutch': 'Bhuj',
  'porbandar': 'Porbandar',
  'morbi': 'Morbi',
  'botad': 'Botad',
  'devbhoomi dwarka': 'Dwarka',
  
  // Maharashtra
  'mumbai city': 'Mumbai',
  'mumbai suburban': 'Mumbai',
  'pune': 'Pune',
  'nagpur': 'Nagpur',
  'thane': 'Thane',
  'nashik': 'Nashik',
  'aurangabad': 'Aurangabad',
  'solapur': 'Solapur',
  'kolhapur': 'Kolhapur',
  'amravati': 'Amravati',
  'ahmednagar': 'Ahmednagar',
  'akola': 'Akola',
  'latur': 'Latur',
  'dhule': 'Dhule',
  'jalgaon': 'Jalgaon',
  'satara': 'Satara',
  'sangli': 'Sangli',
  'nanded': 'Nanded',
  'ratnagiri': 'Ratnagiri',
  
  // Karnataka
  'bangalore urban': 'Bangalore',
  'bangalore rural': 'Bangalore',
  'mysore': 'Mysore',
  'hubli': 'Hubli',
  'belgaum': 'Belgaum',
  'mangalore': 'Mangalore',
  'gulbarga': 'Gulbarga',
  'dharwad': 'Dharwad',
  'bellary': 'Bellary',
  'bijapur': 'Bijapur',
  'shimoga': 'Shimoga',
  'tumkur': 'Tumkur',
  'raichur': 'Raichur',
  'bidar': 'Bidar',
  'hassan': 'Hassan',
  'davangere': 'Davangere',
  'chitradurga': 'Chitradurga',
  'kolar': 'Kolar',
  'mandya': 'Mandya',
  
  // Tamil Nadu
  'chennai': 'Chennai',
  'coimbatore': 'Coimbatore',
  'madurai': 'Madurai',
  'tiruchirappalli': 'Tiruchirappalli',
  'salem': 'Salem',
  'tirunelveli': 'Tirunelveli',
  'tiruppur': 'Tiruppur',
  'erode': 'Erode',
  'vellore': 'Vellore',
  'thanjavur': 'Thanjavur',
  'dindigul': 'Dindigul',
  'kanchipuram': 'Kanchipuram',
  
  // Telangana
  'hyderabad': 'Hyderabad',
  'warangal': 'Warangal',
  'nizamabad': 'Nizamabad',
  'karimnagar': 'Karimnagar',
  'khammam': 'Khammam',
  'rangareddy': 'Hyderabad',
  'medchal-malkajgiri': 'Hyderabad',
  
  // Andhra Pradesh
  'visakhapatnam': 'Visakhapatnam',
  'vijayawada': 'Vijayawada',
  'guntur': 'Guntur',
  'nellore': 'Nellore',
  'kurnool': 'Kurnool',
  'tirupati': 'Tirupati',
  'anantapur': 'Anantapur',
  'kadapa': 'Kadapa',
  'ysr kadapa': 'Kadapa',
  
  // Rajasthan
  'jaipur': 'Jaipur',
  'jodhpur': 'Jodhpur',
  'kota': 'Kota',
  'bikaner': 'Bikaner',
  'udaipur': 'Udaipur',
  'ajmer': 'Ajmer',
  'bhilwara': 'Bhilwara',
  'alwar': 'Alwar',
  'bharatpur': 'Bharatpur',
  'sikar': 'Sikar',
  
  // Punjab
  'ludhiana': 'Ludhiana',
  'amritsar': 'Amritsar',
  'jalandhar': 'Jalandhar',
  'patiala': 'Patiala',
  'bathinda': 'Bathinda',
  'mohali': 'Mohali',
  'pathankot': 'Pathankot',
  
  // Haryana
  'gurugram': 'Gurgaon',
  'faridabad': 'Faridabad',
  'panipat': 'Panipat',
  'ambala': 'Ambala',
  'karnal': 'Karnal',
  'hisar': 'Hisar',
  'rohtak': 'Rohtak',
  'sonipat': 'Sonipat',
  
  // Uttar Pradesh
  'lucknow': 'Lucknow',
  'kanpur nagar': 'Kanpur',
  'ghaziabad': 'Ghaziabad',
  'agra': 'Agra',
  'meerut': 'Meerut',
  'varanasi': 'Varanasi',
  'allahabad': 'Allahabad',
  'bareilly': 'Bareilly',
  'aligarh': 'Aligarh',
  'moradabad': 'Moradabad',
  'gorakhpur': 'Gorakhpur',
  'gautam buddha nagar': 'Noida',
  
  // Madhya Pradesh
  'indore': 'Indore',
  'bhopal': 'Bhopal',
  'jabalpur': 'Jabalpur',
  'gwalior': 'Gwalior',
  'ujjain': 'Ujjain',
  'sagar': 'Sagar',
  'dewas': 'Dewas',
  'ratlam': 'Ratlam',
  
  // Bihar
  'patna': 'Patna',
  'gaya': 'Gaya',
  'bhagalpur': 'Bhagalpur',
  'muzaffarpur': 'Muzaffarpur',
  'purnia': 'Purnia',
  'darbhanga': 'Darbhanga',
  'bihar sharif': 'Bihar Sharif',
  
  // West Bengal
  'kolkata': 'Kolkata',
  'howrah': 'Howrah',
  'durgapur': 'Durgapur',
  'asansol': 'Asansol',
  'siliguri': 'Siliguri',
  'darjeeling': 'Darjeeling',
  
  // Odisha
  'bhubaneswar': 'Bhubaneswar',
  'cuttack': 'Cuttack',
  'rourkela': 'Rourkela',
  'sambalpur': 'Sambalpur',
  'puri': 'Puri',
  
  // Kerala
  'thiruvananthapuram': 'Thiruvananthapuram',
  'kochi': 'Kochi',
  'ernakulam': 'Kochi',
  'kozhikode': 'Kozhikode',
  'thrissur': 'Thrissur',
  'kollam': 'Kollam',
  'palakkad': 'Palakkad',
  
  // Assam
  'guwahati': 'Guwahati',
  'kamrup metropolitan': 'Guwahati',
  'silchar': 'Silchar',
  'dibrugarh': 'Dibrugarh',
  'jorhat': 'Jorhat',
  'nagaon': 'Nagaon',
  
  // Delhi
  'new delhi': 'New Delhi',
  'delhi': 'New Delhi',
  'central delhi': 'New Delhi',
  'south delhi': 'New Delhi',
  'north delhi': 'New Delhi',
};

function normalizeDistrictName(district: string): string {
  return district.toLowerCase().trim().replace(/\s+/g, ' ');
}

function findCityForDistrict(district: string, state: string): string {
  const normalizedDistrict = normalizeDistrictName(district);
  
  // First, check if we have a direct mapping
  if (DISTRICT_TO_CITY_MAP[normalizedDistrict]) {
    return DISTRICT_TO_CITY_MAP[normalizedDistrict];
  }
  
  // If not found in map, return the district name itself
  // OpenWeather might recognize it
  return district;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const district = searchParams.get('district');
    const state = searchParams.get('state') || 'Gujarat';

    console.log('🌍 Weather API called with:', { district, state });

    if (!district) {
      return NextResponse.json({ error: 'District required' }, { status: 400 });
    }

    if (!OPENWEATHER_API_KEY) {
      console.error('❌ OPENWEATHER_API_KEY not found in environment');
      return NextResponse.json({ 
        error: 'Weather service not configured',
        details: 'API key missing'
      }, { status: 500 });
    }

    // Get the best city name for this district
    const cityName = findCityForDistrict(district, state);
    console.log(`📍 Mapped "${district}" → "${cityName}"`);

    // Try multiple location formats
    const locationVariations = [
      `${cityName},${state},IN`,
      `${cityName},India`,
      cityName,
      `${district},${state},IN`,
      `${district},India`,
    ];

    let weatherData = null;
    let lastError = null;

    for (const location of locationVariations) {
      try {
        const weatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(location)}&appid=${OPENWEATHER_API_KEY}&units=metric`;
        console.log(`🔍 Trying: ${location}`);

        const response = await fetch(weatherUrl);

        if (response.ok) {
          const data = await response.json();
          console.log('✅ Weather found for:', data.name);

          // Calculate rainfall
          let rainfall = 0;
          if (data.rain) {
            rainfall = data.rain['1h'] || data.rain['3h'] || 0;
          }

          weatherData = {
            location: data.name,
            temperature: Math.round(data.main.temp),
            humidity: data.main.humidity,
            rainfall: Math.round(rainfall * 10) / 10,
            wind_speed: Math.round(data.wind.speed * 3.6), // m/s to km/h
            weather_condition: data.weather[0].main,
            weather_description: data.weather[0].description,
            weather_icon: data.weather[0].icon,
            timestamp: new Date().toISOString(),
            date: new Date().toISOString().split('T')[0]
          };

          // Store in database (optional, don't fail if this errors)
          try {
            const supabase = createClient();
            await supabase
              .from('weather_data')
              .upsert({
                district: district.toLowerCase(),
                state: state.toLowerCase(),
                location: weatherData.location,
                temperature: weatherData.temperature,
                humidity: weatherData.humidity,
                rainfall: weatherData.rainfall,
                wind_speed: weatherData.wind_speed,
                weather_condition: weatherData.weather_condition,
                weather_description: weatherData.weather_description,
                date: weatherData.date,
                updated_at: weatherData.timestamp
              }, {
                onConflict: 'district,state,date'
              });
          } catch (dbError) {
            console.warn('⚠️ Database save failed (non-critical):', dbError);
          }

          return NextResponse.json(weatherData);
        } else {
          const errorData = await response.json();
          lastError = errorData;
          console.log(`❌ Failed for "${location}":`, errorData.message);
        }
      } catch (err) {
        lastError = err;
        console.log(`❌ Exception for "${location}":`, err);
        continue;
      }
    }

    // If all attempts failed
    console.error('❌ All location attempts failed. Last error:', lastError);
    return NextResponse.json({
      error: 'Location not found',
      details: `Could not find weather for "${district}, ${state}". Please try a nearby major city.`,
      suggestion: cityName !== district ? `Try using "${cityName}" instead` : 'Try a nearby major city'
    }, { status: 404 });

  } catch (error) {
    console.error('💥 Weather API error:', error);
    return NextResponse.json({
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}