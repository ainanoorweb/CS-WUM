// Achievements page data — single source for the hero, the travelling story and the finale.
// Only supplied, verified content lives here (hero copy is drawn from the records below).
// To add details later: edit the record (description, date, links) and rebuild.
// Photos come from achievements-media.json (written by `npm run achievements`).
import media from './achievements-media.json';

export const BUST = media.bust; // HOD, upper chest, bottom edge rounded to the hero circle
export const ELEMENTS = media.elements; // trophy, badge, medal, certificate (decoration only)
const photo = (slug) => media.photos[slug] || null;

const DEPT = 'Department of Computer Science & Information Technology';
const UNI = 'The Women University Multan';
const focal = (label = 'Focal Person') => ({ label, name: 'Dr. Khadija Kanwal', post: 'Director, Institute of CS & IT', department: DEPT, university: UNI });

// Hero: wordmark, three highlight bubbles on the ring, stacked heading, copy and three tags.
export const HERO = {
  wordmark: 'Achievements',
  note: 'Focal person · Dr. Khadija Kanwal',
  bubbles: [
    { value: '06', unit: '', label: 'achievements' },
    { value: 'Gold', unit: '', label: 'Pink Games 2026' },
    { value: '4', unit: '', label: 'Google learning paths' },
  ],
  heading: ['Excellence', 'meets', 'impact'],
  copy: 'Under the guidance of Dr. Khadija Kanwal, Director of the Institute of CS & IT, our students turn learning into recognition: Google career certificates, gold at the CM Punjab Pink Games 2026 and institutional initiatives such as Karvaan.',
  cta: 'Explore the journey',
};

export const RIBBON = ['Our Achievements', 'Pride of WUM', 'Institute of CS & IT'];

export const FINALE = {
  heading: ['Excellence,', 'the WUM way.'],
  sub: 'What will you achieve next?',
  labels: ['Academic Excellence', 'Sports Achievements'],
  links: [
    { label: 'Meet the faculty', href: '/faculty/' },
    { label: 'See our events', href: '/events/' },
  ],
};

// The three hero tags. `goTo` = the achievement each circle jumps to.
export const PILLARS = [
  { id: 'academic', label: 'Academic Excellence', icon: 'cap', goTo: 'google-career-certification' },
  { id: 'sports', label: 'Sports Achievements', icon: 'medal', goTo: 'tayyaba-mansab-gold' },
  { id: 'institutional', label: 'Institutional Impact', icon: 'landmark', goTo: 'multi-purpose-center-karvaan' },
];

export const ACHIEVEMENTS = [
  {
    id: 'google-career-certification',
    number: '01',
    theme: 'Academic Excellence',
    title: 'Google Career Certification Program 2026',
    description: [
      'An initiative providing students of The Women University Multan with access to internationally recognized Google Career Certificates through a fully funded scholarship opportunity.',
      'The program covers professional learning pathways including Artificial Intelligence, Data Analytics, IT Support, and UX Design.',
    ],
    image: photo('google-career-certificates'),
    imageFit: 'contain', // a poster: never crop its text
    imageAlt: 'Google Career Certificates Scholarship Program poster listing twelve courses, including IT Support, Data Analysis, UX Design and AI Essentials.',
    focal: focal(),
    links: [{ label: 'Official Announcement', url: 'https://wum.edu.pk/news/free-google-certification-opportunity-for-students/' }],
  },
  {
    id: 'tayyaba-mansab-gold',
    number: '02',
    theme: 'Sports Achievements',
    variant: 'sport',
    badge: 'Gold · Boxing 75 kg',
    title: 'Pride of WUM: Tayyaba Mansab Clinches Gold in Boxing at CM Punjab Pink Games 2026',
    date: 'February 14, 2026',
    description: [
      'Tayyaba Mansab brought immense pride to The Women University Multan by winning the gold medal in the 75kg boxing category at the Khelta Punjab CM Punjab Pink Games 2026.',
      'After qualifying at the divisional level, she advanced to the provincial competition and emerged as the champion, demonstrating determination, discipline, and sporting excellence.',
    ],
    image: photo('tayyaba-mansab-boxing-gold'),
    imageAlt: 'Students and faculty of The Women University Multan holding a "Khelta Punjab Pink Games" banner congratulating Tayyaba Mansab on her gold medal in boxing.',
    imagePosition: '50% 62%',
    focal: focal('Under-Supervision'),
    links: [
      { label: 'Read Official Story', url: 'https://wum.edu.pk/news/pride-of-wum-tayyaba-mansab-clinches-gold-in-boxing-at-cm-punjab-pink-games-2026/' },
      { label: 'Welcome Ceremony', url: 'https://wum.edu.pk/news/grand-welcome-ceremony-held-in-honour-of-gold-medalist-tayyaba-mansab-at-the-women-university-multan/' },
    ],
  },
  {
    id: 'multi-purpose-center-karvaan',
    number: '03',
    theme: 'Institutional Impact',
    title: 'Multi Purpose Center | Karvaan',
    description: ['An institutional initiative of The Women University Multan, documented through its official photographs and announcement.'],
    image: photo('multi-purpose-center-karvaan'),
    imageAlt: 'Delegation at the Multi-Purpose Center with "Digitalization for Women Economic Empowerment" banners, holding a code-of-conduct poster.',
    imagePosition: '50% 45%',
    focal: focal(),
    links: [{ label: 'View Event', url: 'https://www.facebook.com/share/p/1MM5AjSRMD/', facebook: true }],
  },
  {
    id: 'roshan-punjab-dashboard',
    number: '04',
    theme: 'Technological Innovation',
    visual: 'dashboard',
    title: 'Roshan Punjab Dashboard',
    description: ['A technology and digital innovation initiative.'],
    focal: focal(),
    links: [],
  },
  {
    id: 'hec-live-sessions',
    number: '05',
    theme: 'Academic Excellence',
    visual: 'live',
    title: 'Live Sessions | Higher Education Commission',
    description: ['An academic engagement and knowledge-sharing initiative.'],
    focal: focal(),
    links: [],
  },
  {
    id: 'pseb-deploy',
    number: '06',
    theme: 'Technological Innovation',
    visual: 'deploy',
    title: 'PSEB DEPLOY | AI-Powered Tech Bootcamps',
    description: ['A technology-focused initiative connected with AI-powered technical training and professional skill development.'],
    focal: focal(),
    links: [],
  },
];
