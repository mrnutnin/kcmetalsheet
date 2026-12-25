function addPublicationBadge(article) {
  const published = article.querySelector('time').dateTime;
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Bangkok' });
  const [year, month, day] = published.split('-').map(Number);
  // Clamp the anniversary to the last day of a shorter month.
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const expires = new Date(Date.UTC(year, month, Math.min(day, lastDay)));
  if (published > today || today > expires.toISOString().slice(0, 10)) return;

  const badge = document.createElement('b');
  badge.className = 'badge rounded-pill bg-danger me-2';
  badge.dataset.th = 'ใหม่';
  badge.dataset.en = 'New';
  badge.textContent = badge.dataset[document.documentElement.lang];
  article.querySelector('a').prepend(badge);
}
