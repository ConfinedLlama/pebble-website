/* Everything that changes without touching a component: contact, navigation, people. */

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

/** bio, photo and linkedin are optional. Import photos from src/assets at the top of this file. */
export const founders = [
  { name: 'Jordon Lye', role: 'Founder', bio: '', photo: null, linkedin: '' },
  { name: 'Kaiser Ho', role: 'Co-founder', bio: '', photo: null, linkedin: '' },
  { name: 'Aidan', role: 'Co-founder', bio: '', photo: null, linkedin: '' },
  { name: 'Kai Jin', role: 'Co-founder', bio: '', photo: null, linkedin: '' },
]
