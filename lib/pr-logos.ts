export const prLogos = {
  rnd: '/images/crews/pr-rnd.png',
  operations: '/images/crews/pr-operations.png',
  media: '/images/crews/pr-media.png',
}

// The member directory uses names instead of profile IDs.
export function prLogo(name: string) {
  const key = name.toLowerCase().replace(/[^a-z]/g, '')
  if (['rnd','rd','researchanddevelopment','researchanddevelopmentrnd'].includes(key)) return prLogos.rnd
  if (['operations','ops'].includes(key)) return prLogos.operations
  if (['media','photography','broadcasting','graphicdesign','graphicdesigning','gd'].includes(key)) return prLogos.media
}
