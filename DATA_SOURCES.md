# Treeline data sources: licensing audit

Audited November 2026. This is a practical summary, not legal advice. Have a lawyer review it before Treeline takes payments or runs ads.

**Free beta (no money changing hands):** every source below is fine as Treeline is used today.
**Paid version:** three sources must change or be paid for first (marked ⚠).

| Source | Used for | License / terms | Free beta | Paid app |
|---|---|---|---|---|
| Open-Meteo (api.open-meteo.com) | Hourly forecast: temperature, wind, pressure, rain, humidity, sky | The free API is for non-commercial use only. Data is CC BY 4.0, so the visible credit "Weather data by Open-Meteo.com" is required (now shown on the Forecast tab and in Setup). | ✅ | ⚠ Buy an Open-Meteo commercial plan, or switch providers. Note the free National Weather Service forecast has no barometric pressure forecast, which the hunt score depends on. |
| NOAA 1991–2020 U.S. Climate Normals (bundled in data/normals) | Normal daily high for the hunt score's temperature factor | US government, public domain. Built once by tools/build_normals.py on GitHub Actions; the app makes no outside request for it. (Replaced the Open-Meteo history API in Dec 2026, which would have required its pricier Professional plan.) | ✅ | ✅ |
| National Weather Service (api.weather.gov) | Severe weather alerts | US government, public domain. Asks apps to identify themselves; browsers send their own identification. Not a warning service: the app says so. | ✅ | ✅ |
| USGS The National Map (basemap.nationalmap.gov) | USGS aerial and USGS topo maps, offline areas | US government, public domain. | ✅ | ✅ |
| Esri World Imagery (server.arcgisonline.com) | "Esri satellite" map (optional; USGS aerial is now the default) | Free use is tied to Esri software and terms. Revenue-generating apps need an ArcGIS Location Platform account with authenticated requests (a key). Offline downloading is not allowed. | ✅ (keep the Esri credit) | ⚠ Get an ArcGIS Location Platform key (it has a free tier), or make USGS aerial the default. |
| Leaflet (stored in the app, vendor/leaflet) | Map engine | BSD-2 open-source license (copy in vendor/leaflet/LICENSE.txt). | ✅ | ✅ |
| ~~OpenStreetMap and OpenTopoMap~~ | Removed Dec 2026. Saved settings move to USGS aerial and USGS topo. | | | |
| Fonts (Oswald, Source Sans 3) | Fonts, stored in the app (fonts/) | SIL Open Font License (copies in fonts/). No longer loaded from Google. | ✅ | ✅ |
| Ammo list (ammo.json) | Factory load specs | Bullet weights, velocities and BCs are published facts from each manufacturer's own pages, and each entry cites its source. Brand names are trademarks, used only to identify the products. | ✅ | ✅ (have the lawyer glance at the brand-name usage) |
| Scope list (scopes.json) | Reticle marks, click values, calibrated power | Facts from each maker's manual or reticle chart (Vortex, Leupold, Bushnell); each entry lists its sources. Brand names identify the products. | ✅ | ✅ (have the lawyer glance at brand-name usage) |
| Sun, moon and solunar math | Astro calculations | Treeline's own code (public astronomy formulas). | ✅ | ✅ |

## Before charging, the to-do list
Done (Dec 2026): USGS maps are the default; OpenStreetMap and OpenTopoMap removed; fonts and Leaflet stored in the app; normals switched to bundled NOAA data; privacy policy and terms drafted (PRIVACY.md, TERMS.md).
1. Weather: buy an Open-Meteo commercial plan (Standard should cover the forecast now that normals come from NOAA), or rebuild the forecast on another licensed provider.
2. Esri satellite: get an ArcGIS Location Platform key, or remove the option.
3. Fill in the [bracketed] items in PRIVACY.md and TERMS.md, then have a lawyer review them, this list and the disclaimers.
4. Show the final privacy policy and terms inside the app and on the Play Store listing.
