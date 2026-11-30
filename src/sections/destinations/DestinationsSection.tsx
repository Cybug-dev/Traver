import { AnimatePresence, useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { destinations } from "../../data/destinations";

type DestinationsSectionProps = {
  activeIndex: number;
  onSelect: (index: number) => void;
  onPlan: (destination: string) => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

export default function DestinationsSection({ activeIndex, onSelect, onPlan }: DestinationsSectionProps) {
  const place = destinations[activeIndex] ?? destinations[0];
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="destinations-heading" className="destination-section" id="destinations">
      <div className="page-shell">
        <motion.div
          className="destination-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: reduceMotion ? 0 : 0.66, ease }}
        >
          <div>
            <p className="section-kicker"><span className="signal-dot" aria-hidden="true" /> Destination guide</p>
            <h2 className="editorial-title" id="destinations-heading">Pick a <em>horizon.</em></h2>
          </div>
          <p>Three places to start looking. Pick one to see what a day there could feel like.</p>
        </motion.div>

        <div className="destination-layout">
          <div aria-label="Choose a destination" className="destination-list" role="group">
            {destinations.map((destination, index) => (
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

          <div className="destination-stage">
            <div className="destination-image">
              <AnimatePresence initial={false}>
                <motion.img
                  alt=""
                  className="destination-photo"
                  initial={reduceMotion ? false : { opacity: 0, scale: 1.07 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  key={place.id}
                  loading="lazy"
                  src={place.image}
                  style={{ objectPosition: place.position }}
                  transition={{ duration: reduceMotion ? 0 : 0.55, ease }}
                />
              </AnimatePresence>
            </div>
            <div className="destination-note">
              <div aria-live="polite" className="destination-story">
                <p className="section-kicker">{place.region}</p>
                <h3>{place.name}</h3>
                <p>{place.description}</p>
              </div>
              <a
                className="pill-button accent-button"
                href="#trip-search"
                onClick={() => onPlan(place.name)}
              >
                Plan this trip <span aria-hidden="true" className="diagonal-arrow" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
