const dimensions = document.querySelector('#dimensions');
document.querySelector('#roof-inputs').innerHTML = `
        <div class="shapes" role="group" aria-label="รูปแบบหลังคา / Roof shape">
          <label><input type="radio" name="shape" value="gable" checked><svg viewBox="0 0 42 28" aria-hidden="true"><path d="M6 24V14M36 24V14M2 16L21 4l19 12"/></svg><span data-th="ทรงจั่ว" data-en="Gable">ทรงจั่ว</span></label>
          <label><input type="radio" name="shape" value="hip"><svg viewBox="0 0 42 28" aria-hidden="true"><path d="M3 16l10-11h16l10 11H3zm10-11 4 11m12-11-4 11M6 16v9m30-9v9"/></svg><span data-th="ทรงปั้นหยา" data-en="Hip">ทรงปั้นหยา</span></label>
          <label><input type="radio" name="shape" value="single"><svg viewBox="0 0 42 28" aria-hidden="true"><path d="M6 22V7M36 22v-7M2 5l38 11"/></svg><span data-th="ทรงหมาแหงน" data-en="Single slope">ทรงหมาแหงน</span></label>
        </div>
        <div class="fields">
          <label><b>W</b> <span data-th="กว้างตามแนวชายคา" data-en="Eave width">กว้างตามแนวชายคา</span><span class="measure"><input id="roof-width" type="number" inputmode="decimal" min=".01" step=".01" required><span data-th="ม." data-en="m">ม.</span></span></label>
          <label><b>D</b> <span data-th="ชายคาด้านสั้น" data-en="Short eave">ชายคาด้านสั้น</span><span class="measure"><input id="roof-depth" type="number" inputmode="decimal" min=".01" step=".01" required><span data-th="ม." data-en="m">ม.</span></span></label>
          <label><b>A</b> <span data-th="ยาวตามแนวลาด A" data-en="Slope length A">ยาวตามแนวลาด A</span><span class="measure"><input id="roof-a" type="number" inputmode="decimal" min=".01" step=".01" required><span data-th="ม." data-en="m">ม.</span></span></label>
          <label><b>B</b> <span data-th="ยาวตามแนวลาด B" data-en="Slope length B">ยาวตามแนวลาด B</span><span class="measure"><input id="roof-b" type="number" inputmode="decimal" min=".01" step=".01" required><span data-th="ม." data-en="m">ม.</span></span></label>
        </div>
        <small id="hip-help" hidden><span data-th="ปั้นหยาฐานสี่เหลี่ยม ลาดเท่ากันทั้ง 4 ด้าน วัด A จากกึ่งกลางชายคาด้านยาวถึงสันตามผิวหลังคา ไม่วัดตามแนวตะเข้สัน" data-en="Rectangular hip with equal pitch on all sides. Measure A up the roof from the midpoint of the long eave to the ridge, not along a hip.">ปั้นหยาฐานสี่เหลี่ยม ลาดเท่ากันทั้ง 4 ด้าน วัด A จากกึ่งกลางชายคาด้านยาวถึงสันตามผิวหลังคา ไม่วัดตามแนวตะเข้สัน</span></small>
        <details id="roof-specs"><summary><span data-th="ข้อมูลจากสเปกสินค้า" data-en="Product specifications">ข้อมูลจากสเปกสินค้า</span></summary>
        <div class="fields">
          <label><span data-th="กว้างใช้งานหลังซ้อนทับ" data-en="Effective cover width">กว้างใช้งานหลังซ้อนทับ</span><span class="measure"><input id="roof-cover" type="number" inputmode="decimal" min="1" step="1" required><span data-th="มม." data-en="mm">มม.</span></span></label>
          <label><span data-th="ยาวสูงสุดที่สั่งได้" data-en="Maximum sheet length">ยาวสูงสุดที่สั่งได้</span><span class="measure"><input id="roof-limit" type="number" inputmode="decimal" min=".01" step=".01" required><span data-th="ม." data-en="m">ม.</span></span></label>

        </div>
        </details>`;
