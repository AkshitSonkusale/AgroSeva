import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrentStage, CROP_STAGES } from '@/lib/utils/crop-stages';

// Map CROP_STAGES names (from getCurrentStage) to ADVISORY_TEMPLATES keys
const STAGE_TO_TEMPLATE: Record<string, string> = {
  Germination: 'Germination',
  Seedling: 'Vegetative',
  Tillering: 'Vegetative',
  'Stem Elongation': 'Vegetative',
  Booting: 'Vegetative',
  'Stem Extension': 'Vegetative',
  Vegetative: 'Vegetative',
  Squaring: 'Vegetative',
  Flowering: 'Flowering',
  Heading: 'Flowering',
  'Grain Filling': 'Maturity',
  'Boll Development': 'Flowering',
  'Boll Opening': 'Maturity',
  Maturity: 'Maturity',
  Harvest: 'Harvest',
};

// Advisory templates based on crop type and stage
const ADVISORY_TEMPLATES: any = {
  rice: {
    Germination: [
      {
        type: 'irrigation',
        title: 'Maintain Optimal Water Level',
        description: 'Keep water level at 2-3 inches in the field. Ensure proper drainage to prevent seed rot.',
        priority: 'high'
      },
      {
        type: 'fertilizer',
        title: 'Apply Basal Fertilizer',
        description: 'Apply DAP (50 kg/acre) and potash (25 kg/acre) as basal dose during field preparation.',
        priority: 'medium'
      }
    ],
    Vegetative: [
      {
        type: 'fertilizer',
        title: 'First Nitrogen Top Dressing',
        description: 'Apply urea (30 kg/acre) 20-25 days after transplanting to promote healthy leaf growth.',
        priority: 'high'
      },
      {
        type: 'pest',
        title: 'Monitor for Leaf Folder',
        description: 'Scout for leaf folder larvae. If infestation exceeds 5%, apply recommended insecticide.',
        priority: 'medium'
      },
      {
        type: 'irrigation',
        title: 'Maintain 2-3 inches Water',
        description: 'Keep consistent water level. This stage is critical for tillering.',
        priority: 'high'
      }
    ],
    Flowering: [
      {
        type: 'fertilizer',
        title: 'Second Nitrogen Application',
        description: 'Apply urea (20 kg/acre) at panicle initiation stage for better grain filling.',
        priority: 'high'
      },
      {
        type: 'irrigation',
        title: 'Critical Water Management',
        description: 'Avoid water stress during flowering. Maintain 3-4 inches water level.',
        priority: 'critical'
      },
      {
        type: 'pest',
        title: 'Protect Against Rice Bug',
        description: 'Monitor for rice bugs during flowering. Apply neem-based pesticides if needed.',
        priority: 'medium'
      }
    ],
    Maturity: [
      {
        type: 'irrigation',
        title: 'Reduce Water Gradually',
        description: 'Start reducing water level. Drain field 10-15 days before harvest.',
        priority: 'high'
      },
      {
        type: 'harvest',
        title: 'Prepare for Harvest',
        description: 'Check grain maturity. Harvest when 80% of grains turn golden yellow.',
        priority: 'medium'
      }
    ],
    Harvest: [
      {
        type: 'harvest',
        title: 'Optimal Harvest Time',
        description: 'Harvest early morning when moisture content is 20-25%. This ensures better quality.',
        priority: 'critical'
      },
      {
        type: 'harvest',
        title: 'Post-Harvest Care',
        description: 'Dry harvested paddy to 14% moisture within 24 hours to prevent fungal growth.',
        priority: 'high'
      }
    ]
  },
  wheat: {
    Germination: [
      {
        type: 'irrigation',
        title: 'Light Irrigation After Sowing',
        description: 'Provide light irrigation immediately after sowing if soil moisture is insufficient.',
        priority: 'high'
      },
      {
        type: 'fertilizer',
        title: 'Apply Basal Dose',
        description: 'Apply NPK (40:40:20 kg/acre) at the time of sowing for healthy germination.',
        priority: 'high'
      }
    ],
    Vegetative: [
      {
        type: 'irrigation',
        title: 'Crown Root Irrigation',
        description: 'Irrigate at crown root initiation stage (20-25 days after sowing).',
        priority: 'critical'
      },
      {
        type: 'fertilizer',
        title: 'Nitrogen Top Dressing',
        description: 'Apply urea (25 kg/acre) at first irrigation for better tillering.',
        priority: 'high'
      }
    ],
    Flowering: [
      {
        type: 'irrigation',
        title: 'Flowering Stage Irrigation',
        description: 'Ensure adequate moisture during flowering. Irrigate if no rainfall.',
        priority: 'critical'
      },
      {
        type: 'pest',
        title: 'Monitor for Aphids',
        description: 'Check for aphid infestation. Spray neem oil if population exceeds threshold.',
        priority: 'medium'
      }
    ],
    Maturity: [
      {
        type: 'irrigation',
        title: 'Milk Stage Irrigation',
        description: 'Provide irrigation during milk stage for proper grain filling.',
        priority: 'high'
      }
    ],
    Harvest: [
      {
        type: 'harvest',
        title: 'Harvest at Right Time',
        description: 'Harvest when grains are hard and moisture is 20-25%. Delay causes shattering.',
        priority: 'critical'
      }
    ]
  },
  cotton: {
    Germination: [
      {
        type: 'irrigation',
        title: 'Pre-Sowing Irrigation',
        description: 'Give heavy irrigation 1 week before sowing to ensure good moisture.',
        priority: 'high'
      }
    ],
    Vegetative: [
      {
        type: 'fertilizer',
        title: 'Apply Nitrogen',
        description: 'Apply urea (30 kg/acre) 30 days after sowing for vigorous growth.',
        priority: 'high'
      },
      {
        type: 'pest',
        title: 'Watch for Pink Bollworm',
        description: 'Install pheromone traps. Monitor for early signs of bollworm attack.',
        priority: 'high'
      }
    ],
    Flowering: [
      {
        type: 'irrigation',
        title: 'Critical Irrigation',
        description: 'Irrigate at flowering and boll formation. Water stress reduces yield significantly.',
        priority: 'critical'
      },
      {
        type: 'pest',
        title: 'Bollworm Management',
        description: 'Spray recommended insecticides for bollworm control during flowering.',
        priority: 'critical'
      }
    ],
    Maturity: [
      {
        type: 'irrigation',
        title: 'Stop Irrigation',
        description: 'Stop irrigation 15-20 days before first picking to improve fiber quality.',
        priority: 'medium'
      }
    ],
    Harvest: [
      {
        type: 'harvest',
        title: 'Timely Picking',
        description: 'Pick cotton when bolls are fully opened. Do multiple pickings for better quality.',
        priority: 'high'
      }
    ]
  },
  maize: {
    Germination: [
      {
        type: 'fertilizer',
        title: 'Basal Fertilizer Application',
        description: 'Apply DAP (50 kg/acre) and potash (20 kg/acre) at sowing time.',
        priority: 'high'
      }
    ],
    Vegetative: [
      {
        type: 'fertilizer',
        title: 'Nitrogen Top Dressing',
        description: 'Apply urea (40 kg/acre) 25-30 days after sowing for better growth.',
        priority: 'high'
      },
      {
        type: 'irrigation',
        title: 'Knee High Irrigation',
        description: 'Irrigate when plants are knee-high (30-35 days). Critical for yield.',
        priority: 'critical'
      }
    ],
    Flowering: [
      {
        type: 'irrigation',
        title: 'Tasseling Stage Water',
        description: 'Ensure adequate moisture during tasseling and silking. Most critical stage.',
        priority: 'critical'
      }
    ],
    Maturity: [
      {
        type: 'harvest',
        title: 'Check Grain Moisture',
        description: 'Harvest when grain moisture is 20-22%. Check black layer formation.',
        priority: 'high'
      }
    ],
    Harvest: [
      {
        type: 'harvest',
        title: 'Proper Harvesting',
        description: 'Harvest and dry to 14% moisture quickly to prevent aflatoxin contamination.',
        priority: 'critical'
      }
    ]
  },
  sugarcane: {
    Germination: [
      {
        type: 'irrigation',
        title: 'Post-Planting Irrigation',
        description: 'Give light irrigation immediately after planting. Repeat after 7-10 days.',
        priority: 'high'
      }
    ],
    Vegetative: [
      {
        type: 'fertilizer',
        title: 'Heavy Nitrogen Dose',
        description: 'Apply urea (60 kg/acre) 30 days after planting for rapid tillering.',
        priority: 'high'
      },
      {
        type: 'irrigation',
        title: 'Regular Irrigation',
        description: 'Irrigate every 7-10 days during active growth period.',
        priority: 'high'
      }
    ],
    Maturity: [
      {
        type: 'irrigation',
        title: 'Reduce Watering',
        description: 'Stop irrigation 15-20 days before harvest to increase sucrose content.',
        priority: 'medium'
      }
    ],
    Harvest: [
      {
        type: 'harvest',
        title: 'Harvest at Peak Maturity',
        description: 'Harvest when brix reaches 18-20%. Cut close to ground level.',
        priority: 'high'
      }
    ]
  }
};

