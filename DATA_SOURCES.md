# Treeline data sources: licensing audit

Audited November 2026. This is a practical summary, not legal advice. Have a lawyer review it before Treeline takes payments or runs ads.

**Free beta (no money changing hands):** every source below is fine as Treeline is used today.
**Paid version:** three sources must change or be paid for first (marked ⚠).

| Source | Used for | License / terms | Free beta | Paid app |
|---|---|---|---|---|
| Open-Meteo (api.open-meteo.com) | Hourly forecast: temperature, wind, pressure, rain, humidity, sky | The free API is for non-commercial use only. Data is CC BY 4.0, so the visible credit "Weather data by Open-Meteo.com" is required (now shown on the Forecast tab and in Setup). | ✅ | ⚠ Buy an Open-Meteo commercial plan, or switch providers. Note the free National Weather Service forecast has no barometric pressure forecast, which the hunt score depends on. |
| Open-Meteo Historical Weather (archive-api.open-meteo.com) | 10 years of daily highs, used to work out the normal high for the hunt score's temperature factor (added Dec 2026) | Same terms as the forecast API: free for non-commercial use only, CC BY 4.0 credit. Historical data needs the Professional plan or higher, not Standard. | ✅ | ⚠ Covered only by Open-Meteo's Professional tier or above, or replace with NOAA climate normals (public domain) bundled into the app. |
| National Weather Service (api.weather.gov) | Severe weather alerts | US government, public domain. Asks apps to identify themselves; browsers send their own identification. Not a warning service: the app says so. | ✅ | ✅ |
| USGS The National Map (basemap.nationalmap.gov) | USGS aerial and USGS topo maps, offline areas | US government, public domain. | ✅ | ✅ |
| Esri World Imagery (server.arcgisonline.com) | "Satellite" map | Free use is tied to Esri software and terms. Revenue-generating apps need an ArcGIS Location Platform account with authenticated requests (a key). Offline downloading is not allowed. | ✅ (keep the Esri credit) | ⚠ Get an ArcGIS Location Platform key (it has a free tier), or make USGS aerial the default. |
| OpenStreetMap tiles (tile.openstreetmap.org) | "Street" map | The OSM tile usage policy allows light use with the credit. Heavy use by distributed apps isn't allowed, and neither is bulk or offline download. | ✅ | ⚠ Remove it or switch to a paid OSM-based tile provider before a wide launch. |
| OpenTopoMap (tile.opentopomap.org) | "Topo" map | Map data © OpenStreetMap, style CC BY-SA. Runs on donated servers and asks for fair use. | ✅ | ⚠ Replace with USGS topo (public domain) for a wide launch. |
| Leaflet (cdnjs) | Map engine | BSD-2 open-source license. | ✅ | ✅ |
| Google Fonts (Oswald, Source Sans 3) | Fonts | SIL Open Font License. Loading them from Google shares visitors' IP addresses with Google, so mention it in the privacy policy (or host the fonts in the repo). | ✅ | ✅ (host locally to simplify the privacy policy) |
| Ammo list (ammo.json) | Factory load specs | Bullet weights, velocities and BCs are published facts from each manufacturer's own pages, and each entry cites its source. Brand names are trademarks, used only to identify the products. | ✅ | ✅ (have the lawyer glance at the brand-name usage) |
| Sun, moon and solunar math | Astro calculations | Treeline's own code (public astronomy formulas). | ✅ | ✅ |

## Before charging, the to-do list
1. Weather: buy the Open-Meteo commercial plan (Professional if we keep the history-based normals), or rebuild the forecast on another licensed provider. Cheaper option for normals: bundle NOAA's public-domain climate normals.
2. Maps: get an ArcGIS Location Platform key for satellite, make USGS topo the topo map, and drop or replace the Street map.
3. Host the fonts in the repo, and write the privacy policy and terms of use (including disclaimers for ballistics and shot recovery).
4. Have a lawyer review this list, the terms and the disclaimers.
