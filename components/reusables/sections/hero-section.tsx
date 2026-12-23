"use client";

import { useState, useRef, useEffect } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination, EffectFade } from "swiper/modules";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, Phone, ChevronLeft, ChevronRight, Pause } from "lucide-react";
import "swiper/css";
import "swiper/css/pagination";
import "swiper/css/effect-fade";
import Link from "next/link";
import Image from "next/image";
import { formatUniversalPhoneNumber } from "@/helpers/formatPhoneNumber";
import companyData from "@/data/company";
import { getSiteContent } from "@/lib/firebase/content";
import { SiteContent, DEFAULT_SITE_CONTENT } from "@/types/content";
import { sanitizeRichTextHtml } from "@/lib/sanitize-rich-text";

export default function HeroSection() {
  const [, setActiveIndex] = useState(0);
  const [currentRealIndex, setCurrentRealIndex] = useState(0);
  const [contentIsVisible, setContentIsVisible] = useState(true);
  const isAnimatingRef = useRef(false);
  const swiperRef = useRef<any>(null);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [isEditorPaused, setIsEditorPaused] = useState(false);
  const [isInVisualEditMode, setIsInVisualEditMode] = useState(false);
  const [isHoveredInEdit, setIsHoveredInEdit] = useState(false);

  useEffect(() => {
    getSiteContent().then(setSiteContent);

    const handleUpdate = (e: any) => {
      if (e.detail) setSiteContent(e.detail);
    };
    const handleEditorPause = (e: any) => {
      setIsEditorPaused(Boolean(e?.detail?.paused));
      if (e?.detail?.editMode !== undefined) {
        setIsInVisualEditMode(Boolean(e.detail.editMode));
      }
    };

    if (typeof document !== "undefined") {
      if (document.body.hasAttribute("data-visual-editing-paused")) {
        setIsEditorPaused(true);
      }
      if (document.body.hasAttribute("data-visual-editing")) {
        setIsInVisualEditMode(true);
      }
    }

    window.addEventListener("osvid_content_updated", handleUpdate);
    window.addEventListener("osvid_hero_editor_state", handleEditorPause);
    return () => {
      window.removeEventListener("osvid_content_updated", handleUpdate);
      window.removeEventListener("osvid_hero_editor_state", handleEditorPause);
    };
  }, []);

  const shouldPauseSlideshow = isEditorPaused || isHoveredInEdit || isInVisualEditMode;

  useEffect(() => {
    const swiper = swiperRef.current;
    if (!swiper?.autoplay) return;
    if (shouldPauseSlideshow) {
      swiper.autoplay.stop();
    } else {
      swiper.autoplay.start();
    }
  }, [shouldPauseSlideshow]);

  const goToSlide = (targetIdx: number) => {
    const safeIdx = ((targetIdx % slides.length) + slides.length) % slides.length;
    const swiper = swiperRef.current;
    if (swiper) {
      if (typeof swiper.slideToLoop === "function") {
        swiper.slideToLoop(safeIdx);
      } else if (typeof swiper.slideTo === "function") {
        swiper.slideTo(safeIdx);
      }
    }
    setActiveIndex(safeIdx);
    setCurrentRealIndex(safeIdx);
    setContentIsVisible(true);
  };

  const getSlideElementId = (
    slideIdx: number,
    part: "badge" | "heading" | "caption" | "primary-btn"
  ) => (slideIdx === 0 ? `hero-${part}` : `hero-slide-${slideIdx}-${part}`);

  const slides = [
    {
      index: 0,
      image: "/images/bgs/new-hero-2.webp",
      badgeId: getSlideElementId(0, "badge"),
      headingId: getSlideElementId(0, "heading"),
      captionId: getSlideElementId(0, "caption"),
      primaryBtnId: getSlideElementId(0, "primary-btn"),
      badgeOverride: siteContent.elements?.[getSlideElementId(0, "badge")],
      headingOverride: siteContent.elements?.[getSlideElementId(0, "heading")],
      captionOverride: siteContent.elements?.[getSlideElementId(0, "caption")],
      primaryBtnOverride: siteContent.elements?.[getSlideElementId(0, "primary-btn")],
      heading:
        siteContent.elements?.[getSlideElementId(0, "heading")]?.text ||
        `${siteContent.hero.titlePrimary} ${siteContent.hero.titleSecondary}`,
      tagline:
        siteContent.elements?.[getSlideElementId(0, "badge")]?.text ||
        siteContent.hero.badge,
      caption:
        siteContent.elements?.[getSlideElementId(0, "caption")]?.text ||
        siteContent.hero.description,
      ctaText:
        siteContent.elements?.[getSlideElementId(0, "primary-btn")]?.text ||
        siteContent.hero.primaryButtonText,
      ctaLink: siteContent.hero.primaryButtonLink,
    },
    {
      index: 1,
      image: "/images/bgs/new-hero.webp",
      badgeId: getSlideElementId(1, "badge"),
      headingId: getSlideElementId(1, "heading"),
      captionId: getSlideElementId(1, "caption"),
      primaryBtnId: getSlideElementId(1, "primary-btn"),
      badgeOverride: siteContent.elements?.[getSlideElementId(1, "badge")],
      headingOverride: siteContent.elements?.[getSlideElementId(1, "heading")],
      captionOverride: siteContent.elements?.[getSlideElementId(1, "caption")],
      primaryBtnOverride: siteContent.elements?.[getSlideElementId(1, "primary-btn")],
      heading:
        siteContent.elements?.[getSlideElementId(1, "heading")]?.text ||
        "Engineered for Durability, Designed for Beauty",
      tagline:
        siteContent.elements?.[getSlideElementId(1, "badge")]?.text ||
        "Commercial & Residential Excellence",
      caption:
        siteContent.elements?.[getSlideElementId(1, "caption")]?.text ||
        "From polished concrete to decorative Increte floors, our solutions combine aesthetics with unmatched performance.",
      ctaText:
        siteContent.elements?.[getSlideElementId(1, "primary-btn")]?.text ||
        siteContent.hero.secondaryButtonText ||
        "See Our Portfolio",
      ctaLink: siteContent.hero.secondaryButtonLink || "/portfolio",
    },
    {
      index: 2,
      image: "/images/ceramic-flooring.jpg",
      badgeId: getSlideElementId(2, "badge"),
      headingId: getSlideElementId(2, "heading"),
      captionId: getSlideElementId(2, "caption"),
      primaryBtnId: getSlideElementId(2, "primary-btn"),
      badgeOverride: siteContent.elements?.[getSlideElementId(2, "badge")],
      headingOverride: siteContent.elements?.[getSlideElementId(2, "heading")],
      captionOverride: siteContent.elements?.[getSlideElementId(2, "caption")],
      primaryBtnOverride: siteContent.elements?.[getSlideElementId(2, "primary-btn")],
      heading:
        siteContent.elements?.[getSlideElementId(2, "heading")]?.text ||
        "Innovation in Every Surface We Touch",
      tagline:
        siteContent.elements?.[getSlideElementId(2, "badge")]?.text ||
        "25+ Years of Industry Leadership",
      caption:
        siteContent.elements?.[getSlideElementId(2, "caption")]?.text ||
        "Join the thousands of satisfied clients who trust OSVID for their most demanding surface application projects.",
      ctaText:
        siteContent.elements?.[getSlideElementId(2, "primary-btn")]?.text ||
        "Discover Our Process",
      ctaLink: "/about",
    },
  ];

  // Animation timing constants
  const SWIPER_FADE_SPEED = 1200;
  const CONTENT_EXIT_DURATION = 400;
  const CONTENT_ENTRANCE_DELAY = 300;
  const CONTENT_ANIMATION_DURATION = 800;
  const AUTOPLAY_DELAY = 8000;

  // Animation variants
  const textVariants = {
    initial: { opacity: 0, y: 40 },
    animate: {
      opacity: 1,
      y: 0,
      transition: {
        duration: CONTENT_ANIMATION_DURATION / 1000,
        ease: [0.16, 0.77, 0.47, 0.97] as const, // Custom easing for a more dynamic feel
      },
    },
    exit: {
      opacity: 0,
      y: -20,
      transition: {
        duration: CONTENT_EXIT_DURATION / 1000,
        ease: "easeOut" as const,
      },
    },
  };

  const overlayVariants = {
    initial: { opacity: 0 },
    animate: {
      opacity: 1,
      transition: { duration: SWIPER_FADE_SPEED / 1000, ease: "easeOut" as const },
    },
    exit: {
      opacity: 0,
      transition: { duration: SWIPER_FADE_SPEED / 1000, ease: "easeIn" as const },
    },
  };

  const handleSlideChange = (swiper: { realIndex: number }) => {
    setActiveIndex(swiper.realIndex);
    if (shouldPauseSlideshow) {
      // In edit mode, jump immediately without animation race conditions
      isAnimatingRef.current = false;
      setCurrentRealIndex(swiper.realIndex);
      setContentIsVisible(true);
      return;
    }
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;

    setContentIsVisible(false);

    setTimeout(() => {
      setCurrentRealIndex(swiper.realIndex);
      setContentIsVisible(true);

      setTimeout(() => {
        isAnimatingRef.current = false;
      }, Math.max(SWIPER_FADE_SPEED, CONTENT_ANIMATION_DURATION));
    }, CONTENT_EXIT_DURATION);
  };

  const [showPhoneNumber, setShowPhoneNumber] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setShowPhoneNumber(true), 1500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section
      className="relative w-full h-screen md:h-[90vh] overflow-hidden"
      onMouseEnter={() => {
        if (typeof document !== "undefined" && document.body.hasAttribute("data-visual-editing")) {
          setIsHoveredInEdit(true);
        }
      }}
      onMouseLeave={() => setIsHoveredInEdit(false)}
    >
      {/* Floating Phone Button */}
      {showPhoneNumber && (
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="hidden lg:flex fixed left-0 top-1/2 z-30 -translate-y-1/2"
        >
          <div className="flex items-center group">
            <Link
              href={`tel:${formatUniversalPhoneNumber(companyData.phone)}`}
              className="flex items-center justify-center w-14 h-14 bg-orange-600 rounded-r-lg shadow-lg hover:bg-orange-700 transition-colors"
              aria-label="Call us"
            >
              <Phone className="h-6 w-6 text-white" />
            </Link>
            <div className="px-3 py-2 bg-white/90 backdrop-blur-sm rounded-r-lg shadow-sm transform -rotate-90 origin-left whitespace-nowrap text-sm font-medium text-gray-800 opacity-0 group-hover:opacity-100 transition-opacity">
              {formatUniversalPhoneNumber(companyData.phone)}
            </div>
          </div>
        </motion.div>
      )}

      <Swiper
        modules={[Autoplay, Pagination, EffectFade]}
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
          if (shouldPauseSlideshow && swiper?.autoplay) {
            swiper.autoplay.stop();
          }
        }}
        autoplay={{ delay: AUTOPLAY_DELAY, disableOnInteraction: false }}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        speed={SWIPER_FADE_SPEED}
        loop
        pagination={{
          clickable: true,
          el: ".hero-pagination",
          bulletClass: "hero-bullet",
          bulletActiveClass: "hero-bullet-active",
        }}
        onSlideChange={handleSlideChange}
        className="h-full w-full"
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={index}>
            <div className="relative h-full w-full" data-hero-slide-index={index}>
              {/* Background Image */}
              <div className="absolute inset-0 overflow-hidden">
                <Image
                  src={slide.image}
                  alt={slide.heading || "Hero background image"}
                  fill
                  priority={index === 0}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/30" />
              </div>

              {/* Content Overlay */}
              <AnimatePresence mode="wait">
                {currentRealIndex === index && contentIsVisible && (
                  <motion.div
                    key={`slide-content-${currentRealIndex}`}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    variants={overlayVariants}
                    className="absolute inset-0 z-20 flex items-center"
                  >
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                      <motion.div
                        key={`text-content-${currentRealIndex}`}
                        initial="initial"
                        animate="animate"
                        exit="exit"
                        variants={{
                          animate: {
                            transition: {
                              staggerChildren: 0.1,
                              delayChildren: CONTENT_ENTRANCE_DELAY / 1000,
                            },
                          },
                        }}
                        className="w-full md:max-w-[85%] lg:max-w-[75%] space-y-6 text-left"
                      >
                        {/* Tagline */}
                        <motion.div variants={textVariants}>
                          <span
                            data-editable-id={slide.badgeId}
                            data-editable-name={`Hero Slide ${index + 1} Tagline Badge`}
                            data-hero-slide-index={index}
                            style={{
                              color: slide.badgeOverride?.textColor,
                              backgroundColor: slide.badgeOverride?.backgroundColor,
                              borderRadius: slide.badgeOverride?.borderRadius,
                            }}
                            className="inline-block px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full text-orange-300 font-medium text-sm tracking-wider border border-orange-300/30 transition-all"
                          >
                            {slide.badgeOverride?.html ? (
                              <span
                                data-editable-text="true"
                                dangerouslySetInnerHTML={{
                                  __html: sanitizeRichTextHtml(slide.badgeOverride.html),
                                }}
                              />
                            ) : (
                              slide.tagline
                            )}
                          </span>
                        </motion.div>

                        {/* Main Heading */}
                        <motion.h1
                          variants={textVariants}
                          data-editable-id={slide.headingId}
                          data-editable-name={`Hero Slide ${index + 1} Main Heading`}
                          data-hero-slide-index={index}
                          style={{
                            color: slide.headingOverride?.textColor,
                          }}
                          className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-[1.1] tracking-tight"
                        >
                          {slide.headingOverride?.html ? (
                            <span
                              data-editable-text="true"
                              dangerouslySetInnerHTML={{
                                __html: sanitizeRichTextHtml(slide.headingOverride.html),
                              }}
                            />
                          ) : (
                            <>
                              <span className="text-orange-400">
                                {slide.heading
                                  .split(" ")
                                  .slice(0, 2)
                                  .join(" ")}
                              </span>{" "}
                              {slide.heading
                                .split(" ")
                                .slice(2)
                                .join(" ")}
                            </>
                          )}
                        </motion.h1>

                        {/* Caption */}
                        <motion.p
                          variants={textVariants}
                          data-editable-id={slide.captionId}
                          data-editable-name={`Hero Slide ${index + 1} Subtitle`}
                          data-hero-slide-index={index}
                          style={{
                            color: slide.captionOverride?.textColor,
                          }}
                          className="text-base sm:text-lg md:text-xl text-white/90 leading-relaxed max-w-3xl lg:max-w-4xl"
                        >
                          {slide.captionOverride?.html ? (
                            <span
                              data-editable-text="true"
                              dangerouslySetInnerHTML={{
                                __html: sanitizeRichTextHtml(slide.captionOverride.html),
                              }}
                            />
                          ) : (
                            slide.caption
                          )}
                        </motion.p>

                        {/* CTA Buttons */}
                        <motion.div
                          variants={textVariants}
                          className="flex flex-wrap gap-4 pt-4"
                        >
                          <Button
                            asChild
                            data-editable-id={slide.primaryBtnId}
                            data-editable-name={`Hero Slide ${index + 1} Action Button`}
                            data-hero-slide-index={index}
                            style={{
                              color: slide.primaryBtnOverride?.textColor,
                              backgroundColor: slide.primaryBtnOverride?.backgroundColor,
                              borderRadius: slide.primaryBtnOverride?.borderRadius,
                            }}
                            className="h-11 sm:h-12 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl text-xs sm:text-sm shadow-md hover:shadow-lg transition-all cursor-pointer"
                          >
                            <Link href={slide.ctaLink}>
                              {slide.primaryBtnOverride?.html ? (
                                <span
                                  data-editable-text="true"
                                  dangerouslySetInnerHTML={{
                                    __html: sanitizeRichTextHtml(slide.primaryBtnOverride.html),
                                  }}
                                />
                              ) : (
                                <span data-editable-text="true">{slide.ctaText}</span>
                              )}
                              <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                          </Button>
                          <Button
                            variant="outline"
                            asChild
                            className="lg:hidden h-11 sm:h-12 px-5 border-white text-white bg-white/10 hover:bg-white/20 hover:text-white rounded-xl text-xs sm:text-sm font-semibold cursor-pointer"
                          >
                            <Link href={`tel:${companyData.phone}`}>
                              <Phone className="mr-2 h-4 w-4" />
                              Call Now
                            </Link>
                          </Button>
                        </motion.div>
                      </motion.div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Edit-Mode Slide Navigation Bar */}
      {isInVisualEditMode && (
        <div
          data-no-edit="true"
          className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 backdrop-blur-md text-white border border-white/20 px-3 py-1.5 rounded-2xl shadow-2xl flex items-center gap-2"
        >
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 px-1.5">
            <Pause className="w-3 h-3" />
            Paused
          </span>
          <div className="h-4 w-px bg-white/20" />
          <button
            type="button"
            onClick={() => goToSlide(currentRealIndex - 1)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
            title="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="flex items-center gap-1">
            {slides.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => goToSlide(idx)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  currentRealIndex === idx
                    ? "bg-[#F76001] text-white shadow-sm"
                    : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                }`}
              >
                Slide {idx + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => goToSlide(currentRealIndex + 1)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
            title="Next Slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Custom Pagination */}
      <div className="hero-pagination absolute bottom-8 left-1/2 -translate-x-1/2 z-10 flex justify-center gap-2 w-full" />

      {/* Gradient Overlay */}
      <div className="absolute bottom-0 left-0 w-full h-1/3 bg-gradient-to-t from-black/70 to-transparent -z-10" />
    </section>
  );
}
