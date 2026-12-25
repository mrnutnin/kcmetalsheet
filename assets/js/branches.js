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
  map.querySelector('a').href = 'https://www.google.com/maps/dir/?api=1&destination=' + coords;
}

function normalize(value) {
  return value.toLowerCase().replace(/[\s-]/g, '');
}

function filterBranches() {
  const query = normalize(search.value);
  const provinces = new Set();
  const matches = branches.filter(branch => {
    const { th, en } = branch.querySelector('button').dataset;
    const address = branch.querySelector('address').textContent;
    const text = [th, en, address, branch.querySelector('.phones').textContent];
    branch.hidden = !text.some(value => normalize(value).includes(query));
    if (!branch.hidden) provinces.add(branch.dataset.province);
    return !branch.hidden;
  });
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
empty.querySelector('button').onclick = () => {
  search.value = '';
  filterBranches();
  search.focus();
};
search.value = new URLSearchParams(location.search).get('province') || '';
search.oninput = filterBranches;
filterBranches();
