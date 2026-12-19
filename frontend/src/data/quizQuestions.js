/**
 * Curated horology trivia bank for the ApexDial 5-Question Quiz.
 * Each round picks 5 random questions one at a time.
 */
export const QUIZ_QUESTIONS = [
  {
    q: 'The historic watchmaking town of Glashütte is located in which country?',
    options: ['Switzerland', 'Germany', 'Austria', 'France'],
    answer: 1,
    fact: 'Glashütte, in Saxony near Dresden, is home to A. Lange & Söhne, Glashütte Original, and Nomos.',
    exploreQuery: '?country=Germany',
    exploreLabel: 'Explore German watches',
  },
  {
    q: 'Which chronograph was the first watch worn on the Moon during Apollo 11?',
    options: ['Rolex Daytona', 'Omega Speedmaster Professional', 'Heuer Monaco', 'Breitling Navitimer'],
    answer: 1,
    fact: 'NASA flight-qualified the Omega Speedmaster Professional in 1965, earning it the nickname “Moonwatch.”',
    exploreQuery: '?q=Speedmaster',
    exploreLabel: 'View the Speedmaster',
  },
  {
    q: 'Who designed the iconic octagonal Audemars Piguet Royal Oak in 1972?',
    options: ['Gérald Genta', 'Max Bill', 'Abraham-Louis Breguet', 'Hans Wilsdorf'],
    answer: 0,
    fact: 'Gérald Genta reportedly sketched the Royal Oak overnight before Baselworld 1972 — and also penned Patek’s Nautilus.',
    exploreQuery: '?q=Royal+Oak',
    exploreLabel: 'View the Royal Oak',
  },
  {
    q: 'What inspired Louis Cartier’s rectangular Tank watch in 1917?',
    options: ['Art Deco skyscrapers', 'WWI Renault tanks', 'Pocket sundials', 'Railway timetables'],
    answer: 1,
    fact: 'The Tank’s vertical brancards mimic the overhead silhouette of the French Renault FT-17 tank treads.',
    exploreQuery: '?q=Tank',
    exploreLabel: 'View the Cartier Tank',
  },
  {
    q: 'Which brand invented the Spring Drive movement with a completely smooth sweeping seconds hand?',
    options: ['Citizen', 'Omega', 'Seiko / Grand Seiko', 'Zenith'],
    answer: 2,
    fact: 'Spring Drive combines a traditional mainspring with a quartz-regulated electromagnetic brake for ±1 sec/day precision.',
    exploreQuery: '?movement=Spring+Drive',
    exploreLabel: 'Explore Spring Drive watches',
  },
  {
    q: 'Which timepiece was specifically developed for Pan Am pilots in the 1950s to track two time zones?',
    options: ['Rolex GMT-Master', 'IWC Big Pilot', 'Rolex Explorer', 'Longines Spirit'],
    answer: 0,
    fact: 'Its iconic red-and-blue “Pepsi” bezel originally split day and night hours for transcontinental aviators.',
    exploreQuery: '?style=GMT',
    exploreLabel: 'Explore GMT watches',
  },
  {
    q: 'Which brand launched the world’s first modern rotating-bezel dive watch in 1953 alongside the Submariner?',
    options: ['Panerai', 'Blancpain (Fifty Fathoms)', 'Tudor', 'Doxa'],
    answer: 1,
    fact: 'Developed for French Navy combat divers, the Fifty Fathoms set the template for modern ISO dive watches.',
    exploreQuery: '?q=Fifty+Fathoms',
    exploreLabel: 'View the Fifty Fathoms',
  },
  {
    q: 'What does the “B” in a classic German Type B Flieger watch stand for?',
    options: ['Beobachtungsuhr (Observation Watch)', 'Bronze', 'Berlin', 'Bi-compax'],
    answer: 0,
    fact: 'Type B dials put oversized minutes on the outer ring and a tiny hours ring inside for quick cockpit navigation.',
    exploreQuery: '?style=Pilot',
    exploreLabel: 'Explore Pilot watches',
  },
  {
    q: 'The Jaeger-LeCoultre Reverso’s flipping case was originally invented for which sport?',
    options: ['Fencing', 'Polo', 'Rowing', 'Alpine skiing'],
    answer: 1,
    fact: 'British Army officers stationed in India needed a way to protect their watch crystals from polo mallets.',
    exploreQuery: '?q=Reverso',
    exploreLabel: 'View the Reverso',
  },
  {
    q: 'Which Japanese cult field watch has an internal rotating compass bezel and is famous for its green dial?',
    options: ['Seiko SKX007', 'Seiko Alpinist', 'Orient Bambino', 'Citizen Nighthawk'],
    answer: 1,
    fact: 'Launched in 1959 for Japanese mountaineers (“Yama-otoko”), the Alpinist has earned enduring cult status.',
    exploreQuery: '?q=Alpinist',
    exploreLabel: 'View the Alpinist',
  },
  {
    q: 'Which watch brand owns the trademarked crown-guard locking bridge originally built for Italian Navy frogmen?',
    options: ['Panerai', 'U-Boat', 'Bulgari', 'Sinn'],
    answer: 0,
    fact: 'The Luminor’s levered crown bridge presses the crown firmly against its gasket for reliable underwater sealing.',
    exploreQuery: '?q=Luminor',
    exploreLabel: 'View the Luminor',
  },
  {
    q: 'Which ultra-affordable digital watch has been in continuous production since 1989?',
    options: ['Casio F-91W', 'Timex Ironman', 'Seiko Arnie', 'Casio G-Shock CasiOak'],
    answer: 0,
    fact: 'Weighing just 21 grams with ~7-year battery life, roughly 3 million F-91Ws are still made every year.',
    exploreQuery: '?q=F-91W',
    exploreLabel: 'View the Casio F-91W',
  },
  {
    q: 'Which German architect designed Junghans’ iconic minimalist Max Bill watches?',
    options: ['Walter Gropius', 'Max Bill', 'Mies van der Rohe', 'Dieter Rams'],
    answer: 1,
    fact: 'A Bauhaus student himself, Max Bill applied pure functional minimalism to both kitchen clocks and wristwatches.',
    exploreQuery: '?q=Max+Bill',
    exploreLabel: 'View the Max Bill',
  },
  {
    q: 'Which film famously inspired Hamilton’s Khaki Field “Murph” watch?',
    options: ['Inception', 'Interstellar', 'Tenet', 'Dunkirk'],
    answer: 1,
    fact: 'Initially made solely as a prop for Interstellar (2014), fan demand convinced Hamilton to release it in 2019.',
    exploreQuery: '?q=Murph',
    exploreLabel: 'View the Murph',
  },
  {
    q: 'Which three maisons make up watchmaking’s “Holy Trinity”?',
    options: [
      'Rolex, Omega, Cartier',
      'Patek Philippe, Audemars Piguet, Vacheron Constantin',
      'A. Lange & Söhne, Breguet, Jaeger-LeCoultre',
      'Tudor, Longines, Tissot',
    ],
    answer: 1,
    fact: 'All three Swiss icons boast unbroken histories of haute horlogerie craftsmanship and hand-finishing.',
    exploreQuery: '?brand=Patek+Philippe,Audemars+Piguet,Vacheron+Constantin',
    exploreLabel: 'Explore the Holy Trinity',
  },
  {
    q: 'Zenith’s legendary El Primero caliber oscillates at which high frequency?',
    options: ['21,600 vph', '28,800 vph', '36,000 vph (5 Hz)', '18,000 vph'],
    answer: 2,
    fact: 'Beating 10 times per second allows the El Primero chronograph to measure time accurately to 1/10th of a second.',
    exploreQuery: '?q=Chronomaster',
    exploreLabel: 'View Zenith Chronomaster',
  },
  {
    q: 'Which non-Omega watch also made it onto the lunar surface during Apollo 15?',
    options: ['Bulova Lunar Pilot', 'Seiko Pogue', 'Casio DW-5600', 'Longines Admiral'],
    answer: 0,
    fact: 'When astronaut Dave Scott’s Speedmaster crystal popped off on Apollo 15, he wore his personal Bulova chronograph.',
    exploreQuery: '?q=Lunar+Pilot',
    exploreLabel: 'View the Lunar Pilot',
  },
  {
    q: 'Which watch uses German submarine steel for ultra-tough dive cases?',
    options: ['Sinn U1', 'Oris Aquis', 'Tudor Pelagos', 'Marathon GSAR'],
    answer: 0,
    fact: 'Frankfurt-based Sinn machines U1 cases from the same non-magnetic, seawater-resistant steel used in German U-boats.',
    exploreQuery: '?q=U1',
    exploreLabel: 'View the Sinn U1',
  },
  {
    q: 'What is the nickname of Rolex’s classic fluted-bezel Day-Date bracelet?',
    options: ['Oyster', 'Jubilee', 'President', 'Milanese'],
    answer: 2,
    fact: 'Introduced in 1956 exclusively in precious metals, the three-piece semi-circular link bracelet earned the President nickname.',
    exploreQuery: '?q=Day-Date',
    exploreLabel: 'View the Day-Date',
  },
  {
    q: 'Which watch brand makes the entry-level “Bambino” dress watch praised by collectors under $300?',
    options: ['Timex', 'Orient', 'Tissot', 'Baltic'],
    answer: 1,
    fact: 'Japanese brand Orient builds its own in-house automatic movements right inside the affordable Bambino line.',
    exploreQuery: '?q=Bambino',
    exploreLabel: 'View the Orient Bambino',
  },
  {
    q: 'What does “Cosmograph” or “Chronograph” let you measure on a watch?',
    options: ['Barometric pressure', 'Elapsed time (stopwatch)', 'Moon phase', 'Depth in meters'],
    answer: 1,
    fact: 'From Greek for “time writer,” a chronograph adds a start/stop/reset stopwatch mechanism to a regular watch.',
    exploreQuery: '?style=Chronograph',
    exploreLabel: 'Explore Chronographs',
  },
  {
    q: 'Which watch earns the nickname “Snowflake” for its Shinshu-inspired textured dial?',
    options: ['Rolex Datejust', 'Grand Seiko SBGA211', 'Nomos Tangente', 'Omega Aqua Terra'],
    answer: 1,
    fact: 'Each Snowflake dial is textured in Nagano, Japan to echo wind-swept snow outside the Spring Drive studio.',
    exploreQuery: '?q=Snowflake',
    exploreLabel: 'View the Snowflake',
  },
  {
    q: 'What does a “Tachymeter” scale engraved on a watch bezel calculate?',
    options: ['Speed over a known distance', 'Heart rate', 'Water depth', 'Compass heading'],
    answer: 0,
    fact: 'Time how many seconds it takes to travel 1 km or 1 mile and read your average speed right off the bezel.',
    exploreQuery: '?style=Chronograph',
    exploreLabel: 'Explore Chronographs',
  },
  {
    q: 'Which Swiss brand revived its 1978 integrated-bracelet hit with an 80-hour power reserve under $800?',
    options: ['Tissot (PRX)', 'Hamilton', 'Longines', 'Oris'],
    answer: 0,
    fact: 'The Tissot PRX Powermatic 80 brought waffle-dial integrated sports design to an accessible price point.',
    exploreQuery: '?q=PRX',
    exploreLabel: 'View the Tissot PRX',
  },
  {
    q: 'Which Italian-rooted watchmaker pioneered the circular slide-rule bezel for aviation calculations?',
    options: ['Breitling (Navitimer)', 'Citizen', 'IWC', 'Stowa'],
    answer: 0,
    fact: 'Launched in 1952 for the Aircraft Owners and Pilots Association, the Navitimer computes fuel burn, speed, and climb rates.',
    exploreQuery: '?q=Navitimer',
    exploreLabel: 'View the Navitimer',
  },
];

export function pickRandomFive() {
  const pool = [...QUIZ_QUESTIONS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 5);
}

export function getScoreRank(score) {
  if (score === 5) return { title: 'Master Watchmaker', subtitle: 'Pure Geneva-level knowledge.' };
  if (score === 4) return { title: 'Calibre Collector', subtitle: 'Sharp eye for icons and heritage.' };
  if (score === 3) return { title: 'Wrist Enthusiast', subtitle: 'Solid foundation — ready for a grail.' };
  return { title: 'Curious Apprentice', subtitle: 'A fun excuse to explore the leaderboard!' };
}
