import { useRef } from "react";
import { useReducedMotion, useScroll, useTransform } from "motion/react";
import * as motion from "motion/react-m";
import { tamberma } from "../../data/destinations";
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
          <motion.img alt={tamberma.imageAlt} loading="lazy" src={tamberma.image} width="720" height="1091" variants={journalReveal.photo} />
          <figcaption>Tamberma Restaurant &amp; Bar</figcaption>
        </motion.figure>
        <motion.figure className="journal-print" style={reduceMotion ? {} : { y: printY }}>
          <img alt="Palm trees and beach huts at La Campagne Tropicana" loading="lazy" src="/images/editorial/la-campagne-tropicana-grounds.webp" width="1000" height="562" />
          <figcaption>La Campagne Tropicana</figcaption>
        </motion.figure>
      </motion.div>

      <motion.div
        className="journal-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 44 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={revealViewport}
        transition={{ duration: reduceMotion ? 0 : 1.42, ease: revealEase }}
      >
        <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> About Wakaday</p>
        <h2 className="editorial-title" id="about-heading">From “where?” <em>to “let’s go.”</em></h2>
        <p>Everyone wants to go out. Picking a place and figuring out what it’ll cost can take all week. Wakaday gives you ideas for real places across Nigeria and somewhere to put the plan together.</p>
        <a className="text-link" href="#features">See how Wakaday works <span aria-hidden="true" className="diagonal-arrow" /></a>
      </motion.div>
    </section>
  );
}
