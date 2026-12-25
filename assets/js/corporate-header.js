const header = document.querySelector('header');
header.innerHTML = `
    <div class="container bar">
      <a href="index.html#top"><img src="assets/images/logo2.png" width="128" alt="รถถัง Rodtank"></a>
      <button id="menu" aria-expanded="false" aria-controls="links" aria-label="เมนู / Menu"><i class="fa fa-bars"></i></button>
      <nav id="links">
        <a href="index.html#top"><span data-th="หน้าแรก" data-en="Home">หน้าแรก</span></a>
        <a href="index.html#governance"><span data-th="เกี่ยวกับเรา" data-en="About us">เกี่ยวกับเรา</span></a>
        <a href="https://shop.rodtank.com/"><span data-th="สินค้าและบริการ" data-en="Products">สินค้าและบริการ</span></a>
        <a href="index.html#services"><span data-th="นักลงทุนสัมพันธ์" data-en="Investor relations">นักลงทุนสัมพันธ์</span></a>
        <a href="location-warehouse.html"><span data-th="ค้นหาสาขา" data-en="Branches">ค้นหาสาขา</span></a>
        <a href="index.html#contract" class="mobile-contact"><span data-th="ติดต่อเรา" data-en="Contact us">ติดต่อเรา</span></a>
      </nav>
      <div class="languages">
        <i class="fa fa-globe" aria-hidden="true"></i>
        <button class="lang-btn" onclick="setLang('th')">TH</button>
        <button class="lang-btn" onclick="setLang('en')">EN</button>
      </div>
      <a class="contact action" href="index.html#contract"><i class="fa fa-phone"></i><span data-th="ติดต่อเรา" data-en="Contact us">ติดต่อเรา</span></a>
    </div>
  `;
header.querySelector('nav a[href="' + header.dataset.page + '"]').setAttribute('aria-current', 'page');

const menu = document.getElementById('menu');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => showMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    showMenu(false);
    menu.focus();
  }
});

if (header.dataset.page === 'index.html#services') {
  const sections = [
    ['stock-info.html', 'ข้อมูลหลักทรัพย์', 'Stock information'],
    ['stock-price.html', 'ราคาหุ้น', 'Stock price'],
    ['publications.html', 'เอกสารเผยแพร่', 'Publications'],
    ['news.html', 'ข่าวสาร', 'News']
  ];
  const links = sections.map(([href, th, en]) => {
    const current = location.pathname.endsWith('/' + href) ? ' aria-current="page"' : '';
    return `<a href="${href}" data-th="${th}" data-en="${en}"${current}>${th}</a>`;
  });
  header.insertAdjacentHTML('beforeend', `<div class="ir-bar"><div class="container" role="navigation" aria-label="นักลงทุนสัมพันธ์ / Investor relations">${links.join('')}</div></div>`);
}
