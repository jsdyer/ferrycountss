# Ferry Window

By Jeffrey Dyer · [Open the illustrated guide](https://coolcode.ca/ferrycountss/ferrywindow/)

Ferry Window is a pocket guide to Halifax Transit’s Alderney ferry between downtown Halifax and Dartmouth, Nova Scotia. Choose your departure terminal and the side you see when facing your destination. Tap any of the numbered illustrations, or play the 30-second preview. The scene is a suggested sequence of things to look for. It compresses distances and changes scale.

<!-- coolcode:guide -->
Leave Halifax and choose the right window. Select Georges Island to find out what lies beneath the hill. On the return trip, switch to the left window to see the same shore in reverse. Enter your full crossing video’s length to make subtitles, then adjust the cue times to match the footage.
<!-- /coolcode:guide -->

## Passenger counts

Open Ferry Window from Ferry Counts to carry over an Alderney weekday and departure terminal. Switch terminals to compare morning and afternoon boarding totals for the opposite direction. The combined build includes these figures offline. Use **Compare both directions** while online to return to the selected day. The standalone build below omits the passenger panel.

## Use it on the ferry

- Choose **Save for offline use** while connected, wait for confirmation and bookmark the page. Reopen the same URL in the same browser. This saves the guide and artwork, including the subtitle editor. External links still need a connection. Browser storage limits or clearing site data can remove the saved copy.
- Choose **Start clock** at departure. The guide assumes a uniform 12-minute trip. Drag the slider to choose another point. Reversing direction resets the trip. Changing windows preserves progress. Press **Restart** after a preview to begin at the dock.
- **Use GPS** asks for browser location permission. It projects the current fix onto the straight segment between the two terminals. The time next to GPS indicates the equivalent point on the 12-minute timeline. The guide rejects fixes over 45 seconds old, over 240 m from the segment or with reported accuracy worse than 120 m. Rejection stops the watch. Tap **Use GPS** to retry.
- The clock and GPS estimate progress. Neither establishes visibility. Fog, structures, the angle of the vessel and turns at the docks affect what you see. A distant island can be hard to pick out. A ship may be away for maintenance. Use official sources for boarding, navigation and service changes.

## Caption a crossing

Enter a duration of at least 15 seconds as minutes and seconds or hours, minutes and seconds. For a 2-minute Halifax-to-Dartmouth video from the right window, the Georges Island cue starts at 00:30. Replace it with 00:25 if the island enters your frame earlier. Each cue ends at the next cue, after seven seconds or at the end of the clip, whichever comes first. The editor rejects overlapping starts or times outside the recording.

Save the UTF-8 SubRip or WebVTT file and add it as a subtitle track in your editor or player. The suggestions use the guide’s selected side, direction and duration. They do not analyse footage or use GPS history. Changes survive window switches in the same tab. Changing video length resets all cue times. Reloading clears edits.

## Data and credits

The edition reviewed on 25 December 2026 uses [Halifax Transit’s published schedule](https://www.halifax.ca/transportation/halifax-transit/ferry-service/alderney-ferry-schedule) and [static GTFS ZIP](https://gtfs.halifax.ca/static/google_transit.zip). Feed `2026_11_November_20261118` covers 30 November 2026 through 21 February 2027. On route `FerD`, all 229 trips in each direction have a 12-minute scheduled journey. The terminal coordinates are stop 1073 at 44.649983, −63.571292 and stop 1074 at 44.663801, −63.569957. These are the only location inputs from the feed. The guide uses the schedule as a reference and does not display service status.

Contains information from Halifax Regional Municipality under the [Halifax Open Data Licence](https://data-hrm.hub.arcgis.com/pages/open-data-licence). This is an independent passenger guide. Halifax Transit has not endorsed it.

The original illustration and suggested cue fractions are editorial. The documentary sources are [Historic Properties](https://www.historicproperties.ca/history), [Natural Resources Canada’s community energy guide, PDF page 246](https://natural-resources.canada.ca/sites/www.nrcan.gc.ca/files/canmetenergy/files/pubs/CommunityEnergyPlanningGuide_en.pdf#page=246), the [Royal Canadian Navy](https://www.canada.ca/en/navy/corporate/our-organization/structure/marlant.html), [Halifax Harbour Bridges](https://halifaxharbourbridges.ca/about/macdonaldhistory/), [Alderney Landing](https://www.alderneylanding.com/theatre/), the [Maritime Museum of the Atlantic](https://maritimemuseum.novascotia.ca/stories/css-acadia), Parks Canada’s [Georges Island](https://parks.canada.ca/lhn-nhs/ns/georges/info) and [Fort McNab](https://parks.canada.ca/lhn-nhs/ns/mcnab) histories, the [Shubenacadie Canal Commission](https://www.shubenacadiecanal.ca/how-the-marine-railway-worked) and [CityNews Halifax](https://halifax.citynews.ca/2013/10/11/torched-playground-rises-from-the-ashes/).

## Privacy

The guide sends no coordinates, caption timings or media to a server. No video is selected or uploaded. Location is opt-in. Device or browser location services may use the network. Hiding the page or stopping GPS ends the watch. The guide records no route history. External links open only when selected. On CoolCode the shared site script counts visits in aggregate. Offline saving registers a service worker scoped to this project and caches only its public assets. The browser can check for updated guide assets when online.

## Build, self-host and test

The site is static. Use Python 3.12 and Node 24 for the same setup as CI. No third-party app packages or remote data are needed to build it.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [localhost](http://127.0.0.1:8000/). Serve the contents of `dist/` from a dedicated path ending in a slash. Keep all file names intact and serve `.mjs` and `.js` with a JavaScript MIME type. Offline saving and GPS require HTTPS or localhost and browser support. For a separate installation, change `source` in `tool.json` to your own HTTPS repository before building. This omits the CoolCode-only navigation, metadata URLs, counters and reporting. The shared `/assets/tool-metrics.js` may return 404 on a local preview of the original manifest. Its absence does not affect the guide.

For browser checks, build first, then run the following in an isolated Python environment.

```sh
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```

An existing compatible Chrome binary can be selected via `CHROMIUM_PATH`. The tests exercise both travel directions, narrow screens, simulated location, an out-of-route rejection, subtitle downloads and a new offline tab. They do not test GPS reception on the water.

## Expand or customize

1. Edit `web/route.mjs`. Each sight has a bank, fraction along the Halifax-to-Alderney trip, illustration ID, name, spotting tip, historical note, caption, source and URL. Use a unique fraction between 0 and 1 within each bank. Leave enough spacing for distinct cues in a 15-second video. The guide sorts and reverses the entries, builds the source list, derives totals and generates subtitle rows. The model tests add a sixth sight to one side.
2. Add a matching symbol to `web/sights.svg`, using a 200 by 170 view box with the shoreline at the bottom. Check tap sizes on a phone if expanding the list. The background, ferry and tab icon are separate SVGs. Add any new asset files to the list in `web/offline.js`. The builder computes the cache version after generating navigation and search metadata.
3. For a route review, download the GTFS ZIP linked above. Check the edition in `feed_info.txt`. Match the route ID in `routes.txt` to `trips.txt`, then compare stop 1073 and 1074 entries per trip in `stop_times.txt`. Subtract origin departure from destination arrival. Check coordinates in `stops.txt` and review the path against `shapes.txt`. The projection assumes a short, nearly straight route. For a different route, review the model and orientation rules before reusing it.
4. Check each source and sight in both directions. Update the reviewed date, feed, timing, terminal positions, preview speed or GPS limits in `web/route.mjs` when warranted. Revise the guide text, tests and manifest to match. Keep prior editions in Git history. This reviewed guide has no scheduled data collection. Run all tests, rebuild and preview before publication.
5. Enable GitHub Pages with GitHub Actions as its source. The existing workflow checks pull requests and publishes successful builds from `main`. Serve only `dist/` and never commit the generated folder. Check the public page and offline reload, then follow the [CoolCode tool lifecycle](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) to sync catalogue, guide, coverage and monitoring.
