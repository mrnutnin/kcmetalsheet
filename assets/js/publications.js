const filters = document.querySelector('#filters');
const query = filters.querySelector('input');
const category = filters.querySelector('#category');
const year = filters.querySelector('#year');
const publications = [...document.querySelectorAll('.documents article')];

for (const article of publications) {
  addPublicationBadge(article);
  const value = article.querySelector('time').dateTime.slice(0, 4);
  article.dataset.year = value;
  if (!year.querySelector(`option[value="${value}"]`)) {
    const option = new Option(value, value);
    option.dataset.th = String(Number(value) + 543);
    option.dataset.en = value;
    year.add(option);
  }
}

function filterPublications() {
  const term = query.value.trim().toLowerCase();
  let count = 0;
  for (const article of publications) {
    const title = article.querySelector('a span').dataset;
    article.hidden = (category.value && category.value !== article.dataset.category)
      || (year.value && year.value !== article.dataset.year)
      || ![title.th, title.en].some(text => text.toLowerCase().includes(term));
    if (!article.hidden) count++;
  }
  document.querySelector('#total').textContent = count;
  document.querySelector('#empty').hidden = count > 0;
  document.querySelector('.summary button').hidden = !(term || category.value || year.value);
}

filters.oninput = filterPublications;
filters.onsubmit = event => event.preventDefault();
filters.onreset = () => {
  requestAnimationFrame(filterPublications);
  query.focus();
};
window.addEventListener('pageshow', filterPublications);
