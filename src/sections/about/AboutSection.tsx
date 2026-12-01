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
          <motion.img alt="Tamberma Restaurant & Bar entrance in Victoria Island" loading="lazy" src="/images/editorial/tamberma-restaurant.webp" width="720" height="1091" variants={journalReveal.photo} />
          <figcaption>
            <a className="underline underline-offset-2" href="https://commons.wikimedia.org/wiki/File:Tamberma_Restaurant_and_Bar_V.I.jpg" title="Photo by Bigcee007, CC BY 4.0">
              Tamberma Restaurant &amp; Bar
            </a>
          </figcaption>
        </motion.figure>
        <motion.figure className="journal-print" style={reduceMotion ? {} : { y: printY }}>
          <img alt="Palm trees and beach huts at La Campagne Tropicana" loading="lazy" src="/images/editorial/la-campagne-tropicana-grounds.webp" width="1000" height="562" />
          <figcaption>
            <a className="underline underline-offset-2" href="https://commons.wikimedia.org/wiki/File:La_Campagne_Tropicana_Beach_Resort_003.jpg" title="Photo by Isaacayodele32, CC BY-SA 4.0">
              La Campagne Tropicana
            </a>
          </figcaption>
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
