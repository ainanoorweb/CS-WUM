/**
 * About Us page content. Facts come from source/About/About content.docx (shortened, nothing added)
 * and from the draft design (source/About/Draft Design.webp) for the hero numbers.
 */
export default {
  hero: {
    since: 2013,
    lines: ['Institute Of', 'CS & IT'],
    tagline: 'We build the future',
    text: 'We turn curiosity into innovation through technology, creativity, and knowledge. We empower the next generation to explore possibilities, solve real-world challenges, and shape a smarter digital future.',
    stats: [
      { value: 500, suffix: '+', label: 'Undergraduate students' },
      { value: 4, suffix: '', label: 'Undergraduate programs' },
      { value: 15, suffix: '+', label: 'Faculty members' },
    ],
  },

  // Introduction: words fill with colour as you scroll. *word* = highlighted.
  intro:
    'Established in *2013* at The Women University Multan, the Institute of Computer Science & IT grows skilled computing professionals through quality education, *innovation* and *research* — building technical expertise, critical thinking and a strong foundation for the evolving digital world.',
  facts: [
    { icon: 'atom', big: 'Faculty of Sciences', text: 'A constituent unit of the Faculty of Sciences, WUM' },
    { icon: 'bolt', big: '1 GB', text: 'PERN internet on a fibre backbone' },
    { icon: 'monitor', big: '03 labs', text: 'Air-conditioned computing labs with multimedia' },
    { icon: 'book', big: 'HEC', text: 'Digital Library: international journals and research articles' },
    { icon: 'wifi', big: 'LAN + Wi-Fi', text: 'Indoor and outdoor connectivity across the Institute' },
    { icon: 'code', big: 'Toolchain', text: 'Compilers, Oracle, SQL Server, Windows and MS Office on the LAN' },
  ],

  story: [
    { year: '2013', title: 'The doors open', text: 'The Institute is established, starting BS Computer Science to meet the IT industry’s immediate demand for professionals.' },
    { year: '2014', title: 'MCS (E) begins', text: 'The Institute starts its MCS (E) program.' },
    { year: '2015', title: 'BS IT arrives', text: 'BS Information Technology is launched, widening the path into computing.' },
    { year: 'Today', title: '500+ students', text: 'Students across our degree programs, and Computer Science taught as a subject in other departments at undergraduate and graduate level.' },
    { year: 'Next', title: 'MS, ADP & more labs', text: 'MS and ADP programs are planned for the coming years, along with more hardware computer labs.' },
  ],

  // Two branches. A campus without a photo yet shows a "photo coming soon" frame.
  campuses: [
    {
      id: 'matital',
      name: 'Matital Campus',
      short: 'Matital',
      note: 'The newer campus',
      text: 'Home of the domed academic blocks.',
      img: 'matital', // public/img/about/matital-{1280,1920}.{avif,webp}, sky already removed
      widths: [1280, 1920],
      sky: 'day',
    },
    {
      id: 'katchery',
      name: 'Katchery Campus',
      short: 'Katchery',
      note: 'Where it all began',
      text: 'On LMQ Road, the university’s first home.',
      img: 'katchery', // public/img/about/katchery-1200.{avif,webp}, sky removed by npm run about-assets
      widths: [1200],
      sky: 'gold',
    },
  ],

  vision: {
    statement: 'Global recognition for our programs, and for graduates who innovate, research and build on their own.',
    horizon: ['MS program', 'ADP program', 'More hardware labs'],
  },

  mission: [
    { word: 'Learn', title: 'Foundations', text: 'Theoretical and experimental foundations of computing technology.' },
    { word: 'Solve', title: 'Real-world problems', text: 'Apply computing to build feasible, responsible solutions to complex problems.' },
    { word: 'Discover', title: 'Research', text: 'Computing and inter-disciplinary research, with one-to-one supervision of student projects.' },
  ],
  missionHow: ['One-to-one project supervision', 'Communication & writing skills', 'Life-long learning'],

  objectives: [
    { title: 'Contribute', text: 'Make valuable contributions in computer science and related areas, particularly software systems and algorithmic methods.' },
    { title: 'Collaborate', text: 'Communicate strongly, work well in a team, and carry ethical responsibility into every professional endeavour.' },
    { title: 'Keep growing', text: 'Pursue professional development at graduate and post-graduate level, ready for flexible careers and future technology.' },
  ],

  values: [
    { icon: 'shield', title: 'Faith & Integrity', text: 'Honest in what we teach, learn and build, and true to our word in every task.' },
    { icon: 'flame', title: 'Hard Work', text: 'Steady effort every day, in every lab, lecture and late-night project.' },
    { icon: 'heart', title: 'Mutual Respect', text: 'Every voice in the room matters, whoever it belongs to.' },
    { icon: 'scale', title: 'Justice & Fair Play', text: 'Equal chances, clear rules and fair judgement for every student.' },
    { icon: 'people', title: 'Common Good', text: 'Using what we learn to serve our community, on campus and beyond.' },
    { icon: 'spectrum', title: 'Diversity', text: 'Different backgrounds and different minds make better solutions.' },
    { icon: 'link', title: 'Collaboration', text: 'Ideas grow faster when we build them together, as one team.' },
    { icon: 'briefcase', title: 'Professionalism', text: 'Dedication, discipline and care in doing the work right.' },
    { icon: 'star', title: 'Leadership & Excellence', text: 'Leading by example and always aiming one step higher.' },
  ],
};