const fields = [...dimensions.querySelectorAll('input[type=number]')];
const [widthField, depthField, , slopeB, coverField] = fields;
const printButton = document.querySelector('#print');
const sampleNote = document.querySelector('#sample-note');
const problem = document.querySelector('#problem');
const specs = document.querySelector('#roof-specs');
const headings = document.querySelectorAll('.boq thead span');
const metres = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const shapeNames = {
  single: ['ทรงหมาแหงน', 'Single slope'],
  gable: ['ทรงจั่ว', 'Gable'],
  hip: ['ทรงปั้นหยา', 'Hip']
};

function translateRoof(element, th, en) {
  Object.assign(element.dataset, { th, en });
  element.textContent = element.dataset[document.documentElement.lang];
}

function displayValue(column, value) {
  if (column === 0) return value;
  return column === 3 ? value.toLocaleString('en-US') : metres.format(value);
}

function fillCell(cell, column, value) {
  cell.dataset.labelTh = headings[column].dataset.th;
  cell.dataset.labelEn = headings[column].dataset.en;
  cell.textContent = displayValue(column, value);
}

// Dimensions in whole millimetres. Only sheet counts are rounded up.
function roofFaces({ shape, width, depth, a, b, cover }) {
  function face(label, eave, length, ridge = eave) {
    const sheets = Math.ceil(eave / cover);
    const area = (eave + ridge) * length / 2;
    return [label, eave / 1000, length / 1000, sheets, area / 1e6, sheets * length / 1000];
  }
  if (shape === 'hip') {
    // Equal pitches: two trapezoids and two triangles. Count full blanks before trimming.
    const ridge = width - depth;
    return [face('A', width, a, ridge), face('B', width, a, ridge),
      face('C', depth, a, 0), face('D', depth, a, 0)];
  }
  const rows = [face('A', width, a)];
  if (shape === 'gable') rows.push(face('B', width, b));
  return rows;
}

function updateRoof() {
  const shape = dimensions.elements.shape.value;
  const hip = shape === 'hip';
  depthField.disabled = depthField.closest('label').hidden = !hip;
  slopeB.disabled = slopeB.closest('label').hidden = shape !== 'gable';
  document.querySelector('#hip-help').hidden = !hip;
  document.querySelector('#hip-note').hidden = !hip;
  translateRoof(widthField.closest('label').querySelector('span'),
    hip ? 'ชายคาด้านยาว' : 'กว้างตามแนวชายคา', hip ? 'Long eave' : 'Eave width');

  const [width, depth, a, b, cover, limit] = fields.map(field => {
    if (field.disabled) return 0;
    if (!field.validity.valid || !Number.isFinite(field.valueAsNumber)) return NaN;
    return Math.round(field.valueAsNumber * (field === coverField ? 1 : 1000));
  });
  const model = { shape, width, depth, a, b, cover };
  let error;
  if (![width, depth, a, b, cover, limit].every(Number.isSafeInteger)) {
    error = ['กรอกค่าบวกให้ครบ เมตรใช้ทศนิยมไม่เกิน 2 ตำแหน่ง มิลลิเมตรใช้จำนวนเต็ม',
      'Enter positive values. Use up to 2 decimal places for metres and whole millimetres for cover.'];
  } else if (hip && (width < depth || a <= depth / 2)) {
    error = ['ปั้นหยาต้องมี W ≥ D และแนวลาด A ยาวกว่าครึ่งหนึ่งของ D', 'Hip roofs require W ≥ D and slope A longer than half of D.'];
  } else if (Math.max(a, b) > limit) {
    error = ['แนวลาดยาวเกินขนาดแผ่นที่สั่งได้ ไม่รองรับการต่อแผ่นตามแนวลาด',
      'A slope exceeds the maximum sheet length. End laps are not supported.'];
  } else if (!Number.isSafeInteger(width * Math.max(a, b) * 4)) {
    error = ['ขนาดเกินช่วงที่คำนวณได้ โปรดตรวจหน่วย', 'Dimensions too large. Check your units.'];
  }
  const rows = error ? [] : roofFaces(model);
  // Sum unrounded areas in mm² and lengths in mm before formatting the totals.
  const totals = [1, 1e6, 1000].map((unit, i) =>
    rows.reduce((sum, row) => sum + Math.round(row[i + 3] * unit), 0) / unit);
  document.querySelectorAll('.totals strong').forEach((cell, i) => {
    cell.textContent = error ? '—' : displayValue(i + 3, totals[i]);
  });
  translateRoof(problem, ...(error || ['', '']));
  dimensions.dispatchEvent(new CustomEvent('roofchange', { detail: model }));
  if (!printButton) {
    if (!sampleNote.hidden && Number.isFinite(cover) && Number.isFinite(limit)) {
      translateRoof(sampleNote,
        `โหมดตัวอย่าง · กว้างใช้งาน ${cover} มม. · ยาวสูงสุด ${metres.format(limit / 1000)} ม. กดล้างค่าเพื่อเริ่มงานจริง`,
        `Example mode · Cover ${cover} mm · Limit ${metres.format(limit / 1000)} m. Clear to start your own estimate.`);
    } else {
      translateRoof(sampleNote, 'ตรวจสอบสเปกตัวอย่างก่อนใช้งาน', 'Check the example specifications.');
    }
    return;
  }
  document.querySelector('#estimate').hidden = printButton.disabled = Boolean(error);
  if (error) return;
  const [th, en] = shapeNames[shape];
  translateRoof(document.querySelector('#spec'),
    `${th} · ลอน 760 · กว้างใช้งาน ${cover} มม. · ยาวสูงสุด ${metres.format(limit / 1000)} ม.`,
    `${en} · 760 profile · Cover ${cover} mm · Maximum length ${metres.format(limit / 1000)} m`);
  const body = document.querySelector('.boq tbody');
  body.replaceChildren();
  for (const values of rows) {
    const row = body.insertRow();
    values.forEach((value, i) => fillCell(row.insertCell(), i, value));
  }
  document.querySelectorAll('.boq tfoot td').forEach((cell, i) => fillCell(cell, i + 3, totals[i]));
}

