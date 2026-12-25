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

    const open = mount.querySelector('#contact-open');
    const dialog = mount.querySelector('#contact-options');
    open.onclick = () => dialog.showModal();
    dialog.onclick = event => {
      if (event.target === dialog || event.target.closest('button, a')) dialog.close();
    };
    dialog.onclose = () => open.focus({ preventScroll: true });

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
