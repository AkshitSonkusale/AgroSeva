import { NextRequest, NextResponse } from 'next/server';
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

const HF_API_KEY = process.env.HUGGINGFACE_API_KEY;

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const image = formData.get('image') as File;
    const cropId = formData.get('cropId') as string;

    if (!image) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    // Convert image to base64
    const bytes = await image.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Call Hugging Face Plant Disease Model
    const response = await fetch(
      'https://api-inference.huggingface.co/models/linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${HF_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: buffer
      }
    );

    const result = await response.json();
    
    // Get top prediction
    const topPrediction = result[0];
    const disease = topPrediction.label;
    const confidence = (topPrediction.score * 100).toFixed(2);

    // Store image in Supabase Storage
    const supabase = createRouteHandlerClient({ cookies });
    
    const fileName = `${Date.now()}-${image.name}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('crop-images')
      .upload(fileName, buffer, {
        contentType: image.type
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
    }

    const imageUrl = uploadData
      ? supabase.storage.from('crop-images').getPublicUrl(fileName).data.publicUrl
      : '';

    // Get remedy based on disease
    const remedy = getDiseaseRemedy(disease);

    // Save health check record
    const { data: healthCheck } = await supabase
      .from('crop_health_checks')
      .insert({
        crop_id: cropId,
        image_url: imageUrl,
        detected_disease: disease,
        confidence_score: parseFloat(confidence),
        remedy
      })
      .select()
      .single();

    return NextResponse.json({
      disease,
      confidence,
      remedy,
      imageUrl,
      healthCheck
    });

  } catch (error) {
    console.error('Health check error:', error);
    return NextResponse.json({ error: 'Analysis failed' }, { status: 500 });
  }
}

function getDiseaseRemedy(disease: string): string {
  const remedies: Record<string, string> = {
    'Bacterial spot': 'Apply copper-based bactericide. Remove infected leaves. Improve air circulation.',
    'Early blight': 'Apply fungicide containing chlorothalonil. Practice crop rotation.',
    'Late blight': 'Apply mancozeb or copper fungicide. Remove infected plants immediately.',
    'Leaf mold': 'Improve ventilation. Apply sulfur-based fungicide.',
    'Septoria leaf spot': 'Remove infected leaves. Apply organic fungicide. Mulch around plants.',
    'Spider mites': 'Spray with neem oil or insecticidal soap. Increase humidity.',
    'Target spot': 'Apply fungicide. Improve drainage. Space plants properly.',
    'Yellow leaf curl virus': 'Remove infected plants. Control whitefly population. Use resistant varieties.',
    'Mosaic virus': 'No cure available. Remove infected plants. Control aphid vectors.',
    'Healthy': 'Crop looks healthy! Continue current care practices.'
  };

  // Find matching remedy (partial match)
  for (const [key, value] of Object.entries(remedies)) {
    if (disease.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }

  return 'Disease not recognized. Please consult an agricultural expert.';
}