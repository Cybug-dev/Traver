import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { featuredDestinations, type LagosDestination } from "../../data/destinations";
import { photoReveal, revealEase, revealViewport } from "../../lib/sectionMotion";

type DestinationsSectionProps = {
  activeIndex: number;
  onSelect: (index: number) => void;
  onPlan: (destination: string) => void;
};

const destinationReveal = photoReveal("left");

export default function DestinationsSection({ activeIndex, onSelect, onPlan }: DestinationsSectionProps) {
  const place: LagosDestination = featuredDestinations[activeIndex] ?? featuredDestinations[0];
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="destinations-heading" className="destination-section" id="destinations">
      <div className="page-shell">
        <motion.div
          className="destination-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 44 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={revealViewport}
          transition={{ duration: reduceMotion ? 0 : 1.38, ease: revealEase }}
        >
          <div>
            <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Lagos picks</p>
            <h2 className="editorial-title" id="destinations-heading">Places <em>to go.</em></h2>
          </div>
          <p>Grab a quick bite in Alimosho, take a walk in Ikeja, or see what’s on at Freedom Park.</p>
        </motion.div>

        <div className="destination-layout">
          <div aria-label="Choose a Lagos spot" className="destination-list" role="group">
            {featuredDestinations.map((destination, index) => (
              <button
                aria-pressed={index === activeIndex}
                className="destination-choice"
                key={destination.id}
                onClick={() => onSelect(index)}
                type="button"
              >
                <span><strong>{destination.name}</strong><small>{destination.setting}</small></span>
                <span aria-hidden="true" className="diagonal-arrow" />
              </button>
            ))}
          </div>

          <motion.div
            className="destination-stage"
            initial={reduceMotion ? false : "hidden"}
            viewport={revealViewport}
            whileInView="visible"
          >
            <motion.div className="destination-image" variants={destinationReveal.frame}>
              <AnimatePresence initial={false}>
                <motion.img
                  alt={place.imageAlt}
                  className="destination-photo"
                  initial={reduceMotion ? false : { clipPath: "inset(0 0 0 100%)", opacity: 0.72, x: "5%", scale: 1.12 }}
                  animate={{ clipPath: "inset(0 0 0 0%)", opacity: 1, x: "0%", scale: 1 }}
                  exit={{ opacity: 0, transition: { delay: reduceMotion ? 0 : 0.86, duration: reduceMotion ? 0 : 0.48, ease: revealEase } }}
                  key={place.id}
                  loading="lazy"
                  src={place.image}
                  style={{ objectPosition: place.position }}
                  transition={{ duration: reduceMotion ? 0 : 1.42, ease: revealEase }}
                />
              </AnimatePresence>
            </motion.div>
            <div className="destination-note">
              <div aria-live="polite" className="destination-story">
                <p className="section-kicker">{place.region}</p>
                <h3>{place.name}</h3>
                <p>{place.description}</p>
                {place.photoCaption ? (
                  <small className="text-xs">{place.photoCaption}</small>
                ) : null}
              </div>
              <div className="destination-actions">
                <a className="destination-guide-link" href={`/destinations/${place.id}`}>
                  Read the guide <span aria-hidden="true" className="diagonal-arrow" />
                </a>
                <a className="pill-button accent-button" href="#trip-search" onClick={() => onPlan(place.name)}>
                  Pick this place <span aria-hidden="true" className="diagonal-arrow" />
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
