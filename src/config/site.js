/* Everything that changes without touching a component: contact and navigation. */

export const contact = {
  email: 'jordon.lye@rehabflows.com', // TODO: confirm this inbox is monitored
}

/** There is no sign-up or login yet, so every call to action opens an email. */
export const links = {
  demo: `mailto:${contact.email}?subject=${encodeURIComponent('Pebble demo')}&body=${encodeURIComponent('Hello,\n\nI would like to see Pebble.\n\nClinic: \nBest time to talk: ')}`,
  feedback: `mailto:${contact.email}?subject=${encodeURIComponent('Thoughts on Pebble')}`,
  contact: `mailto:${contact.email}`,
}

/** Section links are root-absolute so they also work from /about/. */
export const nav = [
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'For patients', href: '/#for-patients' },
  { label: 'For clinics', href: '/#for-clinics' },
  { label: 'Technology', href: '/#technology' },
  { label: 'About', href: '/about/' },
]
