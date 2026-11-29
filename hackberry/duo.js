/* Hackberry's words for the start card and room (mesa/net.js reads window.DUO). Its rooms are its own: a Hackberry link joins in Hackberry. */
window.DUO = { id: "hackberry", title: "HACKBERRY", ready: () => !!window.__upback, who: "Choose who you are", max: 6, twoLabel: "Play together", inviteTitle: "EVERYONE IN",
  pitch: "A corral in the desert under a sky that blue. Uncle Frank calls the dance, the doodles dance it, and the paint flies.", soloSmall: "Square dances in the modern manner. Up to six phones, one code to scan.",
  guestLine: "You have been asked to the dance at Hackberry. Find a ring and stand in it.", guestSmall: "Uncle Frank calls it from the stage by the tank.", join: "Come to the dance", finding: "○ Finding the dance…",
  waitChip: "○ Waiting · tap to show the code", waitLine: "Nobody else yet. Start now: they drop in beside you.", onDuo: () => window.__party && window.__party(),
  inviteLine: "Scan this, or send the link. Up to six of you at the dance. Put this phone on the television and everyone sees the board.", shareText: "Come to the dance at Hackberry. Uncle Frank is calling." };
