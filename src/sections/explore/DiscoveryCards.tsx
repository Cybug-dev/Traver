import AppIcon from "../app/AppIcon";
import { categories, editorialPicks, exploreUrl } from "./discovery";

export function BrowseCategories({ area = "", selected = "" }: { area?: string; selected?: string }) {
  return (
    <section aria-labelledby="browse-title" className="app-block">
      <h2 className="app-section-title" id="browse-title">Browse by category</h2>
      <ul className="app-categories">
        {categories.map(({ id, label }) => (
          <li key={id}>
            <a aria-current={selected === id ? "true" : undefined} href={exploreUrl({ area, category: id })}>
              <span className="app-category-icon"><AppIcon name={id} /></span>
              <span>{label}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LagosPicks() {
  return (
    <section aria-labelledby="lagos-picks-title" className="app-block">
      <h2 className="app-section-title" id="lagos-picks-title">Lagos picks</h2>
      <ul className="app-picks">
        {editorialPicks.map((place, index) => (
          <li className="app-pick" key={place.name}>
            <a className="app-pick-link" href={exploreUrl({ q: place.name })}>
              <div className="app-pick-image">
                <img alt="" decoding="async" loading={index === 0 ? "eager" : "lazy"} src={place.image} />
                <span className="app-pick-kind">{place.kind}</span>
              </div>
              <div className="app-pick-copy">
                <div>
                  <h3>{place.name}</h3>
                  <p><AppIcon name="pin" /> {place.area}</p>
                </div>
                <span className="app-pick-arrow"><AppIcon name="arrow" /></span>
              </div>
            </a>
            <a className="app-photo-credit" href={place.credit}>Photo by {place.author}</a>
          </li>
        ))}
      </ul>
    </section>
  );
}
