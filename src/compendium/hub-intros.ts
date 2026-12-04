/**
 * Short introductions for subsection hubs, shown under the hub heading (SubPage in pages.tsx).
 * Keyed by "section/sub". 40-90 words, answer-first: the first sentence says what the hub is, then who it is for and where to
 * start. Base each one only on the hub's own articles. scripts/validate-compendium.ts checks the keys and the length.
 */
export const HUB_INTROS: Record<string, string> = {
  'meshtastic/start':
    'This hub introduces Meshtastic, an open-source mesh of small LoRa radios that passes text and position messages without internet or cell service. It is for anyone who has seen the devices and wants to know what they do before buying or configuring one. Start with “What is Meshtastic?” for nodes, clients and channels, then read “Meshtastic and the rules” to see what unlicensed spectrum does and does not allow.',
  'meshcore/start':
    'This hub introduces MeshCore, a LoRa mesh in which fixed roles (companions, repeaters and room servers) carry the traffic. A message floods once to find a path, then later messages follow that path; group channels still flood. It suits readers who already know Meshtastic, or are choosing between the two. Start with “What is MeshCore?” for the roles, then read “MeshCore and Meshtastic compared” for how each routes and the trade-offs.',
  'modes/image':
    'This hub covers three ways of sending pictures by radio: slow-scan TV, which sends a still image as audio tones through an ordinary voice channel; fast-scan TV, which sends real-time analog video on a far wider signal; and digital amateur television, which compresses the video and adds error correction. Start with slow-scan TV if you want pictures from a voice radio, then read the other two to see how bandwidth and picture quality trade off.',
  'emergency/organizations':
    'This hub covers the US organizations through which amateurs put their radios to public use: ARES and RACES for emergency communication, SKYWARN for reporting severe weather, CERT and community events, and the NTS and MARS message-handling networks. It is for operators who want to volunteer but are not sure which group fits. Start with “ARES and RACES”, the two names most often heard, which are different things.',
  'alternate-services/compared':
    'This hub holds one article: a side-by-side comparison of FRS, GMRS, CB and MURS, among the Personal Radio Services in Part 95 of the FCC rules. One table sets out licensing, frequencies, channels, power limits, antenna rules and repeaters, for anyone deciding which to use. Read it first, then follow its links to the page for the service you pick.',
  'reference/tables':
    'This hub collects lookup material: an amateur band chart and the band plans that divide each band by mode, a coax loss comparison, a wire gauge and fusing table, a sheet of the formulas an operator uses, and an A to Z glossary. It is for anyone who needs a figure or a definition quickly rather than a full explanation. If a term is unfamiliar, begin with the glossary. The band limits are US ones, so check the FCC rules before transmitting near a band edge.',
  'activities/space':
    'This hub covers radio that goes beyond the ground: amateur satellites and how to work a pass, contacts with the International Space Station through ARISS, moonbounce (EME), high-altitude balloons, and listening to the Sun and sky as a radio astronomer. It is for operators curious about space, from a first satellite pass on a handheld to the far harder case of moonbounce. Start with “Amateur satellites”, then “Working satellites”.',
  'safety/safety':
    'This hub covers the hazards of an amateur station: RF exposure, AC line power and shack wiring, towers and climbing, lightning, batteries and fire, soldering fumes and lead, and grounding and bonding. It is for anyone setting up a station or working at height. Start with “RF exposure” and “Electrical safety”, and read “Tower and climbing safety” before any work at height.',
}
