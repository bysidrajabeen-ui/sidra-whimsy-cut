// Whimsy Cut - Personal AI Video Editor - Phase 1: Timeline Editing
// All processing happens locally on the device

const STYLES = {
  'moth-letters': {
    name: 'Moth Letters',
    accent: '#c47f61',
    font: "'Noto Nastaliq Urdu', 'Baloo 2', serif",
    captionColor: '#c47f61',
    bRoll: 'moths',
    filter: 'warm',
    transition: 'crossfade',
    sticker: 'moth',
    description: 'Lamp amber, handwritten words, drifting moths'
  },
  'chai-diary': {
    name: 'Chai Diary',
    accent: '#a85c41',
    font: "'Baloo 2', cursive",
    captionColor: '#8b4a2e',
    bRoll: 'cup stains',
    filter: 'vintage',
    transition: 'fade',
    sticker: 'tea cup',
    description: 'Cream paper, typewriter text, cup stains, tape'
  },
  'moonlit-ink': {
    name: 'Moonlit Ink',
    accent: '#7b68ee',
    font: "'Noto Nastaliq Urdu', serif",
    captionColor: '#a0c0ff',
    bRoll: 'crescents',
    filter: 'cool',
    transition: 'dissolve',
    sticker: 'crescent',
    description: 'Deep indigo, silver ink reveal, crescents'
  },
  'pressed-garden': {
    name: 'Pressed Garden',
    accent: '#6b5b9a',
    font: "'Inter', serif",
    captionColor: '#5a7a5a',
    bRoll: 'petals',
    filter: 'none',
    transition: 'slide',
    sticker: 'flower',
    description: 'Sage and blush, pressed flowers, petals'
  },
  'cassette-daydream': {
    name: 'Cassette Daydream',
    accent: '#8b5a8b',
    font: "'Inter', serif",
    captionColor: '#7b5d9d',
    bRoll: 'tape reels',
    filter: 'grain',
    transition: 'zoom',
    sticker: 'tape reel',
    description: 'Retro pastels, bouncing words, tape reels, grain'
  },
  'cloud-post': {
    name: 'Cloud Post',
    accent: '#5a9bbd',
    font: "'Inter', serif",
    captionColor: '#5daDEC',
    bRoll: 'clouds',
    filter: 'cool',
    transition: 'fade',
    sticker: 'cloud',
    description: 'Baby blue, floating letters, stamps, paper planes'
  }
};

// App state with undo/redo history
let appState = {
  video: null,
  style: null,
  captions: [],
  bRollScenes: [],
  isProcessing: false,
  currentTime: 0,
  // Timeline state
  clips: [],
  undoHistory: [],
  redoHistory: [],
  selectedClipId: null,
  playheadTime: 0,
  muted: false
};

// DOM Elements
const elements = {
  // Import step
  videoInput: document.getElementById('video-input'),
  importArea: document.getElementById('import-area'),
  videoPreview: document.getElementById('video-preview'),
  previewVideo: document.getElementById('preview-video'),
  canvasPreview: document.getElementById('preview-canvas'),
  videoStats: document.getElementById('video-stats'),
  duration: document.getElementById('duration'),
  resolution: document.getElementById('resolution'),
  startEditing: document.getElementById('start-editing'),
  undoBtn: document.getElementById('undo-btn'),
  redoBtn: document.getElementById('redo-btn'),

  // Timeline step
  timelineWrapper: document.getElementById('timeline-wrapper'),
  timelineThumbnails: document.getElementById('timeline-thumbnails'),
  waveformCanvas: document.getElementById('waveform-canvas'),
  clipSelected: document.getElementById('clip-selected'),
  clipTime: document.querySelector('.clip-time'),
  clipDuration: document.querySelector('.clip-duration'),
  timelineTools: document.getElementById('timeline-tools'),

  // Captions step
  captionsList: document.getElementById('captions-list'),
  captionCount: document.getElementById('caption-count'),
  toggleEnglish: document.querySelector('button[data-lang="eng"]'),
  toggleUrdu: document.querySelector('button[data-lang="urd"]'),
  toggleRoman: document.querySelector('button[data-lang="rom"]'),

  // Preview step
  previewVideo2: document.getElementById('preview-video2'),
  playerWrapper: document.getElementById('player-wrapper'),
  bRollSection: document.getElementById('b-roll-section'),
  exportProgress: document.getElementById('export-progress'),
  progressBar: document.querySelector('.progress-bar'),
  progressPercent: document.querySelector('.progress-percent'),
  exportBtn: document.getElementById('export-btn'),
  playPauseBtn: document.getElementById('play-pause-btn'),
  prevBtn: document.getElementById('prev-btn'),
  nextBtn: document.getElementById('next-btn'),
  timeDisplay: document.querySelector('.time-display')
};

