import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { trpc } from "@/lib/trpc";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Link } from "wouter";
import { ChevronLeft, ChevronRight, Clock } from "lucide-react";

export default function SheikhGallery() {
  const { language } = useLanguage();
  const [currentIndex, setCurrentIndex] = useState(0);

  const { data: allPhotos } = trpc.sheikhPhotos.getAll.useQuery();
  const { data: allWatches } = trpc.watches.getAll.useQuery();
  const { data: allBrands } = trpc.brands.getAll.useQuery();

  // Photos that have a watchId association
  const photosWithWatches = (allPhotos || []).filter((p) => p.watchId);
  // Photos without a watch link
  const photosGeneral = (allPhotos || []).filter((p) => !p.watchId);
  const allDisplay = [...photosWithWatches, ...photosGeneral];

  const currentPhoto = allDisplay[currentIndex] ?? null;
  const linkedWatch = currentPhoto?.watchId
    ? allWatches?.find((w) => w.id === currentPhoto.watchId)
    : null;
  const linkedBrand = linkedWatch
    ? allBrands?.find((b) => b.id === linkedWatch.brandId)
    : null;

  const prev = () => setCurrentIndex((i) => (i - 1 + allDisplay.length) % allDisplay.length);
  const next = () => setCurrentIndex((i) => (i + 1) % allDisplay.length);

  // Static gallery items showcasing the collection (shown when no DB photos)
  const staticGalleryItems = [
    {
      imageUrl: "/images/sheikh/IMG_7787(1).png",
      captionEn: "Archive photograph of His Highness Sheikh Ammar bin Humaid Al Nuaimi.",
      captionAr: "صورة أرشيفية لسمو الشيخ عمار بن حميد النعيمي.",
      watchNameEn: "",
      watchNameAr: "",
      brandEn: "",
      brandAr: "",
      price: null,
      rarity: "",
      slug: undefined,
      brandSlug: undefined,
    },
    {
      imageUrl: "/images/sheikh/IMG_7788(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7789(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7791(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7792(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7794(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/sheikh-world-time-5527g.jpg",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/sheikh-rm65-01.jpg",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7798(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    },
    {
      imageUrl: "/images/sheikh/IMG_7799(1).png",
      captionEn: "Archive photograph. Identification of any visible timepiece is included only when supported by a verified reference.",
      captionAr: "صورة أرشيفية. لا تُحدّد القطعة الظاهرة أو تُنسب إلى مرجع بعينه إلا عند توافر توثيق موثوق.",
    }
  ];

  const hasDBPhotos = allDisplay.length > 0;
  const displayItems = hasDBPhotos
    ? allDisplay.map((p) => {
        const w = allWatches?.find((w) => w.id === p.watchId);
        const b = w ? allBrands?.find((b) => b.id === w.brandId) : null;
        return {
          imageUrl: p.imageUrl,
          captionEn: p.captionEn || "",
          captionAr: p.captionAr || "",
          watchNameEn: w ? w.nameEn : "",
          watchNameAr: w ? (w.nameAr || w.nameEn) : "",
          brandEn: b ? b.nameEn : "",
          brandAr: b ? (b.nameAr || b.nameEn) : "",
          price: w?.marketValue || null,
          rarity: w?.rarity || "",
          slug: w?.slug,
          brandSlug: b?.slug,
        };
      })
    : staticGalleryItems;

  const current = displayItems[currentIndex] ?? displayItems[0];
  const total = displayItems.length;

  return (
    <div className="min-h-screen bg-background">
      <Header />

      {/* Hero Banner */}
      <section className="pt-36 pb-14 px-4 text-center">
        <div className="container max-w-4xl mx-auto">
          <p className="text-[11px] text-gold-500 font-semibold tracking-[0.45em] uppercase mb-5">
            {language === "ar" ? "أرشيف الصور" : "PHOTO ARCHIVE"}
          </p>
          <div className="flex items-center justify-center gap-4 mb-7">
            <div className="h-px w-14 bg-gradient-to-r from-transparent to-gold-500/50" />
            <div className="w-1.5 h-1.5 rounded-full bg-gold-500/65 rotate-45" />
            <div className="h-px w-14 bg-gradient-to-l from-transparent to-gold-500/50" />
          </div>
          <h1
            className="text-[#f5f2e8] mb-5"
            style={{
              fontFamily: "Playfair Display, Georgia, serif",
              fontSize: "clamp(2.5rem, 7vw, 5rem)",
              fontWeight: 600,
              lineHeight: 1.1,
              letterSpacing: "-0.015em",
            }}
          >
            {language === "ar" ? "صور من الأرشيف" : "From the Archive"}
          </h1>
          <p className="text-[#f5f2e8]/55 text-lg leading-relaxed max-w-2xl mx-auto">
            {language === "ar"
              ? "صور من الأرشيف. تُذكر بيانات أي timepiece عند توافر مرجع موثوق."
              : "Photographs from the archive. Timepiece details are included only when supported by a verified reference."}
          </p>
        </div>
      </section>

      {/* Main Carousel */}
      <section className="py-8 px-4">
        <div className="container max-w-6xl mx-auto">
          <div className="relative rounded-2xl overflow-hidden" style={{ background: "rgba(17,20,26,0.6)", border: "1px solid rgba(212,175,55,0.15)", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
            {/* Counter */}
            <div className="absolute top-4 left-4 z-10 bg-black/60 backdrop-blur-sm px-4 py-2 rounded-full border border-gold-500/30">
              <span className="text-gold-500 text-sm font-bold">
                {currentIndex + 1} / {total}
              </span>
            </div>

            <div className={`flex flex-col ${language === "ar" ? "lg:flex-row-reverse" : "lg:flex-row"} min-h-[500px]`}>
              {/* Image */}
              <div className="relative overflow-hidden min-h-[350px] lg:min-h-[500px] lg:w-[55%]">
                {current?.imageUrl ? (
                  <img
                    src={current.imageUrl}
                    alt={language === "ar" ? current.captionAr : current.captionEn}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center" style={{ background: "rgba(10,10,10,0.8)" }}>
                    <Clock className="w-24 h-24 text-gold-500/30" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/40 pointer-events-none" />
              </div>

              {/* Info Panel */}
              <div className="flex flex-col justify-center p-8 lg:p-12 space-y-6 lg:w-[45%]">
                {/* Brand */}
                {(current?.brandEn || current?.brandAr) && (
                  <div>
                    {(current as any).brandSlug ? (
                      <Link href={`/collection/${(current as any).brandSlug}`} className="text-gold-500 hover:text-gold-400 transition-colors text-sm font-semibold tracking-widest uppercase">
                        {language === "ar" ? (current.brandAr || current.brandEn) : current.brandEn}
                      </Link>
                    ) : (
                      <span className="text-gold-500 text-sm font-semibold tracking-widest uppercase">
                        {language === "ar" ? (current.brandAr || current.brandEn) : current.brandEn}
                      </span>
                    )}
                  </div>
                )}

                {/* Watch Name */}
                {(current?.watchNameEn || current?.watchNameAr) && (
                  <div>
                    {(current as any).slug ? (
                      <Link href={`/watch/${(current as any).slug}`} className="block">
                        <h2
                          className="text-[#f5f2e8] hover:text-gold-400 transition-colors"
                          style={{
                            fontFamily: "Playfair Display, Georgia, serif",
                            fontSize: "clamp(1.5rem, 3vw, 2.25rem)",
                            fontWeight: 600,
                            lineHeight: 1.2,
                          }}
                        >
                          {language === "ar" ? (current.watchNameAr || current.watchNameEn) : current.watchNameEn}
                        </h2>
                      </Link>
                    ) : (
                      <h2
                        className="text-[#f5f2e8]"
                        style={{
                          fontFamily: "Playfair Display, Georgia, serif",
                          fontSize: "clamp(1.5rem, 3vw, 2.25rem)",
                          fontWeight: 600,
                          lineHeight: 1.2,
                        }}
                      >
                        {language === "ar" ? (current.watchNameAr || current.watchNameEn) : current.watchNameEn}
                      </h2>
                    )}
                  </div>
                )}

                {/* Caption */}
                {(current?.captionEn || current?.captionAr) && (
                  <p className="text-[#f5f2e8]/65 text-base leading-relaxed">
                    {language === "ar" ? (current.captionAr || current.captionEn) : (current.captionEn || current.captionAr)}
                  </p>
                )}

                {/* View Details Button */}
                {(current as any).slug && (
                  <Link href={`/watch/${(current as any).slug}`} className="inline-flex items-center gap-2 bg-gold-500/10 hover:bg-gold-500/20 border border-gold-500/40 hover:border-gold-500 text-gold-500 px-6 py-3 rounded-lg transition-all duration-300 font-semibold w-fit">
                    {language === "ar" ? "عرض التفاصيل الكاملة" : "View Full Details"}
                    {language === "ar" ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </Link>
                )}
              </div>
            </div>

            {/* Navigation Arrows */}
            {total > 1 && (
              <>
                <button
                  onClick={prev}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-gold-500/20 border border-gold-500/30 hover:border-gold-500 rounded-full flex items-center justify-center text-gold-500 transition-all z-10"
                  aria-label="Previous"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={next}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/60 hover:bg-gold-500/20 border border-gold-500/30 hover:border-gold-500 rounded-full flex items-center justify-center text-gold-500 transition-all z-10"
                  aria-label="Next"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}
          </div>

          {/* Dot indicators */}
          {total > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {displayItems.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentIndex(i)}
                  className={`w-2 h-2 rounded-full transition-all duration-300 ${
                    i === currentIndex ? "bg-gold-500 w-6" : "bg-gray-600 hover:bg-gray-400"
                  }`}
                  aria-label={`Slide ${i + 1}`}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Collection Highlights */}
      <section className="py-16 px-4">
        <div className="container max-w-6xl mx-auto">
          <h2 className="text-2xl font-bold text-gold-500 mb-8 text-center">
            {language === "ar" ? "مجموعة ملكية" : "Royal Collection Highlights"}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <TrendingUp className="w-8 h-8" />,
                titleEn: "Portfolio Value",
                titleAr: "قيمة المحفظة",
                valueEn: "$5,000,000+",
                valueAr: "أكثر من ٥,٠٠٠,٠٠٠ $",
                descEn: "Estimated total collection market value",
                descAr: "القيمة السوقية التقديرية للمجموعة الكاملة",
              },
              {
                icon: <Award className="w-8 h-8" />,
                titleEn: "Deep Expertise",
                titleAr: "خبرة عميقة",
                valueEn: "30 Timepieces",
                valueAr: "30 ساعة فاخرة",
                descEn: "Comprehensive knowledge of each piece's history and value",
                descAr: "معرفة شاملة بتاريخ وقيمة كل ساعة",
              },
              {
                icon: <Clock className="w-8 h-8" />,
                titleEn: "Exceptional Taste",
                titleAr: "تقدير استثنائي",
                valueEn: "Ultra Rare Pieces",
                valueAr: "قطع نادرة للغاية",
                descEn: "Investments that grow in value over time",
                descAr: "استثمارات تزداد قيمتها بمرور الوقت",
              },
            ].map((item, i) => (
              <div key={i} className="rounded-xl p-6 text-center transition-all duration-300" style={{ background: "rgba(17,20,26,0.5)", border: "1px solid rgba(212,175,55,0.12)" }}>
                <div className="text-gold-500 flex justify-center mb-4">{item.icon}</div>
                <p className="text-[10px] text-[#f5f2e8]/30 uppercase tracking-[0.3em] mb-2">
                  {language === "ar" ? item.titleAr : item.titleEn}
                </p>
                <p className="text-xl font-semibold text-[#f5f2e8]/80 mb-2" style={{ fontFamily: "Playfair Display, Georgia, serif" }}>
                  {language === "ar" ? item.valueAr : item.valueEn}
                </p>
                <p className="text-[#f5f2e8]/40 text-sm">
                  {language === "ar" ? item.descAr : item.descEn}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
