import { useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";

import { photoReveal, revealEase, revealViewport } from "../lib/sectionMotion";

const featuresReveal = photoReveal("top");
const fieldNotesReveal = photoReveal("right");
const features = [
  { title: "Find your kind of place", copy: "Start with the landscape you want to wake up in, then get to know a destination before you set a date.", href: "#destinations", link: "Explore destinations" },
  { title: "Give yourself a starting point", copy: "Pick a destination and a date to turn an idea into a trip draft you can build on.", href: "#trip-search", link: "Open the planner" },
  { title: "Leave space for discovery", copy: "Decide what matters most, then keep some time open for what you find when you get there.", href: "#field-notes", link: "Read the field notes" },
];

const notes = [
  { title: "Start with one thing you really want to do", copy: "Choose a walk, a meal, a museum, or a stretch of coastline. Build the rest of the day around that one thing." },
  { title: "Look at the journey between places", copy: "Check how long transfers actually take and leave room for delays. A nearby stop can be a better choice than rushing across town." },
  { title: "Keep your first day flexible", copy: "Save anything time-sensitive for later. Give yourself an easy first afternoon to find your bearings and see what is close by." },
];

export function FeaturesSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="features-heading" className="features-section" id="features">
      <div className="page-shell features-layout">
        <div className="features-intro">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 44 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 1.34, ease: revealEase }}
            viewport={revealViewport}
          >
            <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> How Traver works</p>
            <h2 className="editorial-title" id="features-heading">Make it <em>your trip.</em></h2>
          </motion.div>
          <motion.div initial={reduceMotion ? false : "hidden"} viewport={revealViewport} whileInView="visible">
            <motion.figure className="features-photo" variants={featuresReveal.frame}>
              <motion.img alt="A boardwalk across turquoise water in the Maldives" height="1125" loading="lazy" src="/images/hero/overwater-boardwalk.webp" variants={featuresReveal.photo} width="900" />
              <figcaption>Maldives</figcaption>
            </motion.figure>
          </motion.div>
        </div>
        <ol className="features-list">
          {features.map(({ title, copy, href, link }, index) => (
            <motion.li
              className="feature-entry"
              initial={reduceMotion ? false : { opacity: 0, y: 42 }}
              key={title}
              transition={{ delay: reduceMotion ? 0 : index * 0.14, duration: reduceMotion ? 0 : 1.34, ease: revealEase }}
              viewport={revealViewport}
              whileInView={{ opacity: 1, y: 0 }}
            >
              <span aria-hidden="true" className="feature-step">0{index + 1}</span>
              <div>
                <h3>{title}</h3>
                <p>{copy}</p>
                <a className="text-link" href={href}>{link} <span aria-hidden="true" className="diagonal-arrow" /></a>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function FieldNotesSection() {
  const reduceMotion = useReducedMotion();
  const photoRef = useRef<HTMLDivElement>(null);
  const photoVisible = useInView(photoRef, { amount: 0.15 });

  return (
    <section aria-labelledby="field-notes-heading" className="field-notes page-shell" id="field-notes">
      <motion.div
        initial={reduceMotion ? false : "hidden"}
        ref={photoRef}
        viewport={revealViewport}
        whileInView="visible"
      >
        <motion.figure className="field-notes-photo" data-ambient-visible={photoVisible} variants={fieldNotesReveal.frame}>
          <motion.img alt="Lagos high-rises and city streets at sunset" height="1350" loading="lazy" src="/images/editorial/lagos.webp" variants={fieldNotesReveal.photo} width="900" />
          <figcaption>Lagos, Nigeria <span aria-hidden="true" className="signal-dot" /></figcaption>
        </motion.figure>
      </motion.div>

      <motion.div
        className="field-notes-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 46 }}
        transition={{ duration: reduceMotion ? 0 : 1.42, ease: revealEase }}
        viewport={revealViewport}
        whileInView={{ opacity: 1, y: 0 }}
      >
        <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Field notes</p>
        <h2 className="editorial-title" id="field-notes-heading">Before you <em>go.</em></h2>
        <p className="field-notes-intro">A few things worth thinking through before you head out.</p>
        <div className="field-notes-list">
          {notes.map(({ title, copy }) => (
            <details key={title}>
              <summary>{title}</summary>
              <p>{copy}</p>
            </details>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
