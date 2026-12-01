// JavaScript for the home page.
// The page also works without it; this only makes it nicer.


// ---------- background videos: only play when you can see them ----------

const stillMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const watchVideo = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (entry.isIntersecting && !stillMotion) entry.target.play().catch(() => {});
    else entry.target.pause();
  }
});
document.querySelectorAll('.section-video, .bg-video').forEach(video => watchVideo.observe(video));

// ---------- the years on the side: light up the year you are reading ----------

const railLinks = [...document.querySelectorAll('#year-rail a')];
const rail = document.getElementById('year-rail');
const journeyBox = document.getElementById('journey');

const watchYear = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    railLinks.forEach(link => {
      const on = link.dataset.year === entry.target.id;
      link.classList.toggle('is-on', on);
      if (on) link.setAttribute('aria-current', 'step');
      else link.removeAttribute('aria-current');
    });
  }
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('.year-scene').forEach(scene => watchYear.observe(scene));

// the rail is only shown while you are in the journey
new IntersectionObserver(entries => {
  rail.classList.toggle('is-on', entries[0].isIntersecting);
}, { rootMargin: '-40% 0px -40% 0px' }).observe(journeyBox);

// ---------- live API panel ----------

const apiForm = document.getElementById('api-form');
const apiRoute = document.getElementById('api-route');
const apiStatus = document.getElementById('api-status');
const apiOut = document.getElementById('api-out');

apiForm.addEventListener('submit', async event => {
  event.preventDefault();
  const route = apiRoute.value;
  apiStatus.classList.remove('is-error');
  apiStatus.textContent = `Sending GET ${route} …`;

  const start = performance.now();
  try {
    const url = window.gilambyApiUrl ? window.gilambyApiUrl(route) : route;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    const data = await res.json();
    const ms = Math.round(performance.now() - start);
    apiStatus.textContent = `${res.status} ${res.ok ? 'OK' : 'Error'} in ${ms} ms`;
    if (!res.ok) apiStatus.classList.add('is-error');

    // long answers are cut, so the panel stays readable
    let text = JSON.stringify(data, null, 2);
    if (text.length > 6000) text = text.slice(0, 6000) + '\n…';
    apiOut.firstElementChild.textContent = text;
    apiOut.scrollTop = 0;
  } catch (err) {
    apiStatus.classList.add('is-error');
    apiStatus.textContent = 'The request failed. Is the server running?';
  }
});

// ---------- latest commits from GitHub ----------

const commitList = document.getElementById('commits');

function timeAgo(date) {
  const days = Math.floor((Date.now() - new Date(date)) / 86400000);
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return `${days} days ago`;
  return new Date(date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

async function loadCommits() {
  try {
    const res = await fetch(window.gilambyApiUrl ? window.gilambyApiUrl('/api/github') : '/api/github');
    const data = await res.json();
    commitList.innerHTML = '';

    if (!data.commits.length) {
      const li = document.createElement('li');
      li.className = 'muted';
      li.textContent = data.error || 'No public commits in the last weeks. Most of my work is in private company repositories.';
      commitList.append(li);
      return;
    }

    for (const commit of data.commits) {
      const li = document.createElement('li');
      const repo = document.createElement('span');
      repo.className = 'commit-repo';
      repo.textContent = commit.repo;
      const link = document.createElement('a');
      link.href = commit.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = commit.message;
      const date = document.createElement('span');
      date.className = 'commit-date';
      date.textContent = timeAgo(commit.date);
      li.append(repo, link, date);
      commitList.append(li);
    }
  } catch (err) {
    commitList.innerHTML = '<li class="muted">Could not load GitHub right now.</li>';
  }
}
loadCommits();

// ---------- contact form ----------

const form = document.getElementById('contact-form');
const okText = document.getElementById('form-ok');
const errorText = document.getElementById('form-error');

if (form) form.addEventListener('submit', async event => {
  event.preventDefault();
  okText.hidden = true;
  errorText.hidden = true;
  for (const name of ['name', 'email', 'message']) {
    document.getElementById(name + '-error').textContent = '';
    form.elements[name].removeAttribute('aria-invalid');
  }

  const button = form.querySelector('button[type="submit"]');
  button.disabled = true;
  button.textContent = 'Sending…';

  try {
    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.elements.name.value,
        email: form.elements.email.value,
        message: form.elements.message.value,
        website: form.elements.website.value
      })
    });
    const data = await res.json();

    if (data.ok) {
      form.reset();
      okText.hidden = false;
    } else {
      for (const [field, text] of Object.entries(data.errors || {})) {
        const box = document.getElementById(field + '-error');
        if (box) {
          box.textContent = text;
          form.elements[field].setAttribute('aria-invalid', 'true');
        } else {
          errorText.textContent = text;
          errorText.hidden = false;
        }
      }
      const firstWrong = form.querySelector('[aria-invalid="true"]');
      if (firstWrong) firstWrong.focus();
    }
  } catch (err) {
    errorText.textContent = 'Sending failed. Please email me instead.';
    errorText.hidden = false;
  }

  button.disabled = false;
  button.textContent = 'Send message';
});