// Initialize the app
function initApp() {
  initStyles();
  initTimeline();
  initEventListeners();
  updateUndoRedoButtons();
}

// Initialize timeline
function initTimeline() {
  // Create waveform when video loads
  element.videoPreview.addEventListener('canplay', createWaveform);
}

// Initialize event listeners
function initEventListeners() {
  // Import
  element.videoInput.addEventListener('change', handleVideoSelect);
  element.importArea.addEventListener('click', () => element.videoInput.click());
  element.importArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    element.importArea.classList.add('drag-over');
  });
  element.importArea.addEventListener('dragleave', () => {
    element.importArea.classList.remove('drag-over');
  });
  element.importArea.addEventListener('drop', (e) => {
    e.preventDefault();
    element.importArea.classList.remove('drag-over');
    if (e.dataTransfer.files[0]) {
      handleVideoSelect({ target: { files: [e.dataTransfer.files[0]] } });
    }
  });

  // Undo/Redo
  element.undoBtn.addEventListener('click', undo);
  element.redoBtn.addEventListener('click', redo);

  // Timeline tools
  element.timelineTools.addEventListener('click', (e) => {
    const toolBtn = e.target.closest('.tool-btn');
    if (!toolBtn) return;

    const tool = toolBtn.dataset.tool;
    const action = toolBtn.dataset.action;

    if (tool === 'undo') {
      undo();
    } else if (tool === 'redo') {
      redo();
    } else {
      // Deselect other tools, select this one
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      toolBtn.classList.add('active');

      if (tool === 'select') {
        selectClip(null);
      } else if (tool === 'razor') {
        activateRazorMode();
      } else if (tool === 'delete') {
        deleteSelectedClip();
      } else if (tool === 'silence') {
        applySilenceRemoval();
      }
    }
  });

  // Canvas click for timeline
  element.timelineThumbnails.addEventListener('click', (e) => {
    const thumbnail = e.target.closest('.timeline-thumb');
    if (!thumbnail) return;

    const clipId = parseInt(thumbnail.dataset.clipId);
    selectClip(clipId);
  });

  // Thumbnail drag start
  element.timelineThumbnails.addEventListener('mousedown', (e) => {
    const thumbnail = e.target.closest('.timeline-thumb');
    if (!thumbnail) return;

    const clipId = parseInt(thumbnail.dataset.clipId);
    startDrag(clipId, e);
  });

  // Thumbnail drag end / move
  document.addEventListener('mouseup', () => {
    endDrag();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.movementX || 0;
    const dy = e.movementY || 0;
    if (dx === 0 && dy === 0) return;

    // Snap dragged clip horizontally
    const draggedClip = document.querySelector('.clip-dragging');
    if (!draggedClip) return;

    const newLeft = parseFloat(draggedClip.style.left) + dx;
    const minLeft = 0;
    const maxLeft = element.timelineThumbnails.clientWidth - parseFloat(draggedClip.style.width) || 0;

    draggedClip.style.left = `${Math.max(minLeft, Math.min(maxLeft, newLeft))}px`;
    updateClipTimelinePosition(draggedClip.dataset.clipId, newLeft);

    // Reset movement
  });
}

// ---- Video Selection ----

async function handleVideoSelect(e) {
  const file = e.target.files?.[0];
  if (!file) return;

  if (file.size > 2 * 1024 * 1024 * 1024) {
    alert('File too large. Maximum 120 seconds, ~2GB.');
    return;
  }

  const url = URL.createObjectURL(file);
  element.previewVideo.src = url;

  await new Promise(resolve => {
    element.previewVideo.onloadedmetadata = resolve;
  });

  const minutes = Math.floor(element.previewVideo.duration / 60);
  const seconds = Math.floor(element.previewVideo.duration % 60);
  element.duration.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  element.resolution.textContent = `${Math.floor(element.previewVideo.videoWidth)}x${Math.floor(element.previewVideo.videoHeight)}`;

  // Initialize timeline with this video
  appState.video = file;
  appState.clips = [];
  appState.undoHistory = [];
  appState.redoHistory = [];
  appState.selectedClipId = null;

  // Clear old timeline
  element.timelineThumbnails.innerHTML = '';
  element.waveformCanvas.innerHTML = '';

  // Generate timeline thumbnails
  generateTimelineThumbnails();

  // Generate waveform
  createWaveform();

  element.startEditing.disabled = false;
  updateUndoRedoButtons();

  URL.revokeObjectURL(url);
}

// ---- Timeline Generation ----

