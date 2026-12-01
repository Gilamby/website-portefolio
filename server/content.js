// Texts that are not projects. Projects live in the database (see /admin).

const profile = {
  name: 'Fabian Corsalini',
  role: 'Full-stack developer',
  intro: 'I am 18 and I build complete web products: the interface people use and the back-end behind it.',
  now: { title: 'Software developer intern', place: 'OptimaSys, Marbella (Spain)', since: 'Oct 2026' },
  next: { title: 'Applied Data Science & AI', place: 'Breda University of Applied Sciences', since: 'Sept 2027' },
  home: 'Delft, the Netherlands',
  languages: ['Dutch (native)', 'English (fluent)'],
  about: [
    'I started experimenting with code when I was eight, because I wanted to make my own games. My dad and my uncle showed me how computers work, and I never stopped building.',
    'At fifteen I built a platform for the Municipality of Delft & Rijswijk, at Delta-N I built an app that people use every day, and now I work abroad, in Marbella, on products with real paying customers. I study Software Development (MBO 4) at Grafisch Lyceum Rotterdam.',
    'In my projects I like to build both sides myself. I design the screens, build the front-end, and write the API, the database and the tests behind it. This website is an example: it has its own Node.js back-end with a SQLite database, an API, an admin page and tests.'
  ],
  whyNext: 'Next I want to go deeper into data and AI. I work with an AI coding assistant every day, and I want to understand how these models really work instead of only using them. That is why I am applying for Applied Data Science & AI at BUas. To prepare, I passed an extra mathematics certificate for HBO next to my studies.',
  ai: 'How I use AI: I use AI tools to explore ideas and to write code faster, also on this website. I decide what gets built, I read and test every change, and I can explain every part of it.'
};

const contact = {
  email: 'fabichelsea555@outlook.com',
  workEmail: 'fabian@gilamby.com',
  phone: '+31 6 47255213',
  linkedin: 'https://www.linkedin.com/in/fabian-corsalini-731a583b5',
  github: 'https://github.com/Gilamby',
  githubUser: 'Gilamby',
  cv: '/Fabian-Corsalini-CV.pdf'
};

// newest first
const experience = [
  { when: 'Oct 2026 – now', title: 'Software developer intern', org: 'OptimaSys', place: 'Marbella, Spain',
    text: 'Full-stack work on QR-Codex, RumboPilot and OptimaSys Facturen, and the Flexichat website. Payments, APIs, an inbox for 17 social apps, automated tests and CI.' },
  { when: '2024 – now', title: 'Software Development (MBO 4)', org: 'Grafisch Lyceum Rotterdam', place: 'Rotterdam',
    text: 'Creative software developer. Team projects for real clients: project plans, wireframes, prototypes in Figma, pitches, and then building it.' },
  { when: '2024', title: 'App developer intern', org: 'Delta-N', place: 'Delft',
    text: 'Saw that colleagues could not reserve the charging stations, proposed an app and built it with low-code tools. It is still used every day.' },
  { when: '2023', title: 'Developer intern', org: 'Municipality of Delft & Rijswijk', place: 'Delft',
    text: 'At fifteen: designed and built a platform where young people share ideas for local events, in Oracle APEX with email logic in PL/SQL. Interviewed the mayor about it.' }
];

// The skill groups on the home page. "match" is the word I look for in the
// tools of each project, so every skill links to the projects where I used it.
const skills = [
  { group: 'Front-end', items: [
    { name: 'HTML & CSS', match: ['html', 'css'] },
    { name: 'JavaScript', match: ['javascript'] },
    { name: 'TypeScript', match: ['typescript'] },
    { name: 'React & Next.js', match: ['react', 'next.js'] },
    { name: 'three.js (3D in the browser)', match: ['three.js'] },
    { name: 'Responsive design', match: [] }
  ] },
  { group: 'Back-end & data', items: [
    { name: 'Node.js & Express', match: ['node.js', 'express'] },
    { name: 'Server-side rendering (EJS)', match: ['ejs'] },
    { name: 'NestJS', match: ['nestjs'] },
    { name: 'REST APIs & webhooks', match: ['apis', 'webhooks'] },
    { name: 'SQL: SQLite, MySQL, PL/SQL', match: ['sqlite', 'sql', 'pl/sql'] },
    { name: 'MongoDB', match: ['mongodb'] },
    { name: 'Stripe payments', match: ['stripe'] },
    { name: 'PHP', match: ['php'] }
  ] },
  { group: 'Design & workflow', items: [
    { name: 'Figma, wireframes, prototypes', match: ['figma'] },
    { name: 'Git & GitHub', match: [] },
    { name: 'CI with GitHub Actions', match: ['github actions'] },
    { name: 'Testing (Playwright, node:test)', match: ['playwright'] },
    { name: 'Working with AI tools', match: [] }
  ] }
];

module.exports = { profile, contact, experience, skills };
