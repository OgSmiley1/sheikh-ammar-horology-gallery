import { motion } from 'framer-motion';
import { useLanguage } from '../contexts/LanguageContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface Story {
  id: number;
  title: { en: string; ar: string };
  story: { en: string; ar: string };
  image: string;
  videoLoop?: string;
  year: string;
  tone: 'innovation' | 'heritage' | 'craftsmanship' | 'rarity';
}

const stories: Story[] = [
  {
    id: 1,
    title: { en: 'The Dial', ar: 'الميناء' },
    story: {
      en: 'The dial presents the time and any additional indications. Its layout, finish and markers are specific to each reference.',
      ar: 'يعرض الميناء الوقت والمؤشرات الإضافية. ويختلف تصميمه وتشطيبه وعلاماته باختلاف المرجع.'
    },
    image: '/watches/rolex-daytona.jpg',
    year: '',
    tone: 'heritage',
  },
  {
    id: 2,
    title: { en: 'Sub-dials', ar: 'الموانئ الفرعية' },
    story: {
      en: 'Sub-dials provide separate indications. Depending on the calibre, they may display elapsed time, seconds or calendar information.',
      ar: 'تُستخدم الموانئ الفرعية لعرض مؤشرات مستقلة. وقد تُظهر، بحسب العيار، الزمن المقاس أو الثواني أو بيانات التقويم.'
    },
    image: '/watches/rm-26-02.jpg',
    year: '',
    tone: 'innovation',
  },
  {
    id: 3,
    title: { en: 'The Bezel', ar: 'الإطار' },
    story: {
      en: 'The bezel surrounds the crystal. It may be fixed or rotating, and on some references it serves a specific timing or measurement function.',
      ar: 'يحيط الإطار بالزجاج. وقد يكون ثابتاً أو دوّاراً، ويؤدي في بعض المراجع وظيفة مرتبطة بقياس الوقت أو غيره.'
    },
    image: '/watches/patek-5470p.jpg',
    year: '',
    tone: 'craftsmanship',
  },
  {
    id: 4,
    title: { en: 'Movement and Calibre', ar: 'الحركة والعيار' },
    story: {
      en: 'The movement is the mechanism that powers the timepiece. Calibre identifies a particular movement design and its construction.',
      ar: 'الحركة هي الآلية التي تشغّل القطعة. ويشير العيار إلى تصميم محدد للحركة وبنيتها.'
    },
    image: '/watches/fp-journe.jpg',
    year: '',
    tone: 'innovation',
  },
  {
    id: 5,
    title: { en: 'The Case', ar: 'العلبة' },
    story: {
      en: 'The case houses and protects the movement. Material, dimensions and water resistance should be recorded for each reference.',
      ar: 'تحتوي العلبة الحركة وتحميها. وتُسجّل مادتها وأبعادها ومقاومتها للماء لكل مرجع على حدة.'
    },
    image: '/watches/nautilus-5711.jpg',
    year: '',
    tone: 'rarity',
  },
];

const toneGradients = {
  innovation: 'from-blue-900/20 via-cyan-900/20 to-blue-900/20',
  heritage: 'from-amber-900/20 via-yellow-900/20 to-amber-900/20',
  craftsmanship: 'from-purple-900/20 via-pink-900/20 to-purple-900/20',
  rarity: 'from-emerald-900/20 via-teal-900/20 to-emerald-900/20',
};

export default function CollectionStories() {
  const { language } = useLanguage();
  const isRTL = language === 'ar';
  const timelineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!timelineRef.current) return;

    const cards = timelineRef.current.querySelectorAll('.story-card');
    
    cards.forEach((card, index) => {
      gsap.fromTo(
        card,
        {
          opacity: 0,
          y: 100,
          scale: 0.9,
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 80%',
            end: 'top 20%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    return () => {
      ScrollTrigger.getAll().forEach(trigger => trigger.kill());
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0a0a]" dir={isRTL ? 'rtl' : 'ltr'}>
      <Header />

      {/* Hero section */}
      <div className="relative h-[60vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#0a0a0a]/50 to-[#0a0a0a]" />
        
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1 }}
          className="relative z-10 text-center px-4"
        >
          <motion.h1
            className="text-5xl md:text-7xl font-serif text-[#f5f2e8] mb-6"
            style={{ fontFamily: 'Playfair Display, serif', letterSpacing: '0.05em' }}
          >
            {language === 'ar' ? 'تفاصيل القطعة' : 'Timepiece Details'}
          </motion.h1>
          
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5, duration: 1 }}
            className="text-xl text-[#d4af37] font-light max-w-2xl mx-auto"
          >
            {language === 'ar'
              ? 'تعريف بمكوّنات القطعة ووظائفها.'
              : 'A concise guide to the parts and functions of a timepiece.'}
          </motion.p>
        </motion.div>
      </div>

      {/* Timeline */}
      <div ref={timelineRef} className="relative max-w-7xl mx-auto px-4 py-20">
        {/* Vertical line */}
        <div className="absolute left-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-[#d4af37]/0 via-[#d4af37]/50 to-[#d4af37]/0" />

        {/* Stories */}
        <div className="space-y-32">
          {stories.map((story, index) => {
            const isLeft = index % 2 === 0;
            
            return (
              <motion.div
                key={story.id}
                className={`story-card relative flex items-center ${
                  isLeft ? 'justify-start' : 'justify-end'
                }`}
              >
                {/* Timeline dot */}
                <div className="absolute left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-[#d4af37] border-4 border-[#0a0a0a] z-10" />

                {/* Story card */}
                <div
                  className={`w-full md:w-[45%] ${isLeft ? 'md:pr-12' : 'md:pl-12'}`}
                >
                  <div
                    className={`relative rounded-lg overflow-hidden bg-gradient-to-br ${toneGradients[story.tone]}`}
                    style={{
                      backdropFilter: 'blur(20px)',
                      border: '1px solid rgba(212, 175, 55, 0.2)',
                    }}
                  >
                    {/* Video loop background (if available) */}
                    {story.videoLoop && (
                      <video
                        autoPlay
                        loop
                        muted
                        playsInline
                        className="absolute inset-0 w-full h-full object-cover opacity-20"
                      >
                        <source src={story.videoLoop} type="video/mp4" />
                      </video>
                    )}

                    <div className="relative p-8">
                      {/* Watch image */}
                      <motion.div
                        whileHover={{ scale: 1.05 }}
                        transition={{ duration: 0.3 }}
                        className="mb-6"
                      >
                        <img
                          src={story.image}
                          alt={isRTL ? story.title.ar : story.title.en}
                          className="w-full h-64 object-cover rounded-lg"
                          style={{
                            filter: 'contrast(1.1) brightness(1.05) saturate(0.9)',
                            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
                          }}
                        />
                      </motion.div>

                      {/* Title */}
                      <h3
                        className="text-3xl font-serif text-[#f5f2e8] mb-4"
                        style={{ fontFamily: 'Playfair Display, serif' }}
                      >
                        {isRTL ? story.title.ar : story.title.en}
                      </h3>

                      {/* Story text */}
                      <p className="text-[#f5f2e8]/80 leading-relaxed">
                        {isRTL ? story.story.ar : story.story.en}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <Footer />
    </div>
  );
}
