document.addEventListener('DOMContentLoaded', async function () {
  var mount = document.getElementById('shared-footer');
  if (!mount) return;

  try {
    var response = await fetch('assets/components/footer.html', { cache: 'no-store' });
    if (!response.ok) throw new Error('Footer load failed: ' + response.status);

    mount.innerHTML = await response.text();

    if (typeof setLang === 'function') {
      var savedLang = localStorage.getItem('selectedLanguage') || 'th';
      setLang(savedLang);
    }

    const counter = mount.querySelector('#site-visits');
    if (!counter) return;
    const visits = await fetch('visits.php', {
      method: 'POST',
      headers: { 'X-KCM-Visit': '1' }
    });
    if (!visits.ok || !visits.headers.get('content-type')?.includes('application/json')) return;
    const { total } = await visits.json();
    if (!Number.isSafeInteger(total) || total < 1) return;
    counter.querySelector('strong').textContent = total.toLocaleString('en-US');
    counter.hidden = false;
  } catch (error) {
    console.error(error);
  }
});