// Weather-based advisories
function getWeatherAdvisories(weather: any, cropType: string, stage: string) {
  const advisories: any[] = [];

  if (!weather) return advisories;

  // Heavy rainfall advisory
  if (weather.rainfall > 50) {
    advisories.push({
      type: 'weather',
      title: 'Heavy Rainfall Alert',
      description: `${weather.rainfall}mm rainfall recorded. Ensure proper drainage to prevent waterlogging. Check for pest attacks after rain.`,
      priority: 'critical'
    });
  }

  // High temperature advisory
  if (weather.temperature > 35) {
    advisories.push({
      type: 'irrigation',
      title: 'Heat Stress Management',
      description: `Temperature is ${Math.round(weather.temperature)}°C. Increase irrigation frequency. Consider light irrigation during evening.`,
      priority: 'high'
    });
  }

  // Low humidity advisory
  if (weather.humidity < 40) {
    advisories.push({
      type: 'irrigation',
      title: 'Low Humidity Alert',
      description: `Humidity is only ${weather.humidity}%. Increase irrigation to compensate. Mulching can help retain moisture.`,
      priority: 'medium'
    });
  }

  // High wind advisory
  if (weather.wind_speed > 10) {
    if (stage === 'Flowering') {
      advisories.push({
        type: 'weather',
        title: 'Strong Wind Warning',
        description: `Wind speed ${weather.wind_speed}m/s may damage flowers. Provide windbreaks if possible.`,
        priority: 'high'
      });
    }
  }

  return advisories;
}

