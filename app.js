const studies = [
  { initials: 'CT', type: 'CT', color: 'lavender', name: 'Thorax · CT chest', patient: 'Patient ID · NS-20491', date: 'Oct 21, 2025', status: 'Ready to view', state: 'ready', anatomy: 'lungs' },
  { initials: 'MR', type: 'MR', color: 'mint', name: 'Brain · MRI axial', patient: 'Patient ID · NS-20487', date: 'Oct 20, 2025', status: 'Processing', state: 'processing', anatomy: 'brain' },
  { initials: 'CT', type: 'CT', color: 'peach', name: 'Abdomen · CT contrast', patient: 'Patient ID · NS-20466', date: 'Oct 18, 2025', status: 'Ready to view', state: 'ready', anatomy: 'heart' },
  { initials: 'MR', type: 'MR', color: 'blue', name: 'Knee · MRI left', patient: 'Patient ID · NS-20452', date: 'Oct 16, 2025', status: 'Needs review', state: 'review', anatomy: 'brain' },
];
const anatomy = {
  lungs: { title: 'Thorax · Lungs', modality: 'CT CHEST', count: '184 slices', volume: '512 × 512 × 184', scale: '0.68 × 0.68 × 1.00 mm', css: 'lungs-visual', detail: 'Bilateral lung volume · axial series' },
  brain: { title: 'Brain · Axial MRI', modality: 'MR BRAIN', count: '136 slices', volume: ' dim 512 × 512 × 136', scale: '0.45 × 0.45 × 1.20 mm', css: 'brain-visual', detail: 'T1 weighted · axial series' },
  heart: { title: 'Cardiac · CTA', modality: 'CT ANGIOGRAPHY', count: '220 slices', volume: '512 × 512 × 220', scale: '0.60 × 0.60 × 0.75 mm', css: 'heart-visual', detail: 'Contrast enhanced · arterial phase' },
};
const rows = document.querySelector('#study-rows');
const layer = document.querySelector('#dialog-layer');
const fileInput = document.querySelector('#file-input');
const toast = document.querySelector('#toast');
const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
let toastTimer;
let progressTimer;
let loadedFiles = [];
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 3500);
}
function renderStudies(query = '') {
  const visible = studies.filter((study) => `${study.name} ${study.patient} ${study.type}`.toLowerCase().includes(query.toLowerCase()));
  rows.innerHTML = visible.map((study, index) => `<tr data-study-index="${studies.indexOf(study)}"><td><div class="study-name-cell"><span class="modality-icon ${study.color}">${study.initials}</span><span><strong>${escapeHtml(study.name)}</strong><small>${escapeHtml(study.patient)}</small></span></div></td><td><span class="modality-pill">${study.type}</span></td><td>${study.date}</td><td><span class="status ${study.state}"><i></i>${study.status}</span></td><td><button class="row-menu" aria-label="Open ${escapeHtml(study.name)}">↗</button></td></tr>`).join('');
  document.querySelector('#visible-count').textContent = String(visible.length);
  document.querySelector('#empty-state').hidden = visible.length > 0;
}
function closeDialog() {
  clearInterval(progressTimer);
  layer.hidden = true;
  layer.innerHTML = '';
  document.body.classList.remove('dialog-open');
}
function showDialog(content) {
  layer.innerHTML = `<div class="dialog-backdrop"><section class="dialog-card" role="dialog" aria-modal="true">${content}</section></div>`;
  layer.hidden = false;
  document.body.classList.add('dialog-open');
  layer.querySelector('.dialog-backdrop').addEventListener('click', (event) => { if (event.target.classList.contains('dialog-backdrop')) closeDialog(); });
  layer.querySelector('[data-close]')?.addEventListener('click', closeDialog);
}
function uploadDialog() {
  showDialog(`<button class="dialog-close" data-close aria-label="Close">×</button><span class="dialog-kicker">NEW STUDY · SIMULATION</span><h2>Bring in your imaging</h2><p class="dialog-subtitle">Choose DICOM files or a ZIP archive. This demo reads filenames only; nothing is uploaded or sent to a server.</p><label class="drop-zone" id="drop-zone"><input id="dialog-files" type="file" accept=".dcm,.dicom,.zip" multiple hidden /><span class="drop-icon">↑</span><strong>Drop DICOM files here</strong><small>or <u>browse files</u> · .dcm, .dicom, .zip</small></label><div id="selected-files" class="selected-files"><span class="selected-empty">No files selected yet</span></div><div class="dialog-note"><span>◇</span><span><b>Local demo mode</b><br />Your selected filenames stay in this browser session.</span></div><div class="dialog-actions"><button class="secondary-button" data-close>Cancel</button><button class="primary-button" id="start-processing" disabled>Start processing <span>→</span></button></div>`);
  const input = layer.querySelector('#dialog-files');
  const zone = layer.querySelector('#drop-zone');
  input.addEventListener('change', () => updateSelected(input.files));
  zone.addEventListener('dragover', (event) => { event.preventDefault(); zone.classList.add('dragging'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragging'));
  zone.addEventListener('drop', (event) => { event.preventDefault(); zone.classList.remove('dragging'); updateSelected(event.dataTransfer.files); });
  layer.querySelector('#start-processing').addEventListener('click', startProcessing);
}
function updateSelected(fileList) {
  loadedFiles = [...fileList];
  const container = layer.querySelector('#selected-files');
  if (!loadedFiles.length) { container.innerHTML = '<span class="selected-empty">No files selected yet</span>'; layer.querySelector('#start-processing').disabled = true; return; }
  const names = loadedFiles.slice(0, 4).map((file) => `<div class="file-line"><span class="file-chip">D</span><span>${escapeHtml(file.name)}</span><small>${(file.size / 1024 / 1024).toFixed(1)} MB</small></div>`).join('');
  container.innerHTML = names + (loadedFiles.length > 4 ? `<div class="file-overflow">+ ${loadedFiles.length - 4} more files</div>` : '');
  layer.querySelector('#start-processing').disabled = false;
}
function startProcessing() {
  const name = (loadedFiles[0]?.name || 'DICOM series').replace(/\.(dcm|dicom|zip)$/i, '').replace(/[_-]+/g, ' ').slice(0, 34);
  const total = loadedFiles.length;
  showDialog(`<span class="dialog-kicker">STUDY PIPELINE · SIMULATED</span><h2 id="process-title">Preparing your study</h2><p class="dialog-subtitle">Following the imaging workflow locally in this browser.</p><div class="process-file"><span class="file-chip">D</span><span><b>${escapeHtml(name)}</b><small>${total} selected file${total === 1 ? '' : 's'}</small></span><span class="status processing" id="process-status"><i></i>Starting</span></div><div class="pipeline-list"><div class="pipeline-step active" data-step="0"><span class="step-indicator">1</span><span><b>Inspecting DICOM series</b><small>Reading file headers and series metadata</small></span><span class="step-state">In progress</span></div><div class="pipeline-step" data-step="1"><span class="step-indicator">2</span><span><b>Ordering image slices</b><small>Checking orientation and spacing</small></span><span class="step-state">Waiting</span></div><div class="pipeline-step" data-step="2"><span class="step-indicator">3</span><span><b>Building 3D volume</b><small>Assembling voxels for visualization</small></span><span class="step-state">Waiting</span></div><div class="pipeline-step" data-step="3"><span class="step-indicator">4</span><span><b>Preparing viewer</b><small>Setting up 3D navigation controls</small></span><span class="step-state">Waiting</span></div></div><div class="progress-track"><i id="progress-fill"></i></div><div class="progress-caption"><span id="progress-label">Validating selected files</span><b id="progress-percent">0%</b></div><div class="dialog-actions"><button class="secondary-button" id="cancel-processing">Cancel demo</button></div>`);
  layer.querySelector('#cancel-processing').addEventListener('click', closeDialog);
  const labels = ['Inspecting DICOM series', 'Ordering image slices', 'Building 3D volume', 'Preparing viewer'];
  let step = 0;
  progressTimer = setInterval(() => {
    step += 1;
    const percent = Math.min(100, step * 25);
    layer.querySelector('#progress-fill').style.width = `${percent}%`;
    layer.querySelector('#progress-percent').textContent = `${percent}%`;
    layer.querySelector('#progress-label').textContent = step < 4 ? labels[step - 1] : 'Volume ready for preview';
    layer.querySelectorAll('.pipeline-step').forEach((item, index) => {
      item.classList.toggle('complete', index < step);
      item.classList.toggle('active', index === step && step < 4);
      item.querySelector('.step-state').textContent = index < step ? 'Complete' : index === step && step < 4 ? 'In progress' : 'Waiting';
      if (index < step) item.querySelector('.step-indicator').textContent = '✓';
    });
    if (step >= 4) {
      clearInterval(progressTimer);
      const data = { initials: 'DC', type: 'DICOM', color: 'mint', name: `${name} · Imported study`, patient: `Local demo · ${total} file${total === 1 ? '' : 's'}`, date: 'Just now', status: 'Ready to view', state: 'ready', anatomy: 'lungs' };
      studies.unshift(data);
      renderStudies(document.querySelector('#study-search').value);
      layer.querySelector('#process-title').textContent = 'Your 3D preview is ready';
      layer.querySelector('#process-status').className = 'status ready';
      layer.querySelector('#process-status').innerHTML = '<i></i>Ready';
      layer.querySelector('.dialog-actions').innerHTML = '<button class="secondary-button" data-close>Done</button><button class="primary-button" id="open-result">Open 3D preview <span>↗</span></button>';
      layer.querySelector('[data-close]').addEventListener('click', closeDialog);
      layer.querySelector('#open-result').addEventListener('click', () => openViewer('lungs', `${name} · Imported study`, true));
    }
  }, 650);
}
function openViewer(key, titleOverride, isSimulation = false) {
  const item = anatomy[key] || anatomy.lungs;
  showDialog(`<button class="dialog-close viewer-close" data-close aria-label="Close">×</button><div class="viewer-dialog"><aside class="viewer-rail"><span class="viewer-logo">S</span><button class="rail-active" title="3D volume">◇</button><button title="Slices">▤</button><button title="Measure" data-view-action="Measurement tool preview">⌖</button><button title="Reset view" data-reset>⟳</button><span class="rail-spacer"></span><button title="Help" data-view-action="Viewer help preview">?</button></aside><section class="viewer-main"><header class="viewer-head"><div><span class="viewer-kicker">${isSimulation ? 'LOCAL SIMULATION' : 'SAMPLE STUDY'} · ${item.modality}</span><h2>${escapeHtml(titleOverride || item.title)}</h2><small>${item.detail}</small></div><span class="viewer-ready"><i></i> 3D VOLUME</span></header><div class="viewer-canvas ${item.css}" id="viewer-canvas"><div class="viewer-grid"></div><div class="viewer-halo"></div><div class="viewer-anatomy"><i class="lung lung-left"></i><i class="lung lung-right"></i><i class="trachea"></i></div><div class="viewer-axis axis-x">L</div><div class="viewer-axis axis-y">P</div><div class="viewer-axis axis-z">S</div><span class="canvas-label">VOLUME RENDERING <i>·</i> ${item.count}</span><button class="rotate-hint" id="rotate-model" title="Rotate model">⟳</button></div><div class="viewer-controls"><div class="control-group"><span>WINDOW</span><button data-adjust="Contrast decreased">−</button><b>Soft tissue</b><button data-adjust="Contrast increased">+</button></div><div class="control-group"><span>OPACITY</span><input aria-label="Volume opacity" type="range" min="20" max="100" value="82" /></div><div class="control-group"><span>SLICE</span><input aria-label="Slice position" type="range" min="1" max="${parseInt(item.count, 10)}" value="92" /><b class="slice-value">92 / ${parseInt(item.count, 10)}</b></div></div><footer class="viewer-footer"><span>Volume <b>${item.volume.trim()}</b></span><span>Voxel spacing <b>${item.scale}</b></span><span class="demo-disclaimer">Preview only · not for diagnosis</span></footer></section></div>`);
  layer.querySelectorAll('[data-view-action], [data-adjust]').forEach((button) => button.addEventListener('click', () => showToast(button.dataset.viewAction || button.dataset.adjust)));
  const canvas = layer.querySelector('#viewer-canvas');
  layer.querySelector('#rotate-model').addEventListener('click', () => canvas.classList.toggle('rotated'));
  layer.querySelector('[data-reset]').addEventListener('click', () => { canvas.classList.remove('rotated'); layer.querySelectorAll('input[type="range"]').forEach((input) => { input.value = input.getAttribute('aria-label') === 'Volume opacity' ? 82 : 92; }); layer.querySelector('.viewer-anatomy').style.opacity = '.82'; layer.querySelector('.viewer-anatomy').style.filter = ''; });
  const slice = layer.querySelectorAll('input[type="range"]')[1];
  slice.addEventListener('input', () => { layer.querySelector('.slice-value').textContent = `${slice.value} / ${slice.max}`; });
  layer.querySelector('input[aria-label="Volume opacity"]').addEventListener('input', (event) => { layer.querySelector('.viewer-anatomy').style.opacity = String(Number(event.target.value) / 100); });
  slice.addEventListener('input', () => { layer.querySelector('.viewer-anatomy').style.filter = `brightness(${0.8 + Number(slice.value) / Number(slice.max) * 0.35})`; });
}
renderStudies();
document.querySelector('#study-search').addEventListener('input', (event) => renderStudies(event.target.value));
document.querySelectorAll('#upload-trigger, #welcome-upload').forEach((button) => button.addEventListener('click', uploadDialog));
document.querySelectorAll('.anatomy-card').forEach((button) => button.addEventListener('click', () => openViewer(button.dataset.anatomy)));
document.querySelector('a.nav-item[href="#viewer"]').addEventListener('click', (event) => { event.preventDefault(); openViewer('lungs'); });
rows.addEventListener('click', (event) => { const row = event.target.closest('tr[data-study-index]'); if (row) openViewer(studies[Number(row.dataset.studyIndex)].anatomy, studies[Number(row.dataset.studyIndex)].name, studies[Number(row.dataset.studyIndex)].state !== 'ready'); });
document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !layer.hidden) closeDialog(); });
document.querySelector('.filter-button').addEventListener('click', () => showToast('Demo filters: CT · MR · Ready to view'));
document.querySelectorAll('.view-toggle button').forEach((button) => button.addEventListener('click', () => {
  document.querySelectorAll('.view-toggle button').forEach((item) => item.classList.remove('selected'));
  button.classList.add('selected');
  if (button.getAttribute('aria-label') === 'Grid view') showToast('Use the anatomy cards above to open 3D previews.');
}));
