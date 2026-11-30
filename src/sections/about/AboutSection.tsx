import { useRef } from "react";
import { useReducedMotion, useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";

export default function AboutSection() {
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const printY = useTransform(scrollYProgress, [0, 1], ["24%", "-21%"]);

  return (
    <section aria-labelledby="about-heading" className="journal page-shell" id="about" ref={section}>
      <div className="journal-art">
        <div aria-hidden="true" className="journal-orbit" />
        <motion.figure
          className="journal-plate"
          initial={reduceMotion ? false : { clipPath: "inset(25% 0 0 0)", scale: 0.94 }}
          whileInView={{ clipPath: "inset(0% 0 0 0)", scale: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: reduceMotion ? 0 : 0.95, ease: [0.22, 1, 0.36, 1] }}
        >
          <img alt="A yellow-jacketed hiker on a rocky summit" loading="lazy" src="/images/hero/mountain-hiker.webp" width="900" height="1125" />
          <figcaption>On the trail</figcaption>
        </motion.figure>
        <motion.figure className="journal-print" style={reduceMotion ? {} : { y: printY }}>
          <img alt="A curving path past palms and white sand" loading="lazy" src="/images/hero/tropical-resort.webp" width="900" height="1125" />
          <figcaption>Off the beaten path</figcaption>
        </motion.figure>
      </div>

      <motion.div
        className="journal-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: reduceMotion ? 0 : 0.64, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> The Traver journal</p>
        <h2 className="editorial-title" id="about-heading">Go a little <em>further.</em></h2>
        <p>Some trips begin with a pin on a map. Others begin with a photograph you can’t stop looking at. Traver is a place to follow that curiosity, with landscapes to explore and room to plan the trip your way.</p>
        <a className="text-link" href="#destinations">Explore the destination guide <span aria-hidden="true" className="diagonal-arrow" /></a>
      </motion.div>
    </section>
  );
}
