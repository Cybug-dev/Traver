import { useRef, useState } from "react";
import { AnimatePresence, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { revealEase } from "../../lib/sectionMotion";

const lagosScenes = [
  {
    id: "la-campagne",
    name: "La Campagne Tropicana",
    image: "/images/editorial/la-campagne-tropicana-beach.webp",
    position: "59% 54%",
    author: "Isaacayodele32",
    source: "https://commons.wikimedia.org/wiki/File:La_Campagne_Tropicana_Beach_Resort_002.jpg",
  },
  {
    id: "terra-kulture",
    name: "Terra Kulture",
    image: "/images/editorial/terra-kulture-live.webp",
    position: "67% 30%",
    author: "Cameron Edy",
    source: "https://commons.wikimedia.org/wiki/File:230128-N-DK722-2016_-_NAVEUR-NAVAF_Band_performs_at_Terra_Kulture_Hall_in_Lagos.jpg",
  },
  {
    id: "jjt-park",
    name: "JJT Park, Ikeja",
    image: "/images/editorial/jjt-park-ikeja.webp",
    position: "47% 50%",
    author: "ReoMartins",
    source: "https://commons.wikimedia.org/wiki/File:Johnson_Jakande_Tinubu_Park_34.jpg",
  },
] as const;

const sceneEntry = {
  0: { clipPath: "inset(0 0 14% 0)", opacity: 0.78, x: "0%", scale: 1.08 },
  1: { clipPath: "inset(0 0 0 100%)", opacity: 0.72, x: "5%", scale: 1.12 },
  "-1": { clipPath: "inset(0 100% 0 0)", opacity: 0.72, x: "-5%", scale: 1.12 },
} as const;

export default function HeroSection() {
  const [{ index: sceneIndex, direction }, setScene] = useState<{ index: number; direction: -1 | 0 | 1 }>({ index: 0, direction: 0 });
  const section = useRef<HTMLElement>(null);
  const heroVisible = useInView(section, { amount: 0.15 });
  const reduceMotion = useReducedMotion();
  const scene = lagosScenes[sceneIndex] ?? lagosScenes[0];
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", "23%"]);

  function changeScene(step: -1 | 1) {
    setScene(({ index }) => ({
      index: (index + step + lagosScenes.length) % lagosScenes.length,
      direction: step,
    }));
  }

  return (
    <section className="expedition-hero" aria-labelledby="hero-heading" data-ambient-visible={heroVisible} id="home" ref={section}>
      <motion.div aria-hidden="true" className="hero-stage" style={reduceMotion ? {} : { y: photoY }}>
        <AnimatePresence>
          <motion.img
            alt=""
            className="hero-photo"
            fetchPriority={sceneIndex === 0 ? "high" : "auto"}
            initial={reduceMotion ? false : sceneEntry[direction]}
            animate={{ clipPath: "inset(0 0 0 0%)", opacity: 1, x: "0%", scale: 1 }}
            exit={{ opacity: 0, transition: { delay: reduceMotion ? 0 : 1.12, duration: reduceMotion ? 0 : 0.62, ease: revealEase } }}
            key={scene.id}
            src={scene.image}
            style={{ objectPosition: scene.position }}
            transition={{ duration: reduceMotion ? 0 : direction === 0 ? 2.12 : 1.8, ease: revealEase }}
          />
        </AnimatePresence>
      </motion.div>
      <div aria-hidden="true" className="hero-scrim" />
      <div aria-hidden="true" className="hero-compass"><span /><span /><span /><i /></div>

      <div className="hero-frame page-shell">
        <div className="hero-editorial">
          <motion.p
            className="section-kicker hero-kicker"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.04, ease: revealEase }}
          >
            <span className="signal-dot" aria-hidden="true" /> Outings in Lagos
          </motion.p>
          <h1 className="hero-headline" id="hero-heading">
            <span className="headline-mask">
              <motion.span initial={reduceMotion ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ duration: reduceMotion ? 0 : 1.52, delay: reduceMotion ? 0 : 0.12, ease: revealEase }}>
                Good places.
              </motion.span>
            </span>
            <span className="headline-mask">
              <motion.em initial={reduceMotion ? false : { y: "115%" }} animate={{ y: 0 }} transition={{ duration: reduceMotion ? 0 : 1.68, delay: reduceMotion ? 0 : 0.37, ease: revealEase }}>
                Better plans.
              </motion.em>
            </span>
          </h1>
          <motion.div
            className="hero-intro"
            initial={reduceMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.38, delay: reduceMotion ? 0 : 0.52, ease: revealEase }}
          >
            <p>From dates to group hangouts, find an idea for where to go and start planning your day out.</p>
            <a href="#trip-search" className="pill-button accent-button">Plan an outing <span aria-hidden="true" className="diagonal-arrow" /></a>
          </motion.div>
        </div>

        <div className="scene-panel">
          <div className="scene-caption" aria-live="polite" aria-atomic="true">
            <span className="scene-dot" aria-hidden="true" />
            <span>
              <strong>{scene.name}</strong>
              <a className="scene-region underline underline-offset-2" href={scene.source}>Photo by {scene.author}</a>
            </span>
          </div>
          <div className="scene-navigation">
            <div className="scene-controls" aria-label="Featured places" role="group">
              <button aria-label="Previous place" className="round-control" onClick={() => changeScene(-1)} type="button">
                <span aria-hidden="true" className="scene-arrow scene-arrow-back" />
              </button>
              <button aria-label="Next place" className="round-control" onClick={() => changeScene(1)} type="button">
                <span aria-hidden="true" className="scene-arrow" />
              </button>
            </div>
            <span className="scene-count" aria-label={`Place ${sceneIndex + 1} of ${lagosScenes.length}`}>0{sceneIndex + 1} / 0{lagosScenes.length}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
