export type Provider = {
  name: string;
  monogram: string;
  description: string;
  className: string;
  published: boolean;
};

export const providers: Provider[] = [
  {
    name: "Jio",
    monogram: "J",
    description: "Explore prepaid offers",
    className: "provider-jio",
    published: true,
  },
  {
    name: "Airtel",
    monogram: "A",
    description: "Explore prepaid offers",
    className: "provider-airtel",
    published: true,
  },
  {
    name: "Vi",
    monogram: "Vi",
    description: "Explore prepaid offers",
    className: "provider-vi",
    published: true,
  },
  {
    name: "BSNL",
    monogram: "B",
    description: "Explore prepaid offers",
    className: "provider-bsnl",
    published: true,
  },
];

export type MediaItem = {
  id: string;
  slug: string;
  title: string;
  genre: string;
  year: string;
  description: string;
  synopsis: string;
  artClass: string;
  type: "Movie" | "Series";
  duration?: string;
  seasons?: {
    name: string;
    episodeCount: number;
    episodeTitles: string[];
  }[];
  published: boolean;
};

export const featuredMovies: MediaItem[] = [
  {
    id: "neon-frontier",
    slug: "neon-frontier",
    title: "Neon Frontier",
    genre: "Sci-Fi · Adventure",
    year: "2025",
    description: "A new horizon is closer than it seems.",
    synopsis:
      "A quiet signal from beyond the mapped frontier sends a small research crew into a journey that changes their idea of home.",
    artClass: "art-neon",
    type: "Movie",
    duration: "1 hr 52 min",
    published: true,
  },
  {
    id: "quiet-current",
    slug: "the-quiet-current",
    title: "The Quiet Current",
    genre: "Drama · Mystery",
    year: "2024",
    description: "Some secrets travel with the tide.",
    synopsis:
      "Returning to the harbour town where she grew up, a marine surveyor finds a decades-old mystery woven into the changing shoreline.",
    artClass: "art-current",
    type: "Movie",
    duration: "1 hr 46 min",
    published: true,
  },
  {
    id: "golden-hour",
    slug: "golden-hour",
    title: "Golden Hour",
    genre: "Romance · Drama",
    year: "2025",
    description: "A chance meeting, a city full of light.",
    synopsis:
      "Two strangers meet on a long evening walk and discover that the most unexpected detours can point toward a new beginning.",
    artClass: "art-golden",
    type: "Movie",
    duration: "1 hr 39 min",
    published: true,
  },
  {
    id: "last-signal",
    slug: "last-signal",
    title: "Last Signal",
    genre: "Thriller · Action",
    year: "2024",
    description: "One message changes everything.",
    synopsis:
      "A late-night radio host receives a transmission that should not exist, then races to find its source before the signal fades.",
    artClass: "art-signal",
    type: "Movie",
    duration: "1 hr 58 min",
    published: true,
  },
];

export const sampleSeries: MediaItem[] = [
  {
    id: "small-hours",
    slug: "small-hours",
    title: "Small Hours",
    genre: "Comedy · Drama",
    year: "2025",
    description: "Big plans, tiny apartment, great friends.",
    synopsis:
      "Four friends share a tiny city apartment, big ambitions, and the sort of everyday chaos that makes a place feel like home.",
    artClass: "art-hours",
    type: "Series",
    seasons: [
      {
        name: "Season 1",
        episodeCount: 3,
        episodeTitles: ["The Spare Key", "Room for One More", "Sunday, Eventually"],
      },
    ],
    published: true,
  },
  {
    id: "north-line",
    slug: "the-north-line",
    title: "The North Line",
    genre: "Thriller · Mystery",
    year: "2024",
    description: "Every stop holds a different story.",
    synopsis:
      "A conductor on a remote northern train begins to notice the same passenger boarding at stations that no longer appear on the timetable.",
    artClass: "art-north",
    type: "Series",
    seasons: [
      {
        name: "Season 1",
        episodeCount: 3,
        episodeTitles: ["Platform Zero", "The Night Car", "Last Stop North"],
      },
      {
        name: "Season 2",
        episodeCount: 2,
        episodeTitles: ["A Familiar Face", "The Return Ticket"],
      },
    ],
    published: true,
  },
  {
    id: "parallel",
    slug: "parallel",
    title: "Parallel",
    genre: "Sci-Fi · Drama",
    year: "2025",
    description: "What if the other choice was waiting?",
    synopsis:
      "An architect testing a new city model discovers a familiar street that seems to belong to a life she never lived.",
    artClass: "art-parallel",
    type: "Series",
    seasons: [
      {
        name: "Season 1",
        episodeCount: 3,
        episodeTitles: ["The Other Door", "Second Draft", "A City Between"],
      },
    ],
    published: true,
  },
  {
    id: "after-rain",
    slug: "after-the-rain",
    title: "After the Rain",
    genre: "Romance · Drama",
    year: "2024",
    description: "A fresh start in a familiar place.",
    synopsis:
      "After moving back to her hometown, a community gardener reconnects with old friends and helps turn an empty lot into a shared garden.",
    artClass: "art-rain",
    type: "Series",
    seasons: [
      {
        name: "Season 1",
        episodeCount: 3,
        episodeTitles: ["First Rain", "Open Ground", "Things Take Root"],
      },
    ],
    published: true,
  },
];

