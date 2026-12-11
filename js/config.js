/* =====================================================================
   TREELINE HUNT KIT — SETTINGS YOU CAN SAFELY CHANGE
   Files, in load order (see index.html):
   js/config.js ...... this file: species, score weights, form fields, tips, tours
   js/core.js ........ pure math: sun/moon, solunar, hunt score, ballistics
   js/util.js ........ small helpers, icons, default data
   js/data.js ........ saving, weather, factory ammo list
   js/draw.js ........ drawings: moon dial, turret, target, deer, map
   js/ui.js .......... pop-up sheets, help tips, tours, first-run setup
   js/screens/*.js ... one file per screen (tab)
   js/main.js ........ tab bar, page switching, start-up
   OLD OVERVIEW:
   1. CONFIG ........ knobs you can safely change: species, score weights,
                      form fields, help-tip wording, guided-tour steps
   2. CORE .......... pure math: sun/moon, solunar, hunt score, ballistics
   3. STORE ......... saving (your Claude account, else this phone)
   4. WEATHER ....... live forecast (Open-Meteo) with manual fallback
   5. DRAWINGS ...... moon dial, turret, target, scope view, deer
   6. SCREENS ....... one object per tab. Add a tab = add one object.
   ===================================================================== */

/* ---------- 1. CONFIG ---------- */
/* RELEASE: bump the version and write a line or two whenever you publish changes.
   Testers see these notes once, the first time they open the new version. */
const RELEASE = {
  version: '1.17',
  notes: [
    'The Bible is now in Treeline: the King James Version and the World English Bible (pick one in Setup). Read by book and chapter, search, and save verses. It saves to your phone once and then works with no service. Find it in the Journal, or in the stand during a sit.',
    'A verse of the day greets you the first time you open the app each day. It never pops up during a sit.',
    'Where Treeline gives ethical guidance (clean shots, game laws, tracking a hit deer, caring for the meat), it now shows the Christian reasons and the Bible verses behind it. Tap a reference to read the verse.',
    'Scout (Stands → Scout): mark sightings, game trails, tracks, scrapes, rubs, beds and more right where you stand, using GPS. It works with no cell service and shows on your offline maps. Filter by type, how recent, and time of day.',
    'Find my truck: tap I parked here, and an arrow and distance lead you back with no signal.',
    'Measure your group from a photo of the target, then send it to Sight-in for clicks or log it as a range group.',
    'Season wrap-up in the Journal: your season in numbers, best stand and time, and a picture you can share.',
    'Help me age it: a jawbone key and live-buck guide in the harvest log, from Maryland DNR and University of Missouri Extension.',
    'Testers: there\'s a new Field test checklist in Setup. Try each item on your phone, mark how it went, and tap Send my results. Thank you!',
    'New scope list: Locker → Edit rifle → Pick my scope. Choose your Vortex, Leupold or Bushnell scope and Treeline fills in the reticle, click value and the power its marks are true at, then names the exact mark to hold on.',
    'Subsonic ammo: more subsonic loads, including .308 Win from Federal and Barnes, plus .300 Blackout, .30-30 and .45-70, with a Subsonic only filter in the ammo list.',
    'Stand mode: tap Start my sit, then +Doe / +Buck as deer show up. End the sit and it goes straight into your journal. There\'s also a button to measure a shot angle with your phone.',
    'Meat care: the Forecast tells you if it\'s cold enough to hang a deer or whether it needs a cooler today, based on health-department and extension guidance. The harvest log now tracks where the meat is and how many pounds you got.',
    'Thermals: on light-wind days, Treeline shows how air sliding down or up the slope at each stand can carry your scent, as a dashed blue cone on the map.',
    'Food sources: mark oaks, plots and fields on the Stands map and update how they\'re producing. Your journal learns which ones bring deer.',
    'Trail cameras: add camera photos to a stand. Treeline reads when each was taken and shows what time of day deer pass by.',
    'Also new: a 14-day outlook, a Large text option, Custom BDC reticles (type your scope\'s marks), sharing places with a buddy by link, and a refreshed first-time setup.',
    'Maps: USGS aerial is now the default, and the Topo and Street maps were replaced by USGS topo (free government maps you can also save offline). The sharper Esri satellite map is still there.',
    'Fonts and the map engine are now stored in the app, so it loads faster and sends less to outside servers.',
    'New whitetail hunt score, built from GPS-collar research. Pick what you\'re after (does for meat, any deer, or a mature buck) and the score weighs time of day, your local rut, temperature compared with normal, and hunting pressure for that goal. Every factor shows how strong its evidence is.',
    'Set your area\'s breeding date in Setup (there\'s a link to the MDWFP map) and the Forecast shows a season plan for your rut phase, with tips for does or bucks.',
    'The moon is now a small tie-breaker you control (0 to 15%), with a new panel on what hunters believe and what the studies found, including this season\'s Rutting Moon.',
    'Vortex Dead-Hold BDC (MOA) reticle added. Pick it in Locker → Edit rifle and enter the power its marks are true at. The Range card then shows which yardage each hashmark matches for your load, next to Vortex\'s sample chart, and names the exact mark to hold on.',
    'Your journal now tracks does and bucks separately in What\'s working, and after 15 sits it starts tuning the score to what you actually see. The stand planner also notices stands you sat in the last few days.',
    'Offline map fix: close-up detail now downloads reliably (it could fail for spots you had already viewed), with retries when the map server is busy. Saved areas shows how much of each zoom level is saved, with a Fill in missing button. Missing close-ups show as an enlarged, slightly blurry version instead of gray.',
    'Offline maps are easier to trust: saved areas have a gold outline, a badge tells you if the spot you\'re viewing is saved, and "Check offline" shows only what\'s saved on your phone, exactly as it looks with no signal.',
    'Factory loads from the list now bring their bullet length and minimum expansion speed where Federal publishes them, so spin drift and ethical range work automatically.',
    'Range sessions can now true your BC as well as your speed when you have groups out past about 600 yd. Inside that, a corrected speed alone explains your groups.',
    'Check scope clicks: a tall-target test that corrects a scope whose clicks move a little more or less than labeled.',
    'Stand screen: lead for a walking deer, and how far a 3 mph wind misread would move the shot.'
  ]
};

