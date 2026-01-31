'use client';

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function HealthCheckPage() {
  const [image, setImage] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const supabase = createClient();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      setImage(base64);
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const analyzeImage = async () => {
    if (!image) return;

    setLoading(true);
    setResult(null);

    try {
      // 1. Analyze image
      const response = await fetch('/api/analyze-crop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image }),
      });

      const analysisResult = await response.json();

      // 2. Fetch prevention measures
      const preventionRes = await fetch(
        `/api/prevention?disease=${encodeURIComponent(analysisResult.disease_name)}`
      );
      const preventionData = await preventionRes.json();

      // 3. Set result
      setResult({
        ...analysisResult,
        prevention: preventionData.prevention,
      });

      // 4. Upload image
      const fileName = `crop_${Date.now()}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('crop-images')
        .upload(fileName, decode(image), {
          contentType: 'image/jpeg',
        });

      if (uploadError) throw uploadError;

      // 5. Get public URL
      const { data: urlData } = supabase.storage
        .from('crop-images')
        .getPublicUrl(fileName);

      // 6. Save report
      const { data: { user } } = await supabase.auth.getUser();

      await supabase.from('crop_reports').insert({
        user_id: user?.id,
        image_url: urlData.publicUrl,
        disease_name: analysisResult.disease_name,
        confidence_score: analysisResult.confidence_score,
        treatment_steps: analysisResult.treatment_steps,
        is_healthy: analysisResult.is_healthy,
      });

    } catch (error) {
      console.error('Error:', error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ Convert prevention paragraph → 2–3 bullet points
  const getPreventionPoints = (text: string, maxPoints = 3): string[] => {
    return text
      .split('.')
      .map(s => s.trim())
      .filter(s => s.length > 15)
      .slice(0, maxPoints);
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Crop Health Check</h1>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center mb-6">
        <input
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
          id="crop-image"
        />
        <label htmlFor="crop-image" className="cursor-pointer">
          {preview ? (
            <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded" />
          ) : (
            <p className="text-gray-500">Click to upload crop image</p>
          )}
        </label>
      </div>

      <button
        onClick={analyzeImage}
        disabled={!image || loading}
        className="w-full bg-green-600 text-white py-3 rounded-lg disabled:opacity-50"
      >
        {loading ? 'Analyzing...' : 'Analyze Crop'}
      </button>

      {result && (
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <h2 className="font-semibold text-lg mb-2">
            {result.is_healthy ? '✅ Healthy Plant' : '⚠️ Disease Detected'}
          </h2>

          {result.disease_name && (
            <>
              <p><strong>Disease:</strong> {result.disease_name}</p>
              <p>
                <strong>Confidence:</strong>{' '}
                {(result.confidence_score * 100).toFixed(1)}%
              </p>

              {result.treatment_steps && (
                <div className="mt-2">
                  <strong>Treatment:</strong>
                  <p className="text-sm text-gray-600">
                    {result.treatment_steps}
                  </p>
                </div>
              )}

              {result.prevention && (
                <div className="mt-4 p-4 bg-green-100 rounded">
                  <strong>Preventive Measures:</strong>
                  <ul className="list-disc list-inside text-sm mt-2 space-y-1">
                    {getPreventionPoints(result.prevention).map((point, idx) => (
                      <li key={idx}>{point}.</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// Helper: base64 → Uint8Array
function decode(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}