export const allMedia = [...featuredMovies, ...sampleSeries];

export const features = [
  {
    number: "01",
    icon: "↔",
    title: "Smart recharge comparison",
    description:
      "See sample mobile offers side by side and make a more informed choice.",
    className: "feature-blue",
  },
  {
    number: "02",
    icon: "▶",
    title: "Movies and web series",
    description:
      "Discover original sample titles across genres, all in one easy-to-browse place.",
    className: "feature-violet",
  },
  {
    number: "03",
    icon: "♡",
    title: "A personal watchlist",
    description:
      "Save sample titles to a watchlist stored in this browser.",
    className: "feature-peach",
  },
];

export type RechargePlan = {
  id: string;
  provider: string;
  price: number;
  validityDays: number;
  dailyDataGb: number;
  calling: string;
  smsPerDay: number;
  label: string;
  published: boolean;
};

export const samplePlans: RechargePlan[] = [
  {
    id: "jio-everyday-239",
    provider: "Jio",
    price: 239,
    validityDays: 22,
    dailyDataGb: 1.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Everyday data",
    published: true,
  },
  {
    id: "jio-plus-299",
    provider: "Jio",
    price: 299,
    validityDays: 28,
    dailyDataGb: 1.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Popular pick",
    published: true,
  },
  {
    id: "jio-max-349",
    provider: "Jio",
    price: 349,
    validityDays: 28,
    dailyDataGb: 2,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Extra data",
    published: true,
  },
  {
    id: "airtel-everyday-299",
    provider: "Airtel",
    price: 299,
    validityDays: 28,
    dailyDataGb: 1.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Everyday data",
    published: true,
  },
  {
    id: "airtel-plus-349",
    provider: "Airtel",
    price: 349,
    validityDays: 28,
    dailyDataGb: 2,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Popular pick",
    published: true,
  },
  {
    id: "airtel-max-399",
    provider: "Airtel",
    price: 399,
    validityDays: 28,
    dailyDataGb: 2.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Extra data",
    published: true,
  },
  {
    id: "vi-everyday-299",
    provider: "Vi",
    price: 299,
    validityDays: 28,
    dailyDataGb: 1.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Everyday data",
    published: true,
  },
  {
    id: "vi-plus-349",
    provider: "Vi",
    price: 349,
    validityDays: 28,
    dailyDataGb: 2,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Weekend data boost",
    published: true,
  },
  {
    id: "vi-max-399",
    provider: "Vi",
    price: 399,
    validityDays: 28,
    dailyDataGb: 2.5,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Extra data",
    published: true,
  },
  {
    id: "bsnl-everyday-199",
    provider: "BSNL",
    price: 199,
    validityDays: 18,
    dailyDataGb: 2,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Budget data",
    published: true,
  },
  {
    id: "bsnl-plus-239",
    provider: "BSNL",
    price: 239,
    validityDays: 30,
    dailyDataGb: 2,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Longer validity",
    published: true,
  },
  {
    id: "bsnl-max-299",
    provider: "BSNL",
    price: 299,
    validityDays: 30,
    dailyDataGb: 3,
    calling: "Unlimited voice",
    smsPerDay: 100,
    label: "Extra data",
    published: true,
  },
];

export const mediaGenres = [
  "Action",
  "Adventure",
  "Comedy",
  "Drama",
  "Mystery",
  "Romance",
  "Sci-Fi",
  "Thriller",
];
