import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Supported crop types and their stages
const ADVISORY_TEMPLATES: any = {
  rice: {
    Germination: [], Seedling: [], Tillering: [], Vegetative: [], Flowering: [], Maturity: [], Harvest: []
  },
  wheat: {
    Germination: [], Seedling: [], Tillering: [], Vegetative: [], Flowering: [], Maturity: [], Harvest: []
  },
  cotton: {
    Germination: [], Seedling: [], Vegetative: [], Squaring: [], Flowering: [], Maturity: [], Harvest: []
  },
  maize: {
    Germination: [], Seedling: [], Vegetative: [], Flowering: [], Maturity: [], Harvest: []
  },
  sugarcane: {
    Germination: [], Vegetative: [], Maturity: [], Harvest: []
  }
};

export async function GET(request: NextRequest) {
  try {
    console.log('Debug: Advisory generation diagnostics');
    
    const supabase = await createClient();
    const { data: userData, error: authError } = await supabase.auth.getUser();

    if (!userData.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = userData.user.id;
    console.log('Debug: Checking user:', userId);

    // Get user profile
    const { data: userProfile } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    console.log('Debug: User profile:', userProfile);

    // Get all crops (not just active)
    const { data: allCrops } = await supabase
      .from('crops')
      .select('*')
      .eq('user_id', userId);

    console.log('Debug: All crops:', allCrops);

    // Get active crops
    const { data: activeCrops } = await supabase
      .from('crops')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true);

    console.log('Debug: Active crops:', activeCrops);

    // Check each crop's validity
    const cropValidation = (allCrops || []).map(crop => {
      const cropType = crop.crop_type?.toLowerCase();
      const stage = crop.current_stage;
      const isSupported = !!ADVISORY_TEMPLATES[cropType];
      const stageSupported = isSupported && !!ADVISORY_TEMPLATES[cropType][stage];
      
      return {
        id: crop.id,
        crop_type: crop.crop_type,
        current_stage: stage,
        is_active: crop.is_active,
        cropTypeLowercase: cropType,
        isValidCropType: isSupported,
        isStageDefined: !!stage,
        isStageSupportedForCropType: stageSupported,
        supportedStagesForCrop: isSupported ? Object.keys(ADVISORY_TEMPLATES[cropType]) : []
      };
    });

    // Get advisories from last 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const { data: recentAdvisories } = await supabase
      .from('advisories')
      .select('*')
      .in('crop_id', (allCrops || []).map(c => c.id))
      .gte('created_at', thirtyDaysAgo.toISOString())
      .order('created_at', { ascending: false });

    console.log('Debug: Recent advisories:', recentAdvisories);

    return NextResponse.json({
      userId,
      userProfile,
      totalCrops: allCrops?.length || 0,
      activeCrops: activeCrops?.length || 0,
      crops: allCrops || [],
      activeCropsList: activeCrops || [],
      cropValidation,
      recentAdvisoriesCount: recentAdvisories?.length || 0,
      recentAdvisories: recentAdvisories || [],
      supportedCropTypes: Object.keys(ADVISORY_TEMPLATES),
      status: {
        hasUser: !!userProfile,
        hasDistrict: !!userProfile?.district,
        hasCrops: (allCrops?.length || 0) > 0,
        hasActiveCrops: (activeCrops?.length || 0) > 0,
        hasRecentAdvisories: (recentAdvisories?.length || 0) > 0,
        allCropsValid: cropValidation.every(c => c.isValidCropType && c.isStageDefined),
        allActiveCropsValid: (activeCrops || []).length === 0 ? false : cropValidation
          .filter(c => c.is_active)
          .every(c => c.isValidCropType && c.isStageDefined && c.isStageSupportedForCropType)
      },
      issues: [
        ...(!userProfile ? ['❌ User profile not found'] : []),
        ...(!userProfile?.district ? ['⚠️ District not set in profile'] : []),
        ...((allCrops || []).length === 0 ? ['❌ No crops created'] : []),
        ...((activeCrops || []).length === 0 && (allCrops || []).length > 0 ? ['⚠️ No active crops (is_active=true)'] : []),
        ...cropValidation.filter(c => !c.isValidCropType).map(c => `❌ Crop type '${c.crop_type}' not supported. Use: rice, wheat, cotton, maize, sugarcane`),
        ...cropValidation.filter(c => c.isValidCropType && !c.isStageDefined).map(c => `⚠️ Crop ${c.crop_type} has no stage defined`),
        ...cropValidation.filter(c => c.isValidCropType && c.isStageDefined && !c.isStageSupportedForCropType).map(c => `❌ Stage '${c.current_stage}' not supported for ${c.crop_type}. Supported: ${c.supportedStagesForCrop.join(', ')}`)
      ]
    });

  } catch (error) {
    console.error('Debug endpoint error:', error);
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
