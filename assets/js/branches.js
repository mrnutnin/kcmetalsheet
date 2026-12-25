const search = document.querySelector('#search');
const list = document.querySelector('#list');
const branches = locations.map(({ th, en, province, coords, address, phones }) => {
  const item = document.createElement('article');
  Object.assign(item.dataset, { coords, province });
  const links = phones.map(phone => `<a href="tel:${phone.replaceAll('-', '')}">${phone}</a>`);
  item.innerHTML = `
    <button type="button" data-th="${th}" data-en="${en}">${th}</button>
    <address lang="th">${address}</address>
    <div class="phones"><i class="fa fa-phone"></i> ${links.join(' · ')}</div>`;
  list.append(item);
  return item;
});
const map = document.querySelector('#map');
const frame = map.querySelector('iframe');
const empty = document.querySelector('#empty');
const coverage = document.querySelector('#coverage');

function directionsUrl(branch) {
  return 'https://www.google.com/maps/dir/?api=1&destination=' + branch.dataset.coords;
}

function selectBranch(branch) {
  for (const item of branches) {
    item.querySelector('button').setAttribute('aria-pressed', item === branch);
  }
  map.hidden = !branch;
  if (!branch) return;

  const name = branch.querySelector('button');
  const heading = map.querySelector('h2');
  Object.assign(heading.dataset, name.dataset);
  heading.textContent = name.textContent;
  const coords = branch.dataset.coords;
  const url = 'https://maps.google.com/maps?q=' + coords + '&z=15&output=embed';
  if (frame.src !== url) frame.src = url;
  map.querySelector('a').href = directionsUrl(branch);
}

function normalize(value) {
  return value.toLowerCase().replace(/[\s-]/g, '');
}

const nearby = document.querySelector('#nearby');
const nearbyStatus = document.querySelector('#nearby-status');
const showAll = document.querySelector('#show-all');
let requestId = 0;

function message(th, en) {
  Object.assign(nearbyStatus.dataset, { th, en });
  nearbyStatus.textContent = nearbyStatus.dataset[document.documentElement.lang];
}

function filterBranches() {
  requestId++;
  nearby.disabled = false;
  message('', '');
  if (!showAll.hidden) {
    showAll.hidden = true;
    list.querySelectorAll('.distance').forEach(row => row.remove());
    list.append(...branches);
  }
  const query = normalize(search.value);
  const matches = branches.filter(branch => {
    const { th, en } = branch.querySelector('button').dataset;
    const address = branch.querySelector('address').textContent;
    const text = [th, en, address, branch.querySelector('.phones').textContent];
    branch.hidden = !text.some(value => normalize(value).includes(query));
    return !branch.hidden;
  });
  displayMatches(matches);
}

function displayMatches(matches) {
  const provinces = new Set(matches.map(item => item.dataset.province));
  document.querySelector('#count').textContent = matches.length;
  coverage.dataset.th = provinces.size + ' จังหวัด';
  coverage.dataset.en = provinces.size + (provinces.size === 1 ? ' province' : ' provinces');
  coverage.textContent = coverage.dataset[document.documentElement.lang];
  empty.hidden = matches.length > 0;
  list.scrollTop = 0;
  selectBranch(matches[0]);
}

list.addEventListener('click', event => {
  const branch = event.target.closest('article');
  if (branch && !event.target.closest('a')) selectBranch(branch);
});
showAll.onclick = empty.querySelector('button').onclick = () => {
  search.value = '';
  filterBranches();
  search.focus();
};
search.value = new URLSearchParams(location.search).get('province') || '';
search.oninput = filterBranches;
filterBranches();

function distanceKm({ latitude, longitude }, coords) {
  const [lat, lon] = coords.split(',').map(Number);
  const rad = Math.PI / 180;
  const a = Math.sin((lat - latitude) * rad / 2) ** 2
    + Math.cos(latitude * rad) * Math.cos(lat * rad) * Math.sin((lon - longitude) * rad / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
}

nearby.onclick = () => {
  const id = ++requestId;
  nearby.disabled = true;
  message('กำลังหาตำแหน่งของคุณ…', 'Finding your location…');

  function unavailable() {
    if (id !== requestId) return;
    nearby.disabled = false;
    message('หาตำแหน่งไม่ได้ ลองค้นหาด้วยชื่อสาขา จังหวัด หรือเบอร์โทร', 'Location unavailable. Search by branch, province or phone.');
  }

  if (!navigator.geolocation) return unavailable();
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    if (id !== requestId) return;
    const closest = branches
      .map((branch, i) => ({ branch, office: locations[i].headOffice, km: distanceKm(coords, branch.dataset.coords) }))
      .filter(item => !item.office)
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);

    search.value = '';
    nearby.disabled = false;
    showAll.hidden = false;
    message('3 สาขาใกล้คุณตามระยะทางเส้นตรงโดยประมาณ', '3 nearest branches by approximate straight-line distance');
    list.querySelectorAll('.distance').forEach(row => row.remove());
    for (const branch of branches) branch.hidden = true;
    for (const { branch, km } of closest) {
      branch.hidden = false;
      const row = document.createElement('div');
      row.className = 'distance';
      const distance = km < 0.1 ? '< 0.1' : km.toFixed(1);
      const label = document.createElement('span');
      const link = document.createElement('a');
      Object.assign(label.dataset, { th: distance + ' กม.', en: distance + ' km' });
      Object.assign(link.dataset, { th: 'นำทาง', en: 'Directions' });
      Object.assign(link, { href: directionsUrl(branch), target: '_blank', rel: 'noopener' });
      label.textContent = label.dataset[document.documentElement.lang];
      link.textContent = link.dataset[document.documentElement.lang];
      row.append(label, link);
      branch.append(row);
      list.append(branch);
    }
    displayMatches(closest.map(item => item.branch));
  }, unavailable, { timeout: 10000 });
};