/** Resolve template stage from crop: compute from sowing_date + crop_type, then map to template key. */
function getTemplateStageForCrop(crop: { sowing_date: string; crop_type: string }): string {
  const sowingDate = crop.sowing_date ? new Date(crop.sowing_date) : new Date();
  const cropType = (crop.crop_type || 'rice').toLowerCase();
  const stage = getCurrentStage(sowingDate, cropType);
  const stages = CROP_STAGES[cropType];
  if (stages?.length) {
    const lastStage = stages[stages.length - 1];
    const daysSinceSowing = Math.floor(
      (Date.now() - sowingDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    if (daysSinceSowing > lastStage.daysRange[1]) {
      return 'Harvest';
    }
  }
  const templateStage = stage ? STAGE_TO_TEMPLATE[stage.name] : 'Vegetative';
  return templateStage || 'Vegetative';
}

async function generateAdvisoriesForUser(
  supabase: any,
  userId: string,
  request: NextRequest
) {
  try {
    console.log('Starting advisory generation for user:', userId);
    
    // Get all crops for the user (include where is_active is true or null/undefined)
    const { data: cropsRaw, error: cropsError } = await supabase
      .from('crops')
      .select('*')
      .eq('user_id', userId);

    if (cropsError) {
      console.error('Error fetching crops:', cropsError);
      throw new Error(`Failed to fetch crops: ${cropsError.message}`);
    }

    const crops = (cropsRaw || []).filter(
      (c: { is_active?: boolean | null }) => c.is_active !== false
    );
    console.log(`Found ${crops.length} active crops for user ${userId} (total rows: ${cropsRaw?.length ?? 0})`);

    if (crops.length === 0) {
      console.log('No active crops found for user:', userId);
      return { advisories: [], firstInsertError: null, noCrops: true };
    }

    // Get weather data for user's district
    const { data: userProfile, error: userError } = await supabase
      .from('users')
      .select('district')
      .eq('id', userId)
      .single();

    if (userError && userError.code !== 'PGRST116') {
      console.error('Error fetching user profile:', userError);
    }

    console.log('User profile district:', userProfile?.district);

    let weatherData = null;
    if (userProfile?.district) {
      try {
        console.log('Fetching weather for district:', userProfile.district);
        const weatherResponse = await fetch(
          `${request.nextUrl.origin}/api/weather?district=${userProfile.district}`
        );
        if (weatherResponse.ok) {
          weatherData = await weatherResponse.json();
          console.log('Weather data fetched:', weatherData);
        } else {
          console.warn('Weather API returned non-ok status:', weatherResponse.status);
        }
      } catch (error) {
        console.error('Weather fetch error:', error);
      }
    } else {
      console.log('No district found for user, skipping weather data');
    }

    const generatedAdvisories: any[] = [];
    let firstInsertError: string | null = null;

    // Cutoff for duplicate prevention: skip if same advisory (crop + title) in last 7 days
    const duplicateCutoff = new Date();
    duplicateCutoff.setDate(duplicateCutoff.getDate() - 7);

    // Generate advisories for each crop
    for (const crop of crops) {
      const currentStage = getTemplateStageForCrop(crop);
      const cropType = crop.crop_type?.toLowerCase() || 'rice';
      console.log('Processing crop:', crop.id, 'Type:', crop.crop_type, 'Template stage:', currentStage);

      // Get stage-specific advisories
      let stageAdvisories = ADVISORY_TEMPLATES[cropType]?.[currentStage] || [];
      if (stageAdvisories.length === 0 && currentStage !== 'Vegetative') {
        stageAdvisories = ADVISORY_TEMPLATES[cropType]?.Vegetative || [];
      }
      if (stageAdvisories.length === 0) {
        const stages = Object.keys(ADVISORY_TEMPLATES[cropType] || {});
        if (stages.length > 0) {
          stageAdvisories = ADVISORY_TEMPLATES[cropType][stages[0]] || [];
        }
      }

      const weatherAdvisories = getWeatherAdvisories(weatherData, cropType, currentStage);
      const allAdvisories = [...stageAdvisories, ...weatherAdvisories];

      for (const advisory of allAdvisories) {
        try {
          // Skip if we already have this advisory for this crop in the last 7 days
          const { data: existing } = await supabase
            .from('advisories')
            .select('id')
            .eq('crop_id', crop.id)
            .eq('title', advisory.title)
            .gte('created_at', duplicateCutoff.toISOString())
            .limit(1)
            .maybeSingle();

          if (existing) continue;

          const { data: inserted, error: insertError } = await supabase
            .from('advisories')
            .insert({
              crop_id: crop.id,
              advisory_type: advisory.type,
              title: advisory.title,
              description: advisory.description,
              priority: advisory.priority
            })
            .select()
            .single();

          if (insertError) {
            if (!firstInsertError) firstInsertError = insertError.message;
            console.error('Error inserting advisory:', insertError);
          } else if (inserted) {
            generatedAdvisories.push(inserted);
          }
        } catch (advError) {
          if (!firstInsertError) firstInsertError = String(advError);
          console.error('Error processing advisory:', advisory.title, advError);
        }
      }
    }

    return { advisories: generatedAdvisories, firstInsertError, noCrops: false };
  } catch (error) {
    console.error('Error in generateAdvisoriesForUser:', error);
    return { advisories: [], firstInsertError: String(error), noCrops: false };
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('Advisory POST request received');
    
    const supabase = await createClient();
    const { data: userData, error: authError } = await supabase.auth.getUser();

    if (authError) {
      console.log('Auth check - this is a cron request (unauthenticated)');
    } else {
      console.log('Auth check - authenticated user:', userData.user?.id);
    }

    // Check if this is a cron request (no auth header means cron job)
    const isCronRequest = !userData.user;

    if (isCronRequest) {
      console.log('Processing as cron batch request');
      
      // This is a cron job - generate advisories for all users
      try {
        // Get all users with active crops
        const { data: users, error: usersError } = await supabase
          .from('users')
          .select('id');

        if (usersError) {
          console.error('Error fetching users:', usersError);
          return NextResponse.json(
            { error: 'Failed to fetch users', details: usersError.message },
            { status: 500 }
          );
        }

        console.log(`Found ${users?.length || 0} users for batch generation`);

        if (!users || users.length === 0) {
          return NextResponse.json({ message: 'No users found', totalAdvisories: 0 }, { status: 200 });
        }

        let totalAdvisories = 0;
        for (const user of users) {
          try {
            const result = await generateAdvisoriesForUser(supabase, user.id, request);
            const list = Array.isArray(result) ? result : result.advisories;
            totalAdvisories += list.length;
            console.log(`Generated ${list.length} advisories for user ${user.id}`);
          } catch (userError) {
            console.error(`Error generating advisories for user ${user.id}:`, userError);
            // Continue with next user
          }
        }

        return NextResponse.json({
          success: true,
          message: `Batch generation completed. Generated ${totalAdvisories} advisories for all users`,
          totalAdvisories
        });
      } catch (error) {
        console.error('Cron batch generation error:', error);
        return NextResponse.json(
          { error: 'Batch generation failed', details: String(error) },
          { status: 500 }
        );
      }
    } else {
      // This is an authenticated request - generate advisories for current user only
      console.log('Processing as user-specific request for:', userData.user.id);
      
      try {
        const result = await generateAdvisoriesForUser(supabase, userData.user.id, request);
        const advisories = Array.isArray(result) ? result : result.advisories;
        const insertError = Array.isArray(result) ? null : result.firstInsertError;
        const noCrops = !Array.isArray(result) && result.noCrops;

        let message: string;
        if (advisories.length > 0) {
          message = `Generated ${advisories.length} new advisories`;
        } else if (noCrops) {
          message = 'No active crops. Add a crop first, then generate advisories.';
        } else if (insertError) {
          message = `No new advisories. ${insertError}`;
        } else {
          message = 'No new advisories (may already exist from last 7 days).';
        }

        return NextResponse.json({
          success: true,
          message,
          advisories,
          insertError: insertError || undefined,
          noCrops: noCrops || undefined
        });
      } catch (error) {
        console.error('User advisory generation error:', error);
        return NextResponse.json(
          { error: 'Failed to generate advisories for user', details: String(error) },
          { status: 500 }
        );
      }
    }

  } catch (error) {
    console.error('Advisory generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate advisories', details: String(error) },
      { status: 500 }
    );
  }
}

// GET endpoint to manually trigger advisory generation
export async function GET(request: NextRequest) {
  return POST(request);
}
