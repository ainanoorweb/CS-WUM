/**
 * Home page content. Every text here is either quoted from wum.edu.pk (marked `source`) or
 * describes something shown in our own photos / given by the Institute. Nothing is invented:
 * empty arrays and `null` photos render as clearly marked "coming soon" slots.
 */
import achievementsMedia from './achievements-media.json';

const BASE = import.meta.env?.BASE_URL || '/';
const img = (name, widths) => ({
  avif: widths.map((w) => `${BASE}img/home/${name}-${w}.avif ${w}w`).join(', '),
  webp: widths.map((w) => `${BASE}img/home/${name}-${w}.webp ${w}w`).join(', '),
  src: `${BASE}img/home/${name}-${widths[widths.length - 1]}.webp`,
});

export const HERO = {
  wordmark: 'CS & IT',
  eyebrow: 'The Women University Multan',
  lineA: 'Where technology',
  lineB: 'meets',
  accent: 'tomorrow',
  sub: 'Institute of Computer Science & Information Technology',
};

/* ---------------------------------------------------------------- messages */
export const MESSAGES = [
  {
    id: 'vc',
    kicker: 'Message from the Vice-Chancellor',
    name: 'Prof. Dr. Syeda Shahida Batool',
    role: 'Vice-Chancellor, The Women University Multan',
    photo: img('vc', [450]),
    photoAlt: 'Prof. Dr. Syeda Shahida Batool, Vice-Chancellor of The Women University Multan',
    source: 'https://wum.edu.pk/about-us/a-message-from-vice-chancellor/',
    lead: 'Nestled in the heart of the city, The Women University Multan (WUM) holds the distinction of being the first university dedicated to women in Multan.',
    body: [
      'To keep pace with the ever-evolving demands of education and societal transformation, a continuous and strategic evolution is vital. It is this progressive spirit that led to the establishment of WUM—a visionary institution designed to serve national interests and empower women through knowledge, innovation, and purpose.',
      'In an age where education is the key to socio-economic empowerment, WUM is committed to academic excellence. Our programs are carefully designed to meet global standards while catering to local needs, ensuring that our graduates are not only job-ready but also future-ready.',
      'Our vision is to transform WUM into a hub for growth and innovation, where ideas flourish, potential is unlocked, and leadership is nurtured. We are investing in digital transformation, innovation labs, skill development programs, and international collaborations to expand the horizons for our students and faculty alike.',
    ],
    quote: '“Behind every success is endeavor… behind endeavor, ability… behind ability, knowledge… and behind knowledge, a seeker.”',
  },
  {
    id: 'hod',
    kicker: 'Message from the Director',
    name: 'Dr. Khadija Kanwal',
    role: 'Director, Institute of Computer Science & IT',
    photo: {
      avif: `${BASE}img/hero/hod-cutout@640.avif 640w, ${BASE}img/hero/hod-cutout@1024.avif 1024w`,
      webp: `${BASE}img/hero/hod-cutout@640.webp 640w, ${BASE}img/hero/hod-cutout@1024.webp 1024w`,
      src: `${BASE}img/hero/hod-cutout@1024.webp`,
      cutout: true,
    },
    photoAlt: 'Dr. Khadija Kanwal, Director of the Institute of Computer Science & IT',
    source: 'https://wum.edu.pk/institute-of-computer-science-and-information-technology/',
    lead: 'As Director Institute of Computer Science and Information Technology, I am committed to fostering academic excellence, practical skills, and innovative research.',
    body: [
      'Our department emphasizes both theoretical knowledge and hands-on learning in key areas such as Artificial Intelligence, Machine Learning, Data Science, and Cybersecurity. We actively encourage research that addresses real-world challenges and contributes to technological advancement.',
      'Our mission is to equip students with not only technical expertise but also critical thinking, ethical values, and a passion for lifelong learning, enabling them to contribute meaningfully to the ever-evolving world of technology.',
    ],
    quote: '',
  },
];

