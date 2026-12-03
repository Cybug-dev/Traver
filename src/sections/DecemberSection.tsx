import { useEffect, useState } from "react";
import { nextDecemberOutingUpdate, upcomingDecemberOutings } from "../data/decemberOutings";
import { exploreUrl } from "./explore/discovery";

export default function DecemberSection() {
  const [now, setNow] = useState(Date.now);
  const outings = upcomingDecemberOutings(now);

  useEffect(() => {
    const nextUpdate = nextDecemberOutingUpdate(now);
    if (nextUpdate === null) return;

    const refresh = () => setNow(Date.now());
    // Longer waits are checked daily so the browser's timer limit cannot wrap them.
    const timer = window.setTimeout(refresh, Math.min(nextUpdate - Date.now() + 1, 86400000));
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("pageshow", refresh);
    };
  }, [now]);

  if (!outings.length) return null;

  return (
    <section aria-labelledby="december-heading" className="page-shell pt-16 md:pt-24" id="december">
      <div className="features-layout">
        <div className="features-intro">
          <p className="section-kicker"><span aria-hidden="true" className="signal-dot" /> Christmas and New Year</p>
          <h2 className="editorial-title" id="december-heading">December <em>in Lagos.</em></h2>
          <p className="mt-4 max-w-prose text-sm text-muted">
            Looking for somewhere to go this Christmas? Pick a family outing, a date, or a night out with friends.
          </p>
        </div>
        <figure className="travel-page-photo">
          <img alt="Red baubles and warm lights on a Christmas tree" height="747" loading="lazy" src="/images/editorial/christmas-lights.webp" width="1120" />
        </figure>
      </div>
      <div className="travel-ideas">
        {outings.map(({ name, venue, search, dates, description, details, photo }) => (
          <article key={name}>
            <figure className="mb-4">
              <img alt={photo.alt} className="aspect-video w-full rounded-xl object-cover object-right" decoding="async" height={photo.height} loading="lazy" src={photo.src} width={photo.width} />
              <figcaption className="mt-2 text-xs text-muted">{photo.caption}</figcaption>
            </figure>
            <div className="section-kicker mb-3">{dates}</div>
            <h3 className="font-editorial text-3xl leading-none">{name}</h3>
            <p className="text-sm font-bold">{venue}</p>
            <p className="text-sm">{description}</p>
            <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
              <a aria-label={`Event details for ${name}`} className="text-link" href={details}>Event details <span aria-hidden="true" className="diagonal-arrow" /></a>
              <a aria-label={`Find ${venue} in Explore`} className="text-link" href={exploreUrl({ q: search })}>Find venue <span aria-hidden="true" className="diagonal-arrow" /></a>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-6 text-sm">
        Want a quieter day out? <a className="text-link" href={exploreUrl({ q: "Johnson Jakande Tinubu Park Ikeja" })}>Find JJT Park in Ikeja</a> for a walk or a catch-up.
      </p>
    </section>
  );
}
