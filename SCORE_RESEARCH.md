# Treeline hunt score: research brief (whitetail)

December 2026, approved and built in version 1.13. Each factor lists what the research found, an evidence grade, and its weight. Section 10 has the per-target weights the app actually uses (does, any deer, mature buck). The single weights in sections 1–8 were the first draft before the target split.

Evidence grades:
- **Strong:** repeated GPS-collar studies agree.
- **Moderate:** a real but smaller or less consistent effect.
- **Weak:** mixed results or small effects.
- **None found:** studies looked and didn't find a consistent effect.

## 1. Light and time of day: Strong, weight 35
- Deer are crepuscular: most active around sunrise and sunset (MSU Extension P4068; Penn State Deer-Forest Study; Webb et al. 2010).
- Penn State's October doe data peaked at about 140 m/hour around 6 PM, against about 50 m/hour midday.
- In the score: the existing light curve (legal light, with a peak at dawn and dusk), kept as the largest factor.

## 2. Rut phase (local): Strong, weight 25
- Buck movement is higher through the peak of the rut, both day and night, than any other time of year (Texas A&M-Kingsville GPS study, cited by the National Deer Association).
- Mississippi breeding dates vary widely by region: in extreme SE Mississippi they can run five weeks later than in parts of the Delta (MDWFP mean conception date map). They don't shift from year to year for a given area (MDWFP, 40+ years of data).
- Hunter-observable rutting activity peaks about two weeks *before* the mean breeding date (MDWFP).
- In the score: the hunter enters their area's mean conception date from the MDWFP map (with a link) or their own state's map, or picks a default. The score then follows a curve:
  - Pre-rut (from about 35 days before): rising.
  - Seeking and chasing (about 21 to 7 days before): high.
  - Peak observable activity (about 14 days before, through the conception date): highest.
  - Breeding / lockdown (about 0 to 10 days after): somewhat lower daytime sightings.
  - Post-rut (10 to 30 days after): lower.
  - A small secondary bump about 28 days after, when unbred does cycle again.

## 3. Temperature: Moderate, weight 12
- An MSU study found no general weather pattern, "except that temperature influenced deer movements more than any other weather variable."
- Penn State (2013–2023, during the rut): the warmer the daily high, the fewer miles bucks traveled in daylight.
- MSU's Strickland: changes around fronts were real but "always subtle."
- In the score: today's high compared with the normal high for the date and place (cooler than normal scores higher), plus a penalty for unusually hot days. This replaces the current "temperature dropping" logic.

## 4. Hunting pressure: Moderate, weight 10
- Auburn (Wiskirchen et al. 2022, Alabama GPS collars): deer changed their daytime behavior after weekends, compared with Fridays, and the shift lasted until Wednesday, even with less weekday hunting.
- Auburn (Sullivan et al. 2018): after a stand was hunted, deer used the area around it less at midday and more at night in the following days.
- In the score:
  - A weekday bonus, strongest Wednesday through Friday.
  - Opening weekends and holidays score lower.
  - A per-stand "rest" factor using your journal: a stand you sat yesterday scores lower than one rested for several days.

## 5. Wind: Weak, weight 6
- Penn State: deer moved somewhat more in daylight with a breeze and less on windy nights. Bucks moved less on windy nights.
- Auburn: little effect in pre-rut and rut. Post-rut, buck activity dropped as wind rose.
- National Deer Association summary: wind effects aren't big enough to decide whether to hunt.
- In the score: a light to moderate breeze is neutral or slightly positive, and strong wind (about 16+ mph) is slightly negative, more so post-rut. A safety note appears for gusty days. Wind *direction* stays in the stand planner, which is the part that really matters.

