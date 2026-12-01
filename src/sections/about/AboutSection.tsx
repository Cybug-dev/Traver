import { useRef } from "react";
import { useReducedMotion, useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { photoReveal, revealEase, revealViewport } from "../../lib/sectionMotion";

const journalReveal = photoReveal("left");

export default function AboutSection() {
  const section = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: section, offset: ["start end", "end start"] });
  const printY = useTransform(scrollYProgress, [0, 1], ["24%", "-21%"]);

  return (
    <section aria-labelledby="about-heading" className="journal page-shell" id="about" ref={section}>
      <motion.div
        className="journal-art"
        initial={reduceMotion ? false : "hidden"}
        viewport={revealViewport}
        whileInView="visible"
      >
        <div aria-hidden="true" className="journal-orbit" />
        <motion.figure className="journal-plate" variants={journalReveal.frame}>
          <motion.img alt="Lagos high-rises and streets at sunset" loading="lazy" src="/images/editorial/lagos.webp" width="900" height="1350" variants={journalReveal.photo} />
          <figcaption>Lagos streets</figcaption>
        </motion.figure>
        <motion.figure className="journal-print" style={reduceMotion ? {} : { y: printY }}>
          <img alt="People by the water on a beach in Lagos" loading="lazy" src="/images/editorial/lagos-beach.webp" width="1000" height="1500" />
          <figcaption>Lagos shoreline</figcaption>
        </motion.figure>
      </motion.div>

      <motion.div
        className="journal-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 44 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={revealViewport}
        transition={{ duration: reduceMotion ? 0 : 1.42, ease: revealEase }}
      >
        <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Outings with Wakaday</p>
        <h2 className="editorial-title" id="about-heading">Outings for <em>real life.</em></h2>
        <p>Choosing where to go is easier when you know who’s coming, what you can spend, and how you’ll get there. Start with an occasion in Lagos, whether it’s a date, a family day out, or time with friends.</p>
        <a className="text-link" href="#features">See how Wakaday works <span aria-hidden="true" className="diagonal-arrow" /></a>
      </motion.div>
    </section>
  );
}
