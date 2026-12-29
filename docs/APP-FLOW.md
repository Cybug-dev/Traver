# Wakaday — App Flow

> Purpose: Give every AI agent the product and interaction context needed to build consistently without making the user re-explain the project.
> Project type: A public travel website and a mobile-first outing app, with nationwide place discovery and preview account forms.

## 1. Product overview

Wakaday helps people find real places across Nigeria and plan days out. The public website introduces the product with venue guides, sample outings, practical tips, and FAQs. The web app starts at `/app` and is where guests explore and plan.

### Guest web app

- The website, Sign in, and Sign up all offer an entry into the guest app. Account forms still show the account preview.
- First-time guests see a full-page photo welcome before the app. It explains that guest plans and notes won’t be saved and leads to three separate, skippable screens for location, interests, and occasion. The app remembers guest acknowledgment for the tab and opens the requested app page after setup.
- The first visit to app Home offers an optional product tour. A branded welcome leads into highlights for Home occasions, Explore filters, card saves, the Date field under Outing details, and Saved collections. The tour leaves guest data untouched. Finished or dismissed tours stay dismissed for this version in the browser, and guests can start again through Profile and preferences → Take a tour.
- Guests can choose a state and town in a searchable picker or use browser location. The location loader blocks setup controls while it checks coordinates and looks up the area, for up to 20 seconds. Edit preferences shows the detected area and offers a refresh.
- Wakaday looks up city and state from an approximate device position with the browser-based BigDataCloud service. Only the names go into preferences storage. Coordinates remain in memory and are rounded before nearby requests. A temporary device error gets one retry. A valid device position can still power nearby search when the city lookup fails, and guests can pick a state manually.
- Home starts with a swipeable occasion carousel and an optional area chooser. Use the saved area, pick a state and town, or explicitly use device location, then choose Show me ideas to focus the matching Explore results. Browser Back restores the submitted Home choices. Home also shows photo-led suggestions using the saved preferences, with labelled Lagos guide cards while live suggestions are unavailable.
- Home has three photo collections below Browse by category, covering outdoor outings, art and culture, and food. Its planning shortcuts open the date picker’s section, place search, and area settings while keeping the guest draft in memory.
- Explore at `/app/explore` keeps the occasion, area and category in the URL. Occasion chips apply immediately and keep focus in the controls. The summary announces the selected search and how many places are shown. View results focuses the results heading. Browse by category is visible alongside the Filters dialog. Near me uses rounded device coordinates held in memory and can reload the location when browser permission is already granted. Occasion and category choices narrow live Google Places results across Nigeria when configured. Unfiltered Explore shows three swipeable Lagos guide collections. Search by name opens a compact field and keeps the selected area. Place cards open details from anywhere on the card, with separate bookmark and heart controls.
- Home and unfiltered Explore feature the supplied Wakaday banner artwork: a full-width horizontal carousel on mobile, a static 2-column grid on tablet (with the third card centered below), and a static 3-up single row on desktop (1024px and up, no dots or sliding). See places opens the Lagos guides, Start exploring opens the Explore filters, and See December ideas opens the seasonal place cards. Explore shows separate saveable cards for Freedom Park, La Campagne Tropicana, and Eko Hotels & Suites. Each card opens its venue guide. On mobile, the carousel supports touch and dot navigation, pauses during interaction, and uses manual controls with reduced motion.
- Something else opens an optional custom occasion flow on Home and Explore. Submitted text stays with the selected area in the Explore URL and follows the place detail link. Recognised keywords use existing occasion filters, with a note about the kinds of places shown. Ambiguous requests and empty matches offer clearly labelled broader suggestions within the selected area or category, plus ways to change area, clear filters or explore all places.
- Matching Lagos guides are labelled separately. Date night, Picnic, and Family day picks explain one fact that makes the place a fit, such as a playground, a beach picnic option, or an interactive museum visit. [Tamberma](https://gohello.city/spot/tamberma-restaurant) · [JJT Park](https://lasparkportal.lagosstate.gov.ng/parks/johnson-jakande-tinubu-park/) · [La Campagne Tropicana](https://www.lacampagnetropicana.com/home/daycation) · [Lekki Conservation Centre](https://ncfnigeria.org/ncf-board-of-trustees-and-national-executive-council-experience-lekki-conservation-centre/) · [J. Randle Centre](https://www.jrandlecentre.com/education/)
- Place details at `/app/explore/:id` put Add to plan and Wishlist directly below the venue name and address. Visiting information shows provider hours when available, with directions and a venue website when supplied. Guides can include a short description and a venue-specific tip.
- Saved at `/app/saved` has Wishlist and Favorites views. Use the bookmark for places you want to visit and the heart for places you especially like. The collections are independent and a place can belong to both. Saved shows a responsive photo grid with separate collection headings and counts, search, a styled Sort menu, and Undo after removal. Browser Back and the details page return link restore the selected collection, search, and sort. Memberships and new save timestamps stay in this browser. Existing wishlist and favorite memberships are preserved without guessing historical dates.
- Plan at `/app/plan` holds one guest draft in memory. Start from Plan or add a stop from Explore. Guests can pick an occasion and task suggestions, add stops, and review their outing. Refreshing or leaving the app clears the draft.
- Search or add a place shows photo thumbnails for matching guides and live results with photos. Adding a result carries its photo into the stop list, and the first stop’s photo appears in Your outing. Guests can also enter a place or address manually.
- Add to plan from Explore focuses the selected stop and carries the discovery occasion into a draft whose occasion is empty. Its next action opens the date picker for a draft without a date or the place picker after a date is set. The planner tour remains available from the help button.
- On phones, Plan keeps the shortcuts for places, checklist, budget, and review below the header while scrolling. Budget details start collapsed, and any estimate appears in the budget heading.
- Each planned stop has a Get directions link in the stop list and the outing summary. Both open Google Maps in a separate tab. Use Notes for a specific meeting point.
- On mobile, the main app content scrolls between the header and the bottom tabs. The tabs make room while a text input has focus. On desktop, the sticky sidebar toggles between full labels and an icon rail with hover and keyboard tooltips. The browser remembers the sidebar setting.
- Plan shares the public site’s calendar, with a matching time sheet that accepts any minute. The time control and summary show the same 12-hour time with AM or PM.
- Add optional NGN estimates or ranges for the whole group. Blank amounts stay unpriced, and zero marks a cost as free or unnecessary. Totals flag incomplete estimates. Groups can turn on an even split to see the estimated amount per person.
- The first Plan visit shows an inline walkthrough with Next, Back, and Skip. The help icon starts it again.

The supplied screenshot is the visual and structural reference for the landing page. It is not a complete product specification. Do not assume that every possible travel feature has already been defined.

## 2. Current scope

The public website uses the existing reference layout and plain, conversational copy:

1. Header / navigation
2. Hero and place-and-date preview
3. About and how Wakaday works
4. Lagos picks and place guides
5. Seasonal Lagos outings, with organiser details and links to venues in Explore
6. Field Notes and Lagos stories
7. Frequently asked questions about guest access, planning, and venue bookings
8. Planner call to action and a footer with the main website links. A floating Back to top button appears after the hero leaves view.

Implement only the component or section requested in the current task. Do not build the whole page at once.

### Project boundaries

- Use server-side Google Places for photo-led discovery, with Geoapify as a text search fallback when Google is unconfigured. Opening directions uses a Google Maps link. Keep provider keys on the server.
- Use React state to simulate appropriate interactions.
- No backend, database, real authentication, payments, flight inventory, or real booking integration unless the user explicitly requests it.
- Never imply that a simulated booking, payment, account action, or search is a real transaction.
- Do not invent complex travel business rules. If behaviour is unspecified, choose the simplest sensible simulation and explain the assumption.
- Keep the code easy to extend later, but do not build backend abstractions prematurely.

## 3. User journeys

These journeys describe intended direction, not a request to implement every screen immediately.

### A. Find a place
`Homepage → Lagos picks → Place guide`

- The public cards are editorial picks with venue or food photography. Live name search and filters are in Explore at `/app/explore`.
- Featured outings include a quick bite near Shasha and Egbeda, a park day in Ikeja, and an afternoon on Lagos Island. Label sample food photos as illustrations.
- December 2026 event suggestions show venue photos and links to organisers and Explore. Listings may expire earlier. The whole section expires at midnight on January 1, 2027, Lagos time, including on open pages.
- The guides and stories offer ideas for visits. Visitors confirm current venue prices, hours, and bookings directly with the venue.

### B. Plan a day out
`Homepage → Plan an outing → Guest planner`

- After a guest picks a place and date on the homepage, Start planning carries both into `/app/plan` as the first stop and outing date. New guests complete or skip onboarding first. The link discards the handoff once the planner opens, and the draft remains in memory for the visit.
- The guest planner at `/app/plan` is where people can add multiple stops, estimate a budget, and review the outing.

### C. Booking simulation — future scope
`Destination details → Choose trip options → Review → Confirmation`

Do not implement until requested. Make the simulated nature clear.

### D. Account preview
`Login / sign up → Continue as guest → App home`

Preview forms validate in the browser. The guest app opens without an account.

### E. Navigation
- Header remains visible at the top while scrolling. The mobile menu stays anchored below it and dismisses through its toggle, outside/backdrop click, Escape, real navigation, or a switch to desktop.
- Unbuilt section items are visibly/programmatically disabled and do not navigate. Do not show coming-soon popups. Enable an item when its actual target section is implemented.
- Header links should lead to the relevant page or landing-page section.
- Use appropriate anchors or smooth scrolling for sections on the same page.
- Do not create dead links or pretend unfinished pages exist. Use an agreed placeholder or ask the user.
- Mobile navigation must open and close, support keyboard use, and expose its expanded state accessibly.

## 4. Interaction states

Consider the states relevant to each control: default, hover, keyboard focus, active/selected, disabled, loading, empty, validation error, and success.

Examples:
- Search: idle, matching results, no results, clear/reset.
- Form: untouched, focused, invalid, submitting, successful.
- Modal/drawer: closed, open, dismissible.
- Toast: meaningful success or error feedback.
- Mobile menu: closed, open, closed after navigation.

Do not add fake loading or network-error states without a real interaction reason.

## 5. Missing screens and unspecified behaviour

When a screen or interaction is not shown:

1. Check this file for the intended journey and project scope.
2. Check `docs/DESIGN-SYSTEM-1.md` for visual and interaction rules.
3. Inspect existing screens and components for established patterns.
4. Reuse those patterns and the existing Wakaday visual language.
5. Choose the simplest sensible behaviour consistent with the product.
6. Record meaningful assumptions in `working.md`.

Do not copy an unrelated template or invent a new visual direction. Ask the user if an assumption materially changes product behaviour, data, or navigation.

## 6. Required WHAT / HOW / WHY learning approach

For each task, explain briefly before implementation:

- WHAT: the component or behaviour being built.
- HOW: how it should look, respond to interaction, and be implemented.
- WHY: why this approach is appropriate, including relevant Tailwind, CSS, React, accessibility, or design principles.

After implementation, explain the important code and Tailwind utility groups in changed files using plain language and practical examples. Focus on core logic, non-obvious patterns, and useful concepts; do not lecture on every obvious line.

## 7. First task: responsive navbar

Before implementation:
- Read `docs/AGENTS.md`, this file, `docs/DESIGN-SYSTEM-1.md`, and `working.md`.
- Inspect the repository and existing conventions.
- Confirm the installed Tailwind version and use its matching documentation/syntax.
- Inspect the supplied Wakaday reference.
- Present a small plan before coding.
- Limit the task to the navbar; do not start other homepage sections.
