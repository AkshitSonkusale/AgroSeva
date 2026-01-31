import { NextResponse } from 'next/server';

export const runtime = 'nodejs';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const disease = searchParams.get('disease');

  if (!disease) {
    return NextResponse.json({
      prevention: 'No disease provided',
    });
  }

  const query = `${disease} crop disease prevention`;

  try {
    const response = await fetch(
      `https://serpapi.com/search.json?q=${encodeURIComponent(query)}&api_key=${process.env.SERP_API_KEY}`
    );

    const data = await response.json();

    const prevention =
      data?.organic_results?.[0]?.snippet ||
      data?.organic_results?.[1]?.snippet ||
      'Prevention data not found. Consult local agriculture expert.';

    return NextResponse.json({
      disease,
      prevention,
    });
  } catch (err) {
    return NextResponse.json({
      disease,
      prevention: 'Error fetching prevention measures.',
    });
  }
}
