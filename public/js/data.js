// The data page: asks my API for the numbers and draws the charts
// (barChart and hbarChart come from charts.js)

function shortDate(day) {
  return new Date(day + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

const isStatic = document.documentElement.classList.contains('static-site');

// on GitHub Pages the API answers are saved files: /api/stats -> /api/stats.json
async function getJson(url) {
  const base = document.documentElement.dataset.base || '/';
  const res = await fetch(isStatic ? base + url.slice(1) + '.json' : url);
  if (!res.ok) throw new Error(url + ' answered ' + res.status);
  return res.json();
}

async function showStats() {
  try {
    const stats = await getJson('/api/stats');

    if (isStatic) {
      document.getElementById('t-projects').textContent = stats.projects;
      document.getElementById('t-tools').textContent = stats.toolCount;
    } else {
      document.getElementById('t-total').textContent = stats.total;
      document.getElementById('t-best').textContent = Math.max(...stats.perDay.map(d => d.views));
      const all = stats.device.phone + stats.device.computer;
      document.getElementById('t-phone').textContent = all ? Math.round((stats.device.phone / all) * 100) + '%' : '–';
    }

    if (!isStatic) barChart(document.getElementById('chart-days'), stats.perDay.map(d => ({
      label: shortDate(d.day),
      value: d.views,
      tip: `${shortDate(d.day)}: ${d.views} ${d.views === 1 ? 'view' : 'views'}`
    })));

    // the same numbers as a table, for screen readers and people who like tables
    if (!isStatic) {
    const rows = stats.perDay.map(d => `<tr><td>${shortDate(d.day)}</td><td>${d.views}</td></tr>`).join('');
    document.getElementById('table-days').innerHTML =
      `<table class="data-table"><thead><tr><th>Day</th><th>Views</th></tr></thead><tbody>${rows}</tbody></table>`;

    hbarChart(document.getElementById('chart-pages'), stats.pages.map(p => ({ label: p.page, value: p.views })));
    }
    hbarChart(document.getElementById('chart-tools'), stats.tools.map(t => ({
      label: t.name, value: t.projects, text: t.projects + (t.projects === 1 ? ' project' : ' projects')
    })));
  } catch (err) {
    document.getElementById('chart-days').innerHTML = '<p class="muted">Could not load the statistics.</p>';
  }
}

async function showGitHub() {
  const box = document.getElementById('chart-langs');
  try {
    const gh = await getJson('/api/github');
    document.getElementById('t-repos').textContent = gh.repos.length || '–';
    if (isStatic) document.getElementById('t-langs').textContent = gh.languages.length || '–';

    if (gh.error) {
      box.innerHTML = '';
      const p = document.createElement('p');
      p.className = 'muted';
      p.textContent = gh.error;
      box.append(p);
      return;
    }

    const total = gh.languages.reduce((sum, l) => sum + l.bytes, 0);
    const top = gh.languages.slice(0, 8);
    hbarChart(box, top.map(l => ({
      label: l.name,
      value: l.bytes,
      text: Math.round((l.bytes / total) * 1000) / 10 + '%'
    })));

    if (gh.updated) {
      const when = new Date(gh.updated).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
      document.getElementById('langs-updated').textContent = `Updated ${when}${gh.stale ? ' (GitHub could not be reached, these are the last known numbers)' : ''}.`;
    }
  } catch (err) {
    box.innerHTML = '<p class="muted">Could not load GitHub right now.</p>';
  }
}

showStats();
showGitHub();
