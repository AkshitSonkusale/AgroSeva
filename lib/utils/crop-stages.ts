export interface CropStage {
  name: string;
  daysRange: [number, number];
  description: string;
  icon: string;
}

export const CROP_STAGES: Record<string, CropStage[]> = {
  rice: [
    { name: 'Germination', daysRange: [0, 10], description: 'Seeds sprouting', icon: '🌱' },
    { name: 'Seedling', daysRange: [11, 20], description: 'Early growth', icon: '🌿' },
    { name: 'Tillering', daysRange: [21, 45], description: 'Stem multiplication', icon: '🌾' },
    { name: 'Stem Elongation', daysRange: [46, 65], description: 'Height increase', icon: '📈' },
    { name: 'Booting', daysRange: [66, 85], description: 'Panicle development', icon: '🎋' },
    { name: 'Flowering', daysRange: [86, 100], description: 'Pollination phase', icon: '🌸' },
    { name: 'Grain Filling', daysRange: [101, 120], description: 'Grain development', icon: '🌾' },
    { name: 'Maturity', daysRange: [121, 140], description: 'Ready for harvest', icon: '✅' }
  ],
  wheat: [
    { name: 'Germination', daysRange: [0, 7], description: 'Seeds sprouting', icon: '🌱' },
    { name: 'Seedling', daysRange: [8, 20], description: 'Early growth', icon: '🌿' },
    { name: 'Tillering', daysRange: [21, 50], description: 'Stem multiplication', icon: '🌾' },
    { name: 'Stem Extension', daysRange: [51, 80], description: 'Height increase', icon: '📈' },
    { name: 'Booting', daysRange: [81, 95], description: 'Ear development', icon: '🎋' },
    { name: 'Heading', daysRange: [96, 105], description: 'Ear emergence', icon: '🌾' },
    { name: 'Flowering', daysRange: [106, 115], description: 'Pollination', icon: '🌸' },
    { name: 'Grain Filling', daysRange: [116, 135], description: 'Grain development', icon: '🌾' },
    { name: 'Maturity', daysRange: [136, 150], description: 'Ready for harvest', icon: '✅' }
  ],
  cotton: [
    { name: 'Germination', daysRange: [0, 10], description: 'Seeds sprouting', icon: '🌱' },
    { name: 'Seedling', daysRange: [11, 30], description: 'Early growth', icon: '🌿' },
    { name: 'Vegetative', daysRange: [31, 65], description: 'Leaf development', icon: '🍃' },
    { name: 'Squaring', daysRange: [66, 85], description: 'Bud formation', icon: '🟦' },
    { name: 'Flowering', daysRange: [86, 110], description: 'Bloom period', icon: '🌸' },
    { name: 'Boll Development', daysRange: [111, 145], description: 'Cotton formation', icon: '⚪' },
    { name: 'Boll Opening', daysRange: [146, 165], description: 'Cotton ready', icon: '☁️' },
    { name: 'Maturity', daysRange: [166, 180], description: 'Harvest time', icon: '✅' }
  ]
};

export function getCurrentStage(sowingDate: Date, cropType: string): CropStage | null {
  const stages = CROP_STAGES[cropType.toLowerCase()];
  if (!stages) return null;

  const today = new Date();
  const daysSinceSowing = Math.floor(
    (today.getTime() - sowingDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  for (const stage of stages) {
    if (daysSinceSowing >= stage.daysRange[0] && daysSinceSowing <= stage.daysRange[1]) {
      return stage;
    }
  }

  return stages[stages.length - 1]; // Return last stage if beyond
}

export function getStageProgress(sowingDate: Date, cropType: string): number {
  const stages = CROP_STAGES[cropType.toLowerCase()];
  if (!stages) return 0;

  const today = new Date();
  const daysSinceSowing = Math.floor(
    (today.getTime() - sowingDate.getTime()) / (1000 * 60 * 60 * 24)
  );

  const totalDays = stages[stages.length - 1].daysRange[1];
  return Math.min((daysSinceSowing / totalDays) * 100, 100);
}