/**
 * Shared constants for the Sheikh Ammar Horology Gallery
 * Includes bilingual content, branding, and configuration
 */

export const SITE_CONFIG = {
  titleEn: "Sheikh Ammar bin Humaid Al Nuaimi - Royal Horology Collection",
  titleAr: "الشيخ عمار بن حميد النعيمي — أرشيف الساعات",
  descriptionEn: "Explore the extraordinary watch collection of His Highness Sheikh Ammar bin Humaid Al Nuaimi, Crown Prince of Ajman, featuring rare timepieces from the world's finest watchmakers.",
  descriptionAr: "أرشيف متحفي يستعرض نماذج من عالم الساعات الرفيعة، ويربط بين التصميم والهندسة والحرفة، في سياق بصري وتحريري يراعي دقة الوصف والتوثيق.",
} as const;

export const SHEIKH_INFO = {
  nameEn: "Sheikh Ammar bin Humaid Al Nuaimi",
  nameAr: "الشيخ عمار بن حميد النعيمي",
  titleEn: "Crown Prince of Ajman",
  titleAr: "ولي عهد إمارة عجمان",
  bioEn: "His Highness Sheikh Ammar bin Humaid Al Nuaimi is the Crown Prince of Ajman and Chairman of the Ajman Executive Council. A visionary leader and passionate collector of haute horlogerie, his collection represents some of the finest and rarest timepieces ever created.",
  bioAr: "سمو الشيخ عمار بن حميد النعيمي هو ولي عهد إمارة عجمان ورئيس المجلس التنفيذي للإمارة. ويقدّم هذا الأرشيف عرضاً منظماً لمواد وصور وقطع مرتبطة بعالم الساعات، مع عناية خاصة بدقة الوصف وسلامة الإسناد.",
} as const;

export const NAV_ITEMS = {
  home: { en: "Home", ar: "الرئيسية" },
  collection: { en: "Collection", ar: "المجموعة" },
  sheikhGallery: { en: "Sheikh with Watches", ar: "صور سموّه مع الساعات" },
  brands: { en: "Brands", ar: "دور صناعة الساعات" },
  about: { en: "About", ar: "عن سموه" },
  admin: { en: "Admin", ar: "لوحة التحكم" },
} as const;

export const COLLECTION_INTRO = {
  titleEn: "A Legacy of Horological Excellence",
  titleAr: "مختارات من فن صناعة الساعات الرفيعة",
  descriptionEn: "This curated collection showcases over 30 exceptional timepieces from the world's most prestigious watchmakers, including Patek Philippe, Richard Mille, F.P. Journe, Audemars Piguet, and Rolex. Each watch tells a story of craftsmanship, innovation, and timeless elegance.",
  descriptionAr: "تأخذ هذه المساحة زائرها في جولة بين نماذج من دور صناعة الساعات، حيث يلتقي الابتكار الهندسي بدقة الصنعة وثراء التفاصيل.",
} as const;

export const WATCH_CATEGORIES = {
  complications: { en: "Complications", ar: "التعقيدات الساعية" },
  material: { en: "Material", ar: "المادة" },
  movement: { en: "Movement", ar: "الحركة" },
  caseSize: { en: "Case Size", ar: "قياس العلبة" },
  dialColor: { en: "Dial Color", ar: "لون الميناء" },
  waterResistance: { en: "Water Resistance", ar: "مقاومة الماء" },
  powerReserve: { en: "Power Reserve", ar: "احتياطي الطاقة" },
  limitedEdition: { en: "Limited Edition", ar: "إصدار محدود" },
  yearReleased: { en: "Year Released", ar: "سنة الإصدار" },
  retailPrice: { en: "Retail Price", ar: "سعر التجزئة" },
  marketValue: { en: "Market Value", ar: "القيمة السوقية" },
  rarity: { en: "Rarity", ar: "الندرة" },
} as const;

export const ADMIN_CONFIG = {
  username: "Moatg_123",
  // Password: Smile@123 (hashed at server startup via ensureAdminUser migration)
} as const;

export const COLORS = {
  primary: "#C9A961", // Royal Gold
  secondary: "#A67C52", // Deep Bronze
  accent: "#D4B896", // Warm Beige
  dark: "#1a1a1a", // Deep Black
  light: "#F5F0E8", // Cream
} as const;

export const ARABIC_FONT = "'Noto Naskh Arabic', 'Amiri', serif";
export const ENGLISH_FONT = "'Playfair Display', 'Cormorant Garamond', serif";

export type Language = "en" | "ar";
