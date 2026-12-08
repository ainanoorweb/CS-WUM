// Centralized Events data — single source for hero panels, filters and the event
// exhibition. Content is pre-approved (see the project brief); do not invent fields.
// Photos are resolved from events-media.json (written by `npm run events`).
import media from './events-media.json';

export const HERO = media.hero;
// `order` lists photo indexes to show first: the lead (centre) photo, then the side pictures.
const pics = (slug, order = []) => {
  const all = media.events[slug] || [];
  return [...order.map((i) => all[i]).filter(Boolean), ...all.filter((_, i) => !order.includes(i))];
};

// Lucide icon paths (24×24, 2px stroke, round caps) — no runtime icon dependency.
export const ICONS = {
  globe:
    '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  cpu:
    '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9" rx="1"/><path d="M15 2v2M9 2v2M15 20v2M9 20v2M20 15h2M20 9h2M2 15h2M2 9h2"/>',
  'graduation-cap':
    '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
  handshake:
    '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  presentation:
    '<path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/>',
  trophy:
    '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  facebook:
    '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  link:
    '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  arrow:
    '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  megaphone:
    '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>',
  lightbulb:
    '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>',
  users:
    '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
};

// Six hero categories (3 left, 3 right, top → bottom) — order drives the hero chip layout.
export const CATEGORIES = [
  { id: 'conferences', icon: 'megaphone', label: 'Conferences', tag: 'Research & exchange', side: 'left',
    description: 'Global perspectives, research discoveries, and academic exchange.' },
  { id: 'tech-expos', icon: 'cpu', label: 'Tech Expos', tag: 'Innovation showcase', side: 'left',
    description: 'Student innovations, technology projects, and emerging ideas.' },
  { id: 'convocations', icon: 'graduation-cap', label: 'Convocations', tag: 'Achievement & honour', side: 'left',
    description: 'Celebrating academic achievement and new beginnings.' },
  { id: 'mou-collaborations', icon: 'handshake', label: 'MOU & Collaborations', tag: 'Partnerships', side: 'right',
    description: 'Building academic partnerships and opportunities through collaboration.' },
  { id: 'seminars-workshops', icon: 'lightbulb', label: 'Seminars & Workshops', tag: 'Hands-on learning', side: 'right',
    description: 'Knowledge-sharing sessions, practical learning, and emerging technologies.' },
  { id: 'academic-student-events', icon: 'users', label: 'Academic & Student Events', tag: 'Campus life', side: 'right',
    description: 'Celebrating student engagement, academic activities, and campus life.' },
];

const fb = (url, label) => ({ type: 'facebook', url, label });

