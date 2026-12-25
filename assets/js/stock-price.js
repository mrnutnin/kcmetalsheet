const quoteUrl = 'https://query1.finance.yahoo.com/v8/finance/chart/KCM.BK?interval=1d&range=1d';
let lastUpdate = Date.parse('2026-12-24T03:20:06+07:00');

function translateQuote(id, th, en) {
  const element = document.getElementById(id);
  Object.assign(element.dataset, { th, en });
  element.textContent = element.dataset[document.documentElement.lang];
}

async function refreshQuote() {
  try {
    const response = await fetch('https://api.allorigins.win/raw?url=' + encodeURIComponent(quoteUrl), {
      signal: AbortSignal.timeout(10000), cache: 'no-store'
    });
    if (!response.ok) throw new Error('Quote unavailable');
    const { meta, indicators } = (await response.json()).chart.result[0];
    const price = meta.regularMarketPrice;
    const previous = meta.chartPreviousClose;
    const timestamp = meta.regularMarketTime * 1000;
    if (meta.symbol !== 'KCM.BK' || meta.currency !== 'THB' || !Number.isFinite(price) ||
        !Number.isFinite(previous) || previous <= 0 || !Number.isFinite(timestamp) ||
        timestamp < lastUpdate || timestamp > Date.now() + 60000) throw new Error('Invalid quote');

    const quote = indicators.quote[0];
    const delta = price - previous;
    const sign = delta > 0 ? '+' : '';
    const change = document.getElementById('change');
    change.textContent = `${sign}${delta.toFixed(2)} (${sign}${(delta / previous * 100).toFixed(2)}%)`;
    change.className = delta > 0 ? 'up' : delta < 0 ? 'down' : '';
    document.getElementById('last').textContent = price.toFixed(2);
    for (const field of ['open', 'high', 'low']) {
      const value = quote[field]?.at(-1);
      document.getElementById(field).textContent = Number.isFinite(value) ? value.toFixed(2) : '—';
    }
    const volume = meta.regularMarketVolume;
    document.getElementById('volume').textContent = Number.isFinite(volume) ? volume.toLocaleString('en-US') : '—';
    lastUpdate = timestamp;
    const date = new Date(timestamp).toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', dateStyle: 'medium', timeStyle: 'short' });
    translateQuote('source', 'Yahoo Finance · ' + date + ' ICT', 'Yahoo Finance · ' + date + ' ICT');
    translateQuote('status', 'ข้อมูลอาจล่าช้า โปรดตรวจสอบราคาล่าสุดบน SET', 'Quotes may be delayed. Check SET for the latest price.');
  } catch {
    translateQuote('status', 'อัปเดตราคาไม่ได้ กำลังแสดงข้อมูลย้อนหลัง โปรดตรวจสอบราคาล่าสุดบน SET', 'Update unavailable. Showing historical data. Check SET for the latest price.');
  }
}
refreshQuote();
setInterval(refreshQuote, 60000);
