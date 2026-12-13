/**
 * Shared constants for the Sheikh Ammar Horology Gallery
 * Includes bilingual content, branding, and configuration
 */

export const SITE_CONFIG = {
  titleEn: "Sheikh Ammar bin Humaid Al Nuaimi | The Art of Time",
  titleAr: "الشيخ عمار بن حميد النعيمي — أرشيف الساعات",
  descriptionEn: "An archive of photographs, selected timepieces and horological references related to His Highness Sheikh Ammar bin Humaid Al Nuaimi.",
  descriptionAr: "أرشيف يضم صوراً ومواد وبيانات متصلة بسمو الشيخ عمار بن حميد النعيمي وعالم صناعة الساعات.",
} as const;

export const SHEIKH_INFO = {
  nameEn: "Sheikh Ammar bin Humaid Al Nuaimi",
  nameAr: "الشيخ عمار بن حميد النعيمي",
  titleEn: "Crown Prince of Ajman",
  titleAr: "ولي عهد إمارة عجمان",
  bioEn: "His Highness Sheikh Ammar bin Humaid Al Nuaimi is the Crown Prince of Ajman and Chairman of the Ajman Executive Council.",
  bioAr: "سمو الشيخ عمار بن حميد النعيمي هو ولي عهد إمارة عجمان ورئيس المجلس التنفيذي للإمارة.",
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
  titleEn: "The Art of Time",
  titleAr: "فن الوقت",
  descriptionEn: "An archive of selected timepieces, with their references, specifications and details of construction.",
  descriptionAr: "يعرض الأرشيف قطعاً مختارة، مع مراجعها ومواصفاتها وتفاصيل صناعتها.",
} as const;

export const WATCH_CATEGORIES = {
  complications: { en: "Complications", ar: "التعقيدات الساعية" },
  subdial: { en: "Sub-dial", ar: "الميناء الفرعي" },
  bezel: { en: "Bezel", ar: "الإطار" },
  crown: { en: "Crown", ar: "التاج" },
  hands: { en: "Hands", ar: "العقارب" },
  indices: { en: "Dial Markers", ar: "علامات الميناء" },
  bracelet: { en: "Bracelet", ar: "السوار" },
  strap: { en: "Strap", ar: "الحزام" },
  caseback: { en: "Case Back", ar: "ظهر العلبة" },
  crystal: { en: "Crystal", ar: "الزجاج" },
  calibre: { en: "Calibre", ar: "العيار" },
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
