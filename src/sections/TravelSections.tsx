import { useId, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";

import type { EditorialPhoto } from "../data/destinations";
import { photoReveal, revealEase, revealViewport } from "../lib/sectionMotion";

const featuresReveal = photoReveal("top");
const fieldNotesReveal = photoReveal("right");
export const fieldNotesPhoto: EditorialPhoto = {
  image: "/images/editorial/lekki-conservation-centre.webp",
  imageAlt: "The canopy walkway above the trees at Lekki Conservation Centre",
  position: "50% 50%",
  photoCaption: "Lekki Conservation Centre",
};
const features = [
  { title: "Find somewhere to go", copy: "Know the name? Search for it. Still deciding? Browse by area or see what’s around for food, art, and time outdoors.", href: "/app/explore", link: "Explore Nigeria" },
  { title: "Put the day together", copy: "Pick your stops, add a date and time, and jot down what you need to sort out. Planning for a group? Add a headcount.", href: "/app/plan", link: "Open the planner" },
  { title: "Work out a rough budget", copy: "Put down a range for food, transport, and entry. Keep a bit of room for whatever comes up on the day.", href: "/field-notes", link: "Get a few tips" },
];

export const fieldNotes = [
  { title: "Pick one main stop", copy: "Start with the thing everyone’s up for, like lunch, a gallery, or a walk in the park. Add a second stop nearby if you have time.", tip: "Keep an indoor option in mind if rain might change the plan." },
  { title: "Give yourself time to get there", copy: "Check the route around the time you’ll leave. If you’re crossing town, leave a little extra time for Lagos traffic.", tip: "Drop the exact entrance pin in the group chat if you’re meeting people there." },
  { title: "Check prices and hours first", copy: "Ask the venue about opening hours, entry fees, and tables or tickets. Prices can change, especially for special events.", tip: "Estimate what you’ll spend on food and rides too, then leave room for extras." },
];

const faqs = [
  { title: "Do I need an account?", copy: "You can open Wakaday and continue as a guest. You can explore Nigeria and put together an outing right away." },
  { title: "Will my plan be there when I come back?", copy: "Guest plans are temporary. Refreshing or leaving the app clears your plan, so copy anything you want to keep before you go." },
  { title: "Can I book a table or buy tickets here?", copy: "Book tables and buy tickets directly from the venue. Wakaday helps you find a spot and organise the day." },
  { title: "Is the budget what I’ll actually spend?", copy: "It’s a rough estimate based on the amounts you enter. Check with the venue for current prices and leave a little room for extras." },
  { title: "How do I get directions?", copy: "Add a place in the planner, then tap Get directions next to it or in your outing summary. It opens Google Maps." },
  { title: "What places can I browse?", copy: "Search across Nigeria by name, state, or city. Browse for restaurants, parks, galleries, and more wherever places are listed." },
];

function NoteAccordion({ items }: { items: readonly { title: string; copy: string }[] }) {
  const [openNotes, setOpenNotes] = useState<number[]>([]);
  const notesId = useId();

  return (
    <div className="field-notes-list">
      {items.map(({ title, copy }, index) => {
        const open = openNotes.includes(index);
        const panelId = `${notesId}-${index}`;
        return (
          <div className="field-note" data-open={open} key={title}>
            <button
              aria-controls={panelId}
              aria-expanded={open}
              className="field-note-toggle"
              onClick={() => setOpenNotes((current) => current.includes(index)
                ? current.filter((item) => item !== index)
                : [...current, index])}
              type="button"
            >
              {title}<span aria-hidden="true" />
            </button>
            <div aria-hidden={!open} className="field-note-reveal" id={panelId}>
              <div className="field-note-content"><p>{copy}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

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
            <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> How Wakaday works</p>
            <h2 className="editorial-title" id="features-heading">Sort out <em>your day.</em></h2>
          </motion.div>
          <motion.div initial={reduceMotion ? false : "hidden"} viewport={revealViewport} whileInView="visible">
            <motion.figure className="features-photo" variants={featuresReveal.frame}>
              <motion.img alt="Friends laughing and playing in the surf at a Lagos beach" height="853" loading="lazy" src="/images/editorial/lagos-beach-hangout.webp" variants={featuresReveal.photo} width="1280" />
              <figcaption>A beach hangout in Lagos</figcaption>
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
          <motion.img alt={fieldNotesPhoto.imageAlt} height="539" loading="lazy" src={fieldNotesPhoto.image} variants={fieldNotesReveal.photo} width="960" />
          <figcaption>{fieldNotesPhoto.photoCaption} <span aria-hidden="true" className="signal-dot" /></figcaption>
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
        <p className="field-notes-intro">A few quick tips for a day out in Lagos.</p>
        <a className="text-link" href="/field-notes">Read all field notes <span aria-hidden="true" className="diagonal-arrow" /></a>
        <NoteAccordion items={fieldNotes} />
      </motion.div>
    </section>
  );
}

export function FAQSection() {
  return (
    <section aria-labelledby="faq-heading" className="page-shell pb-16 md:pb-24" id="faq">
      <div className="field-notes-copy">
        <div className="space-y-3">
          <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Frequently asked questions</p>
          <h2 className="editorial-title" id="faq-heading">Quick <em>answers.</em></h2>
        </div>
        <NoteAccordion items={faqs} />
      </div>
    </section>
  );
}