const CONFIG = {
  defaultLocation: {name:'Brandon, MS', lat:32.2732, lon:-89.9859},
  legalLightMin: 30,                    // minutes before sunrise / after sunset
  solunar: {majorMin:60, minorMin:30},  // half-width of each window (major = 2 h total)
  clicksPerTurn: 60,
  // Map styles. Free public sources, fine for personal use; switch to a paid provider if the app goes public.
  maps: {
    // US government maps (public domain): free for any use, including a paid app, and the only
    // ones you can save for offline use. USGS aerial is the default.
    usgsSat: {label:'USGS aerial', offline:true, url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/{z}/{y}/{x}', opt:{maxZoom:19, maxNativeZoom:16, attribution:'USGS The National Map: Orthoimagery (USDA NAIP)'}},
    usgsTopo:{label:'USGS topo',   offline:true, url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', opt:{maxZoom:19, maxNativeZoom:16, attribution:'USGS The National Map'}},
    // Esri imagery: sharper in some places. Fine for the free beta; a paid app needs an ArcGIS
    // Location Platform key (see DATA_SOURCES.md). No offline saving allowed.
    sat:   {label:'Esri satellite', url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', opt:{maxZoom:19, attribution:'Imagery © Esri, Maxar, Earthstar Geographics'}}
  },
  // Offline map saving: the most map squares one saved area may hold (about 25 KB each).
  offlineMaxTiles: 2500,
  // Where tester feedback goes. Put your email between the quotes, e.g. 'you@example.com'.
  // Left empty, the Feedback button opens the phone's share menu so testers can text it to you.
  feedbackEmail: 'christophershutemaths@gmail.com',
  scentConeMeters: 250,
  // Reticles. unit + step = what one hash mark is worth. Add your own here.
  reticles: [
    {name:'Duplex (plain crosshair)'},
    // Filled in from the scope list (scopes.json): Locker → Edit rifle → Pick my scope.
    {name:'My scope (picked from the list)', fromScope:true},
    // Plain-crosshair hunting reticles under their own names. No hold marks: hold with inches or dial.
    {name:'Leupold Duplex'}, {name:'Vortex V-Plex'}, {name:'Bushnell Multi-X'}, {name:'Nikon / Burris Plex'},
    {name:'MOA hash marks, 1 MOA apart', unit:'MOA', step:1},
    {name:'MOA hash marks, 2 MOA apart', unit:'MOA', step:2},
    // Any BDC reticle (Burris Ballistic Plex, Leupold Boone & Crockett, Nikon BDC, others): type the
    // mark values from your scope's own manual, since they change from model to model.
    {name:'Custom BDC (enter my scope\'s marks)', unit:'MOA', step:2, sfp:true, custom:true},
    // Vortex Dead-Hold BDC (MOA), from Vortex's reticle manual (VTX M-00355 and the Crossfire II manual).
    // Second focal plane: the values are true at the scope's highest power on most models.
    {name:'Vortex Dead-Hold BDC (MOA)', unit:'MOA', step:2, sfp:true, maker:'Vortex',
      bdc:[1.5,4.5,7.5,11], bdcNames:['1st hashmark','2nd hashmark','3rd hashmark','top of the bottom post'], bdcShort:['1st','2nd','3rd','post'],
      windPost:8,   // windage hashmarks every 2 MOA; the thick side posts start 8 MOA from center
      calNote:'Vortex says the marks are true at the highest power on most models. Check your scope\'s manual.',
      classes:[
        {id:'A', name:'High power', cal:'.30-06, .308, .270, 6.5 Creedmoor', re:/30-06|\.?308|\.?270|6\.5|creed/i, zero:100, yd:[200,300,400,500]},
        {id:'B', name:'High power / magnum', cal:'.300 Win Mag, 7mm Rem Mag', re:/mag/i, zero:200, yd:[300,400,500,600]},
        {id:'C', name:'High-velocity small caliber', cal:'.223, 5.56, .243', re:/223|5\.56|243/i, zero:200, yd:[300,400,500,600]},
        {id:'D', name:'Rimfire', cal:'.22 LR', re:/22 ?lr|long rifle/i, zero:50, yd:[70,90,110,130]},
        {id:'E', name:'Straight wall', cal:'.450 Bushmaster, .350 Legend, .45-70', re:/450|350|45-70/i, zero:100, yd:[150,200,250,300]}]},
    {name:'MIL hash marks, 0.5 MIL apart', unit:'MIL', step:0.5},
    {name:'MIL hash marks, 1 MIL apart', unit:'MIL', step:1}
  ],
  fpsPerInch: 25,                       // velocity lost per inch of barrel shorter than the box's test barrel (rule of thumb)                    // only changes how the turret drawing spins
  // Each species = how much each factor matters (weights add to 1).
  species: {
    deer:   {label:'Whitetail deer', w:{light:.25,solunar:.20,pressure:.20,wind:.15,temp:.15,rain:.05}, windCurve:'calm'},
    turkey: {label:'Turkey',         w:{light:.35,solunar:.05,pressure:.10,wind:.25,temp:.05,rain:.20}, windCurve:'calm', morning:true},
    hogs:   {label:'Hogs',           w:{light:.30,solunar:.15,pressure:.15,wind:.15,temp:.20,rain:.05}, windCurve:'calm', night:true},
    ducks:  {label:'Ducks',          w:{light:.30,solunar:.05,pressure:.15,wind:.30,temp:.15,rain:.05}, windCurve:'windy'}
  },
  // Whitetail: what you're after. Weights add to 100 before the moon's share comes out.
  // light=time of day, season=doe season timing, rut=rut phase, temp=temperature vs normal,
  // hpress=hunting pressure (weekday + your own stand rest), wind, rain, pressure=barometer.
  targets: {
    doe:  {label:'Does (meat)', w:{light:40,season:15,rut:8, temp:12,hpress:12,wind:6,rain:4,pressure:3}},
    any:  {label:'Any deer',    w:{light:35,season:10,rut:18,temp:12,hpress:12,wind:6,rain:4,pressure:3}},
    buck: {label:'Mature buck', w:{light:30,          rut:30,temp:12,hpress:14,wind:5,rain:3,pressure:3}}
  },
  // Form fields. Add a line here and it shows up in the edit form automatically.
  // tip: the name of a help tip below, shown as a "?" button next to the field.
  rifleFields: [
    {k:'name',label:'Name',type:'text'},
    {k:'caliber',label:'Caliber',type:'text'},
    {k:'sightIn',label:'Scope height over bore (in)',type:'number',step:.05,tip:'sightIn'},
    {k:'clickUnit',label:'Turret unit',type:'select',opts:['MOA','MIL'],tip:'moa'},
    {k:'clickValue',label:'Value per click',type:'number',step:.025,tip:'clicks',help:'1/4 MOA = 0.25 · 1/8 MOA = 0.125 · 0.1 MIL = 0.1'},
    {k:'zeroYd',label:'Zero distance (yd)',type:'number',step:5,tip:'zero'},
    {k:'reticle',label:'Reticle',type:'select',get opts(){ return CONFIG.reticles.map(x=>x.name); },tip:'reticle'},
    {k:'bdcMarks',label:'BDC marks below center (from your manual)',type:'text',when:o=>/^Custom BDC/.test(o.reticle||''),tip:'custombdc',help:'Only for "Custom BDC". List each mark\'s value from center, top to bottom, separated by commas. Example: 1.5, 4.5, 7.5, 11'},
    {k:'bdcUnit',label:'Those marks are in',type:'select',opts:['MOA','MIL'],tip:'custombdc',when:o=>/^Custom BDC/.test(o.reticle||'')},
    {k:'retMag',label:'Power the reticle marks are true at (x)',type:'number',step:1,tip:'retmag',help:'Usually your scope\'s highest power (for example 12 on a 4-12x). Leave blank if your reticle is in the first focal plane.'},
    {k:'barrelIn',label:'Barrel length (in)',type:'number',step:.5,tip:'barrel'},
    {k:'twist',label:'Barrel twist (e.g. 1:10)',type:'text',help:'Stamped on many barrels or listed by the maker. Add "left" for a left-hand twist.'},
    {k:'notes',label:'Notes',type:'textarea'}
  ],
  loadFields: [
    {k:'name',label:'Name',type:'text'},
    {k:'kind',label:'Type',type:'select',opts:['Factory','Handload']},
    {k:'grains',label:'Bullet weight (gr)',type:'number',step:1},
    {k:'bc',label:'Ballistic coefficient (BC)',type:'number',step:.001,tip:'bc'},
    {k:'model',label:'BC type',type:'select',opts:['G1','G7'],help:'Use G1 unless the box says G7.'},
    {k:'bc7',label:'G7 BC (optional)',type:'number',step:.001,tip:'g7'},
    {k:'mv',label:'Box velocity (fps)',type:'number',step:5,tip:'mv'},
    {k:'testBarrel',label:'Box test-barrel length (in)',type:'number',step:.5,help:'Often printed near the velocity. 24 is common.'},
    {k:'mvChrono',label:'Chronograph velocity (fps), if you have it',type:'number',step:5,tip:'chrono'},
    {k:'tempRef',label:'Temperature that velocity was measured at (°F)',type:'number',step:1,help:'Box speeds are usually at 59°F. Use your chronograph day\'s temperature if you chronographed.'},
    {k:'tempSens',label:'Speed change per 10°F (fps), optional',type:'number',step:1,tip:'tempsens'},
    {k:'bulletLen',label:'Bullet length (in), optional',type:'number',step:.001,tip:'bulletlen'},
    {k:'minExpFps',label:'Minimum expansion speed (fps), optional',type:'number',step:50,tip:'minexp'},
    {k:'powder',label:'Powder',type:'text',when:l=>l.kind==='Handload'},
    {k:'charge',label:'Charge (gr)',type:'text',when:l=>l.kind==='Handload',help:'Record only data from a published load manual.'},
    {k:'primer',label:'Primer',type:'text',when:l=>l.kind==='Handload'},
    {k:'coal',label:'Overall length (in)',type:'text',when:l=>l.kind==='Handload'},
    {k:'notes',label:'Notes',type:'textarea'}
  ]
};

/* Help tips: the "?" buttons. Edit the words freely. pic = which drawing to show. */
const TIPS = {
  minexp:{t:'Minimum expansion speed', b:'The slowest impact speed at which the bullet maker says the bullet still opens up reliably. Federal lists it as "Terminal Performance Minimum Velocity" on many product pages, and other makers publish similar numbers. Treeline uses it to work out how far this load stays effective on game. Leave it empty if you can\'t find it, and the energy guideline is used alone.'},
  pbr:{t:'Point-blank range', b:'The distance you can hold dead-on and still hit inside the vital zone, because the bullet never rises or falls more than half the zone above or below your crosshair. Treeline also finds the zero distance that stretches that range the farthest. The vital zone defaults to 8", roughly a deer\'s heart-lung area. Change it under Range card → Hunting ranges.'},
  ethicalr:{t:'Ethical range', b:'Treeline stops this at the closest of two limits: where the bullet slows below its minimum expansion speed (if you entered one), and where energy falls below your guideline (1,000 ft-lb by default, a common rule of thumb for deer). It\'s a limit for the bullet, not for you. Practice at the distances you plan to shoot, and pass on shots you\'re not confident in.', faith:'shot'},
  extras:{t:'Small effects', b:'Spin drift: a spinning bullet slowly drifts toward its spin (right for most rifles), about 1–2" at 500 yd. Earth\'s rotation (Coriolis) adds a fraction of an inch at hunting distances. Crosswind jump: a crosswind tips the bullet slightly up or down as it leaves the barrel. Treeline uses Bryan Litz\'s published formulas. Spin drift is most accurate when your barrel twist and the bullet length are filled in.'},
  tempsens:{t:'Temperature sensitivity', b:'Many powders lose speed in cold weather and gain it in heat. If your ammo maker or your own chronograph tells you how many fps it changes per 10°F, enter it here and Treeline adjusts the speed for today\'s temperature. Leave it empty if you don\'t know. Some modern loads, such as Hornady Superformance, are made to change very little.'},
  bulletlen:{t:'Bullet length', b:'The length of the bullet itself, not the whole cartridge. Federal lists it on each product page, and bullet makers list it for handloaders. With your barrel twist, it lets Treeline calculate how stable the bullet is, which sets the spin drift. Without it, Treeline assumes a typical value.'},
  uncert:{t:'How far off could it be?', b:'Treeline re-runs your trajectory with the speed a little faster, the BC a little lower, and the wind call a little off, then shows how far the impact moves at each distance. It\'s an estimate of typical error, not a guarantee. The speed numbers assumed are about 15 fps if trued, 20 if chronographed, 60 for a barrel-adjusted box speed and 75 for a plain box speed.'},
  groups:{t:'Range sessions', b:'Shoot a group at a known distance and measure how far its center landed above or below your aim. Log a few at different distances (200, 300, 400 yd are ideal). Treeline finds the velocity that makes its predictions match all of them, which is more reliable than truing from a single shot. If you dialed elevation for a group, enter the clicks so they can be accounted for.'},
  shotmark:{t:'Marking a shot', b:'Right after the shot, while you still have the spot fixed: face where the animal stood, tap "Use phone compass" (or pick a direction), enter the distance from your rangefinder or best guess, and save. Treeline puts a pin where the animal was, so you can walk to it later even in thick cover or after dark. Add blood or sign along the way to build a trail on the map.'},
  score:{t:'Hunt score',b:'A 0–100 rating of how likely deer are to be moving in daylight. For whitetail it\'s built from GPS-collar research: time of day counts most, then your local rut, temperature compared with normal, and hunting pressure. Wind, rain and the barometer count a little, and the moon is a small tie-breaker you control. Each factor shows how strong its evidence is. Your journal fine-tunes it after about 15 sits.'},
  target:{t:'What you\'re hunting',b:'Does and bucks follow different calendars. Does follow food, so early and late season score higher. Mature bucks follow the rut and avoid pressure, so the rut and stand rest count more. Any deer sits in between.'},
  rutdate:{t:'Your breeding date',b:'The average date does in your area are bred (the mean conception date). State wildlife agencies map it from doe samples. Peak rut activity, when bucks chase and cruise in daylight, comes about two weeks before it. In Mississippi it varies by more than a month from one region to another, so look up your own spot.'},
  moonw:{t:'Moon weight',b:'How much the solunar periods count in the score. Studies haven\'t found a consistent moon effect, so the default is small (5%). Set 0 to ignore it, or up to 15 if you believe in it.'},
  solunar:{t:'Solunar periods',b:'John Alden Knight\'s 1926 theory: animals move more when the moon is overhead or underfoot (major periods, about 2 hours) and when it rises or sets (minor, about 1 hour). The evidence is mixed, but a period that lands on dawn or dusk is worth planning around.',pic:'dial'},
  legal:{t:'Legal shooting light',b:'Most states allow shooting from about 30 minutes before sunrise to 30 minutes after sunset, but rules differ by state and species. Set yours in Setup and check your state\'s regulations.', faith:'law'},
  pressure:{t:'Barometer',b:'Many hunters see animals feed ahead of a falling barometer (a front coming in) and move again as it rises after the front passes.'},
  bc:{t:'Ballistic coefficient (BC)',b:'How well a bullet slips through the air. A higher number keeps its speed better and drops less. It\'s printed on most ammo boxes or the maker\'s website.',pic:'bc'},
  moa:{t:'MOA and MIL',b:'Two ways to measure small angles. 1 MOA is about 1 inch at 100 yards and 2 inches at 200. 1 MIL is 3.6 inches at 100 yards. Your turret caps say which your scope uses.',pic:'moa'},
  clicks:{t:'Turret clicks',b:'Each click moves where the bullet lands by a small, fixed amount, usually 1/4 MOA (about 1/4 inch at 100 yards). Turn toward the arrow marked UP to hit higher, or R to hit further right.',pic:'turret'},
  zero:{t:'Zero distance',b:'The distance where the bullet lands exactly on the crosshair. 100 yards is the most common deer-rifle zero.'},
  sightIn:{t:'Scope height',b:'From the center of the barrel to the center of the scope. Measure it, or use 1.5 inches for most hunting rifles.'},
  hold:{t:'Dial or hold',b:'Dial means turning the turret so the crosshair is dead-on at that distance. Hold means leaving the turret alone and aiming higher by the amount shown. When an animal is in front of you, holding is usually faster.'},
  mv:{t:'Muzzle velocity',b:'How fast the bullet leaves the barrel. The box number comes from a test barrel that may be longer than yours, so your real speed is often a bit lower. A chronograph tells you exactly.'},
  barrel:{t:'Barrel length',b:'A shorter barrel usually means a slower bullet than the box says. Treeline subtracts about 25 fps for every inch your barrel is shorter than the box\'s test barrel. That\'s a rule of thumb; truing or a chronograph beats it.'},
  chrono:{t:'Chronograph',b:'A chronograph measures your real bullet speed. If you enter it, Treeline uses it instead of the box number.'},
  truing:{t:'Truing',b:'Shoot at a long distance (200 to 300 yards), measure how far above or below the bullseye the group landed while aiming dead-on, and enter it. Treeline works backward to find the bullet speed that matches what really happened. This fixes every number in the app for that load.'},
  meat:{t:'Meat care',b:'Treeline reads the hourly forecast from the time of the shot and tells you whether it\'s cold enough to hang the deer, or whether it needs a cooler today. The rules come from Mississippi State Dept. of Health and university extension guidance: bacteria grow quickly above about 40°F, so cool the carcass fast, keep it at 35–40°F, don\'t let it freeze, and avoid swings above and below 40°F.'},
  thermals:{t:'Thermals',b:'Air moves along slopes on its own. From evening through early morning, cool air slides downhill. From mid-morning to late afternoon, warm air creeps uphill. On light-wind days that can carry your scent the opposite way from the forecast wind, especially near ridges and creek bottoms. Treeline checks the slope at each stand from USGS elevation data and shows the pull as a dashed blue cone. Around sunrise and sunset thermals switch over and scent may swirl.'},
  scent:{t:'Wind and scent',b:'Wind is named for where it comes from: a north wind blows from the north toward the south. Your scent drifts downwind, so a stand is good when animals usually approach from upwind of you.'},
  stand:{t:'Good winds',b:'Pick the wind directions that let you hunt this stand without your scent blowing toward where animals come from. Forecast then tells you which stand suits the day\'s wind.'},
  g7:{t:'G7 BC',b:'A second BC number, measured against a sleeker reference bullet. Long, boat-tail hunting and match bullets fly more like that shape, so G7 predicts drop and drift more accurately past about 300 yards. If a load has one, Treeline uses it automatically (you can turn that off in Setup).'},
  reticle:{t:'Reticle hash marks',b:'Many scopes have marks on the crosshair spaced a set amount apart, such as 2 MOA or 0.5 MIL; your scope manual says which. Pick yours and Treeline tells you which mark to put on the animal. On most scopes (second focal plane) the marks are only true at full power, so hold over at full power.'},
  custombdc:{t:'Custom BDC reticle',b:'BDC reticles (Burris Ballistic Plex, Leupold Boone & Crockett, Nikon BDC and others) space their marks differently on each scope model and power. Find the subtension chart in your scope\'s manual or on the maker\'s website. It lists how far each mark sits below the center, in MOA or mils. Type those numbers in order, then set the power they\'re true at. Treeline then names the mark to hold on and shows which yardage each one matches for your load.'},
  retmag:{t:'Reticle power',b:'On most hunting scopes (second focal plane) the reticle stays the same size while the target gets bigger, so the hash marks only match their listed values at one power, usually the highest. Enter that power and Treeline reminds you to turn to it before holding over. At half that power, each mark covers twice as much.'},
  mag:{t:'Scope power',b:'The scope view uses the field of view of a typical hunting scope at that power. Your scope may show slightly more or less.'}
};

/* Guided tours: shown the first time you open each tab. sel = the part to point at. */
const TOURS = {
  forecast:[{sel:'#verdict',text:'Start here. This is today\'s call: how good it looks, when to be in the stand, and the best two hours.'},
            {sel:'#stripcard',text:'Each bar is one hour. Taller is better. Brass bars are the best window. Tap any bar to see why it scored that way.'},
            {sel:'#dialcard',text:'The moon dial shows the whole day like a clock. Brass arcs are the solunar feeding periods; the lighter band is daylight.'}],
  locker:[{sel:'.card',text:'Your rifles live here. Each rifle holds its loads. The scope is sighted in with the load marked Zero load.'}],
  range:[{sel:'#scopecard',text:'Slide the distance and watch the target move away. The crosshair shows where to aim so the bullet lands on the center. Turn on the deer to see it against the vital zone.'},
         {sel:'#trajcard',text:'This is the bullet\'s path compared to your crosshair. Tap Fire to watch it fly.'}],
  zero:[{sel:'#tgtcard',text:'Shoot three shots, then tap where each one hit on this target. Your real target\'s grid matches the 1-inch squares.'},
        {sel:'#turrets',text:'Tap Show me and the turrets spin the exact number of clicks while the group slides onto the bullseye.'}],
  stands:[{sel:'#mapcard',text:'Your stands on the map. Press and hold anywhere (or line up the crosshair and tap Add stand) to drop a new one. Tap a pin to see its wind and scent cone.'},
          {sel:'#standlist',text:'Each stand shows its wind diagram: the arrow is the wind, the red cone is where your scent drifts, and the brass marks are the winds you picked as good.'}],
  journal:[{sel:'#logbtn',text:'Log every sit, even the empty ones. After a few, Treeline shows what conditions actually produce deer at your spots.'}],
  setup:[]
};