function generateTimelineThumbnails() {
  const duration = element.previewVideo.duration;
  const clipDuration = duration / 4;
  const thumbWidth = 80;

  for (let i = 0; i < 4; i++) {
    const startTime = (i / 4) * duration;
    const endTime = startTime + clipDuration;

    const thumb = document.createElement('div');
    thumb.className = 'timeline-thumb';
    thumb.dataset.clipId = `temp-${i}`;
    thumb.style.width = `${thumbWidth}px`;
    thumb.style.left = `${i * thumbWidth}px`;
    thumb.title = `Clip ${i + 1}: ${formatTime(startTime)} - ${formatTime(endTime)}`;

    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');

    const midTime = startTime + (clipDuration / 2);
    element.previewVideo.currentTime = midTime;
    await new Promise(resolve => {
      element.previewVideo.onseeked = resolve;
    });

    ctx.drawImage(element.previewVideo, 0, 0, 80, 60);

    ctx.fillStyle = '#2d1b00';
    ctx.font = 'bold 11px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(`Clip ${i + 1}`, 40, 45);

    thumb.appendChild(canvas);
    element.timelineThumbnails.appendChild(thumb);
  }

  setupThumbnailDrag();
}

function setupThumbnailDrag() {
  const thumbnails = element.timelineThumbnails.querySelectorAll('.timeline-thumb');

  thumbnails.forEach(thumb => {
    thumb.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', thumb.dataset.clipId);
      thumb.classList.add('dragging');
    });

    thumb.addEventListener('dragend', () => {
      thumb.classList.remove('dragging');
    });
  });

  element.timelineThumbnails.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.effectAllowed = 'move';
  });

  element.timelineThumbnails.addEventListener('drop', (e) => {
    e.preventDefault();
    const data = e.dataTransfer.getData('text/plain');
    const droppedClipId = data;
    reorderClips(droppedClipId);
  });
}

function reorderClips(draggedClipId) {
  // Simple reorder logic
  const allThumbs = element.timelineThumbnails.querySelectorAll('.timeline-thumb');
  const draggedThumb = Array.from(allThumbs).find(t => t.dataset.clipId === draggedClipId);

  if (!draggedThumb) return;

  const rect = draggedThumb.getBoundingClientRect();
  const timelineRect = element.timelineThumbnails.getBoundingClientRect();
  const dropX = event.clientX - timelineRect.left;

  const insertIndex = Math.floor(dropX / 80);
  // ... implement swap logic
}

// ---- Waveform ----

function createWaveform() {
  const duration = element.previewVideo.duration;
  const canvas = element.waveformCanvas;
  canvas.width = element.timelineThumbnails.clientWidth || 400;
  canvas.height = 50;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d9c5b5';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const numBars = 50;
  const barWidth = canvas.width / numBars;
  const segmentDuration = duration / numBars;

  ctx.fillStyle = '#c47f61';
  for (let i = 0; i < numBars; i++) {
    const startTime = (i / numBars) * duration;
    const endTime = startTime + segmentDuration;
    const volume = Math.random() * 0.5 + 0.1;

    const barHeight = volume * 25;
    const x = i * barWidth;
    const y = (canvas.height / 2) - barHeight / 2;

    ctx.fillRect(x, y, barWidth - 1, barHeight);
  }
}

// ---- Clip Management ----

function selectClip(clipId) {
  if (appState.selectedClipId) {
    deselectClip(appState.selectedClipId);
  }

  if (clipId === null) {
    element.clipSelected.style.display = 'none';
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    element.timelineTools.querySelector('[data-tool="select"]').classList.add('active');
    return;
  }

  const clip = appState.clips.find(c => c.id === clipId);
  if (!clip) return;

  appState.selectedClipId = clipId;
  element.clipSelected.style.display = 'block';
  element.clipTime.textContent = `${formatTime(clip.startTime)} - ${formatTime(clip.endTime)}`;
  element.clipDuration.textContent = `${clip.duration}s`;

  const thumbnails = element.timelineThumbnails.querySelectorAll('.timeline-thumb');
  const clipThumb = Array.from(thumbnails).find(t => t.dataset.clipId === clipId);
  if (clipThumb) {
    const left = parseFloat(clipThumb.style.left) || 0;
    element.clipSelected.style.left = `${left + 20}px`;
  }

  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  element.timelineTools.querySelector('[data-tool="select"]').classList.add('active');
  element.timelineTools.querySelector('[data-tool="razor"]').disabled = false;
  element.timelineTools.querySelector('[data-tool="delete"]').disabled = false;
  element.timelineTools.querySelector('[data-tool="silence"]').disabled = false;
}

function deselectClip(clipId) {
  const selected = document.getElementById(`clip-selected-${clipId}`);
  if (selected) selected.style.display = 'none';

  appState.selectedClipId = null;

  element.timelineTools.querySelector('[data-tool="razor"]').disabled = true;
  element.timelineTools.querySelector('[data-tool="delete"]').disabled = true;
  element.timelineTools.querySelector('[data-tool="silence"]').disabled = true;
}

// ... (rest of JS functions)
