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

// The part for BUas: why I want to study Applied Data Science & AI there.
// (Fabian: read this and change it into your own words.)
const buas = {
  title: 'Applied Data Science & AI at BUas',
  lead: 'This is the programme I want to study. Not because AI is popular, but because I already work with data and AI every day, and I want to understand what happens inside. At BUas you learn it by building real AI systems for real companies from the first year. That is exactly how I learned everything so far.',
  why: [
    ['Real problems from year one', 'Students work on challenges from real companies from the first year. I have done that since I was fifteen: a municipality, an engineering company and now a software company abroad.'],
    ['I use AI every day', 'I build RumboPilot together with an AI coding assistant. I see what it does well and where it makes mistakes. Now I want to learn how models are trained, tested and used responsibly.'],
    ['Data is already in my work', 'The products I work on run on data: QR code scans per day, invoices and VAT per quarter, comments from 17 social apps. I build the pipes. I want to learn to find the answers in the data.']
  ],
  bring: [
    'Real projects for real clients: a city, a company that still uses my app every day, and paying customers',
    'Full-stack skills: front-end, back-end, databases, APIs, tests and deploys',
    'Experience with SQL, MongoDB and SQLite, and with privacy rules (GDPR) for real users',
    'Working independently and abroad: at 18 I moved to Marbella for my internship',
    'A mathematics certificate for HBO, which I took next to my MBO studies'
  ],
  learn: [
    'Statistics and the mathematics behind machine learning',
    'Python for data: cleaning, analysing and visualising real data sets',
    'Training and testing models on data they have never seen',
    'Responsible AI: privacy, bias and explaining what a model does',
    'Turning a question from a company into a data project with a clear result'
  ],
  fighter: [
    'I come from MBO, and I know HBO is a step up. That is why I took an extra mathematics certificate for HBO next to my studies, so I am ready for the pace.',
    'During my first internships my colleagues stopped answering some of my questions on purpose, so I would learn to solve problems myself. So I did: I research, try, break things, fix them and keep going until it works.',
    'At fifteen I built a platform for a municipality and interviewed the mayor. At eighteen I moved to another country on my own for my internship. When I want something, I work for it.'
  ]
};

// My journey, year by year. Most of these texts I wrote for my 3D portfolio.
// "projects" are the slugs of the projects from that year (from the database).
const journey = [
  { id: 'y2016', year: '2016', age: 'age 8', place: 'Delft', title: 'The first line of code', video: 'nebula-2',
    context: 'My dad and my uncle introduced me to computers and programming. What I wanted most was to build my own games.',
    did: 'I started experimenting with code and slowly built small things of my own. When something did not work, I kept trying until it did, and that habit never left.',
    result: 'Curiosity for how software is made became the reason I chose IT.',
    learned: ['Curiosity is the best teacher', 'Building something yourself beats only using it'],
    projects: [] },
  { id: 'y2023', year: '2023', age: 'age 15', place: 'Delft', title: 'Municipality of Delft & Rijswijk', video: 'earth',
    context: 'My first internship. Young people in Delft had no simple way to share ideas for local events with the municipality. Instead of only observing, I was given that problem as a real assignment.',
    did: 'I wrote the project plan, designed the interface and built the platform in Oracle APEX. In PL/SQL I wrote the back-end logic: every submission sends one email to the municipality and a confirmation back to the young person. I also interviewed the mayor about the project.',
    result: 'Delivered to the municipality as a working platform.',
    learned: ['Planning a project for a real client', 'Back-end logic and email automation in PL/SQL', 'Presenting my work to management'],
    projects: ['gemeente'] },
  { id: 'y2024', year: '2024', age: 'age 16', place: 'Delft and Rotterdam', title: 'Delta-N, and Grafisch Lyceum Rotterdam', video: 'asteroids',
    context: 'At Delta-N, colleagues walked to the car park only to find every charging station taken. Nobody had asked for a solution, but the problem cost people time every day. That same year I started Software Development (MBO 4) at Grafisch Lyceum Rotterdam.',
    did: 'I proposed a reservation app and built it myself with low-code tools: see which stations are free, pick a time slot and reserve with one tap. At school I learned to work for real clients: project plans, wireframes, style guides in Figma, prototypes and pitches. For FunFactory I designed every page and built the site.',
    result: 'The charging station app went live and is still used every day.',
    learned: ['Spotting a problem nobody asked me to solve', 'Pitching an idea and delivering it', 'From wireframe and prototype to a working site'],
    projects: ['laadpaal', 'funfactory'] },
  { id: 'y2025', year: '2025', age: 'age 17', place: 'Rotterdam', title: 'Building in a team', video: 'nebula-2',
    context: 'In my second year at Grafisch Lyceum Rotterdam I built websites and web apps in teams, with deadlines and real feedback.',
    did: 'With my class I built Red Frontier, a travel website for trips to Mars, a marketplace and a quiz app. Next to my studies I took an extra mathematics certificate for HBO, because I want to go further than MBO.',
    result: 'Three finished group projects online, and the mathematics certificate.',
    learned: ['Working in a team with deadlines', 'Explaining technical choices to non-technical people', 'Preparing myself for HBO'],
    projects: ['redfrontier', 'marktplaats', 'quizzy'] },
  { id: 'y2026', year: '2026', age: 'age 18', place: 'Marbella, Spain', title: 'OptimaSys, Marbella', video: 'globe',
    context: 'My current internship, abroad and on-site. I moved to Spain on my own to work as a software developer on products with real, paying customers.',
    did: 'I build features across the whole stack of QR-Codex: subscriptions and Stripe payments, scan analytics, APIs and five languages. I work on RumboPilot, an AI social media platform with direct connections to 17 apps, and on OptimaSys Facturen, the invoicing for all products. I also built the Flexichat website, and this portfolio with its own back-end.',
    result: 'Code I wrote runs in production for paying customers.',
    learned: ['Full-stack work on a real product', 'Payments, data and APIs that must not fail', 'Working with an AI assistant, and checking its work', 'Working independently in another country'],
    projects: ['qrcodex', 'rumbopilot', 'facturen', 'flexichat', 'gilamby'] }
];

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

module.exports = { profile, contact, experience, skills, buas, journey };
