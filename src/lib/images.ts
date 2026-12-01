export const GENERATED_IMAGES: Record<string, string> = {
  hero: '/src/assets/images/hero_coastal_journey_1796106435527.jpg',
  kyoto: '/src/assets/images/dest_kyoto_sanctuary_1796106436214.jpg',
  queenstown: '/src/assets/images/dest_queenstown_alpine_1796106436613.jpg',
  lisbon: '/src/assets/images/dest_lisbon_coast_1796106437158.jpg',
  banff: '/src/assets/images/dest_banff_emerald_1796106437229.jpg',
  bali: '/src/assets/images/dest_bali_ubud_1796106437820.jpg',
};

export function getDestinationImageUrl(imageKey: string): string {
  return GENERATED_IMAGES[imageKey] || GENERATED_IMAGES.hero;
}
