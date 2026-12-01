/** Lobby "who's here" line: "Rafi and Nadia are in the call", etc. */
export function describePresence(names: string[]): string {
  if (names.length === 0) return 'No one else is here yet'
  if (names.length === 1) return `${names[0]} is in the call`
  if (names.length === 2) return `${names[0]} and ${names[1]} are in the call`
  const rest = names.length - 2
  return `${names[0]}, ${names[1]} and ${rest} ${rest === 1 ? 'other' : 'others'} are in the call`
}
