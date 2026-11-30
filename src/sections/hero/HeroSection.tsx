import { useRef, useState } from "react";
import { AnimatePresence, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { destinations } from "../../data/destinations";

const ease = [0.22, 1, 0.36, 1] as const;

export default function HeroSection() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const section = useRef<HTMLElement>(null);
  const heroVisible = useInView(section, { amount: 0.15 });
  const reduceMotion = useReducedMotion();
  const scene = destinations[sceneIndex] ?? destinations[0];
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", "23%"]);

  function changeScene(step: number) {
    setSceneIndex((current) => (current + step + destinations.length) % destinations.length);
  }

  return (
    <section className="expedition-hero" aria-labelledby="hero-heading" data-ambient-visible={heroVisible} id="home" ref={section}>
      <motion.div aria-hidden="true" className="hero-stage" style={reduceMotion ? {} : { y: photoY }}>
        <AnimatePresence initial={false}>
          <motion.img
            alt=""
            className="hero-photo"
            fetchPriority={sceneIndex === 0 ? "high" : "auto"}
            initial={reduceMotion ? false : { clipPath: "inset(0 0 0 100%)", scale: 1.08 }}
            animate={{ clipPath: "inset(0 0 0 0%)", scale: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, transition: { delay: 0.52, duration: 0.18 } }}
            key={scene.id}
            src={scene.image}
            style={{ objectPosition: scene.position }}
            transition={{ duration: reduceMotion ? 0 : 0.7, ease }}
          />
        </AnimatePresence>
      </motion.div>
      <div aria-hidden="true" className="hero-scrim" />
      <div aria-hidden="true" className="hero-compass"><span /><span /><span /><i /></div>

      <div className="hero-frame page-shell">
        <div className="hero-editorial">
          <motion.p
            className="section-kicker hero-kicker"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.45, ease }}
          >
            <span className="signal-dot" aria-hidden="true" /> Independent travel journal
          </motion.p>
          <h1 className="hero-headline" id="hero-heading">
            <span className="headline-mask">
              <motion.span initial={reduceMotion ? false : { y: "110%" }} animate={{ y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.78, ease }}>
                The world is
              </motion.span>
            </span>
            <span className="headline-mask">
              <motion.em initial={reduceMotion ? false : { y: "115%" }} animate={{ y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.85, delay: reduceMotion ? 0 : 0.12, ease }}>
                still wild.
              </motion.em>
            </span>
          </h1>
          <motion.div
            className="hero-intro"
            initial={reduceMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : 0.28, ease }}
          >
            <p>Find your next reason to get out there. Start with a place that makes you want to go.</p>
            <a href="#destinations" className="pill-button accent-button">Find your next escape <span aria-hidden="true" className="diagonal-arrow" /></a>
          </motion.div>
        </div>

        <div className="scene-panel">
          <div className="scene-caption" aria-live="polite" aria-atomic="true">
            <span className="scene-dot" aria-hidden="true" />
            <span><strong>{scene.name}</strong><span className="scene-region">{scene.region}</span></span>
          </div>
          <div className="scene-navigation">
            <div className="scene-controls" aria-label="Featured landscapes" role="group">
              <button aria-label="Previous landscape" className="round-control" onClick={() => changeScene(-1)} type="button">
                <span aria-hidden="true" className="scene-arrow scene-arrow-back" />
              </button>
              <button aria-label="Next landscape" className="round-control" onClick={() => changeScene(1)} type="button">
                <span aria-hidden="true" className="scene-arrow" />
              </button>
            </div>
            <span className="scene-count" aria-label={`Landscape ${sceneIndex + 1} of ${destinations.length}`}>0{sceneIndex + 1} / 0{destinations.length}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
