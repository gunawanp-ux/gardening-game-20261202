// Crops of Sunnybrook Garden: every crop is an original invention of this game,
// with its own grow time, price, favourite season and look. A crop planted in its
// favourite season sells for double, so the season calendar matters when choosing
// what to plant now and what to save for next season.
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];
export const DAYS_PER_SEASON = 10;
export const SEASON_GOAL_COINS = 120;

/** Season index (0-3) for an absolute day number (day 1 is Spring day 1). */
export function seasonOfDay(day) {
  return Math.floor((day - 1) / DAYS_PER_SEASON) % SEASONS.length;
}

/** Day inside the current season, 1-based. */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export const CROPS = {
  sunberry: {
    id: 'sunberry',
    name: 'Sunberry',
    seedCost: 4,
    sellPrice: 10,
    growDays: 3,
    season: 0,
    leaf: '#3f9e4d',
    fruit: '#ffb703',
    blurb: 'Quick golden berries. Loves Spring.',
  },
  starcarrot: {
    id: 'starcarrot',
    name: 'Starcarrot',
    seedCost: 6,
    sellPrice: 16,
    growDays: 4,
    season: 2,
    leaf: '#57a773',
    fruit: '#ff7b00',
    blurb: 'Crunchy orange stars. Loves Autumn.',
  },
  moonmelon: {
    id: 'moonmelon',
    name: 'Moonmelon',
    seedCost: 10,
    sellPrice: 28,
    growDays: 5,
    season: 1,
    leaf: '#2e7d5b',
    fruit: '#a8e6a1',
    blurb: 'Big pale melons. Loves Summer.',
  },
  emberpepper: {
    id: 'emberpepper',
    name: 'Emberpepper',
    seedCost: 8,
    sellPrice: 20,
    growDays: 4,
    season: 1,
    leaf: '#2f6b3a',
    fruit: '#e5383b',
    blurb: 'Hot red peppers. Loves Summer.',
  },
  cloudbean: {
    id: 'cloudbean',
    name: 'Cloudbean',
    seedCost: 8,
    sellPrice: 22,
    growDays: 6,
    season: 3,
    leaf: '#4c956c',
    fruit: '#f1faee',
    blurb: 'Slow fluffy beans. Loves Winter.',
  },
  frostturnip: {
    id: 'frostturnip',
    name: 'Frostturnip',
    seedCost: 5,
    sellPrice: 12,
    growDays: 3,
    season: 3,
    leaf: '#6a994e',
    fruit: '#b5838d',
    blurb: 'Hardy purple roots. Loves Winter.',
  },
};

export const CROP_LIST = [
  CROPS.sunberry,
  CROPS.starcarrot,
  CROPS.moonmelon,
  CROPS.emberpepper,
  CROPS.cloudbean,
  CROPS.frostturnip,
];

/** Sell price of one unit, doubled when the crop's favourite season is today. */
export function sellPriceOf(crop, day) {
  return seasonOfDay(day) === crop.season ? crop.sellPrice * 2 : crop.sellPrice;
}

/** Growth stage 0..3 from progress (0..growDays). */
export function growthStage(crop, progress) {
  if (progress >= crop.growDays) return 3;
  if (progress >= Math.ceil(crop.growDays * 0.66)) return 2;
  if (progress >= 1) return 1;
  return 0;
}