## 6. Rain: Weak, weight 4
- Penn State: rain reduced buck movement in 2013. In 2015–2016 that held only with little or no wind. No significant effect on does.
- In the score: a small penalty for steady rain, and a small bonus for the hours right after rain ends (a common observation, kept small because it's untested).

## 7. Barometric pressure: Weak, weight 4
- MSU and a Texas study (Hellickson and Miller) found no consistent link between buck activity and pressure.
- MSU's Strickland: "I can't find any compelling evidence that's going to make me go hunt by looking at the forecast or the barometer."
- In the score: kept small. Rising pressure after a front gets a slight bonus, because fronts bring the cooler temperatures that do matter.

## 8. Moon and solunar: None found, weight 4 (tie-breaker)
**What the studies found:**
- Penn State: moon phase had an insignificant effect. Does moved only a few meters per hour more or less.
- A 2010 International Journal of Ecology study: no effect on daily, daytime or nighttime movement.
- Auburn (Sullivan et al. 2016): solunar charts "may be misleading." Outdoor Life's summary of the same work noted a solunar table was relatively accurate at identifying peak buck activity times, mostly because those times overlap dawn and dusk.
- MSU tested the moon theories with 48 GPS-collared bucks in central Mississippi (Extension publication P4068).

**What hunters and believers say:**
- John Alden Knight laid out solunar theory in 1926 and published tables in 1936. They were syndicated to almost 100 newspapers, and thousands of sportsmen swore by them.
- The "Rutting Moon" theory (Charles Alsheimer and wildlife biologist Wayne Laroche): the second full moon after the autumn equinox triggers peak rutting activity. It's based on their own long-running, non-peer-reviewed observations and published every year in Deer & Deer Hunting.
- Moon position (overhead or underfoot) timing is championed by hunters such as Adam Hays.
- In MSU's social media survey, 83 percent of hunters believed the moon has some influence.

**In the app:**
- The solunar dial, periods and moon calendar stay, with a "What hunters believe / What studies found" panel.
- An optional Rutting Moon date is shown alongside the biological rut calendar.
- The moon gets a small tie-breaker weight in the score, adjustable to 0, or up to 15 for believers.

## 9. Your own journal: calibrates the rest
- After about 15 sits, Treeline checks which factors actually matched your sightings at your stands, and nudges the weights for you (capped, and shown openly). Local patterns (food sources, pressure, terrain) beat any general model.

## 10. What you're hunting: does vs bucks (built)
Does and bucks follow different calendars, so the hunter picks a target and each gets its own weights (out of 100, before the moon's share comes out):

| Factor | Does (meat) | Any deer | Mature buck |
|---|---|---|---|
| Light / time of day | 40 | 35 | 30 |
| Season timing (doe food calendar) | 15 | 10 | — |
| Rut phase | 8 (doe curve) | 18 (buck curve) | 30 (buck curve) |
| Temperature vs normal | 12 | 12 | 12 |
| Hunting pressure and stand rest | 12 | 12 | 14 |
| Wind / rain / barometer | 6 / 4 / 3 | 6 / 4 / 3 | 5 / 3 / 3 |
| Moon (solunar) | 0–15, default 5, taken proportionally from the rest | same | same |

Evidence behind the split:
- Bucks: MSU's Mississippi GPS-collar work found about a third of buck movements in daylight in October–November, rising past 40% in the rut, with daily distance nearly doubling. Bucks avoided stand locations for 3–5 days after a single hunt, and daylight visits to hunted areas fell from about 1 in 3 early to 1 in 20 by week 13 (Field & Stream summary of the collar research).
- Does: an Auburn study found doe movement rate and activity greatest near the peak of breeding, with about half of does making short excursions out of their home range around their own conception date. Outside that, doe movement follows food.
- Doe season timing: early season deer are unpressured and adult does are easy to tell from small fawns; late season brings cold weather (meat care) and well-defined feeding patterns.
- Pressure: deer daytime activity fell 24% on Sundays compared with Fridays (Wiskirchen et al. 2022).

How each is built:
- **Rut phase** uses the hunter's own mean conception date (Setup, with a link to the MDWFP map). Until it's set, the factor is neutral (0.5). Buck curve: 0.2 at 60 days before, 0.35 at 35 before, 0.75 at 21 before, 1.0 from 14 before through the breeding date, 0.55 through lockdown and post-rut, a bump to 0.7 at 28 days after (second rut), then 0.3. Doe curve: 1.0 within 5 days of the breeding date, tapering to 0.4 by 21 days.
- **Light**: unchanged, except for buck and any-deer hunters, midday counts 0.6 instead of 0.3 during peak rut activity (21 days before through the breeding date).
- **Temperature**: today's forecast high against the normal high for the date (10 years of Open-Meteo history, ±7-day smoothing). Falls back to change from yesterday when the normal isn't available. Hours at 72°F+ and 80°F+ are capped low.
- **Hunting pressure**: day of week (Sunday lowest, Thursday/Friday highest, Thanksgiving and Christmas week treated like weekends) blended with how recently you sat (45% of the factor for buck hunters, 25% otherwise). The stand planner also marks down stands sat in the last 4 days (strongly for buck hunters).
- **Journal tuning**: after 15 sits logged with factor data, each factor's weight is nudged by how well it correlated with the target's count (does, bucks, or all deer). Capped at ±30%, shrunk toward no change with few sits, and shown in the Journal. It can be turned off in Setup.
- **Season plan card**: phase-by-phase tips for does or bucks, a whole-season plan, and a rut calendar strip with the Rutting Moon marked for reference (not used in the score).

## Sources
- Penn State Deer-Forest Study blog: moon (deer.psu.edu/wandering-in-the-moonlight), wind (deer.psu.edu/blown-away; deer.psu.edu/winds-surprising-effects-on-deer-movement), rain (deer.psu.edu/deer-and-rain-take-2), temperature (deer.psu.edu/the-heat-is-on)
- Mississippi State University Extension P4068, "Lunar Legends: Does the Moon Influence Buck Activity?" (extension.msstate.edu)
- Webb et al. 2010, International Journal of Ecology (doaj.org/article/98c06121b2744793be79f44614fcd27f)
- Sullivan et al. 2016, Journal of the Southeastern Association of Fish and Wildlife Agencies, "Movement with the Moon" (deerlab.auburn.edu)
- Sullivan et al. 2018, Wildlife Biology (deerlab.auburn.edu)
- Wiskirchen et al. 2022, Wildlife Research (publish.csiro.au/wr/WR21047)
- MSU Deer Lab GPS-collar research (Mississippi buck daytime movement and stand avoidance, via Field & Stream)
- Auburn Deer Lab, doe excursions around conception
- MDWFP deer breeding date map and "What triggers the whitetail rut" (mdwfp.com)
- National Deer Association, "Does weather impact deer movement?" and "Hunting cold fronts" (deerassociation.com)
- MeatEater / Wired to Hunt reviews of temperature, barometric pressure and the Rutting Moon theory (themeateater.com)
- Solunar history: Time magazine archive; solunar.com; Carolina Sportsman