function loadRoof(shape, values, example) {
  dimensions.elements.shape.value = shape;
  fields.forEach((field, i) => field.value = values[i]);
  sampleNote.hidden = !example;
  specs.open = Boolean(printButton) || !example;
  updateRoof();
}

function loadExample() {
  loadRoof(dimensions.elements.shape.value, ['7.60', '6.00', '4.00', '4.50', '760', '12.00'], true);
}

dimensions.addEventListener('input', updateRoof);
dimensions.addEventListener('focusout', ({ target }) => {
  if (target.type === 'number' && target.validity.valid && target.value) {
    target.value = target.valueAsNumber.toFixed(target === coverField ? 0 : 2);
  }
});
dimensions.addEventListener('submit', event => event.preventDefault());
dimensions.addEventListener('reset', event => {
  event.preventDefault();
  loadRoof(dimensions.elements.shape.value, fields.map(() => ''), false);
  widthField.focus();
});
document.querySelector('#example').onclick = loadExample;
loadExample();

// One same-origin handoff between live tabs. No job data in storage or the URL.
if (printButton) {
  printButton.onclick = () => window.print();
  if (window.opener) {
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== window.opener || event.data?.type !== 'roof-inputs') return;
      loadRoof(event.data.shape, event.data.values, event.data.example);
      window.opener = null;
    });
    window.opener.postMessage('roof-ready', location.origin);
  }
} else {
  const preview = document.querySelector('#quick-roof .preview');
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    import(new URL(preview.dataset.src, document.baseURI)).catch(() => {
      preview.querySelector('canvas').hidden = true;
      preview.querySelector('.tools').hidden = true;
      preview.querySelector('#fallback').hidden = false;
    });
  }, { rootMargin: '180px' });
  observer.observe(preview);

  let previewTab;
  document.querySelector('#open-roof').onclick = event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey) return;
    previewTab = window.open(event.currentTarget.href, '_blank');
    if (previewTab) event.preventDefault();
  };
  window.addEventListener('message', event => {
    if (!previewTab || event.origin !== location.origin || event.source !== previewTab || event.data !== 'roof-ready') return;
    previewTab.postMessage({ type: 'roof-inputs', shape: dimensions.elements.shape.value,
      values: fields.map(field => field.value), example: !sampleNote.hidden }, location.origin);
    previewTab = null;
  });
}
