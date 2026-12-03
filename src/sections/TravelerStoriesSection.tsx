import { useReducedMotion } from "motion/react";
import * as motion from "motion/react-m";
import { featuredStories } from "../data/travelerStories";
import { photoReveal, revealEase, revealViewport } from "../lib/sectionMotion";

const storyReveal = photoReveal("left");
const [featured, ...moreStories] = featuredStories;
const featuredPhoto = featured.photo ?? featured.place;

export default function TravelerStoriesSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="stories-heading" className="stories-section" id="traveler-stories">
      <div className="page-shell">
        <motion.div
          className="stories-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 34 }}
          transition={{ duration: reduceMotion ? 0 : 1.34, ease: revealEase }}
          viewport={revealViewport}
          whileInView={{ opacity: 1, y: 0 }}
        >
          <div>
            <p className="section-kicker"><span aria-hidden="true" className="signal-dot" /> Lagos stories</p>
            <h2 className="editorial-title" id="stories-heading">Plans you <em>can borrow.</em></h2>
          </div>
          <a className="stories-index-link" href="/stories">All stories <span aria-hidden="true" className="diagonal-arrow" /></a>
        </motion.div>

        <div className="stories-layout">
          <article className="story-feature">
            <motion.div initial={reduceMotion ? false : "hidden"} viewport={revealViewport} whileInView="visible">
              <motion.div className="story-feature-image" variants={storyReveal.frame}>
                <motion.img alt={featuredPhoto.imageAlt} loading="lazy" src={featuredPhoto.image} variants={storyReveal.photo} />
              </motion.div>
            </motion.div>
            <div className="story-feature-copy">
              <p className="section-kicker">{featured.place.region}</p>
              <h3>{featured.title}</h3>
              <p>{featured.summary}</p>
              {featuredPhoto.photoCaption ? (
                <small className="mb-3 block text-xs">{featuredPhoto.photoCaption}</small>
              ) : null}
              <a className="pill-button accent-button" href={`/stories/${featured.id}`}>
                Read the story <span aria-hidden="true" className="diagonal-arrow" />
              </a>
            </div>
          </article>

          <div className="stories-list">
            {moreStories.map((story, index) => (
              <motion.article
                className="story-brief"
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                key={story.id}
                transition={{ delay: reduceMotion ? 0 : index * 0.12, duration: reduceMotion ? 0 : 1.28, ease: revealEase }}
                viewport={revealViewport}
                whileInView={{ opacity: 1, y: 0 }}
              >
                <a href={`/stories/${story.id}`}>
                  <img alt="" loading="lazy" src={story.photo?.image ?? story.place.image} />
                  <div>
                    <p className="section-kicker">{story.place.region}</p>
                    <h3>{story.title}</h3>
                  </div>
                  <span aria-hidden="true" className="diagonal-arrow" />
                </a>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
