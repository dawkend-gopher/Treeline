# Treeline data sources: licensing audit

Audited November 2026. This is a practical summary, not legal advice. Have a lawyer review it before Treeline takes payments or runs ads.

**Free beta (no money changing hands):** every source below is fine as Treeline is used today.
**Paid version:** three sources must change or be paid for first (marked ⚠).

| Source | Used for | License / terms | Free beta | Paid app |
|---|---|---|---|---|
| Open-Meteo (api.open-meteo.com) | Hourly forecast: temperature, wind, pressure, rain, humidity, sky | The free API is for non-commercial use only. Data is CC BY 4.0, so the visible credit "Weather data by Open-Meteo.com" is required (now shown on the Forecast tab and in Setup). | ✅ | ⚠ Buy an Open-Meteo commercial plan, or switch providers. Note the free National Weather Service forecast has no barometric pressure forecast, which the hunt score depends on. |
| Open-Meteo Historical Weather (archive-api.open-meteo.com) | 10 years of daily highs for the hunt score's normal temperature | Free for non-commercial use, CC BY 4.0 credit. A paid app needs Open-Meteo's Professional plan for history, or NOAA's public-domain 1991–2020 climate normals downloaded by the owner and bundled into the app. | ✅ | ⚠ |
| National Weather Service (api.weather.gov) | Severe weather alerts | US government, public domain. Asks apps to identify themselves; browsers send their own identification. Not a warning service: the app says so. | ✅ | ✅ |
| USGS The National Map (basemap.nationalmap.gov) | USGS aerial and USGS topo maps, offline areas | US government, public domain. | ✅ | ✅ |
| Esri World Imagery (server.arcgisonline.com) | "Esri satellite" map (optional; USGS aerial is now the default) | Free use is tied to Esri software and terms. Revenue-generating apps need an ArcGIS Location Platform account with authenticated requests (a key). Offline downloading is not allowed. | ✅ (keep the Esri credit) | ⚠ Get an ArcGIS Location Platform key (it has a free tier), or make USGS aerial the default. |
| Leaflet (stored in the app, vendor/leaflet) | Map engine | BSD-2 open-source license (copy in vendor/leaflet/LICENSE.txt). | ✅ | ✅ |
| ~~OpenStreetMap and OpenTopoMap~~ | Removed Dec 2026. Saved settings move to USGS aerial and USGS topo. | | | |
| Fonts (Oswald, Source Sans 3) | Fonts, stored in the app (fonts/) | SIL Open Font License (copies in fonts/). No longer loaded from Google. | ✅ | ✅ |
| Ammo list (ammo.json) | Factory load specs | Bullet weights, velocities and BCs are published facts from each manufacturer's own pages, and each entry cites its source. Brand names are trademarks, used only to identify the products. | ✅ | ✅ (have the lawyer glance at the brand-name usage) |
| Scope list (scopes.json) | Reticle marks, click values, calibrated power | Facts from each maker's manual or reticle chart (Vortex, Leupold, Bushnell); each entry lists its sources. Brand names identify the products. | ✅ | ✅ (have the lawyer glance at brand-name usage) |
| King James Version (bible/kjv.json) | Bible reader, verse of the day | The text is public domain in the US. (In the UK the KJV is under Crown patent, so check before selling there.) JSON from github.com/aruljohn/Bible-kjv, MIT license: keep the credit "KJV data by Arul John". | ✅ | ✅ |
| World English Bible (bible/web.json) | Bible reader, verse of the day | Public domain (ebible.org/web). "World English Bible" is a trademark that may be used only for the unchanged text, which Treeline shows unchanged. JSON from github.com/TehShrike/world-english-bible. | ✅ | ✅ |
| Sun, moon and solunar math | Astro calculations | Treeline's own code (public astronomy formulas). | ✅ | ✅ |

## Before charging, the to-do list
Done (Dec 2026): USGS maps are the default; OpenStreetMap and OpenTopoMap removed; fonts and Leaflet stored in the app; privacy policy and terms drafted (PRIVACY.md, TERMS.md).
1. Weather: buy an Open-Meteo commercial plan (Professional covers both the forecast and the normals history), or keep Standard for the forecast and bundle NOAA's climate normals file, downloaded by the owner from ncei.noaa.gov.
2. Esri satellite: get an ArcGIS Location Platform key, or remove the option.
3. Fill in the [bracketed] items in PRIVACY.md and TERMS.md, then have a lawyer review them, this list and the disclaimers.
4. Show the final privacy policy and terms inside the app and on the Play Store listing.