/* ---------------------------------------------------------------- programmes (as given by the Institute) */
export const ADMISSIONS_URL = 'https://wum.edu.pk/admissions/undergraduates/';
export const PROGRAMS = [
  { code: 'BSCS', name: 'BS Computer Science', shift: 'Morning', level: 'Undergraduate', status: 'open' },
  { code: 'BSCS', name: 'BS Computer Science', shift: 'Evening', level: 'Undergraduate', status: 'open' },
  { code: 'BSIT', name: 'BS Information Technology', shift: 'Morning', level: 'Undergraduate', status: 'open' },
  { code: 'BSIT', name: 'BS Information Technology', shift: 'Evening', level: 'Undergraduate', status: 'open' },
  { code: 'PhD', name: 'Doctor of Philosophy', shift: '', level: 'Postgraduate', status: 'soon' },
];

/* ---------------------------------------------------------------- what you will get (journey) */
const karvaan = achievementsMedia.photos?.['multi-purpose-center-karvaan'];
const karvaanImg = karvaan && {
  avif: karvaan.avif.map((v) => `${BASE}${v.src.slice(1)} ${v.w}w`).join(', '),
  webp: karvaan.webp.map((v) => `${BASE}${v.src.slice(1)} ${v.w}w`).join(', '),
  src: `${BASE}${karvaan.webp[0].src.slice(1)}`,
};

export const JOURNEY = {
  eyebrow: 'What you will get',
  title: ['Six places,', 'one journey'],
  intro: 'From your first class to your final project, this is what the Institute puts in your hands.',
  ribbon: 'INSTITUTE OF CS & IT',
  stops: [
    {
      id: 'smart-room', title: 'Smart Room',
      text: 'A smart classroom with networked workstations, a large display and video-conferencing, for interactive and hybrid sessions.',
      photo: img('journey-smart-room', [500]), alt: 'Students and faculty in the smart room, seated at workstations facing a large video-conference screen',
    },
    {
      id: 'it-labs', title: 'IT Labs',
      text: 'Three modern, air-conditioned computing labs with multimedia, on a LAN with 1 GB PERN internet, compilers, Oracle and SQL Server.',
      photo: img('journey-it-labs', [500]), alt: 'A computer lab with rows of desktop workstations and chairs',
      source: 'https://wum.edu.pk/institute-of-computer-science-and-information-technology/',
    },
    {
      id: 'library', title: 'Library',
      text: 'The Central Library on campus, plus international journals and research articles through the HEC Digital Library.',
      photo: img('journey-library', [500]), alt: 'The Central Library building of The Women University Multan',
    },
    {
      id: 'digital-skills', title: 'Digital Skills',
      text: 'Digital-skills training at the Multi-Purpose Center (Karvaan), set up under the “Digitalization for Women Economic Empowerment” initiative.',
      photo: karvaanImg, alt: 'Delegation at the Multi-Purpose Center with “Digitalization for Women Economic Empowerment” banners',
      tag: 'MPC · Karvaan',
    },
    {
      id: 'hardware-lab', title: 'Hardware Lab',
      text: 'A dedicated hardware lab for hands-on work with real computer hardware, beside the software labs.',
      photo: null, alt: '',
    },
    {
      id: 'sports-ground', title: 'Sports Ground',
      text: 'The campus sports ground right beside the CS & IT block, with the Sports Centre next door for life beyond the screen.',
      photo: null, alt: '',
    },
  ],
};

/* ---------------------------------------------------------------- societies (names + logos from the Institute) */
// { name: 'Society name', logo: '/img/societies/<file>.webp', about: 'one line' }
export const SOCIETIES = [];

/* ---------------------------------------------------------------- student area (content to follow) */
export const STUDENT_AREA = [
  { id: 'date-sheet', label: 'Date Sheet', icon: 'calendar' },
  { id: 'time-table', label: 'Time Table', icon: 'clock' },
  { id: 'books', label: 'Books', icon: 'book' },
];

export const FEEDBACK_URL = 'http://121.52.158.205:8091/';
