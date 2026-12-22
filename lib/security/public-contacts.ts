// Only explicitly public fields may cross the server-to-client boundary.
export function publicContacts(raw?: string) {
  const contacts = new Map<string, {ig: string, phone: string}>()
  if (!raw) return contacts
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return contacts
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return contacts
  for (const [name, value] of Object.entries(data)) {
    if (!value || typeof value !== 'object') continue
    const {ig, phone} = value
    if (typeof ig !== 'string' || !/^[a-zA-Z0-9_.]{1,30}$/.test(ig) || !/[a-zA-Z0-9_]/.test(ig)) continue
    if (typeof phone !== 'string' || !/^\+91[0-9]{10}$/.test(phone)) continue
    contacts.set(name.toLowerCase(), {ig, phone})
  }
  return contacts
}
