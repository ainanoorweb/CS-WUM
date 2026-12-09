// Site-wide settings shared by every page (read at build time by vite.config.js
// and at runtime by the page scripts). Edit here, then `npm run build`.
export default {
  instituteName: 'Institute of Computer Science & IT',
  universityName: 'The Women University Multan',
  shortName: 'CS & IT',
  universityUrl: 'https://wum.edu.pk',

  // Privacy: phone numbers appear only in the expanded profile, and only when true.
  // Keep false until every member has consented to publishing their number.
  SHOW_PHONE: false,

  // Faculty counter in the HOD section. `plus: true` renders "12+".
  facultyCount: { plus: false },

  // Draft copy had typos; corrected text is used unless this is true.
  USE_DRAFT_WORDING: false,
  copy: {
    corrected: {
      peopleTitleTop: 'People behind',
      footerLine2: 'Meets Tomorrow',
      hodCopy: 'Meet the Academic leadership and dedicated faculty who are shaping the new generations through quality education.',
    },
    draft: {
      peopleTitleTop: 'Peoples behind',
      footerLine2: 'Meets Tommorow',
      hodCopy: 'Meet the Academix Leadership and dedicated faculty who are shaping the new generations through quality education.',
    },
  },

  // Main navigation — order matters: crest + left group | "CS & IT" wordmark | right group + portal button
  nav: {
    left: [
      { id: 'home', label: 'Home', href: '/' },
      { id: 'faculty', label: 'Faculty', href: '/faculty/' },
      { id: 'events', label: 'Events', href: '/events/' },
      { id: 'achievements', label: 'Achievements', href: '/achievements/' },
      { id: 'faq', label: 'FAQ', href: '/faq/' },
    ],
    right: [
      { id: 'about', label: 'About Us', href: '/about/' },
      { id: 'campus-life', label: 'Campus Life', href: '/campus-life/' },
      { id: 'contact', label: 'Contact Us', href: '/contact/' },
    ],
    // Button on the right of the header: the Student Area (timetables, date sheets, outlines, books)
    cta: { id: 'student-area', label: 'Student Area', href: '/student-area/' },
  },

  // Contact + FAQ pages (data itself lives in public/data/wum-knowledge.json)
  contact: {
    // Destination inbox for the contact form.
    contactFormTo: 'info@wum.edu.pk',
    // PHP endpoint for the form. Empty while the site is on GitHub Pages (no PHP): the form then
    // opens the visitor's email app with the message filled in. On cPanel set it to '/api/contact.php'.
    endpoint: '',
    showOfficeHours: false,
    showPhoneNumbers: true,
  },

  // Social links — an empty href renders a muted, non-clickable icon ("coming soon").
  social: [
    { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/wumofficial' },
    { id: 'instagram', label: 'Instagram', href: '' },
    { id: 'linkedin', label: 'LinkedIn', href: '' },
    { id: 'youtube', label: 'YouTube', href: '' },
    { id: 'x', label: 'X', href: '' },
  ],
};
