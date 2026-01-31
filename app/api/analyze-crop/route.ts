import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { image } = await req.json(); // Base64 image

    const response = await fetch('https://plant.id/api/v3/health_assessment', {
      method: 'POST',
      headers: {
        'Api-Key': process.env.PLANT_ID_API_KEY!,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        images: [image],
        latitude: 49.207,
        longitude: 16.608,
        similar_images: true,
      }),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Plant.id error:', error);
      return NextResponse.json({ error: 'API call failed' }, { status: 500 });
    }

    const data = await response.json();
    
    // Extract disease info
    const isHealthy = data.result?.is_healthy?.binary ?? true;
    const diseases = data.result?.disease?.suggestions || [];
    
    const topDisease = diseases[0] || null;

    return NextResponse.json({
      is_healthy: isHealthy,
      disease_name: topDisease?.name || null,
      confidence_score: topDisease?.probability || null,
      treatment_steps: topDisease?.details?.treatment || null,
      similar_images: topDisease?.similar_images || [],
    });
  } catch (error) {
    console.error('Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
