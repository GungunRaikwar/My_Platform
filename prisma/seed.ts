import "dotenv/config";
import { prisma } from "../lib/prisma";

const providers = [
  { name: "Jio", slug: "jio" },
  { name: "Airtel", slug: "airtel" },
  { name: "Vi", slug: "vi" },
  { name: "BSNL", slug: "bsnl" },
];

const samplePlans = [
  {
    id: "sample-jio-everyday-239",
    providerSlug: "jio",
    name: "Everyday data (sample)",
    price: 239,
    validityDays: 22,
    dataPerDay: "1.5 GB/day",
    totalData: "33 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-jio-popular-299",
    providerSlug: "jio",
    name: "Popular pick (sample)",
    price: 299,
    validityDays: 28,
    dataPerDay: "1.5 GB/day",
    totalData: "42 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: true,
  },
  {
    id: "sample-jio-extra-data-349",
    providerSlug: "jio",
    name: "Extra data (sample)",
    price: 349,
    validityDays: 28,
    dataPerDay: "2 GB/day",
    totalData: "56 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-airtel-everyday-299",
    providerSlug: "airtel",
    name: "Everyday data (sample)",
    price: 299,
    validityDays: 28,
    dataPerDay: "1.5 GB/day",
    totalData: "42 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-airtel-popular-349",
    providerSlug: "airtel",
    name: "Popular pick (sample)",
    price: 349,
    validityDays: 28,
    dataPerDay: "2 GB/day",
    totalData: "56 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: true,
  },
  {
    id: "sample-airtel-extra-data-399",
    providerSlug: "airtel",
    name: "Extra data (sample)",
    price: 399,
    validityDays: 28,
    dataPerDay: "2.5 GB/day",
    totalData: "70 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-vi-everyday-299",
    providerSlug: "vi",
    name: "Everyday data (sample)",
    price: 299,
    validityDays: 28,
    dataPerDay: "1.5 GB/day",
    totalData: "42 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-vi-weekend-boost-349",
    providerSlug: "vi",
    name: "Weekend data boost (sample)",
    price: 349,
    validityDays: 28,
    dataPerDay: "2 GB/day",
    totalData: "56 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: true,
  },
  {
    id: "sample-vi-extra-data-399",
    providerSlug: "vi",
    name: "Extra data (sample)",
    price: 399,
    validityDays: 28,
    dataPerDay: "2.5 GB/day",
    totalData: "70 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-bsnl-budget-199",
    providerSlug: "bsnl",
    name: "Budget data (sample)",
    price: 199,
    validityDays: 18,
    dataPerDay: "2 GB/day",
    totalData: "36 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
  {
    id: "sample-bsnl-longer-validity-239",
    providerSlug: "bsnl",
    name: "Longer validity (sample)",
    price: 239,
    validityDays: 30,
    dataPerDay: "2 GB/day",
    totalData: "60 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: true,
  },
  {
    id: "sample-bsnl-extra-data-299",
    providerSlug: "bsnl",
    name: "Extra data (sample)",
    price: 299,
    validityDays: 30,
    dataPerDay: "3 GB/day",
    totalData: "90 GB",
    calls: "Unlimited voice calls (sample)",
    sms: "100 SMS/day (sample)",
    benefits: ["Illustrative sample values; not a verified live operator offer."],
    isActive: true,
    isFeatured: false,
  },
];

async function seedRechargeData() {
  const providerIds = new Map<string, string>();

  for (const provider of providers) {
    const savedProvider = await prisma.provider.upsert({
      where: { slug: provider.slug },
      update: { name: provider.name },
      create: provider,
    });
    providerIds.set(savedProvider.slug, savedProvider.id);
  }

  for (const { providerSlug, ...plan } of samplePlans) {
    const providerId = providerIds.get(providerSlug);
    if (!providerId) {
      throw new Error(`Missing seeded provider: ${providerSlug}`);
    }

    const data = { ...plan, providerId };
    await prisma.rechargePlan.upsert({
      where: { id: plan.id },
      update: data,
      create: data,
    });
  }

  console.log(
    `Upserted ${providers.length} providers and ${samplePlans.length} sample recharge plans.`,
  );
}

seedRechargeData()
  .catch((error: unknown) => {
    const errorType = error instanceof Error ? error.name : "UnknownError";
    console.error(`Recharge data seed failed (${errorType}).`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
