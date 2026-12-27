// Reviewed passenger guide. Fractions are editorial cues on the outbound trip.
// Coordinates and schedule from Halifax Transit GTFS. See README for refresh.
export const route = {
  reviewed: '25 Dec 2026', feed: '2026_11_November_20261118',
  terminals: [
    {name: 'Halifax', id: '1073', lat: 44.649983, lon: -63.571292},
    {name: 'Alderney', id: '1074', lat: 44.663801, lon: -63.569957}
  ],
  seconds: 720, demoSpeed: 24,
  fix: {maxDistance: 240, maxError: 120, maxAge: 45000},
  sights: [
    {
      bank: 'west', at: 0.05, art: 'warehouses', name: 'Historic Properties',
      tip: 'Look just north of the Halifax terminal for the low row of peaked roofs.',
      fact: 'Seven warehouses went up here between 1800 and 1875. Think of these little buildings as the shipping containers of their day.',
      caption: 'Seven warehouses rose here from 1800 to 1875.',
      source: 'Historic Properties', url: 'https://www.historicproperties.ca/history'
    },
    {
      bank: 'west', at: 0.23, art: 'offices', name: 'Purdy’s Wharf',
      tip: 'Find the two striped office towers at the water’s edge.',
      fact: 'There’s a connection you can’t see. The towers were built to use cold harbour water to cool the offices upstairs.',
      caption: 'Harbour water helps cool these towers.',
      source: 'Natural Resources Canada · PDF', url: 'https://natural-resources.canada.ca/sites/www.nrcan.gc.ca/files/canmetenergy/files/pubs/CommunityEnergyPlanningGuide_en.pdf#page=246'
    },
    {
      bank: 'west', at: 0.43, art: 'dockyard', name: 'Halifax Dockyard',
      tip: 'Scan the Halifax shore between the towers and the first suspension bridge. Watch for grey ships at the piers.',
      fact: 'The British established a naval dockyard here in the mid-1700s. Halifax is still home to Canada’s Atlantic fleet.',
      caption: 'A naval dockyard since the 1700s.',
      source: 'Royal Canadian Navy', url: 'https://www.canada.ca/en/navy/corporate/our-organization/structure/marlant.html'
    },
    {
      bank: 'west', at: 0.67, art: 'bridge', name: 'Macdonald Bridge',
      tip: 'Trace the curve of the suspension cables on the nearer of the two harbour bridges.',
      fact: 'The bridge opened with two lanes in 1955. A third came in 1999. The middle lane switches direction to follow the rush.',
      caption: 'The middle lane changes direction.',
      source: 'Halifax Harbour Bridges', url: 'https://halifaxharbourbridges.ca/about/macdonaldhistory/'
    },
    {
      bank: 'west', at: 0.92, art: 'market', name: 'Alderney Landing',
      tip: 'Look beside the Dartmouth ferry terminal, on the side facing the bridge.',
      fact: 'You could go straight from the ferry to a show. This waterfront arts centre houses a theatre with 285 seats.',
      caption: 'A 285-seat theatre beside the ferry.',
      source: 'Alderney Landing', url: 'https://www.alderneylanding.com/theatre/'
    },
    {
      bank: 'east', at: 0.06, art: 'acadia', name: 'CSS Acadia',
      tip: 'Look south along the Halifax boardwalk for a ship at the museum wharves. The piers can hide her.',
      fact: 'This survey ship survived the Halifax Explosion in 1917. In retirement she had a succession of four ship’s cats to keep the mice in check.',
      caption: 'This ship survived the Halifax Explosion.',
      source: 'Maritime Museum of the Atlantic', url: 'https://maritimemuseum.novascotia.ca/stories/css-acadia'
    },
    {
      bank: 'east', at: 0.25, art: 'georges', name: 'Georges Island',
      tip: 'Look down the harbour for a little round hill with a lighthouse. It’s the nearer island.',
      fact: 'Ice shaped the hill. Soldiers dug a network of tunnels under Fort Charlotte. The island also held Acadians during the deportation from 1755 to 1763.',
      caption: 'Fort Charlotte hides tunnels in the hill.',
      source: 'Parks Canada', url: 'https://parks.canada.ca/lhn-nhs/ns/georges/info'
    },
    {
      bank: 'east', at: 0.46, art: 'mcnabs', name: 'McNabs Island',
      tip: 'Look beyond Georges Island towards the open ocean. On a clear day, try to pick out a longer, wooded outline.',
      fact: 'Fort McNab guarded the harbour entrance from this island. The fort dates to the 1880s and stayed in service until 1959.',
      caption: 'The island guards the harbour entrance.',
      source: 'Parks Canada', url: 'https://parks.canada.ca/lhn-nhs/ns/mcnab'
    },
    {
      bank: 'east', at: 0.72, art: 'cove', name: 'Dartmouth Cove',
      tip: 'Look towards the waterfront towers south of Alderney. The cove is tucked behind King’s Wharf.',
      fact: 'How did a boat climb the hill inland? In 1861 a railway opened that lifted boats in a wooden cradle and carried them up to Sullivan’s Pond.',
      caption: 'A railway once carried boats uphill.',
      source: 'Shubenacadie Canal Commission', url: 'https://www.shubenacadiecanal.ca/how-the-marine-railway-worked'
    },
    {
      bank: 'east', at: 0.94, art: 'park', name: 'Ferry Terminal Park',
      tip: 'Spot the green space next to the Dartmouth terminal, on the side away from the bridge.',
      fact: 'One boat on this waterfront never puts out to sea. The community replaced a beloved wooden play ship here after a fire in 2013.',
      caption: 'Look for a play ship that never sails.',
      source: 'CityNews Halifax', url: 'https://halifax.citynews.ca/2013/10/11/torched-playground-rises-from-the-ashes/'
    }
  ]
};
