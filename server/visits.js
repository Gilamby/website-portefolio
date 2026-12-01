// Counts page views without tracking people.
// I only save: the day, the page and "phone" or "computer".
// No IP address, no cookies and no user agent, so there is nothing personal
// in the database and no cookie banner is needed.
const { db } = require('./db');

const addVisit = db.prepare(`
  INSERT INTO visits (day, page, device, count) VALUES (?, ?, ?, 1)
  ON CONFLICT (day, page, device) DO UPDATE SET count = count + 1
`);

const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse/i;

function countVisit(page) {
  return (req, res, next) => {
    const agent = req.get('user-agent') || '';
    if (!BOTS.test(agent) && process.env.COUNT_VISITS !== 'off') {
      const device = /Mobi|Android|iPhone|iPad/i.test(agent) ? 'phone' : 'computer';
      const day = new Date().toISOString().slice(0, 10);
      const name = typeof page === 'function' ? page(req) : page;
      try {
        addVisit.run(day, name, device);
      } catch (err) {
        console.error('Could not count visit:', err.message);
      }
    }
    next();
  };
}

// Numbers for the data page
function getStats(days = 30) {
  // make a list of the last N days, so days without visits show as 0
  const list = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    list.push(d.toISOString().slice(0, 10));
  }
  const from = list[0];

  const perDay = db.prepare('SELECT day, SUM(count) AS views FROM visits WHERE day >= ? GROUP BY day').all(from);
  const byDay = Object.fromEntries(perDay.map(r => [r.day, r.views]));

  const pages = db.prepare(`
    SELECT page, SUM(count) AS views FROM visits WHERE day >= ?
    GROUP BY page ORDER BY views DESC LIMIT 8
  `).all(from);

  const devices = db.prepare('SELECT device, SUM(count) AS views FROM visits WHERE day >= ? GROUP BY device').all(from);
  const device = { phone: 0, computer: 0 };
  for (const r of devices) device[r.device] = r.views;

  const total = list.reduce((sum, day) => sum + (byDay[day] || 0), 0);

  return {
    days,
    total,
    perDay: list.map(day => ({ day, views: byDay[day] || 0 })),
    pages,
    device
  };
}

module.exports = { countVisit, getStats };