export const EVENTS = [
  {
    id: 'conference-2024', categoryId: 'conferences', category: 'Conferences',
    title: '1st International Conference on Emerging Trends and Challenges in Artificial Intelligence',
    date: '9–10 January 2024', status: 'held', featured: true,
    description: 'An international academic gathering exploring emerging developments, research opportunities, and challenges in Artificial Intelligence.',
    images: pics('conference-2024'),
    socialLinks: [fb('https://www.facebook.com/share/p/19MoCUusBA/', 'View on Facebook')],
  },
  {
    id: 'conference-2025', categoryId: 'conferences', category: 'Conferences',
    title: '2nd International Conference on Artificial Intelligence, Computing & Data Science',
    subtitle: 'Global Academic Collaboration: Advancing Innovation',
    date: '25–26 November 2025', status: 'held', featured: true,
    description: 'A two-day international academic conference bringing together research, innovation, and global academic collaboration in Artificial Intelligence, Computing, and Data Science.',
    images: pics('conference-2025', [1, 7, 4, 10]),
    socialLinks: [
      fb('https://www.facebook.com/wumofficial/posts/global-academic-collaboration-advancing-innovation-2nd-international-conference/1329958662484302/', 'Official post on Facebook'),
      fb('https://www.facebook.com/share/p/1EchkWrxvp/', 'More photos on Facebook'),
    ],
  },
  {
    id: 'conference-2026', categoryId: 'conferences', category: 'Conferences',
    title: '3rd International Conference on Artificial Intelligence, Data Science and Computing Technologies (AIDSECT)',
    date: '08–09 December 2026', status: 'held', featured: true,
    location: 'Fatima Jinnah Hall, Katchery Campus',
    mode: 'Hybrid mode',
    description: 'The third international conference of the Institute of Computer Science & Information Technology, The Women University Multan, on Artificial Intelligence, Data Science and Computing Technologies.',
    images: pics('conference-2026'),
    socialLinks: [fb('https://www.facebook.com/share/p/1FW8dYHarR/', 'View on Facebook')],
  },
  {
    id: 'tech-expo-2024', categoryId: 'tech-expos', category: 'Tech Expos',
    title: 'Tech Expo 2024', subtitle: 'Final Year Project Exhibition', status: 'held', featured: true,
    description: "Explore student-led technology projects and innovative ideas presented through the Institute of CS & IT's final-year project exhibition.",
    images: pics('tech-expo-2024', [1, 0, 4, 3]),
    socialLinks: [fb('https://www.facebook.com/wumofficial/posts/institute-of-computer-science-and-information-technology-organized-final-year-pr/930273559119483/', 'View on Facebook')],
  },
  {
    id: 'tech-expo-2025', categoryId: 'tech-expos', category: 'Tech Expos',
    title: 'Tech Expo 2025', subtitle: 'TECHXPO 2025 — Final Year Project Exhibition', status: 'held',
    organizer: 'Focal person: Dr. Khadija Kanwal, Director Institute of CS & IT',
    description: 'A showcase of student innovation and emerging technology projects, highlighting creative solutions and practical applications developed by university students.',
    images: pics('tech-expo-2025'),
    socialLinks: [],
    externalSource: { url: 'https://iub.edu.pk/vc-prof-dr-muhammad-kamran-participated-as-a-special-guest-in-tech-expo-2025-held-at-womens-university-multan', label: 'External coverage (IUB)' },
  },
  {
    id: 'tech-expo-2026', categoryId: 'tech-expos', category: 'Tech Expos',
    title: 'Tech Expo 2026', status: 'held', featured: true,
    description: 'A platform for showcasing technological creativity, student projects, and innovative ideas from the CS & IT community.',
    images: pics('tech-expo-2026'),
    socialLinks: [
      fb('https://www.facebook.com/share/p/1R86i2nsmj/', 'View on Facebook'),
      fb('https://www.facebook.com/share/p/1CM3nemh5L/', 'More on Facebook'),
      fb('https://www.facebook.com/reel/714022297484080/', 'Watch the reel'),
    ],
  },
  {
    id: 'convocation-7', categoryId: 'convocations', category: 'Convocations',
    title: '7th Convocation — Women University Multan', status: 'held', featured: true,
    location: 'Matital Campus, Women University Multan',
    description: 'A celebration of academic achievement, marking an important milestone in the educational journeys of Women University Multan graduates.',
    images: pics('convocation-7', [2, 1, 0]),
    socialLinks: [fb('https://www.facebook.com/wumofficial/posts/-women-university-multan-hosted-its-7th-convocation-at-matital-campus-the-women-/1051283760351795/', 'View on Facebook')],
  },
  {
    id: 'convocation-8', categoryId: 'convocations', category: 'Convocations',
    title: '8th Convocation — Women University Multan', status: 'held',
    description: 'Celebrating the achievements, dedication, and academic accomplishments of Women University Multan graduates.',
    images: pics('convocation-8'),
    socialLinks: [fb('https://www.facebook.com/share/p/1EzW5UJAeA/', 'View on Facebook')],
  },
  {
    id: 'mou-net-rider', categoryId: 'mou-collaborations', category: 'MOU & Collaborations',
    title: 'MOU with The Net Rider', subtitle: 'AI-based software house',
    status: 'held',
    description: 'The Net Rider, an AI-based software house, signs an MOU with The Women University Multan.',
    images: pics('mou-net-rider'),
    socialLinks: [
      fb('https://www.facebook.com/YouthEmpowermentNest/posts/the-net-rider-ai-based-software-house-signs-mou-with-the-women-university-multan/122184424166969536/', 'View on Facebook'),
      fb('https://www.facebook.com/watch/?v=2087930148742118', 'Watch the video'),
    ],
  },
  {
    id: 'mou-cs-zone', categoryId: 'mou-collaborations', category: 'MOU & Collaborations',
    title: 'MOU with Cyber Zone', subtitle: 'CS Zone Private Limited',
    status: 'held',
    description: 'A Memorandum of Understanding between CS Zone Private Limited and the Institute of CS & IT, The Women University Multan.',
    images: pics('mou-cs-zone'),
    socialLinks: [],
    externalSource: { url: 'https://cszone.pk/women-university-multan-mou/', label: 'Read on cszone.pk' },
  },
  {
    id: 'react-native-seminar', categoryId: 'seminars-workshops', category: 'Seminars & Workshops',
    title: 'React Native — A Future Driven Technology', subtitle: 'One-Day Seminar',
    date: '29 May 2023', status: 'held', featured: true,
    location: 'Fatima Jinnah Hall, Katchery Campus',
    organizer: 'Institute of Computer Science & IT, WUM',
    description: 'An insightful seminar exploring React Native and its role in modern mobile application development, featuring Dr. Khawaja Tehseen Ahmed and an introduction to React Native by Ms. Humera Batool Gill.',
    images: pics('react-native-seminar', [3, 0, 1, 2]),
    socialLinks: [],
    officialSource: { url: 'https://wum.edu.pk/events/one-day-seminar-organized-by-institute-of-cs-it-wum-on-react-native-a-future-driven-technology/', label: 'Official source (wum.edu.pk)' },
  },
  {
    id: 'pink-games-2026', categoryId: 'academic-student-events', category: 'Academic & Student Events',
    title: 'Pride of WUM: Tayyaba Mansab Clinches Gold in Boxing at CM Punjab Pink Games 2026',
    subtitle: 'Khelta Punjab Pink Games — Boxing (−75 kg), Punjab level',
    date: '14 February 2026', status: 'held', featured: true,
    organizer: 'Under supervision: Dr. Khadija Kanwal, Department of Computer Science & Information Technology',
    description: 'Tayyaba Mansab won the gold medal in boxing (−75 kg) at the Punjab-level CM Punjab Pink Games 2026, and The Women University Multan held a grand welcome ceremony in honour of the gold medalist.',
    images: pics('pink-games-2026', [1, 0, 2, 3]),
    socialLinks: [],
    officialSource: { url: 'https://wum.edu.pk/news/pride-of-wum-tayyaba-mansab-clinches-gold-in-boxing-at-cm-punjab-pink-games-2026/', label: 'Read on wum.edu.pk' },
    externalSource: { url: 'https://wum.edu.pk/news/grand-welcome-ceremony-held-in-honour-of-gold-medalist-tayyaba-mansab-at-the-women-university-multan/', label: 'Welcome ceremony (wum.edu.pk)' },
  },
].map((ev, i) => ({ ...ev, eventNumber: String(i + 1).padStart(2, '0') }));

export const eventsByCategory = (id) => (id === 'all' ? EVENTS : EVENTS.filter((e) => e.categoryId === id));
