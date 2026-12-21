<p align="center">
  <img src="public/logo.jpg" alt="The Wird Garden logo" width="96" />
</p>

<h1 align="center">The Wird Garden</h1>

<p align="center">
  <em>Start with a seed. End with a garden.</em><br />
  A gentle web app to memorize the Quran at your own pace, where every ayah you memorize earns seeds for your garden.
</p>

<p align="center">
  <img alt="CI" src="https://github.com/sarah-guellil/the-wird-garden/actions/workflows/ci.yml/badge.svg?branch=develop" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-38bdf8" />
  <img alt="Status" src="https://img.shields.io/badge/status-in_development-d98ba0" />
</p>

---

## About

**The Wird Garden** helps you build a daily *wird* (your daily portion of the Quran) and turn it into a habit of memorization (*hifz*).

The name comes from Arabic: **wird** (وِرْد, a daily portion) and **ward** (وَرْد, roses) are written with the same letters and differ by a single vowel. Day by day, your wird becomes a garden of roses.

The app is designed mainly for women, with a soft, floral identity and two characters who guide you:

- **Aya** walks with you through your plan, your lessons and your reviews.
- **Yasmin** is the gardener: she looks after your seeds and your garden.

## Features

### Available now

- 🌱 **Personalized onboarding** – Aya asks a few questions (surahs you already know, goal, method, pace, days per week) and builds your plan.
- 📖 **Memorization screen** – Quran text ayah by ayah, with transliteration, translation (Spanish or English) and ayah-by-ayah audio.
- 🔁 **6-4-4-6 method** – 6 times reading, 4 from memory, 4 reading and 6 from memory for each ayah, with a repetition counter.
- 🧭 **Several plans** – by ayah, by third of a page (up to two a day) or by full page, with an estimated finish date that moves with your real progress.
- ✅ **Starting evaluation** – if you already know some surahs, you recite them first and say how it went, so you start from where you really are.
- 💧 **Daily review** – first you memorize what is new, then you review what you already know.
- 📊 **Progress** – percentage of your goal, the 30 juz' and a streak of days.
- 🌷 **Your garden** – every memorized ayah gives you a seed. Yasmin sells you flowers in her boutique and they are planted in your garden.
- 🌙 **A sky that follows the prayer times** – the background changes from Fajr to Isha, with the real phase of the moon at night.
- 🌍 **Bilingual** – Spanish and English, with more languages planned.
- 📱 **Responsive** – designed for desktop and mobile.

Your progress is saved only in your browser for now.

### On the roadmap

- [ ] More garden areas (fountain courtyard, Quran orchard, lotus pond, cherry blossom hill) and a garden map
- [ ] Accounts, to keep your garden on every device
- [ ] Daily reminders
- [ ] Choose your reciter
- [ ] Installable app (PWA)

## Screenshots

<!-- Add screenshots to docs/screenshots/ and they will show up here -->
<p align="center">
  <img src="docs/screenshots/home.png" alt="Home page" width="49%" />
  <img src="docs/screenshots/onboarding.png" alt="Onboarding with Aya" width="49%" />
</p>

## Tech stack

| Area | Tools |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org/) (App Router, React Server Components) |
| Language | TypeScript |
| Styling | [Tailwind CSS 4](https://tailwindcss.com/) |
| Internationalization | Next.js built-in i18n with JSON dictionaries |
| Illustrations | Hand-made SVG components with CSS animations |
| Quality | ESLint, GitHub Actions (lint + build on every pull request) |

Everything is built with **free and open-source tools**.

## Getting started

You need [Node.js](https://nodejs.org/) 20 or later.

```bash
# Clone the repository
git clone https://github.com/sarah-guellil/the-wird-garden.git
cd the-wird-garden

# Install dependencies
npm install

# Create your local settings file
cp .env.example .env.local
```

The Quran text, translations and audio come from the Quran Foundation API, which needs your own credentials. Request them for free at [Quran Foundation for developers](https://api-docs.quran.foundation/) and put them in `.env.local`. This file is ignored by Git: **never commit your keys**.

```bash
# Start the development server
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

Other useful scripts:

```bash
npm run lint    # Check the code
npm run build   # Build for production
```

## Project structure

```
src/
├── app/[lang]/          # Pages, one version per language (es, en)
│   ├── page.tsx         # Home page
│   ├── start/           # Onboarding
│   └── (app)/           # Today, learn, evaluate, review, progress, garden, profile
├── components/          # One folder per screen, plus the characters (Aya, Yasmin)
├── i18n/                # Language config and dictionaries (es.json, en.json)
├── lib/                 # Logic without UI: plan, progress, review, garden, sky, Quran API
└── proxy.ts             # Redirects each visitor to their language
```

## Workflow

- `main` – stable version
- `develop` – integration branch
- `feature/*`, `docs/*` – one branch per change, merged into `develop` through a pull request

Every pull request runs lint and build automatically before it can be merged.

## Quran text and audio

No Quran text or audio files are stored in this repository. Everything is requested from the server while the app runs.

- **Text, translations, transliteration and audio:** [Quran Foundation API](https://api-docs.quran.foundation/) (Quran.com). Responses are cached for a few days at most, as the terms require.
- **Translations:** Spanish by Muhammad Isa García and English by Saheeh International, as published by Quran Foundation.
- **Recitation:** Mahmoud Khalil Al-Husary, teaching style (*muallim*), with Mishary Rashid Alafasy as a fallback.
- **Mushaf page data:** [quran-meta](https://github.com/quran-center/quran-meta) (MIT), to know which ayahs are on each of the 604 pages of the Madinah mushaf.

## Prayer times

The sky in the app follows the prayer times. They are calculated in the browser with [adhan](https://github.com/batoulapps/adhan-js) (MIT), using the city and calculation method the user picks in the profile. To find a city, the text the user types is sent to the [Open-Meteo Geocoding API](https://open-meteo.com/en/docs/geocoding-api), which uses [GeoNames](https://www.geonames.org/) data (CC BY 4.0). The chosen city is saved only in the user's browser. Without a city, the app uses fixed approximate times.

## Authors

Made with care by [Sarah Guellil](https://github.com/sarah-guellil).

## License

The source code is released under the [MIT License](LICENSE). The Quran text and recitations belong to their respective sources and are subject to their own terms.