const provinces = new Map();
for (const branch of locations) {
  if (!provinces.has(branch.province)) provinces.set(branch.province, []);
  provinces.get(branch.province).push(branch);
}

document.querySelector('#site-count').textContent = locations.length;
document.querySelector('#province-count').textContent = provinces.size;

const details = document.querySelector('#province-details');
const provinceLink = document.querySelector('#province-link');
const mapField = document.querySelector('#thailand');
const provinceList = document.querySelector('#provinces');

function selectProvince(province) {
  for (const button of document.querySelectorAll('#network button')) {
    button.setAttribute('aria-pressed', button.dataset.province === province);
  }
  const lang = document.documentElement.lang;
  const label = document.querySelector('#selected-province');
  const active = provinceList.querySelector('[aria-pressed=true]');
  Object.assign(label.dataset, { th: province, en: active.dataset.en });
  label.textContent = label.dataset[lang];
  details.replaceChildren();
  for (const branch of provinces.get(province)) {
    const row = document.createElement('div');
    const title = document.createElement('span');
    Object.assign(title.dataset, { th: branch.th, en: branch.en });
    title.textContent = branch[lang];
    row.append(title);
    for (const phone of branch.phones) {
      const link = document.createElement('a');
      link.href = 'tel:' + phone.replaceAll('-', '');
      link.textContent = phone;
      row.append(link);
    }
    details.append(row);
  }
  provinceLink.href = 'location-warehouse.html?province=' + encodeURIComponent(province);
}

for (const [province, sites] of provinces) {
  const main = sites.find(site => site.th === 'สาขา' + province) || sites[0];
  const [lat, lon] = main.coords.split(',').map(Number);
  const button = document.createElement('button');
  button.dataset.province = province;
  button.dataset.th = province;
  button.dataset.en = main.en;
  button.textContent = province;
  button.onclick = () => selectProvince(province);
  provinceList.append(button);

  // Same projection and viewBox as thailand.svg. One marker per province.
  const marker = document.createElement('button');
  marker.dataset.province = province;
  marker.setAttribute('aria-label', province + ' / ' + main.en);
  marker.style.left = (lon - 97) * 35 / 330 * 100 + '%';
  marker.style.top = (21 - lat) * 36 / 560 * 100 + '%';
  marker.title = province + ' / ' + main.en;
  marker.onclick = () => {
    selectProvince(province);
    if (matchMedia('(max-width: 991px)').matches) {
      details.scrollIntoView({ block: 'nearest' });
    }
  };
  mapField.append(marker);
}
selectProvince(locations[0].province);

const figures = document.querySelector('.figures');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    const values = [...figures.querySelectorAll('dd:not([data-th])')];
    const targets = values.map(value => Number(value.textContent));
    const start = performance.now();
    function animate(now) {
      const progress = Math.min(1, (now - start) / 750);
      values.forEach((value, i) => {
        value.textContent = Math.round(targets[i] * (1 - (1 - progress) ** 3));
      });
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  });
  observer.observe(figures);
}

// Reuse the first three entries from each page without running its scripts.
async function showLatest(url, selector, target) {
  const response = await fetch(url, { cache: 'no-cache' });
  if (!response.ok) return;
  const template = document.createElement('template');
  template.innerHTML = await response.text();
  const container = document.querySelector(target);
  for (const article of [...template.content.querySelectorAll(selector)].slice(0, 3)) {
    if (target === '#latest') {
      addPublicationBadge(article);
      const link = article.querySelector('a');
      link.prepend(article.querySelector('time'));
      link.removeAttribute('id');
      if (link.dataset.hrefTh) {
        link.href = link.getAttribute('data-href-' + document.documentElement.lang);
      }
      container.append(link);
    } else {
      container.append(article);
    }
  }
  for (const label of container.querySelectorAll('[data-th]')) {
    label.textContent = label.dataset[document.documentElement.lang];
  }
}
showLatest('publications.html', '.documents article:not([data-category="report"])', '#latest')
  .catch(error => console.warn('Publications unavailable', error));
showLatest('news.html', '.news-grid article', '#updates .news-grid')
  .catch(error => console.warn('News unavailable', error));

for (const views of document.querySelectorAll('.views')) {
  const preview = views.closest('article').querySelector('.product-preview img');
  views.onclick = event => {
    const selected = event.target.closest('button');
    if (!selected) return;
    for (const button of views.children) button.setAttribute('aria-pressed', button === selected);
    preview.src = selected.dataset.image;
  };
}

const productView = document.querySelector('#product-view');
for (const preview of document.querySelectorAll('.product-preview')) {
  preview.onclick = () => {
    const article = preview.closest('article');
    const view = article.querySelector('[aria-pressed=true]')?.textContent;
    const title = [article.querySelector('h3').textContent, view].filter(Boolean).join(' · ');
    productView.querySelector('strong').textContent = title;
    productView.querySelector('img').src = preview.querySelector('img').src;
    productView.showModal();
  };
}
productView.addEventListener('click', event => {
  if (event.target === productView) productView.close();
});

const gauge = document.querySelector('.micrometer');
function updateGauge() {
  const mm = Number(gauge.querySelector('input:checked').value);
  // The initial drawing spans 28 SVG units at 0.35 mm. Keep both faces in contact.
  const scale = mm / 0.35;
  gauge.querySelector('#sample-sheet').style.transform = `scaleX(${scale})`;
  gauge.querySelector('#gauge-spindle').style.transform = `translateX(${28 * (scale - 1)}px)`;
  gauge.querySelector('#gauge-value').textContent = mm.toFixed(3);
  gauge.querySelector('output').value = mm.toFixed(3) + ' mm';
}
gauge.addEventListener('change', updateGauge);
window.addEventListener('pageshow', updateGauge);
