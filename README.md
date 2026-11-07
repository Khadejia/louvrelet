<div align="center">

# Louvrelet

**Explore tens of thousands of open-access artworks from the Cleveland Museum of Art. Search, filter, save your favorites, and share your list on any device with no account needed.**

![HTML5](https://img.shields.io/badge/HTML5-plain%20files-E34F26?logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-vanilla-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES2020-F7DF1E?logo=javascript&logoColor=black)
![API](https://img.shields.io/badge/API-Cleveland%20Museum%20of%20Art-000000)

[**Live demo**](#) · [Report a bug](../../issues)

![Louvrelet Home](docs/screenshot-homepage.png)

</div>

## Table of Contents

* [About the Project](#about-the-project)
* [Features](#features)
* [Screenshots](#screenshots)
* [Tech Stack](#tech-stack)
* [Getting Started](#getting-started)
* [Repository Structure](#repository-structure)
* [How It Works](#how-it-works)
* [Accessibility & Safety](#accessibility--safety)
* [Future Improvements](#future-improvements)
* [Limitations](#limitations)
* [Author](#author)

## About the Project

Louvrelet is an open-access artwork catalog built to deliver a smooth gallery experience without relying on heavy client frameworks, build processes, or complex server infrastructure. 

By consuming the Cleveland Museum of Art’s Public API, Louvrelet provides curation filters, detailed artwork views, and dynamic collection-building capabilities while operating entirely inside the client browser.

## Features

* **Curated Galleries:** Quick-access thematic portals (Paintings, Sculptures, Prints) alongside dynamically highlighted works currently on public display.
* **Advanced Search Filters:** Search across titles and descriptions with multi-parameter filtering (media type, provenance origin, historical era, active exhibit status).
* **Deep Artwork Detail:** Comprehensive metadata pages featuring high-resolution imagery, medium details, exact creation dates, gallery assignment details, and historical context.
* **Contextual Recommendation Engine:** Dynamically generates related artwork suggestions based on shared artist origin, era classification, and medium types.
* **Client-Side Collections:** Bookmark favorite works using persistent browser storage without sign-up steps.
* **Shareable Collection Links:** Generate direct share links containing list keys to share selected saved lists across devices.

## Screenshots

### Home Page
![Home Preview](docs/screenshot-homepage.png)

### Search & Filters
![Search Screen](docs/screenshot-search.png)

### Artwork Details
![Detail Screen](docs/screenshot-detail.png)

## Tech Stack

| Layer | Component | Description |
| --- | --- | --- |
| **Structure** | Semantic HTML5 | Document layout, accessible landmark sections, ARIA tags |
| **Presentation** | CSS3 | Custom properties, gallery grids, warm gallery aesthetic |
| **Logic Layer** | Vanilla JavaScript (ES2020) | Hash routing engine, DOM generation, API fetching, URL parameter sync |
| **Data Provider** | REST API | [Cleveland Museum of Art Open Access API](https://openaccess-api.clevelandart.org/) |

## Getting Started

### Prerequisites
A modern web browser with an active internet connection. No runtime environments or package installations are required.

### Local Setup

```bash
# 1. Clone the repository
git clone https://github.com/khadejia/louvrelet.git
cd louvrelet

# 2. Launch using any static file server
python3 -m http.server 8000
```

Navigate to `http://localhost:8000` in your web browser.

## Repository Structure

```text
louvrelet/
├── index.html     # Application frame container and main layout regions
├── styles.css     # Design tokens, typography rules, layout grids, components
├── app.js         # API integration layer, hash router, custom DOM rendering engine
├── README.md
└── docs/          # Screenshots and documentation media assets
    ├── screenshot-search.png
    ├── screenshot-detail.png
    └── screenshot-saved.png
```

## How It Works

### Hash Routing System
Louvrelet handles navigation purely client-side through location hash synchronization (`window.location.hash`), allowing shareable URL bookmarking without server routing rules:

| Route Path | View Controller |
| --- | --- |
| `#/` | Primary gallery landing view |
| `#/search?q=monet&type=Painting` | Filtered search result grid |
| `#/work/:id` | Detailed artwork breakdown |
| `#/saved` | Local user saved works view |
| `#/saved?ids=120,432,881` | Shared gallery payload view |

### Safe DOM Construction
Rather than using `innerHTML` injection, all dynamic DOM elements are constructed using an `h()` element creation helper function. API text string values are passed directly into text nodes, protecting against cross-site scripting risks from unverified external payload data.

## Accessibility & Safety

* **Semantic Regions:** Structural landmarks (`header`, `main`, `nav`, `footer`) allow clear screen-reader navigation.
* **Live Region Updates:** Search operations and collection saves trigger dynamic updates using `aria-live` status regions.
* **Keyboard Navigation:** Full focus state visibility styling across interactive card elements, links, and action buttons.
* **Reduced Motion:** Honored via `prefers-reduced-motion` CSS rules to simplify grid animations and hover actions.

## Future Improvements

* [ ] Refactor codebase to React with strict TypeScript domain modeling.
* [ ] Add automated fallback image placeholders for items with missing remote assets.
* [ ] Support downloadable export files (`JSON` / `CSV`) for saved collections.
* [ ] Add unit test coverage using Vitest for API normalize utilities.

## Limitations

* Requires an active internet connection to communicate with the Cleveland Museum of Art API servers.
* Shared collection URLs support up to $40$ items per single link payload string.
* Search result sorting functions against loaded result batches on the page rather than full database queries.

## Author

**Khadejia Viveros** · [Portfolio](#) · [LinkedIn](https://www.linkedin.com/in/khadejiaviveros/)