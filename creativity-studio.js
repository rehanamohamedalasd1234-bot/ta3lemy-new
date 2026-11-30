// creativity-studio.js - استوديو الإبداع الاحترافي: أدوات رسم متقدمة، تحريك الرسمة، صناعة فيديو طويل بالذكاء، ومحرر فيديو مرفوع
(function () {
  'use strict';

  var activeTab = 'draw';
  var studioMounted = false;
  var currentTool = 'pen'; // pen | glow | spray | fill | line | rect | circle | star | text
  var mirrorMode = false;
  var uploadedImageElement = null;

  // Animation Studio state
  var animState = {
    raf: null,
    playing: true,
    effect: 'breathe', // breathe | fly | bounce | spin | wave | magic
    weather: 'sparkles', // none | sparkles | stars | rain | snow | bubbles | hearts
    backdrop: 'canvas', // canvas | sky | space | meadow
    speed: 1,
    recording: false,
    frames: [], // stop-motion frames (dataUrl)
    frameIndex: 0,
    fps: 4,
    frameTimer: null,
    playingFrames: false,
    onionSkin: false
  };

  // AI Video Maker state (Unified Pro Text-to-Video + Image-to-Video Director)
  var aiVideoState = {
    storyboard: null,
    durationMode: 'auto', // 'auto' | numeric seconds
    durationSeconds: 45,
    sceneTimings: [],
    visualMode: 'text_to_video', // text_to_video | image_to_video | hybrid
    stylePreset: 'cinematic', // cinematic | educational | cartoon | space | news
    aspectRatio: '16:9', // 16:9 | 9:16 | 1:1
    narratorVoice: 'male', // male | female | none
    playing: false,
    paused: false,
    elapsed: 0,
    lastTs: 0,
    raf: null,
    lastSpokenScene: -1,
    speechEnabled: true,
    musicEnabled: true,
    includeDrawing: false,
    honorsBadge: false,
    userImg: null,
    uploadedPhotos: [],
    particles: [],
    audioCtx: null,
    audioDest: null,
    musicTimer: null,
    activeMusicNodes: [],
    musicGainNode: null,
    activeVoiceSource: null,
    recording: false,
    activeRecorder: null,
    bufA: null,
    bufB: null
  };

  // Video Editor state (supports both uploaded videos AND long-form video creation from images/text)
  var videoEditState = {
    sourceTab: 'create', // create | upload
    mode: 'video', // video | generated
    objectUrl: '',
    videoEl: null,
    raf: null,
    playing: false,
    startTime: 0,
    endTime: 0,
    duration: 0,
    speed: 1,
    filter: 'none',
    brightness: 100,
    contrast: 100,
    rotate: 0,
    flipX: false,
    muted: false,
    overlayText: '',
    overlayPos: 'bottom',
    overlayColor: '#ffffff',
    stampDrawing: false,
    stampImg: null,
    recording: false,
    activeRecorder: null,
    uploadedPhotos: [],
    storyboard: null,
    genDuration: 180,
    genElapsed: 0,
    genLastTs: 0,
    genLastSpoken: -1,
    genVoice: true,
    genMusic: true,
    genIncludeDraw: true,
    genParticles: [],
    genUserImg: null,
    genOffCanvas: null
  };

  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }

  function bridge() {
    return window.CreativityCanvasBridge || {};
  }

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatSec(sec) {
    var s = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(s / 60);
    var r = s % 60;
    return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r;
  }

  function stopAllBackgroundLoops() {
    cancelAnimationFrame(animState.raf);
    animState.raf = null;
    clearInterval(animState.frameTimer);
    animState.frameTimer = null;
    animState.playingFrames = false;

    cancelAnimationFrame(aiVideoState.raf);
    aiVideoState.raf = null;
    aiVideoState.playing = false;
    stopAiMusic();
    stopAiVoiceover();

    cancelAnimationFrame(videoEditState.raf);
    videoEditState.raf = null;
    if (videoEditState.videoEl) {
      try { videoEditState.videoEl.pause(); } catch (e) {}
    }
    videoEditState.playing = false;
  }

  // =========================================================================
  // 1. Pro Drawing Tools & Image Upload/Edit
  // =========================================================================
  function hexToRgba(hex) {
    var clean = String(hex || '#000000').replace('#', '');
    if (clean.length === 3) clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    var num = parseInt(clean, 16);
    if (isNaN(num)) return [0, 0, 0, 255];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
  }

  function floodFillAt(xCss, yCss) {
    var c = bridge().getCanvas && bridge().getCanvas();
    var ctx = bridge().getContext && bridge().getContext();
    if (!c || !ctx) return;
    var rect = c.getBoundingClientRect();
    var scaleX = c.width / Math.max(1, rect.width);
    var scaleY = c.height / Math.max(1, rect.height);
    var sx = Math.floor(xCss * scaleX);
    var sy = Math.floor(yCss * scaleY);
    if (sx < 0 || sy < 0 || sx >= c.width || sy >= c.height) return;

    var imgData = ctx.getImageData(0, 0, c.width, c.height);
    var data = imgData.data;
    var startPos = (sy * c.width + sx) * 4;
    var sr = data[startPos], sg = data[startPos + 1], sb = data[startPos + 2], sa = data[startPos + 3];
    var fillRgba = hexToRgba(bridge().isErasing() ? '#FFFFFF' : bridge().getColor());
    if (Math.abs(sr - fillRgba[0]) < 8 && Math.abs(sg - fillRgba[1]) < 8 && Math.abs(sb - fillRgba[2]) < 8 && Math.abs(sa - fillRgba[3]) < 8) {
      return;
    }

    var tol = 36;
    function match(pos) {
      return Math.abs(data[pos] - sr) <= tol &&
        Math.abs(data[pos + 1] - sg) <= tol &&
        Math.abs(data[pos + 2] - sb) <= tol &&
        Math.abs(data[pos + 3] - sa) <= tol;
    }

    var stack = [[sx, sy]];
    var visited = new Uint8Array(c.width * c.height);
    var w = c.width;
    var h = c.height;

    while (stack.length) {
      var pt = stack.pop();
      var x = pt[0], y = pt[1];
      while (x >= 0 && !visited[y * w + x] && match((y * w + x) * 4)) x--;
      x++;
      var spanAbove = false;
      var spanBelow = false;
      while (x < w && !visited[y * w + x] && match((y * w + x) * 4)) {
        var idx = y * w + x;
        visited[idx] = 1;
        var p4 = idx * 4;
        data[p4] = fillRgba[0];
        data[p4 + 1] = fillRgba[1];
        data[p4 + 2] = fillRgba[2];
        data[p4 + 3] = 255;

        if (y > 0) {
          var aboveMatch = !visited[(y - 1) * w + x] && match(((y - 1) * w + x) * 4);
          if (!spanAbove && aboveMatch) { stack.push([x, y - 1]); spanAbove = true; }
          else if (spanAbove && !aboveMatch) spanAbove = false;
        }
        if (y < h - 1) {
          var belowMatch = !visited[(y + 1) * w + x] && match(((y + 1) * w + x) * 4);
          if (!spanBelow && belowMatch) { stack.push([x, y + 1]); spanBelow = true; }
          else if (spanBelow && !belowMatch) spanBelow = false;
        }
        x++;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    if (bridge().snapshot) bridge().snapshot();
  }

  function drawStarPath(ctx, cx, cy, outerR, innerR) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var angle = (Math.PI / 5) * i - Math.PI / 2;
      var px = cx + Math.cos(angle) * r;
      var py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  function installToolDelegate() {
    if (currentTool === 'pen') {
      window.__creativePointerDelegate = null;
      return;
    }

    var shapeSnapshot = null;
    var startPt = null;

    window.__creativePointerDelegate = {
      onDown: function (x, y, box) {
        var c = bridge().getCanvas && bridge().getCanvas();
        var ctx = bridge().getContext && bridge().getContext();
        if (!c || !ctx) return;
        var color = bridge().isErasing() ? '#FFFFFF' : bridge().getColor();
        var size = bridge().getBrushSize();

        if (currentTool === 'fill') {
          floodFillAt(x, y);
          return;
        }

        if (currentTool === 'text') {
          openInlineTextInput(x, y);
          return;
        }

        if (currentTool === 'spray') {
          sprayAt(ctx, x, y, color, size);
          if (mirrorMode) sprayAt(ctx, box.width - x, y, color, size);
          return;
        }

        if (currentTool === 'glow') {
          startPt = { x: x, y: y };
          return;
        }

        // Shape tools (line, rect, circle, star)
        startPt = { x: x, y: y };
        shapeSnapshot = c.toDataURL('image/png');
      },
      onMove: function (x, y, box) {
        var c = bridge().getCanvas && bridge().getCanvas();
        var ctx = bridge().getContext && bridge().getContext();
        if (!c || !ctx) return;
        var color = bridge().isErasing() ? '#FFFFFF' : bridge().getColor();
        var size = bridge().getBrushSize();

        if (currentTool === 'spray') {
          sprayAt(ctx, x, y, color, size);
          if (mirrorMode) sprayAt(ctx, box.width - x, y, color, size);
          return;
        }

        if (currentTool === 'glow' && startPt) {
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = Math.max(3, size);
          ctx.shadowColor = color;
          ctx.shadowBlur = Math.max(10, size * 2);
          ctx.beginPath();
          ctx.moveTo(startPt.x, startPt.y);
          ctx.lineTo(x, y);
          ctx.stroke();
          if (mirrorMode) {
            ctx.beginPath();
            ctx.moveTo(box.width - startPt.x, startPt.y);
            ctx.lineTo(box.width - x, y);
            ctx.stroke();
          }
          ctx.restore();
          startPt = { x: x, y: y };
          return;
        }

        if (shapeSnapshot && startPt) {
          var img = new Image();
          img.onload = function () {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.drawImage(img, 0, 0, box.width, box.height);
            renderShapePreview(ctx, currentTool, startPt.x, startPt.y, x, y, color, size);
          };
          img.src = shapeSnapshot;
        }
      },
      onUp: function (x, y, box) {
        var ctx = bridge().getContext && bridge().getContext();
        if (currentTool === 'fill' || currentTool === 'text') return;
        if (shapeSnapshot && startPt && ctx) {
          renderShapePreview(ctx, currentTool, startPt.x, startPt.y, x, y, bridge().getColor(), bridge().getBrushSize());
        }
        startPt = null;
        shapeSnapshot = null;
        if (bridge().snapshot) bridge().snapshot();
      }
    };
  }

  function sprayAt(ctx, x, y, color, size) {
    var radius = Math.max(10, size * 2.5);
    var density = Math.min(45, Math.max(16, size * 2));
    ctx.save();
    ctx.fillStyle = color;
    for (var i = 0; i < density; i++) {
      var angle = Math.random() * Math.PI * 2;
      var dist = Math.random() * radius;
      ctx.fillRect(x + Math.cos(angle) * dist, y + Math.sin(angle) * dist, 1.8, 1.8);
    }
    ctx.restore();
  }

  function renderShapePreview(ctx, tool, x1, y1, x2, y2, color, size) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(2, size);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (tool === 'line') {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    } else if (tool === 'rect') {
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    } else if (tool === 'circle') {
      var rx = Math.abs(x2 - x1) / 2;
      var ry = Math.abs(y2 - y1) / 2;
      var cx = (x1 + x2) / 2;
      var cy = (y1 + y2) / 2;
      ctx.beginPath();
      ctx.ellipse(cx, cy, Math.max(2, rx), Math.max(2, ry), 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (tool === 'star') {
      var r = Math.hypot(x2 - x1, y2 - y1);
      drawStarPath(ctx, x1, y1, Math.max(8, r), Math.max(4, r * 0.45));
      ctx.stroke();
    }
    ctx.restore();
  }

  function openInlineTextInput(x, y) {
    var stage = document.querySelector('#drawingScreen .cs-canvas-stage');
    if (!stage) return;
    var existing = document.getElementById('csInlineTextOverlay');
    if (existing) existing.remove();

    var box = document.createElement('div');
    box.id = 'csInlineTextOverlay';
    box.style.cssText = 'position:absolute;top:12px;left:12px;right:12px;z-index:20;background:#fff;padding:10px;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,0.2);display:flex;gap:8px;align-items:center;';
    box.innerHTML =
      '<input type="text" id="csCanvasTextField" class="cs-input" placeholder="اكتب النص لإضافته على اللوحة..." style="flex:1;">' +
      '<button type="button" class="cs-btn cs-btn-primary" id="csPlaceTextBtn">إضافة</button>' +
      '<button type="button" class="cs-btn" id="csCancelTextBtn">إلغاء</button>';
    stage.appendChild(box);
    var input = document.getElementById('csCanvasTextField');
    if (input) input.focus();

    document.getElementById('csCancelTextBtn').onclick = function () { box.remove(); };
    document.getElementById('csPlaceTextBtn').onclick = function () {
      var txt = (input && input.value.trim()) || '';
      box.remove();
      if (!txt) return;
      var ctx = bridge().getContext && bridge().getContext();
      if (!ctx) return;
      ctx.save();
      ctx.fillStyle = bridge().getColor();
      var fontSize = Math.max(18, bridge().getBrushSize() * 3.2);
      ctx.font = 'bold ' + fontSize + 'px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, x, y);
      ctx.restore();
      if (bridge().snapshot) bridge().snapshot();
    };
  }

  function applyCanvasBackdrop(kind) {
    var c = bridge().getCanvas && bridge().getCanvas();
    var ctx = bridge().getContext && bridge().getContext();
    if (!c || !ctx) return;
    var rect = c.getBoundingClientRect();
    var w = rect.width || 600;
    var h = rect.height || 380;
    ctx.save();
    if (kind === 'white') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    } else if (kind === 'board') {
      ctx.fillStyle = '#14452F';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#8D6E63';
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    } else if (kind === 'night') {
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#090d24');
      g.addColorStop(1, '#1e3a5f');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#FFFDE7';
      for (var i = 0; i < 45; i++) {
        ctx.beginPath();
        ctx.arc((i * 73) % w, (i * 41) % (h * 0.78), (i % 3) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'grid') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      for (var gx = 24; gx < w; gx += 24) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
      }
      for (var gy = 24; gy < h; gy += 24) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
      }
    }
    ctx.restore();
    if (bridge().snapshot) bridge().snapshot();
    toast('تم تطبيق الخلفية على اللوحة');
  }

  function handleUploadedImage(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        uploadedImageElement = img;
        drawUploadedImageWithFilter('none');
        var bar = document.getElementById('csImageEditBar');
        if (bar) bar.classList.add('is-visible');
        toast('🖼️ تم رفع الصورة على اللوحة! يمكنك تعديلها أو الرسم فوقها الآن');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  function drawUploadedImageWithFilter(filterCss, rotateDeg, flipHoriz) {
    if (!uploadedImageElement) return;
    var c = bridge().getCanvas && bridge().getCanvas();
    var ctx = bridge().getContext && bridge().getContext();
    if (!c || !ctx) return;
    var rect = c.getBoundingClientRect();
    var w = rect.width || 600;
    var h = rect.height || 380;

    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    if (rotateDeg) ctx.rotate((rotateDeg * Math.PI) / 180);
    if (flipHoriz) ctx.scale(-1, 1);
    ctx.filter = filterCss || 'none';

    var iw = uploadedImageElement.width;
    var ih = uploadedImageElement.height;
    var fitScale = Math.min((w - 16) / iw, (h - 16) / ih);
    var dw = iw * fitScale;
    var dh = ih * fitScale;
    ctx.drawImage(uploadedImageElement, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();

    if (bridge().snapshot) bridge().snapshot();
  }

  // =========================================================================
  // 2. Animation Studio (Animate Drawn Image + Frame-by-Frame Stop-Motion)
  // =========================================================================
  function startLiveDrawingAnimation() {
    cancelAnimationFrame(animState.raf);
    var stageCanvas = document.getElementById('csAnimCanvas');
    var srcCanvas = bridge().getCanvas && bridge().getCanvas();
    if (!stageCanvas || !srcCanvas) return;
    var ctx = stageCanvas.getContext('2d');
    var W = stageCanvas.width;
    var H = stageCanvas.height;

    // Capture crisp source image
    var srcImg = new Image();
    srcImg.src = srcCanvas.toDataURL('image/png');

    var particles = [];
    for (var i = 0; i < 42; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 2 + Math.random() * 4,
        v: 35 + Math.random() * 65,
        phase: Math.random() * Math.PI * 2
      });
    }

    var startTs = performance.now();

    function drawBackdrop(t) {
      if (animState.backdrop === 'sky') {
        var g1 = ctx.createLinearGradient(0, 0, 0, H);
        g1.addColorStop(0, '#0284c7');
        g1.addColorStop(1, '#bae6fd');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(W - 85, 72 + Math.sin(t * 1.1) * 5, 34, 0, Math.PI * 2);
        ctx.fill();
      } else if (animState.backdrop === 'space') {
        var g2 = ctx.createLinearGradient(0, 0, 0, H);
        g2.addColorStop(0, '#090d24');
        g2.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#ffffff';
        for (var s = 0; s < 40; s++) {
          var alpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + s));
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          ctx.arc((s * 97) % W, (s * 59) % H, (s % 2) + 1, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (animState.backdrop === 'meadow') {
        var g3 = ctx.createLinearGradient(0, 0, 0, H);
        g3.addColorStop(0, '#38bdf8');
        g3.addColorStop(0.68, '#bae6fd');
        g3.addColorStop(0.68, '#16a34a');
        g3.addColorStop(1, '#14532d');
        ctx.fillStyle = g3;
        ctx.fillRect(0, 0, W, H);
      } else {
        var g0 = ctx.createLinearGradient(0, 0, W, H);
        g0.addColorStop(0, '#f8fafc');
        g0.addColorStop(1, '#e2e8f0');
        ctx.fillStyle = g0;
        ctx.fillRect(0, 0, W, H);
      }
    }

    function drawOverlayParticles(dt) {
      if (animState.weather === 'none') return;
      ctx.save();
      particles.forEach(function (p) {
        if (animState.weather === 'rain') {
          p.y += p.v * 2.8 * dt;
          if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
          ctx.strokeStyle = 'rgba(125, 211, 252, 0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - 4, p.y + 14);
          ctx.stroke();
        } else if (animState.weather === 'snow') {
          p.y += p.v * 0.7 * dt;
          p.x += Math.sin(p.y * 0.03 + p.phase) * 0.6;
          if (p.y > H) { p.y = -8; p.x = Math.random() * W; }
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (animState.weather === 'bubbles') {
          p.y -= p.v * 0.75 * dt;
          if (p.y < -15) { p.y = H + 10; p.x = Math.random() * W; }
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (animState.weather === 'hearts') {
          p.y -= p.v * 0.65 * dt;
          if (p.y < -20) { p.y = H + 15; p.x = Math.random() * W; }
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(0.35 + (p.r % 2) * 0.15, 0.35 + (p.r % 2) * 0.15);
          ctx.fillStyle = p.r > 4 ? '#f472b6' : '#ef4444';
          ctx.beginPath();
          ctx.moveTo(0, 14);
          ctx.bezierCurveTo(-22, -2, -18, -20, 0, -8);
          ctx.bezierCurveTo(18, -20, 22, -2, 0, 14);
          ctx.fill();
          ctx.restore();
        } else {
          // sparkles / stars
          p.phase += dt * 3;
          var tw = 0.25 + 0.75 * Math.abs(Math.sin(p.phase));
          ctx.globalAlpha = tw;
          ctx.fillStyle = '#facc15';
          drawStarPath(ctx, p.x, p.y, p.r * 2, p.r * 0.8);
          ctx.fill();
        }
      });
      ctx.restore();
    }

    var lastTime = performance.now();

    function frame(now) {
      if (activeTab !== 'animate') return;
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (animState.playing) {
        var t = ((now - startTs) / 1000) * animState.speed;
        drawBackdrop(t);

        if (animState.playingFrames && animState.frames.length > 0) {
          var fIdx = Math.floor(t * animState.fps) % animState.frames.length;
          var frameImg = animState.frames[fIdx]._imgObj;
          if (frameImg && frameImg.complete) {
            var fit = Math.min((W - 40) / frameImg.width, (H - 40) / frameImg.height);
            var dw = frameImg.width * fit;
            var dh = frameImg.height * fit;
            ctx.drawImage(frameImg, (W - dw) / 2, (H - dh) / 2, dw, dh);
          }
        } else if (srcImg.complete && srcImg.naturalWidth > 0) {
          var scaleBase = Math.min((W * 0.76) / srcImg.naturalWidth, (H * 0.76) / srcImg.naturalHeight);
          var baseW = srcImg.naturalWidth * scaleBase;
          var baseH = srcImg.naturalHeight * scaleBase;

          var dx = W / 2;
          var dy = H / 2;
          var rot = 0;
          var sx = 1;
          var sy = 1;

          if (animState.effect === 'breathe') {
            var b = 1 + Math.sin(t * 2.4) * 0.06;
            sx = b; sy = b;
            dy += Math.sin(t * 1.6) * 8;
          } else if (animState.effect === 'fly') {
            dx += Math.sin(t * 1.7) * 80;
            dy += Math.cos(t * 3.1) * 26;
            rot = Math.sin(t * 1.7) * 0.08;
          } else if (animState.effect === 'bounce') {
            dy += -Math.abs(Math.sin(t * 3.4)) * 56 + 24;
            var squash = Math.abs(Math.sin(t * 3.4)) < 0.15 ? 1.07 : 1;
            sx = squash; sy = 2 - squash;
          } else if (animState.effect === 'spin') {
            rot = t * 1.25;
            var p = 0.88 + Math.sin(t * 2) * 0.1;
            sx = p; sy = p;
          } else if (animState.effect === 'wave') {
            // Horizontal wave slice effect
            var slices = 24;
            var sliceH = baseH / slices;
            for (var k = 0; k < slices; k++) {
              var srcY = (srcImg.naturalHeight / slices) * k;
              var srcH = srcImg.naturalHeight / slices;
              var waveOffset = Math.sin(t * 4 + k * 0.45) * 14;
              ctx.drawImage(
                srcImg,
                0, srcY, srcImg.naturalWidth, srcH,
                (W - baseW) / 2 + waveOffset, (H - baseH) / 2 + k * sliceH, baseW, sliceH + 0.8
              );
            }
            drawOverlayParticles(dt);
            animState.raf = requestAnimationFrame(frame);
            return;
          } else if (animState.effect === 'magic') {
            dx += Math.sin(t * 1.4) * 45;
            dy += Math.sin(t * 2.8) * 20;
            rot = Math.sin(t * 1.9) * 0.1;
            var sc = 0.94 + Math.sin(t * 2.5) * 0.08;
            sx = sc; sy = sc;
          }

          ctx.save();
          ctx.translate(dx, dy);
          ctx.rotate(rot);
          ctx.scale(sx, sy);
          ctx.shadowColor = 'rgba(0,0,0,0.22)';
          ctx.shadowBlur = 18;
          ctx.drawImage(srcImg, -baseW / 2, -baseH / 2, baseW, baseH);
          ctx.restore();
        }

        drawOverlayParticles(dt);
      }

      animState.raf = requestAnimationFrame(frame);
    }

    animState.raf = requestAnimationFrame(frame);
  }

  function recordCanvasToWebm(targetCanvas, durationMs, statusEl, onDone, opts) {
    if (!targetCanvas || typeof targetCanvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      toast('المتصفح لا يدعم تسجيل الفيديو المباشر؛ جرب متصفح Chrome أو Edge حديث.');
      if (onDone) onDone();
      return null;
    }

    var options = opts || {};
    var canvasStream = targetCanvas.captureStream(30);
    var combinedStream = new MediaStream();
    canvasStream.getVideoTracks().forEach(function (vt) { combinedStream.addTrack(vt); });

    // Bake WebAudio voiceover + studio ambient music directly into the recorded video file
    if (options.includeAudio !== false) {
      ensureAiAudioGraph();
      if (aiVideoState.audioDest && aiVideoState.audioDest.stream) {
        aiVideoState.audioDest.stream.getAudioTracks().forEach(function (at) {
          combinedStream.addTrack(at);
        });
      }
    }

    var mimeCandidates = [
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp9',
      'video/webm',
      'video/mp4'
    ];
    var mime = '';
    for (var mIdx = 0; mIdx < mimeCandidates.length; mIdx++) {
      if (MediaRecorder.isTypeSupported(mimeCandidates[mIdx])) {
        mime = mimeCandidates[mIdx];
        break;
      }
    }

    var recOpts = mime ? { mimeType: mime, videoBitsPerSecond: 4500000 } : { videoBitsPerSecond: 4500000 };
    var recorder;
    try {
      recorder = new MediaRecorder(combinedStream, recOpts);
    } catch (e) {
      try {
        recorder = mime ? new MediaRecorder(combinedStream, { mimeType: mime }) : new MediaRecorder(combinedStream);
      } catch (e2) {
        toast('تعذر بدء مسجل الفيديو على هذا المتصفح');
        if (onDone) onDone();
        return null;
      }
    }

    var chunks = [];
    var stopTimer = null;
    var tickTimer = null;
    var recStartTs = Date.now();
    recorder.ondataavailable = function (ev) {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = function () {
      clearTimeout(stopTimer);
      clearInterval(tickTimer);
      var outMime = mime || 'video/webm';
      var ext = outMime.indexOf('mp4') !== -1 ? 'mp4' : 'webm';
      var blob = new Blob(chunks, { type: outMime });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'hafez-pro-video-' + Date.now() + '.' + ext;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      if (statusEl) statusEl.textContent = '✅ تم تجهيز وتنزيل الفيديو بجودة عالية مع الصوت (' + (blob.size / (1024 * 1024)).toFixed(1) + ' MB)!';
      toast('🎥 تم تنزيل الفيديو الاحترافي على جهازك!');
      if (onDone) onDone();
    };

    recorder.start(400);
    if (statusEl && durationMs > 0) {
      tickTimer = setInterval(function () {
        if (recorder.state !== 'recording') return;
        var elMs = Date.now() - recStartTs;
        var pct = Math.min(99, Math.round((elMs / durationMs) * 100));
        statusEl.textContent = '🔴 جاري التسجيل والتصدير بجودة HD: ' + pct + '% (' + formatSec(elMs / 1000) + ' / ' + formatSec(durationMs / 1000) + ') — لا تغلق الصفحة';
      }, 500);
    }
    if (durationMs > 0) {
      stopTimer = setTimeout(function () {
        if (recorder.state === 'recording') recorder.stop();
      }, durationMs);
    }
    recorder.stopAndSaveNow = function () {
      clearTimeout(stopTimer);
      clearInterval(tickTimer);
      if (recorder.state === 'recording') recorder.stop();
    };
    return recorder;
  }

  function renderFramesStrip() {
    var strip = document.getElementById('csFramesStrip');
    if (!strip) return;
    if (animState.frames.length === 0) {
      strip.innerHTML = '<div class="cs-sub-text" style="margin:6px 0;">لا توجد إطارات بعد — اضغط «التقاط اللوحة الحالية كإطار» لبناء فيلمك الكرتوني إطاراً بإطار.</div>';
      return;
    }
    strip.innerHTML = animState.frames.map(function (fr, idx) {
      return '<div class="cs-frame-thumb' + (idx === animState.frameIndex ? ' is-active' : '') + '" data-frame-idx="' + idx + '">' +
        '<img src="' + fr.dataUrl + '" alt="إطار ' + (idx + 1) + '">' +
        '<div class="cs-frame-num">إطار ' + (idx + 1) + '</div>' +
      '</div>';
    }).join('');

    strip.querySelectorAll('[data-frame-idx]').forEach(function (el) {
      el.onclick = function () {
        var idx = parseInt(el.getAttribute('data-frame-idx'), 10);
        animState.frameIndex = idx;
        renderFramesStrip();
      };
    });
  }

  function updateOnionOverlay() {
    var img = document.getElementById('creativeOnionOverlay');
    if (!img) return;
    if (animState.onionSkin && animState.frames.length > 0) {
      var prev = animState.frames[animState.frames.length - 1];
      img.src = prev.dataUrl;
      img.style.display = 'block';
    } else {
      img.style.display = 'none';
    }
  }

  // =========================================================================
  // 3. AI Pro Video Director & Multi-Scene Renderer (15s - 900s, HD & Audio)
  // =========================================================================
  function isHonorsEligibleUser() {
    try {
      var u = window.currentUser || null;
      var role = window.currentRole || (u && u.role) || 'student';
      if (role === 'owner' || role === 'teacher') return true;
      if (u && Number(u.points || 0) >= 500) return true;
      var gifted = JSON.parse(localStorage.getItem('hafez_vip_video_gifted_users') || '[]');
      if (u && Array.isArray(gifted) && (gifted.indexOf(u.uid) !== -1 || gifted.indexOf(u.name) !== -1)) return true;
    } catch (e) {}
    return false;
  }

  function ensureAiAudioGraph() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!aiVideoState.audioCtx) aiVideoState.audioCtx = new AC();
    if (aiVideoState.audioCtx.state === 'suspended') {
      try { aiVideoState.audioCtx.resume(); } catch (e) {}
    }
    if (!aiVideoState.audioDest && typeof aiVideoState.audioCtx.createMediaStreamDestination === 'function') {
      try {
        aiVideoState.audioDest = aiVideoState.audioCtx.createMediaStreamDestination();
      } catch (e) {}
    }
    return aiVideoState.audioCtx;
  }

  function stopAiVoiceover() {
    if (aiVideoState.activeVoiceSource) {
      try {
        aiVideoState.activeVoiceSource.stop();
        aiVideoState.activeVoiceSource.disconnect();
      } catch (e) {}
      aiVideoState.activeVoiceSource = null;
    }
    try {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    } catch (e) {}
  }

  function stopAiMusic() {
    clearInterval(aiVideoState.musicTimer);
    aiVideoState.musicTimer = null;
    if (aiVideoState.musicGainNode && aiVideoState.audioCtx) {
      try {
        var now = aiVideoState.audioCtx.currentTime;
        aiVideoState.musicGainNode.gain.cancelScheduledValues(now);
        aiVideoState.musicGainNode.gain.linearRampToValueAtTime(0.0001, now + 0.14);
      } catch (e) {}
    }
    var oldNodes = aiVideoState.activeMusicNodes || [];
    aiVideoState.activeMusicNodes = [];
    setTimeout(function () {
      oldNodes.forEach(function (n) {
        try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
        try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (e) {}
      });
    }, 170);
    aiVideoState.musicGainNode = null;
  }

  function startAiMusic(mood) {
    stopAiMusic();
    if (!aiVideoState.musicEnabled) return;
    try {
      var ctx = ensureAiAudioGraph();
      if (!ctx) return;

      var masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 1.2);

      var filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(580, ctx.currentTime);
      filter.Q.setValueAtTime(0.7, ctx.currentTime);

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);
      if (aiVideoState.audioDest) masterGain.connect(aiVideoState.audioDest);

      aiVideoState.musicGainNode = masterGain;
      aiVideoState.activeMusicNodes = [filter, masterGain];

      var progressions = {
        space: [
          [130.81, 196.0, 246.94, 329.63],
          [110.0, 164.81, 220.0, 293.66],
          [146.83, 220.0, 261.63, 349.23],
          [123.47, 196.0, 246.94, 329.63]
        ],
        documentary: [
          [146.83, 220.0, 293.66, 369.99],
          [123.47, 196.0, 246.94, 329.63],
          [130.81, 196.0, 261.63, 329.63],
          [110.0, 164.81, 220.0, 293.66]
        ],
        adventure: [
          [130.81, 196.0, 261.63, 329.63],
          [146.83, 220.0, 293.66, 369.99],
          [164.81, 246.94, 329.63, 392.0],
          [146.83, 220.0, 293.66, 349.23]
        ],
        mystery: [
          [110.0, 164.81, 207.65, 261.63],
          [98.0, 146.83, 196.0, 246.94],
          [116.54, 174.61, 220.0, 293.66],
          [110.0, 164.81, 220.0, 277.18]
        ],
        cheerful: [
          [130.81, 196.0, 261.63, 329.63],
          [174.61, 220.0, 261.63, 349.23],
          [196.0, 246.94, 293.66, 392.0],
          [130.81, 196.0, 261.63, 329.63]
        ],
        calm: [
          [130.81, 196.0, 246.94, 329.63],
          [174.61, 220.0, 261.63, 329.63],
          [146.83, 220.0, 261.63, 329.63],
          [196.0, 246.94, 293.66, 349.23]
        ]
      };
      var chords = progressions[mood] || progressions.documentary;
      var step = 0;

      function triggerChord() {
        var isAiActive = activeTab === 'aivideo' && aiVideoState.playing && !aiVideoState.paused;
        var isVeActive = activeTab === 'videoedit' && videoEditState.playing;
        if ((!isAiActive && !isVeActive) || !aiVideoState.musicEnabled || !aiVideoState.musicGainNode) return;
        var chord = chords[step % chords.length];
        step++;
        var now = ctx.currentTime;
        var chordDur = 4.2;
        chord.forEach(function (freq, idx) {
          var osc = ctx.createOscillator();
          var g = ctx.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, now);
          if (idx > 0) osc.detune.setValueAtTime((idx % 2 === 0 ? 1 : -1) * 4, now);
          var peak = idx === 0 ? 0.34 : 0.2;
          g.gain.setValueAtTime(0.0001, now);
          g.gain.linearRampToValueAtTime(peak, now + 1.15);
          g.gain.setValueAtTime(peak * 0.9, now + chordDur - 1.3);
          g.gain.linearRampToValueAtTime(0.0001, now + chordDur + 0.1);
          osc.connect(g);
          g.connect(filter);
          osc.start(now);
          osc.stop(now + chordDur + 0.18);
          aiVideoState.activeMusicNodes.push(osc);
        });
      }

      triggerChord();
      aiVideoState.musicTimer = setInterval(triggerChord, 3800);
    } catch (e) {}
  }

  function fetchSceneTtsBuffer(text, voice) {
    return new Promise(function (resolve) {
      var clean = String(text || '').trim();
      if (!clean || voice === 'none') {
        resolve(null);
        return;
      }
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(null); }
      }, 12000);

      fetch('/api/creative/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: clean, voice: voice === 'female' ? 'female' : 'male' })
      }).then(function (resp) {
        if (!resp.ok) throw new Error('tts_http_' + resp.status);
        return resp.arrayBuffer();
      }).then(function (arrBuf) {
        var ctx = ensureAiAudioGraph();
        if (!ctx || !arrBuf || arrBuf.byteLength < 64) {
          if (!done) { done = true; clearTimeout(timer); resolve(null); }
          return;
        }
        ctx.decodeAudioData(arrBuf.slice(0), function (decoded) {
          if (!done) { done = true; clearTimeout(timer); resolve(decoded); }
        }, function () {
          if (!done) { done = true; clearTimeout(timer); resolve(null); }
        });
      }).catch(function () {
        if (!done) { done = true; clearTimeout(timer); resolve(null); }
      });
    });
  }

  function speakArabicLine(text) {
    if (!aiVideoState.speechEnabled || aiVideoState.narratorVoice === 'none' || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      var utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'ar-EG';
      utter.rate = 0.96;
      window.speechSynthesis.speak(utter);
    } catch (e) {}
  }

  function playSceneVoiceover(scene) {
    stopAiVoiceover();
    if (!aiVideoState.speechEnabled || aiVideoState.narratorVoice === 'none' || !scene) return;
    if (scene._audioBuffer) {
      try {
        var ctx = ensureAiAudioGraph();
        if (!ctx) return;
        var src = ctx.createBufferSource();
        var gain = ctx.createGain();
        src.buffer = scene._audioBuffer;
        gain.gain.setValueAtTime(1.18, ctx.currentTime);
        src.connect(gain);
        gain.connect(ctx.destination);
        if (aiVideoState.audioDest) gain.connect(aiVideoState.audioDest);
        src.onended = function () {
          if (aiVideoState.activeVoiceSource === src) aiVideoState.activeVoiceSource = null;
        };
        src.start(0);
        aiVideoState.activeVoiceSource = src;
        return;
      } catch (e) {}
    }
    if (scene.narration) speakArabicLine(scene.narration);
  }

  function preloadSvgImage(svgStr) {
    return new Promise(function (resolve) {
      var s = String(svgStr || '').trim();
      if (!s || s.indexOf('<svg') === -1) {
        resolve(null);
        return;
      }
      var settled = false;
      var img = new Image();
      var timer = setTimeout(function () {
        if (!settled) { settled = true; resolve(null); }
      }, 2600);
      img.onload = function () {
        if (!settled) { settled = true; clearTimeout(timer); resolve(img); }
      };
      img.onerror = function () {
        if (!settled) { settled = true; clearTimeout(timer); resolve(null); }
      };
      try {
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
      } catch (e) {
        if (!settled) { settled = true; clearTimeout(timer); resolve(null); }
      }
    });
  }

  function preloadStoryboardMedia(storyboard, includeVoice, voiceChoice, onProgress) {
    var scenes = (storyboard && Array.isArray(storyboard.scenes)) ? storyboard.scenes : [];
    if (!scenes.length) return Promise.resolve();

    var svgPromises = scenes.map(function (sc) {
      return Promise.all([
        preloadSvgImage(sc.svgArtwork).then(function (img) { sc._bgImg = img; }),
        preloadSvgImage(sc.heroSvg).then(function (img) { sc._heroImg = img; })
      ]);
    });

    return Promise.all(svgPromises).then(function () {
      if (typeof onProgress === 'function') onProgress('audio_start', 0, scenes.length);
      if (!includeVoice || voiceChoice === 'none') return;

      var idx = 0;
      function nextTts() {
        if (idx >= scenes.length) return Promise.resolve();
        var cur = idx++;
        var sc = scenes[cur];
        if (typeof onProgress === 'function') onProgress('audio_step', cur + 1, scenes.length);
        return fetchSceneTtsBuffer(sc.narration || sc.headline || '', voiceChoice).then(function (buf) {
          sc._audioBuffer = buf;
          return nextTts();
        });
      }
      return nextTts();
    });
  }

  function computeSceneTimings(scenes, durationModeOrSec) {
    var list = scenes || [];
    if (!list.length) return { total: 30, timings: [] };
    var n = list.length;
    var introPad = 1.6;
    var outroPad = 2.0;

    var naturalDurs = list.map(function (sc, i) {
      var words = String(sc.narration || sc.headline || '').trim().split(/\s+/).filter(Boolean).length;
      var voiceLen = sc._audioBuffer && sc._audioBuffer.duration
        ? (sc._audioBuffer.duration + 1.0)
        : Math.max(5.0, words * 0.48 + 1.3);
      var d = Math.max(4.6, voiceLen);
      if (i === 0) d += introPad * 0.5;
      if (i === n - 1) d += outroPad * 0.5;
      return d;
    });

    var sumNatural = naturalDurs.reduce(function (a, b) { return a + b; }, 0);
    var targetTotal = durationModeOrSec === 'auto'
      ? Math.max(20, Math.round(sumNatural + 1.0))
      : Math.max(15, Number(durationModeOrSec) || 45);

    var scale = targetTotal / Math.max(1, sumNatural);
    var acc = 0;
    var timings = naturalDurs.map(function (nd, i) {
      var d = i === n - 1 ? Math.max(3, targetTotal - acc) : nd * scale;
      var start = acc;
      acc += d;
      return { startSec: start, endSec: acc, durationSec: d };
    });

    return { total: acc, timings: timings };
  }

  function getSceneAtElapsed(elapsed, scenes, timings) {
    if (!scenes || !scenes.length) return { sIdx: 0, timeInScene: 0, sceneDur: 1, localProgress: 0 };
    if (timings && timings.length === scenes.length) {
      for (var i = 0; i < timings.length; i++) {
        if (elapsed < timings[i].endSec || i === timings.length - 1) {
          var tIn = Math.max(0, elapsed - timings[i].startSec);
          var dur = Math.max(0.2, timings[i].durationSec);
          return { sIdx: i, timeInScene: tIn, sceneDur: dur, localProgress: Math.min(1, tIn / dur) };
        }
      }
    }
    var eqDur = (aiVideoState.durationSeconds || 45) / scenes.length;
    var idx = Math.min(scenes.length - 1, Math.floor(elapsed / Math.max(0.2, eqDur)));
    var tIn2 = Math.max(0, elapsed - idx * eqDur);
    return { sIdx: idx, timeInScene: tIn2, sceneDur: eqDur, localProgress: Math.min(1, tIn2 / Math.max(0.2, eqDur)) };
  }

  function drawSceneEnvironment(ctx, scene, W, H, tGlobal) {
    var top = scene.skyTop || '#0b132b';
    var bot = scene.skyBottom || '#1c2541';
    var gnd = scene.groundColor || '#1b4332';

    var sky = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    sky.addColorStop(0, top);
    sky.addColorStop(1, bot);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    var env = scene.environment || 'green_meadow';

    if (env === 'space_cosmos') {
      var neb = ctx.createRadialGradient(W * 0.72, H * 0.28, 20, W * 0.72, H * 0.28, W * 0.45);
      neb.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
      neb.addColorStop(0.5, 'rgba(14, 165, 233, 0.14)');
      neb.addColorStop(1, 'rgba(2, 6, 23, 0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#ffffff';
      for (var i = 0; i < 85; i++) {
        ctx.globalAlpha = 0.25 + 0.75 * Math.abs(Math.sin(tGlobal * 1.4 + i));
        ctx.beginPath();
        ctx.arc((i * 113) % W, (i * 71) % H, (i % 3) * 0.75 + 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Glowing curved planetary horizon
      var planetRim = ctx.createLinearGradient(0, H * 0.74, 0, H);
      planetRim.addColorStop(0, '#1e3a8a');
      planetRim.addColorStop(1, '#020617');
      ctx.fillStyle = planetRim;
      ctx.beginPath();
      ctx.ellipse(W * 0.5, H * 1.25, W * 0.85, H * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.fill();
    } else if (env === 'desert_pyramids') {
      var sunGlow = ctx.createRadialGradient(W * 0.78, H * 0.24, 12, W * 0.78, H * 0.24, 170);
      sunGlow.addColorStop(0, 'rgba(254, 240, 138, 0.85)');
      sunGlow.addColorStop(0.4, 'rgba(251, 146, 60, 0.28)');
      sunGlow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = sunGlow;
      ctx.fillRect(0, 0, W, H);

      // Layered lit + shaded Giza pyramids
      function drawShadedPyramid(cx, baseY, halfW, height, litCol, shadeCol) {
        ctx.fillStyle = litCol;
        ctx.beginPath();
        ctx.moveTo(cx, baseY - height);
        ctx.lineTo(cx - halfW, baseY);
        ctx.lineTo(cx + halfW * 0.14, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shadeCol;
        ctx.beginPath();
        ctx.moveTo(cx, baseY - height);
        ctx.lineTo(cx + halfW * 0.14, baseY);
        ctx.lineTo(cx + halfW, baseY);
        ctx.closePath();
        ctx.fill();
      }
      drawShadedPyramid(W * 0.25, H * 0.72, W * 0.14, H * 0.28, '#eab308', '#92400e');
      drawShadedPyramid(W * 0.52, H * 0.73, W * 0.18, H * 0.36, '#f59e0b', '#78350f');
      drawShadedPyramid(W * 0.76, H * 0.72, W * 0.11, H * 0.22, '#fbbf24', '#9a3412');

      var sand = ctx.createLinearGradient(0, H * 0.66, 0, H);
      sand.addColorStop(0, gnd || '#d97706');
      sand.addColorStop(1, '#78350f');
      ctx.fillStyle = sand;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.7);
      ctx.quadraticCurveTo(W * 0.35, H * 0.64, W * 0.7, H * 0.71);
      ctx.quadraticCurveTo(W * 0.88, H * 0.74, W, H * 0.68);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    } else if (env === 'ocean_sea') {
      var sunSea = ctx.createRadialGradient(W * 0.5, H * 0.56, 10, W * 0.5, H * 0.56, 220);
      sunSea.addColorStop(0, 'rgba(254, 249, 195, 0.8)');
      sunSea.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = sunSea;
      ctx.fillRect(0, 0, W, H);

      var seaGrad = ctx.createLinearGradient(0, H * 0.58, 0, H);
      seaGrad.addColorStop(0, '#0284c7');
      seaGrad.addColorStop(0.45, '#0369a1');
      seaGrad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = seaGrad;
      ctx.fillRect(0, H * 0.58, W, H * 0.42);

      ctx.strokeStyle = 'rgba(224, 242, 254, 0.32)';
      ctx.lineWidth = 2.5;
      for (var wv = 0; wv < 5; wv++) {
        ctx.beginPath();
        var wy = H * (0.64 + wv * 0.075);
        for (var wx = 0; wx <= W; wx += 22) {
          var yy = wy + Math.sin(wx * 0.025 + tGlobal * 2.5 + wv) * 5;
          if (wx === 0) ctx.moveTo(wx, yy); else ctx.lineTo(wx, yy);
        }
        ctx.stroke();
      }
    } else if (env === 'classroom_science' || env === 'lab_tech') {
      var wallGrad = ctx.createLinearGradient(0, 0, 0, H * 0.75);
      wallGrad.addColorStop(0, env === 'lab_tech' ? '#0f172a' : '#1e293b');
      wallGrad.addColorStop(1, env === 'lab_tech' ? '#1e1b4b' : '#334155');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural grid
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (var gx = 0; gx < W; gx += 48) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H * 0.75); ctx.stroke(); }
      for (var gy = 0; gy < H * 0.75; gy += 48) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

      var boardGrad = ctx.createLinearGradient(W * 0.14, H * 0.12, W * 0.86, H * 0.62);
      boardGrad.addColorStop(0, env === 'lab_tech' ? '#0f766e' : '#064e3b');
      boardGrad.addColorStop(1, env === 'lab_tech' ? '#0c4a6e' : '#022c22');
      ctx.fillStyle = boardGrad;
      ctx.beginPath(); ctx.roundRect(W * 0.14, H * 0.12, W * 0.72, H * 0.5, 16); ctx.fill();
      ctx.strokeStyle = env === 'lab_tech' ? '#38bdf8' : '#b45309';
      ctx.lineWidth = 5;
      ctx.stroke();

      var floorGrad = ctx.createLinearGradient(0, H * 0.72, 0, H);
      floorGrad.addColorStop(0, gnd || '#1e293b');
      floorGrad.addColorStop(1, '#090d16');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
    } else if (env === 'night_city') {
      var moonG = ctx.createRadialGradient(W * 0.22, H * 0.2, 8, W * 0.22, H * 0.2, 110);
      moonG.addColorStop(0, 'rgba(254, 249, 195, 0.9)');
      moonG.addColorStop(1, 'rgba(254, 249, 195, 0)');
      ctx.fillStyle = moonG;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
      var bCount = Math.ceil(W / 86);
      for (var bi = 0; bi < bCount; bi++) {
        var bx = bi * 86 + 8;
        var bw = 68;
        var bh = 110 + ((bi * 59) % 150);
        ctx.fillStyle = bi % 2 === 0 ? '#0f172a' : '#1e293b';
        ctx.fillRect(bx, H * 0.72 - bh, bw, bh);
        ctx.fillStyle = 'rgba(253, 224, 71, 0.8)';
        for (var wy2 = H * 0.72 - bh + 14; wy2 < H * 0.7 - 16; wy2 += 24) {
          for (var wx2 = bx + 10; wx2 < bx + bw - 14; wx2 += 16) {
            if ((wx2 + wy2 + bi) % 3 !== 0) ctx.fillRect(wx2, wy2, 7, 11);
          }
        }
      }
    } else {
      // green_meadow or mountain_sunrise — rich layered rolling hills + halo sun
      var sunM = ctx.createRadialGradient(W * 0.78, H * 0.24, 14, W * 0.78, H * 0.24, 180);
      sunM.addColorStop(0, 'rgba(254, 240, 138, 0.82)');
      sunM.addColorStop(0.5, 'rgba(253, 186, 116, 0.22)');
      sunM.addColorStop(1, 'rgba(253, 186, 116, 0)');
      ctx.fillStyle = sunM;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = 'rgba(51, 65, 85, 0.55)';
      ctx.beginPath();
      ctx.moveTo(0, H * 0.7); ctx.quadraticCurveTo(W * 0.22, H * 0.42, W * 0.48, H * 0.68);
      ctx.quadraticCurveTo(W * 0.74, H * 0.36, W, H * 0.66);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

      var hillGrad = ctx.createLinearGradient(0, H * 0.62, 0, H);
      hillGrad.addColorStop(0, gnd || '#16a34a');
      hillGrad.addColorStop(1, '#064e3b');
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.68);
      ctx.quadraticCurveTo(W * 0.3, H * 0.59, W * 0.65, H * 0.69);
      ctx.quadraticCurveTo(W * 0.85, H * 0.73, W, H * 0.65);
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
    }
  }

  function drawSceneElement(ctx, el, progress, W, H, tGlobal) {
    var p = Math.max(0, Math.min(1, progress));
    var ease = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    var x = ((el.startX != null ? el.startX : 0.2) + ((el.endX != null ? el.endX : 0.7) - (el.startX != null ? el.startX : 0.2)) * ease) * W;
    var y = ((el.startY != null ? el.startY : 0.5) + ((el.endY != null ? el.endY : 0.5) - (el.startY != null ? el.startY : 0.5)) * ease) * H;
    var sc = Math.max(0.55, Math.min(2.1, Number(el.scale) || 1.1));
    var rot = 0;

    if (el.motion === 'bounce') y -= Math.abs(Math.sin(tGlobal * 3.6)) * 24;
    else if (el.motion === 'float' || el.motion === 'fly') y += Math.sin(tGlobal * 2.5 + x * 0.01) * 12;
    else if (el.motion === 'swim') { x += Math.sin(tGlobal * 2) * 10; y += Math.cos(tGlobal * 2.8) * 8; }
    else if (el.motion === 'orbit') { x += Math.cos(tGlobal * 1.8) * 32; y += Math.sin(tGlobal * 1.8) * 18; }
    else if (el.motion === 'pulse') sc *= 1 + Math.sin(tGlobal * 3.2) * 0.08;
    else if (el.motion === 'spin') rot = tGlobal * 1.6;

    var col = el.color || '#facc15';
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(sc, sc);
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 14;

    var type = el.type || 'star';
    if (type === 'user_art' && aiVideoState.userImg && aiVideoState.userImg.complete) {
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath(); ctx.roundRect(-72, -56, 144, 112, 14); ctx.fill();
      ctx.drawImage(aiVideoState.userImg, -66, -50, 132, 100);
    } else if (type === 'sun') {
      var sg = ctx.createRadialGradient(0, 0, 6, 0, 0, 40);
      sg.addColorStop(0, '#fef9c3'); sg.addColorStop(0.7, col); sg.addColorStop(1, '#f59e0b');
      ctx.fillStyle = sg; ctx.shadowColor = col; ctx.shadowBlur = 28;
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'moon') {
      ctx.fillStyle = col || '#fef08a';
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.beginPath(); ctx.arc(11, -6, 23, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'planet' || type === 'globe') {
      var pg = ctx.createRadialGradient(-10, -12, 5, 0, 0, 36);
      pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.35, col); pg.addColorStop(1, '#1e293b');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(0, 0, 56, 14, -0.28, 0, Math.PI * 2); ctx.stroke();
    } else if (type === 'rocket') {
      ctx.fillStyle = col || '#ef4444';
      ctx.beginPath(); ctx.moveTo(0, -44); ctx.lineTo(18, -8); ctx.lineTo(-18, -8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.roundRect(-14, -10, 28, 38, 6); ctx.fill();
      ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(0, 5, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = col || '#ef4444';
      ctx.beginPath(); ctx.moveTo(-14, 16); ctx.lineTo(-26, 30); ctx.lineTo(-14, 28); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(26, 30); ctx.lineTo(14, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(-9, 28); ctx.lineTo(0, 48 + Math.sin(tGlobal * 24) * 6); ctx.lineTo(9, 28); ctx.closePath(); ctx.fill();
    } else if (type === 'cloud') {
      ctx.fillStyle = col || 'rgba(255,255,255,0.92)';
      ctx.beginPath();
      ctx.arc(-22, 5, 21, 0, Math.PI * 2);
      ctx.arc(4, -7, 26, 0, Math.PI * 2);
      ctx.arc(28, 6, 19, 0, Math.PI * 2);
      ctx.fill();
    } else if (type === 'tree' || type === 'palm') {
      ctx.fillStyle = '#78350f'; ctx.fillRect(-7, -2, 14, 42);
      ctx.fillStyle = col || '#16a34a';
      ctx.beginPath(); ctx.arc(0, -18, 29, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.beginPath(); ctx.arc(-10, -24, 18, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'house' || type === 'castle') {
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(-32, -10, 64, 46, 6); ctx.fill();
      ctx.fillStyle = col || '#dc2626';
      ctx.beginPath(); ctx.moveTo(-38, -10); ctx.lineTo(0, -44); ctx.lineTo(38, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#78350f'; ctx.fillRect(-9, 10, 18, 26);
    } else if (type === 'car' || type === 'bus') {
      ctx.fillStyle = col || '#f59e0b';
      ctx.beginPath(); ctx.roundRect(-44, -18, 88, 34, 10); ctx.fill();
      ctx.fillStyle = '#bae6fd'; ctx.fillRect(-26, -13, 22, 14); ctx.fillRect(4, -13, 22, 14);
      ctx.fillStyle = '#0f172a';
      ctx.beginPath(); ctx.arc(-22, 18, 10, 0, Math.PI * 2); ctx.arc(22, 18, 10, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'sailboat') {
      ctx.fillStyle = '#78350f';
      ctx.beginPath(); ctx.moveTo(-40, 10); ctx.lineTo(40, 10); ctx.lineTo(24, 28); ctx.lineTo(-24, 28); ctx.closePath(); ctx.fill();
      ctx.fillStyle = col || '#f8fafc';
      ctx.beginPath(); ctx.moveTo(-2, 8); ctx.lineTo(-2, -40); ctx.lineTo(32, 8); ctx.closePath(); ctx.fill();
    } else if (type === 'atom') {
      ctx.strokeStyle = col || '#38bdf8'; ctx.lineWidth = 3.2;
      for (var a = 0; a < 3; a++) {
        ctx.save(); ctx.rotate((a * Math.PI) / 3);
        ctx.beginPath(); ctx.ellipse(0, 0, 38, 13, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'bird') {
      var flap = Math.sin(tGlobal * 8) * 10;
      ctx.strokeStyle = col || '#ffffff'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-26, -flap); ctx.quadraticCurveTo(-12, -16, 0, 0);
      ctx.quadraticCurveTo(12, -16, 26, -flap);
      ctx.stroke();
    } else if (type === 'butterfly') {
      var wingScale = 0.55 + 0.45 * Math.abs(Math.cos(tGlobal * 7));
      ctx.save(); ctx.scale(wingScale, 1);
      ctx.fillStyle = col || '#f472b6';
      ctx.beginPath(); ctx.ellipse(-16, -8, 16, 12, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(16, -8, 16, 12, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a855f7';
      ctx.beginPath(); ctx.ellipse(-12, 10, 11, 9, 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(12, 10, 11, 9, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1e293b'; ctx.fillRect(-2, -16, 4, 32);
    } else if (type === 'fish') {
      ctx.fillStyle = col || '#38bdf8';
      ctx.beginPath(); ctx.ellipse(0, 0, 30, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(-42, -14); ctx.lineTo(-42, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(14, -4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(15, -4, 2, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'book') {
      ctx.fillStyle = col || '#1e40af';
      ctx.beginPath(); ctx.roundRect(-36, -24, 72, 48, 8); ctx.fill();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath(); ctx.roundRect(-30, -18, 28, 36, 4); ctx.fill();
      ctx.beginPath(); ctx.roundRect(2, -18, 28, 36, 4); ctx.fill();
      ctx.fillStyle = '#dc2626'; ctx.fillRect(10, -18, 6, 42);
    } else if (type === 'robot' || type === 'astronaut') {
      ctx.fillStyle = type === 'astronaut' ? '#f8fafc' : (col || '#64748b');
      ctx.beginPath(); ctx.roundRect(-24, -26, 48, 42, 14); ctx.fill();
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath(); ctx.roundRect(-16, -16, 32, 18, 8); ctx.fill();
      ctx.fillStyle = '#e0f2fe';
      ctx.beginPath(); ctx.arc(-6, -7, 3.5, 0, Math.PI * 2); ctx.arc(6, -7, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = type === 'astronaut' ? '#e2e8f0' : '#475569';
      ctx.beginPath(); ctx.roundRect(-18, 18, 36, 26, 8); ctx.fill();
    } else if (type === 'flower') {
      ctx.fillStyle = '#16a34a'; ctx.fillRect(-3, 0, 6, 36);
      ctx.fillStyle = col || '#f43f5e';
      for (var pf = 0; pf < 6; pf++) {
        ctx.save(); ctx.rotate((pf * Math.PI) / 3);
        ctx.beginPath(); ctx.ellipse(0, -16, 8, 14, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    } else if (type === 'heart') {
      ctx.fillStyle = col || '#ef4444';
      ctx.beginPath();
      ctx.moveTo(0, 22);
      ctx.bezierCurveTo(-36, -2, -32, -30, 0, -12);
      ctx.bezierCurveTo(32, -30, 36, -2, 0, 22);
      ctx.fill();
    } else if (type === 'pyramid') {
      ctx.fillStyle = col || '#eab308';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(-38, 26); ctx.lineTo(8, 26); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#92400e';
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(8, 26); ctx.lineTo(38, 26); ctx.closePath(); ctx.fill();
    } else {
      // Crisp golden bevelled vector star (default — zero emojis)
      ctx.fillStyle = col || '#facc15';
      ctx.shadowColor = col || '#facc15';
      ctx.shadowBlur = 18;
      drawStarPath(ctx, 0, 0, 28, 12);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawSceneWeather(ctx, weather, W, H, dt) {
    if (!weather || weather === 'none') return;
    ctx.save();
    aiVideoState.particles.forEach(function (p) {
      if (weather === 'rain') {
        p.y += p.v * 3 * dt;
        if (p.y > H) { p.y = -12; p.x = Math.random() * W; }
        ctx.strokeStyle = 'rgba(186,230,253,0.65)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 5, p.y + 16); ctx.stroke();
      } else if (weather === 'snow') {
        p.y += p.v * 0.65 * dt;
        if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (weather === 'bubbles') {
        p.y -= p.v * 0.75 * dt;
        if (p.y < -16) { p.y = H + 12; p.x = Math.random() * W; }
        ctx.strokeStyle = 'rgba(186,230,253,0.75)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.1, 0, Math.PI * 2); ctx.stroke();
      } else if (weather === 'leaves') {
        p.y += p.v * 0.7 * dt;
        p.x += Math.sin(p.y * 0.02 + p.phase) * 1.1;
        if (p.y > H) { p.y = -15; p.x = Math.random() * W; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase + p.y * 0.015);
        ctx.fillStyle = 'rgba(74, 222, 128, 0.78)';
        ctx.beginPath(); ctx.ellipse(0, 0, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (weather === 'sunbeams') {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.045)';
        ctx.beginPath();
        ctx.moveTo(W * 0.85, 0); ctx.lineTo(W * 0.35, H); ctx.lineTo(W * 0.65, H); ctx.closePath(); ctx.fill();
      } else {
        p.phase += dt * 2.6;
        ctx.globalAlpha = 0.18 + 0.65 * Math.abs(Math.sin(p.phase));
        ctx.fillStyle = '#fde047';
        drawStarPath(ctx, p.x, p.y, p.r * 1.8, p.r * 0.7);
        ctx.fill();
      }
    });
    ctx.restore();
  }

  function getCanvasDimsForAspect(aspect) {
    if (aspect === '9:16') return { w: 720, h: 1280 };
    if (aspect === '1:1') return { w: 900, h: 900 };
    return { w: 1280, h: 720 };
  }

  function wrapArabicLines(ctx, text, maxWidth, maxLines) {
    var words = String(text || '').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    var lines = [];
    var current = words[0];
    for (var i = 1; i < words.length; i++) {
      var testLine = current + ' ' + words[i];
      if (ctx.measureText(testLine).width <= maxWidth) {
        current = testLine;
      } else {
        lines.push(current);
        current = words[i];
        if (lines.length >= maxLines - 1) {
          var rest = words.slice(i + 1).join(' ');
          if (rest) current = (current + ' ' + rest).slice(0, 74) + '...';
          break;
        }
      }
    }
    lines.push(current);
    return lines.slice(0, maxLines);
  }

  function getStyleAccentPalette(stylePreset) {
    var map = {
      cinematic: { accent: '#f59e0b', badgeBg: 'rgba(15, 23, 42, 0.76)', tint: 'rgba(245, 158, 11, 0.04)' },
      educational: { accent: '#10b981', badgeBg: 'rgba(6, 78, 59, 0.80)', tint: 'rgba(16, 185, 129, 0.04)' },
      cartoon: { accent: '#ec4899', badgeBg: 'rgba(88, 28, 135, 0.76)', tint: 'rgba(236, 72, 153, 0.04)' },
      space: { accent: '#38bdf8', badgeBg: 'rgba(15, 23, 42, 0.80)', tint: 'rgba(56, 189, 248, 0.05)' },
      news: { accent: '#ef4444', badgeBg: 'rgba(127, 29, 29, 0.84)', tint: 'rgba(15, 23, 42, 0.04)' }
    };
    return map[stylePreset] || map.cinematic;
  }

  function drawKenBurnsImage(ctx, imgObj, W, H, cam, progress, isFullCover) {
    if (!imgObj || !imgObj.complete || imgObj.naturalWidth <= 0) return;

    if (!isFullCover) {
      ctx.save();
      ctx.filter = 'blur(26px) brightness(0.55) saturate(1.25)';
      var bgScale = Math.max(W / imgObj.naturalWidth, H / imgObj.naturalHeight) * 1.12;
      var bw = imgObj.naturalWidth * bgScale;
      var bh = imgObj.naturalHeight * bgScale;
      ctx.drawImage(imgObj, (W - bw) / 2, (H - bh) / 2, bw, bh);
      ctx.restore();
    }

    var zoom = 1;
    var panX = 0;
    var panY = 0;
    if (cam === 'zoom_in') zoom = 1.0 + progress * 0.12;
    else if (cam === 'zoom_out') zoom = 1.13 - progress * 0.12;
    else if (cam === 'pan_left') { zoom = 1.08; panX = (0.5 - progress) * W * 0.065; }
    else if (cam === 'pan_right') { zoom = 1.08; panX = (progress - 0.5) * W * 0.065; }
    else if (cam === 'diagonal_drift') { zoom = 1.04 + progress * 0.09; panX = (progress - 0.5) * W * 0.05; panY = (0.5 - progress) * H * 0.04; }

    var fitCover = Math.max(W / imgObj.naturalWidth, H / imgObj.naturalHeight);
    var fitContain = Math.min((W * 0.92) / imgObj.naturalWidth, (H * 0.82) / imgObj.naturalHeight);
    var aspectDiff = isFullCover ? 0 : Math.abs((imgObj.naturalWidth / imgObj.naturalHeight) - (W / H));
    var baseScale = aspectDiff > 0.55 ? fitContain : fitCover;

    var dw = imgObj.naturalWidth * baseScale;
    var dh = imgObj.naturalHeight * baseScale;

    ctx.save();
    ctx.translate(W / 2 + panX, H / 2 + panY);
    ctx.scale(zoom, zoom);
    if (!isFullCover && aspectDiff > 0.55) {
      ctx.shadowColor = 'rgba(0,0,0,0.48)';
      ctx.shadowBlur = 32;
      ctx.beginPath();
      ctx.roundRect(-dw / 2, -dh / 2, dw, dh, 18);
      ctx.clip();
    }
    ctx.drawImage(imgObj, -dw / 2, -dh / 2, dw, dh);
    ctx.restore();
  }

  function renderSingleSceneLayer(ctx, W, H, scene, sIdx, localProgress, tGlobal, dt, photosList, userArtImg, particlesArr, stylePreset) {
    var photoItem = null;
    if (photosList && photosList.length > 0) {
      var pIdx = (typeof scene.imageIndex === 'number' && scene.imageIndex >= 0 && scene.imageIndex < photosList.length)
        ? scene.imageIndex
        : (sIdx % photosList.length);
      photoItem = photosList[pIdx] && photosList[pIdx].imgObj;
    }

    ctx.save();
    ctx.clearRect(0, 0, W, H);
    var cam = scene.camera || 'zoom_in';
    var hasCustomBg = Boolean(scene._bgImg && scene._bgImg.complete && scene._bgImg.naturalWidth > 0);

    if (photoItem && photoItem.complete && photoItem.naturalWidth > 0) {
      drawKenBurnsImage(ctx, photoItem, W, H, cam, localProgress, false);
    } else if (hasCustomBg) {
      drawKenBurnsImage(ctx, scene._bgImg, W, H, cam, localProgress, true);

      // Independent 3D Parallax Foreground Hero Vector Subject (if provided by AI Director)
      if (scene._heroImg && scene._heroImg.complete && scene._heroImg.naturalWidth > 0) {
        var heroMaxSide = Math.min(W, H) * 0.48;
        var heroScale = Math.min(heroMaxSide / scene._heroImg.naturalWidth, heroMaxSide / scene._heroImg.naturalHeight);
        var hw = scene._heroImg.naturalWidth * heroScale;
        var hh = scene._heroImg.naturalHeight * heroScale;
        var floatX = Math.sin(tGlobal * 0.9 + sIdx) * (W * 0.018);
        var floatY = Math.cos(tGlobal * 1.4 + sIdx) * (H * 0.018);
        var driftScale = 0.98 + Math.sin(localProgress * Math.PI) * 0.05;

        ctx.save();
        ctx.translate(W * 0.38 + floatX, H * 0.44 + floatY);
        ctx.scale(driftScale, driftScale);
        ctx.shadowColor = 'rgba(0,0,0,0.42)';
        ctx.shadowBlur = 24;
        ctx.drawImage(scene._heroImg, -hw / 2, -hh / 2, hw, hh);
        ctx.restore();
      }
    } else {
      var zoom = 1;
      var panX = 0;
      var panY = 0;
      if (cam === 'zoom_in') zoom = 1 + localProgress * 0.09;
      else if (cam === 'zoom_out') zoom = 1.09 - localProgress * 0.09;
      else if (cam === 'pan_left') { zoom = 1.05; panX = -localProgress * 28; }
      else if (cam === 'pan_right') { zoom = 1.05; panX = localProgress * 28; }
      else if (cam === 'diagonal_drift') { zoom = 1.03 + localProgress * 0.07; panX = (localProgress - 0.5) * 24; panY = (0.5 - localProgress) * 14; }

      ctx.translate(W / 2 + panX, H / 2 + panY);
      ctx.scale(zoom, zoom);
      ctx.translate(-W / 2, -H / 2);
      drawSceneEnvironment(ctx, scene, W, H, tGlobal);

      var savedUserImg = aiVideoState.userImg;
      aiVideoState.userImg = userArtImg;
      (scene.elements || []).forEach(function (el) {
        drawSceneElement(ctx, el, localProgress, W, H, tGlobal);
      });
      aiVideoState.userImg = savedUserImg;
    }

    // Optional user drawing stamp overlay when requested on top of photo/AI background
    if ((photoItem || hasCustomBg) && userArtImg && userArtImg.complete) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = 'rgba(15,23,42,0.72)';
      ctx.beginPath(); ctx.roundRect(22, 74, 134, 96, 12); ctx.fill();
      ctx.drawImage(userArtImg, 28, 80, 122, 84);
      ctx.restore();
    }

    // Atmospheric subtle weather particles
    var savedParts = aiVideoState.particles;
    aiVideoState.particles = particlesArr;
    drawSceneWeather(ctx, scene.weather, W, H, dt);
    aiVideoState.particles = savedParts;
    ctx.restore();

    // Soft cinematic color grading & vignette polish
    var pal = getStyleAccentPalette(stylePreset);
    ctx.save();
    var vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.34, W / 2, H / 2, Math.max(W, H) * 0.74);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(2, 6, 23, 0.36)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal.tint;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  function renderProHudOverlays(ctx, W, H, scene, sIdx, scenesLen, storyboard, elapsed, totalDur, stylePreset, showHonors, localProgress) {
    var pal = getStyleAccentPalette(stylePreset);
    var scaleRatio = Math.min(W, H) / 720;
    var fontBase = Math.max(17, Math.round(26 * Math.max(0.84, scaleRatio)));
    var lp = typeof localProgress === 'number' ? localProgress : 0.5;

    // 1. Sleek Top-Right Documentary Chapter Badge (Strict RTL)
    ctx.save();
    ctx.direction = 'rtl';
    var headlineText = (scene.headline || scene.title || ('المشهد ' + (sIdx + 1))).slice(0, 38);
    var chapterLabel = 'المشهد ' + (sIdx + 1) + ' من ' + scenesLen + '  |  ' + headlineText;
    ctx.font = 'bold ' + Math.round(fontBase * 0.72) + 'px Cairo, sans-serif';
    var badgeW = Math.min(W - 44, ctx.measureText(chapterLabel).width + 44);
    ctx.fillStyle = pal.badgeBg;
    ctx.beginPath();
    ctx.roundRect(W - badgeW - 22, 20, badgeW, 40, 10);
    ctx.fill();
    ctx.fillStyle = pal.accent;
    ctx.beginPath();
    ctx.roundRect(W - 27, 25, 4, 30, 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(chapterLabel, W - 36, 41);

    // Optional Honors Seal only when toggled on by eligible user
    if (showHonors) {
      ctx.fillStyle = 'rgba(120, 53, 15, 0.86)';
      ctx.beginPath(); ctx.roundRect(22, 20, 174, 36, 10); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.font = 'bold 14px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('وسام المتفوقين VIP', 109, 39);
    }
    ctx.restore();

    // 2. Animated Glass Key-Point / Fact Card (Makes topic crystal-clear!)
    var kp = String(scene.keyPoint || '').trim();
    if (kp && elapsed >= 1.8 && elapsed <= Math.max(2, totalDur - 2.0)) {
      var kpAlpha = 1;
      if (lp < 0.14) kpAlpha = Math.max(0, lp / 0.14);
      else if (lp > 0.88) kpAlpha = Math.max(0, (1 - lp) / 0.12);

      if (kpAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = kpAlpha;
        ctx.direction = 'rtl';
        ctx.font = 'bold ' + Math.round(fontBase * 0.78) + 'px Cairo, sans-serif';
        var kpLabel = 'نقطة رئيسية: ' + kp.slice(0, 44);
        var kpW = Math.min(W * 0.62, ctx.measureText(kpLabel).width + 44);
        var slideOffset = (1 - Math.min(1, lp / 0.14)) * 28;
        var boxX = W - kpW - 22 + slideOffset;
        var boxY = 74;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
        ctx.shadowColor = 'rgba(0,0,0,0.35)';
        ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.roundRect(boxX, boxY, kpW, 44, 10); ctx.fill();

        ctx.shadowBlur = 0;
        ctx.fillStyle = pal.accent;
        ctx.beginPath(); ctx.roundRect(boxX + kpW - 5, boxY + 7, 4, 30, 2); ctx.fill();

        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(kpLabel, boxX + kpW - 16, boxY + 23);
        ctx.restore();
      }
    }

    // 3. Large Readable Bottom Documentary Subtitles (Strict RTL + Dark Scrim)
    ctx.save();
    ctx.direction = 'rtl';
    ctx.font = 'bold ' + fontBase + 'px Cairo, sans-serif';
    var lines = wrapArabicLines(ctx, scene.narration || scene.title || '', W * 0.86, 2);
    var lineH = Math.round(fontBase * 1.45);
    var barH = lines.length > 1 ? (lineH * 2 + 28) : (lineH + 26);

    var grad = ctx.createLinearGradient(0, H - barH - 46, 0, H);
    grad.addColorStop(0, 'rgba(2, 6, 23, 0)');
    grad.addColorStop(0.28, 'rgba(2, 6, 23, 0.74)');
    grad.addColorStop(1, 'rgba(2, 6, 23, 0.93)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, H - barH - 46, W, barH + 46);

    // Ultra-slim accent timeline bar
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, H - 5, W, 5);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(0, H - 5, W * Math.min(1, elapsed / Math.max(1, totalDur)), 5);

    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 8;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (lines.length === 1) {
      ctx.fillText(lines[0], W / 2, H - barH / 2 - 4);
    } else if (lines.length >= 2) {
      ctx.fillText(lines[0], W / 2, H - barH + lineH * 0.72);
      ctx.fillText(lines[1], W / 2, H - barH + lineH * 1.72);
    }
    ctx.restore();

    // 4. Clean 1.9s Cinematic Intro Card & 1.9s Outro Card (No boxy borders!)
    if (elapsed < 1.9) {
      var introAlpha = elapsed < 1.25 ? 1 : Math.max(0, 1 - (elapsed - 1.25) / 0.65);
      ctx.save();
      ctx.globalAlpha = introAlpha;
      ctx.direction = 'rtl';
      var ig = ctx.createLinearGradient(0, 0, W, H);
      ig.addColorStop(0, '#090d1f');
      ig.addColorStop(1, '#1e293b');
      ctx.fillStyle = ig;
      ctx.fillRect(0, 0, W, H);

      var glowIntro = ctx.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, W * 0.42);
      glowIntro.addColorStop(0, pal.tint);
      glowIntro.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowIntro;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.roundRect(W / 2 - 48, H * 0.34, 96, 4, 2); ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold ' + Math.round(fontBase * 1.65) + 'px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      var titleLines = wrapArabicLines(ctx, (storyboard && storyboard.title) || 'عرض إبداعي', W * 0.8, 2);
      titleLines.forEach(function (tl, li) {
        ctx.fillText(tl, W / 2, H * 0.46 + li * (fontBase * 2.0));
      });

      if (storyboard && storyboard.summary) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 ' + Math.round(fontBase * 0.82) + 'px Cairo, sans-serif';
        ctx.fillText(String(storyboard.summary).slice(0, 70), W / 2, H * 0.66);
      }

      if (showHonors && window.currentUser && window.currentUser.name) {
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold ' + Math.round(fontBase * 0.78) + 'px Cairo, sans-serif';
        ctx.fillText('إهداء للمتفوق: ' + window.currentUser.name, W / 2, H * 0.76);
      }
      ctx.restore();
    } else if (totalDur > 8 && elapsed > totalDur - 1.9) {
      var outroAlpha = Math.min(1, (elapsed - (totalDur - 1.9)) / 0.65);
      ctx.save();
      ctx.globalAlpha = outroAlpha;
      ctx.direction = 'rtl';
      var og = ctx.createLinearGradient(0, 0, W, H);
      og.addColorStop(0, '#0f172a');
      og.addColorStop(1, '#064e3b');
      ctx.fillStyle = og;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold ' + Math.round(fontBase * 1.4) + 'px Cairo, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('شكراً للمشاهدة', W / 2, H * 0.44);

      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.roundRect(W / 2 - 44, H * 0.51, 88, 4, 2); ctx.fill();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 ' + Math.round(fontBase * 0.85) + 'px Cairo, sans-serif';
      ctx.fillText('تم الإنتاج عبر استوديو الإبداع • منصة الأستاذ حافظ التعليمية', W / 2, H * 0.59);
      ctx.restore();
    }
  }

  function compositeSceneTransition(mainCtx, bufA, bufB, transType, t) {
    var W = bufA.width;
    var H = bufA.height;
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    mainCtx.clearRect(0, 0, W, H);

    if (transType === 'slide') {
      mainCtx.drawImage(bufA, -W * e, 0, W, H);
      mainCtx.drawImage(bufB, W * (1 - e), 0, W, H);
    } else if (transType === 'wipe') {
      mainCtx.drawImage(bufA, 0, 0, W, H);
      mainCtx.save();
      mainCtx.beginPath();
      mainCtx.rect(0, 0, W * e, H);
      mainCtx.clip();
      mainCtx.drawImage(bufB, 0, 0, W, H);
      mainCtx.restore();
    } else if (transType === 'zoom') {
      mainCtx.save();
      mainCtx.globalAlpha = 1 - e;
      mainCtx.translate(W / 2, H / 2);
      mainCtx.scale(1 + e * 0.14, 1 + e * 0.14);
      mainCtx.drawImage(bufA, -W / 2, -H / 2, W, H);
      mainCtx.restore();
      mainCtx.save();
      mainCtx.globalAlpha = e;
      mainCtx.drawImage(bufB, 0, 0, W, H);
      mainCtx.restore();
    } else {
      mainCtx.drawImage(bufA, 0, 0, W, H);
      mainCtx.save();
      mainCtx.globalAlpha = e;
      mainCtx.drawImage(bufB, 0, 0, W, H);
      mainCtx.restore();
    }
  }

  function jumpToAiScene(idx) {
    if (!aiVideoState.storyboard || !aiVideoState.storyboard.scenes || !aiVideoState.storyboard.scenes.length) return;
    var scenes = aiVideoState.storyboard.scenes;
    var safeIdx = Math.max(0, Math.min(scenes.length - 1, idx));
    if (aiVideoState.sceneTimings && aiVideoState.sceneTimings[safeIdx]) {
      aiVideoState.elapsed = aiVideoState.sceneTimings[safeIdx].startSec;
    } else {
      aiVideoState.elapsed = (safeIdx / scenes.length) * (aiVideoState.durationSeconds || 45);
    }
    aiVideoState.lastSpokenScene = -1;
    aiVideoState.paused = false;
    var playBtn = document.getElementById('csAiPlayPauseBtn');
    if (playBtn) playBtn.textContent = '⏸ إيقاف مؤقت';
    startAiMusic(aiVideoState.storyboard.musicMood);
  }

  function startAiStoryboardPlayback() {
    cancelAnimationFrame(aiVideoState.raf);
    var cv = document.getElementById('csAiVideoCanvas');
    if (!cv || !aiVideoState.storyboard || !aiVideoState.storyboard.scenes || !aiVideoState.storyboard.scenes.length) return;

    var dims = getCanvasDimsForAspect(aiVideoState.aspectRatio);
    if (cv.width !== dims.w || cv.height !== dims.h) {
      cv.width = dims.w;
      cv.height = dims.h;
    }
    var stageWrap = document.getElementById('csAiStageWrap');
    if (stageWrap) stageWrap.setAttribute('data-aspect', aiVideoState.aspectRatio);

    var ctx = cv.getContext('2d');
    var W = cv.width;
    var H = cv.height;

    if (!aiVideoState.bufA) aiVideoState.bufA = document.createElement('canvas');
    if (!aiVideoState.bufB) aiVideoState.bufB = document.createElement('canvas');
    aiVideoState.bufA.width = W; aiVideoState.bufA.height = H;
    aiVideoState.bufB.width = W; aiVideoState.bufB.height = H;

    if (aiVideoState.includeDrawing) {
      var dc = bridge().getCanvas && bridge().getCanvas();
      if (dc) {
        var img = new Image();
        img.src = dc.toDataURL('image/png');
        aiVideoState.userImg = img;
      }
    } else {
      aiVideoState.userImg = null;
    }

    aiVideoState.particles = [];
    for (var i = 0; i < 42; i++) {
      aiVideoState.particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 1.8 + Math.random() * 3.5,
        v: 35 + Math.random() * 55,
        phase: Math.random() * Math.PI * 2
      });
    }

    aiVideoState.playing = true;
    aiVideoState.paused = false;
    aiVideoState.lastSpokenScene = -1;
    aiVideoState.lastTs = performance.now();
    startAiMusic(aiVideoState.storyboard.musicMood);

    var transDur = 0.72;

    function tick(now) {
      if (activeTab !== 'aivideo') return;
      var dt = Math.min(0.05, (now - aiVideoState.lastTs) / 1000);
      aiVideoState.lastTs = now;

      if (aiVideoState.playing && !aiVideoState.paused) {
        aiVideoState.elapsed += dt;
        if (aiVideoState.elapsed >= aiVideoState.durationSeconds) {
          aiVideoState.elapsed = aiVideoState.durationSeconds;
          aiVideoState.paused = true;
          stopAiMusic();
          stopAiVoiceover();
          var playBtn = document.getElementById('csAiPlayPauseBtn');
          if (playBtn) playBtn.textContent = '🔄 إعادة التشغيل';
        }
      }

      var scenes = aiVideoState.storyboard.scenes;
      var info = getSceneAtElapsed(aiVideoState.elapsed, scenes, aiVideoState.sceneTimings);
      var sIdx = info.sIdx;
      var timeInScene = info.timeInScene;
      var sceneDur = info.sceneDur;
      var localProgress = info.localProgress;
      var scene = scenes[sIdx];

      if (sIdx !== aiVideoState.lastSpokenScene && !aiVideoState.paused && aiVideoState.playing) {
        // Slight guard during first 0.5s of Intro so voice starts gracefully
        if (!(sIdx === 0 && aiVideoState.elapsed < 0.75)) {
          aiVideoState.lastSpokenScene = sIdx;
          playSceneVoiceover(scene);
          var subEl = document.getElementById('csAiSubtitle');
          if (subEl) subEl.textContent = scene.narration || scene.title || '';
          document.querySelectorAll('[data-scene-jump]').forEach(function (b) {
            b.classList.toggle('is-active', parseInt(b.getAttribute('data-scene-jump'), 10) === sIdx);
          });
        }
      }

      var photos = (aiVideoState.visualMode === 'image_to_video' || aiVideoState.visualMode === 'hybrid')
        ? aiVideoState.uploadedPhotos
        : [];

      if (sIdx > 0 && timeInScene < transDur && sceneDur > transDur * 1.4) {
        var ctxA = aiVideoState.bufA.getContext('2d');
        var ctxB = aiVideoState.bufB.getContext('2d');
        renderSingleSceneLayer(ctxA, W, H, scenes[sIdx - 1], sIdx - 1, 1, aiVideoState.elapsed, 0, photos, aiVideoState.userImg, aiVideoState.particles, aiVideoState.stylePreset);
        renderSingleSceneLayer(ctxB, W, H, scene, sIdx, localProgress, aiVideoState.elapsed, dt, photos, aiVideoState.userImg, aiVideoState.particles, aiVideoState.stylePreset);
        compositeSceneTransition(ctx, aiVideoState.bufA, aiVideoState.bufB, scene.transition || 'crossfade', timeInScene / transDur);
      } else {
        renderSingleSceneLayer(ctx, W, H, scene, sIdx, localProgress, aiVideoState.elapsed, dt, photos, aiVideoState.userImg, aiVideoState.particles, aiVideoState.stylePreset);
      }

      var showHonors = Boolean(aiVideoState.honorsBadge && isHonorsEligibleUser());
      renderProHudOverlays(ctx, W, H, scene, sIdx, scenes.length, aiVideoState.storyboard, aiVideoState.elapsed, aiVideoState.durationSeconds, aiVideoState.stylePreset, showHonors, localProgress);

      var timeLabel = document.getElementById('csAiTimeLabel');
      var progFill = document.getElementById('csAiProgressFill');
      if (timeLabel) timeLabel.textContent = formatSec(aiVideoState.elapsed) + ' / ' + formatSec(aiVideoState.durationSeconds);
      if (progFill) progFill.style.width = ((aiVideoState.elapsed / Math.max(1, aiVideoState.durationSeconds)) * 100).toFixed(1) + '%';

      aiVideoState.raf = requestAnimationFrame(tick);
    }

    aiVideoState.raf = requestAnimationFrame(tick);
  }

  function buildOfflineFallbackStoryboard(prompt, durationSeconds, photoCount, includeDrawing, stylePreset) {
    var envs = stylePreset === 'space'
      ? ['space_cosmos', 'night_city', 'lab_tech', 'space_cosmos']
      : ['mountain_sunrise', 'green_meadow', 'classroom_science', 'ocean_sea', 'desert_pyramids'];
    var cams = ['zoom_in', 'pan_right', 'diagonal_drift', 'zoom_out', 'pan_left'];
    var trans = ['crossfade', 'slide', 'zoom', 'wipe'];
    var count = Math.max(photoCount || 0, durationSeconds <= 30 ? 4 : 5);
    var scenes = [];
    var topic = (prompt || 'رحلة معرفية مشوقة').slice(0, 42);
    for (var i = 0; i < count; i++) {
      var elem = includeDrawing ? 'user_art' : (stylePreset === 'space' ? (i % 2 === 0 ? 'rocket' : 'planet') : (i % 2 === 0 ? 'book' : 'sun'));
      scenes.push({
        title: 'المشهد ' + (i + 1),
        headline: i === 0 ? 'بداية الرحلة' : ('محطة ' + (i + 1)),
        keyPoint: i === 0 ? ('مقدمة حول ' + topic.slice(0, 22)) : ('تفصيل بصري للمحطة ' + (i + 1)),
        narration: i === 0
          ? ('أهلاً بكم في عرض: ' + topic + '، حيث نستعرض معاً أهم المحطات البصرية والمعلومات المبسطة خطوة بخطوة.')
          : ('في المشهد ' + (i + 1) + ': نواصل استكشاف تفاصيل ' + topic + ' بأسلوب علمي وبصري واضح وممتع.'),
        environment: envs[i % envs.length],
        skyTop: stylePreset === 'space' ? '#090d24' : '#0c4a6e',
        skyBottom: stylePreset === 'space' ? '#1e1b4b' : '#38bdf8',
        groundColor: '#15803d',
        weather: stylePreset === 'cartoon' ? 'sparkles' : 'sunbeams',
        camera: cams[i % cams.length],
        transition: trans[i % trans.length],
        imageIndex: photoCount > 0 ? (i % photoCount) : undefined,
        elements: [
          { type: elem, color: '#facc15', startX: 0.28, startY: 0.45, endX: 0.65, endY: 0.38, scale: 1.15, motion: 'float' }
        ]
      });
    }
    return {
      title: (prompt || 'فيديو استوديو الإبداع').slice(0, 48),
      summary: 'عرض توضيحي متزامن بالصوت والرسوم',
      musicMood: stylePreset === 'space' ? 'space' : (stylePreset === 'educational' ? 'documentary' : 'adventure'),
      scenes: scenes
    };
  }

  function renderAiSceneCards(storyboard, timings) {
    var container = document.getElementById('csAiSceneCards');
    if (!container) return;
    var scenes = (storyboard && storyboard.scenes) || [];
    if (!scenes.length) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = scenes.map(function (sc, idx) {
      var tm = timings && timings[idx];
      var timeTag = tm ? (formatSec(tm.startSec) + ' – ' + formatSec(tm.endSec)) : ('مشهد ' + (idx + 1));
      return '<button type="button" class="cs-scene-detail-card' + (idx === 0 ? ' is-active' : '') + '" data-scene-jump="' + idx + '">' +
        '<div class="cs-scene-detail-top">' +
          '<span class="cs-scene-num-tag">' + (idx + 1) + '. ' + escHtml(sc.headline || sc.title || ('المشهد ' + (idx + 1))) + '</span>' +
          '<span class="cs-scene-time-tag">' + escHtml(timeTag) + '</span>' +
        '</div>' +
        (sc.keyPoint ? '<div class="cs-scene-kp-tag">📌 ' + escHtml(sc.keyPoint) + '</div>' : '') +
        '<div class="cs-scene-narration-txt">' + escHtml(sc.narration || '') + '</div>' +
      '</button>';
    }).join('');
    container.querySelectorAll('[data-scene-jump]').forEach(function (btn) {
      btn.onclick = function () {
        jumpToAiScene(parseInt(btn.getAttribute('data-scene-jump'), 10));
      };
    });
  }

  function updateAiGenProgress(stepIdx, labelText) {
    var box = document.getElementById('csAiGenProgressBox');
    var fill = document.getElementById('csAiGenProgressFill');
    var txt = document.getElementById('csAiGenProgressLabel');
    if (!box) return;
    if (stepIdx <= 0) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';
    var pctMap = { 1: 28, 2: 62, 3: 88, 4: 100 };
    if (fill) fill.style.width = (pctMap[stepIdx] || 25) + '%';
    if (txt) txt.textContent = labelText || '';
    box.querySelectorAll('[data-gen-step]').forEach(function (el) {
      var s = parseInt(el.getAttribute('data-gen-step'), 10);
      el.classList.toggle('is-done', s < stepIdx);
      el.classList.toggle('is-active', s === stepIdx);
    });
  }

  async function generateAiVideoFromThought() {
    var promptEl = document.getElementById('csAiPromptInput');
    var durEl = document.getElementById('csAiDurationSelect');
    var aspectEl = document.getElementById('csAiAspectSelect');
    var voiceEl = document.getElementById('csAiVoiceSelect');
    var statusEl = document.getElementById('csAiStatus');
    var genBtn = document.getElementById('csAiGenerateBtn');
    var prompt = promptEl ? promptEl.value.trim() : '';

    var needsPhotos = aiVideoState.visualMode === 'image_to_video';
    if (needsPhotos && aiVideoState.uploadedPhotos.length === 0 && !prompt) {
      toast('ارفع صورة واحدة على الأقل أو اكتب فكرة لتحريكها بالفيديو');
      return;
    }
    if (!prompt && aiVideoState.uploadedPhotos.length === 0) {
      toast('اكتب الفكرة أو القصة أولاً لتنفيذها بالفيديو');
      if (promptEl) promptEl.focus();
      return;
    }

    stopAiVoiceover();
    stopAiMusic();

    var rawDurVal = durEl ? durEl.value : 'auto';
    aiVideoState.durationMode = rawDurVal;
    var requestDuration = rawDurVal === 'auto' ? 45 : (Number(rawDurVal) || 45);

    aiVideoState.aspectRatio = aspectEl ? aspectEl.value : '16:9';
    aiVideoState.narratorVoice = voiceEl ? voiceEl.value : 'male';
    aiVideoState.speechEnabled = aiVideoState.narratorVoice !== 'none';
    aiVideoState.includeDrawing = Boolean(document.getElementById('csAiIncludeDraw') && document.getElementById('csAiIncludeDraw').checked);
    aiVideoState.musicEnabled = Boolean(document.getElementById('csAiMusicChk') && document.getElementById('csAiMusicChk').checked);
    aiVideoState.honorsBadge = Boolean(document.getElementById('csAiHonorsChk') && document.getElementById('csAiHonorsChk').checked);

    var refImg = '';
    if (aiVideoState.includeDrawing) {
      var c = bridge().getCanvas && bridge().getCanvas();
      if (c) refImg = c.toDataURL('image/jpeg', 0.72);
    }

    if (genBtn) { genBtn.disabled = true; genBtn.textContent = '⏳ جاري الإخراج بالذكاء...'; }
    updateAiGenProgress(1, '1️⃣ يكتب المخرج الذكي السيناريو ويرسم المشاهد التوضيحية...');
    if (statusEl) statusEl.textContent = '';

    var storyboardResult = null;
    var usedFallback = false;

    try {
      var resp = await fetch('/api/creative/generate-video-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt,
          durationSeconds: requestDuration,
          includeDrawing: aiVideoState.includeDrawing,
          referenceImageBase64: refImg,
          stylePreset: aiVideoState.stylePreset,
          aspectRatio: aiVideoState.aspectRatio,
          visualMode: aiVideoState.visualMode,
          images: aiVideoState.uploadedPhotos.map(function (p) { return p.dataUrl; })
        })
      });
      var data = await resp.json();
      if (resp.ok && data.storyboard && Array.isArray(data.storyboard.scenes) && data.storyboard.scenes.length) {
        storyboardResult = data.storyboard;
      } else {
        throw new Error((data && data.error) || 'تعذر الاتصال بالخادم');
      }
    } catch (err) {
      usedFallback = true;
      storyboardResult = buildOfflineFallbackStoryboard(
        prompt,
        requestDuration,
        aiVideoState.uploadedPhotos.length,
        aiVideoState.includeDrawing,
        aiVideoState.stylePreset
      );
    }

    updateAiGenProgress(2, '2️⃣ جاري تجهيز الرسوم التوضيحية لكل مشهد بدقة HD...');

    await preloadStoryboardMedia(
      storyboardResult,
      aiVideoState.speechEnabled,
      aiVideoState.narratorVoice,
      function (stage, cur, tot) {
        if (stage === 'audio_start' && aiVideoState.speechEnabled) {
          updateAiGenProgress(3, '3️⃣ جاري توليد التعليق الصوتي العربي بالذكاء الاصطناعي (0/' + tot + ')...');
        } else if (stage === 'audio_step') {
          updateAiGenProgress(3, '3️⃣ جاري تسجيل صوت المعلّق العربي للمشهد ' + cur + ' من ' + tot + '...');
        }
      }
    );

    var timingInfo = computeSceneTimings(
      storyboardResult.scenes,
      rawDurVal === 'auto' ? 'auto' : requestDuration
    );
    aiVideoState.storyboard = storyboardResult;
    aiVideoState.sceneTimings = timingInfo.timings;
    aiVideoState.durationSeconds = timingInfo.total;
    aiVideoState.elapsed = 0;

    updateAiGenProgress(4, '✅ اكتمل تجهيز الفيديو بنجاح!');
    setTimeout(function () { updateAiGenProgress(0, ''); }, 2200);

    var playerArea = document.getElementById('csAiPlayerCard');
    if (playerArea) playerArea.style.display = 'block';
    var titleEl = document.getElementById('csAiMovieTitle');
    if (titleEl) titleEl.textContent = '🎬 ' + (storyboardResult.title || prompt || 'عرض إبداعي');

    var strip = document.getElementById('csAiScenesStrip');
    if (strip) {
      strip.innerHTML = (storyboardResult.scenes || []).map(function (sc, idx) {
        return '<button type="button" class="cs-scene-btn' + (idx === 0 ? ' is-active' : '') + '" data-scene-jump="' + idx + '">' +
          (idx + 1) + '. ' + escHtml(sc.headline || sc.title || ('مشهد ' + (idx + 1))) +
        '</button>';
      }).join('');
      strip.querySelectorAll('[data-scene-jump]').forEach(function (btn) {
        btn.onclick = function () {
          jumpToAiScene(parseInt(btn.getAttribute('data-scene-jump'), 10));
        };
      });
    }

    renderAiSceneCards(storyboardResult, timingInfo.timings);

    var voiceCount = (storyboardResult.scenes || []).filter(function (sc) { return Boolean(sc._audioBuffer); }).length;
    var artCount = (storyboardResult.scenes || []).filter(function (sc) { return Boolean(sc._bgImg); }).length;
    if (statusEl) {
      statusEl.textContent = (usedFallback ? '✅ عرض محلي HD (' : '✅ تم الإخراج بالذكاء الاحترافي HD (') +
        (storyboardResult.scenes || []).length + ' مشاهد' +
        (artCount ? ' · ' + artCount + ' لوحات مرسومة' : '') +
        (voiceCount ? ' · صوت عربي احترافي متزامن' : '') +
        ' · ' + formatSec(aiVideoState.durationSeconds) + ')';
    }

    startAiStoryboardPlayback();

    if (genBtn) { genBtn.disabled = false; genBtn.textContent = '✨ أنشئ الفيديو الاحترافي الآن (مجاناً)'; }
  }

  // =========================================================================
  // 4. Upload & Edit Video Pipeline + Long-Form Video Creator (Images / Text)
  // =========================================================================
  function compressImageFileToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onerror = function () { reject(new Error('تعذر قراءة الصورة')); };
      reader.onload = function (ev) {
        var img = new Image();
        img.onerror = function () { reject(new Error('تنسيق صورة غير مدعوم')); };
        img.onload = function () {
          var maxSide = 1200;
          var scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
          var cw = Math.max(1, Math.round((img.width || 800) * scale));
          var ch = Math.max(1, Math.round((img.height || 600) * scale));
          var c = document.createElement('canvas');
          c.width = cw;
          c.height = ch;
          var cx = c.getContext('2d');
          cx.fillStyle = '#0f172a';
          cx.fillRect(0, 0, cw, ch);
          cx.drawImage(img, 0, 0, cw, ch);
          resolve({
            dataUrl: c.toDataURL('image/jpeg', 0.8),
            imgObj: img,
            name: file.name || 'صورة'
          });
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderVeImagesStrip() {
    var strip = document.getElementById('csVeImagesStrip');
    var countEl = document.getElementById('csVeImagesCount');
    if (countEl) {
      countEl.textContent = videoEditState.uploadedPhotos.length
        ? 'تم رفع ' + videoEditState.uploadedPhotos.length + ' صورة'
        : 'لم تُرفع صور بعد (يمكنك رفع حتى 12 صورة أو الاكتفاء بالنص)';
    }
    if (!strip) return;
    if (!videoEditState.uploadedPhotos.length) {
      strip.innerHTML = '';
      return;
    }
    strip.innerHTML = videoEditState.uploadedPhotos.map(function (ph, idx) {
      return '<div class="cs-ve-img-card">' +
        '<img src="' + ph.dataUrl + '" alt="صورة ' + (idx + 1) + '">' +
        '<button type="button" class="cs-ve-img-remove" data-ve-rm-img="' + idx + '" aria-label="حذف">×</button>' +
        '<div class="cs-frame-num">صورة ' + (idx + 1) + '</div>' +
      '</div>';
    }).join('');
    strip.querySelectorAll('[data-ve-rm-img]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = parseInt(btn.getAttribute('data-ve-rm-img'), 10);
        videoEditState.uploadedPhotos.splice(idx, 1);
        renderVeImagesStrip();
      };
    });
  }

  function handleVeMultiImages(fileList) {
    if (!fileList || !fileList.length) return;
    var remaining = Math.max(0, 12 - videoEditState.uploadedPhotos.length);
    if (!remaining) {
      toast('الحد الأقصى 12 صورة في الفيديو الواحد');
      return;
    }
    var files = Array.prototype.slice.call(fileList, 0, remaining);
    Promise.all(files.map(compressImageFileToDataUrl)).then(function (items) {
      videoEditState.uploadedPhotos = videoEditState.uploadedPhotos.concat(items);
      renderVeImagesStrip();
      toast('🖼️ تمت إضافة ' + items.length + ' صورة إلى مشروع الفيديو');
    }).catch(function (err) {
      toast((err && err.message) || 'تعذر تحميل بعض الصور');
    });
  }

  function renderGeneratedSceneFrameToOffscreen(ctx, W, H, scene, sIdx, scenesLen, localProgress, dt) {
    renderSingleSceneLayer(
      ctx,
      W,
      H,
      scene,
      sIdx,
      localProgress,
      videoEditState.genElapsed,
      dt,
      videoEditState.uploadedPhotos,
      videoEditState.genUserImg,
      videoEditState.genParticles,
      'cinematic'
    );
    renderProHudOverlays(
      ctx,
      W,
      H,
      scene,
      sIdx,
      scenesLen,
      videoEditState.storyboard,
      videoEditState.genElapsed,
      videoEditState.genDuration,
      'cinematic',
      false,
      localProgress
    );
  }

  async function generateLongVideoInEditor() {
    var promptEl = document.getElementById('csVeGenPrompt');
    var durEl = document.getElementById('csVeGenDuration');
    var statusEl = document.getElementById('csVeGenStatus');
    var genBtn = document.getElementById('csVeGenerateBtn');
    var prompt = promptEl ? promptEl.value.trim() : '';

    if (!prompt && videoEditState.uploadedPhotos.length === 0) {
      toast('اكتب فكرة نصية أو ارفع صورة واحدة على الأقل لتوليد الفيديو');
      if (promptEl) promptEl.focus();
      return;
    }

    var durationSeconds = Number(durEl ? durEl.value : 180) || 180;
    videoEditState.genDuration = durationSeconds;
    videoEditState.genIncludeDraw = Boolean(document.getElementById('csVeGenIncludeDraw') && document.getElementById('csVeGenIncludeDraw').checked);
    videoEditState.genVoice = Boolean(document.getElementById('csVeGenVoice') && document.getElementById('csVeGenVoice').checked);
    videoEditState.genMusic = Boolean(document.getElementById('csVeGenMusic') && document.getElementById('csVeGenMusic').checked);

    var refImg = '';
    if (videoEditState.genIncludeDraw) {
      var dc = bridge().getCanvas && bridge().getCanvas();
      if (dc) {
        refImg = dc.toDataURL('image/jpeg', 0.72);
        var ui = new Image();
        ui.src = refImg;
        videoEditState.genUserImg = ui;
      }
    } else {
      videoEditState.genUserImg = null;
    }

    if (genBtn) { genBtn.disabled = true; genBtn.textContent = '⏳ جاري إنشاء الفيديو...'; }
    if (statusEl) statusEl.textContent = '⏳ جاري إعداد فيديو مدته ' + formatSec(durationSeconds) + ' من مدخلاتك...';

    try {
      var resp = await fetch('/api/creative/generate-video-script', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt,
          durationSeconds: durationSeconds,
          includeDrawing: videoEditState.genIncludeDraw,
          referenceImageBase64: refImg,
          images: videoEditState.uploadedPhotos.map(function (p) { return p.dataUrl; })
        })
      });
      var data = await resp.json();
      if (!resp.ok || !data.storyboard) {
        throw new Error(data.error || 'تعذر إنشاء الفيديو');
      }

      await preloadStoryboardMedia(data.storyboard, false, 'none');

      if (videoEditState.videoEl) {
        try { videoEditState.videoEl.pause(); } catch (e) {}
      }
      videoEditState.mode = 'generated';
      videoEditState.storyboard = data.storyboard;
      videoEditState.genDuration = data.durationSeconds || durationSeconds;
      videoEditState.genElapsed = 0;
      videoEditState.genLastSpoken = -1;
      videoEditState.genLastTs = performance.now();
      videoEditState.playing = true;
      videoEditState.genParticles = [];
      for (var i = 0; i < 40; i++) {
        videoEditState.genParticles.push({
          x: Math.random() * 768,
          y: Math.random() * 432,
          r: 2 + Math.random() * 3.5,
          v: 35 + Math.random() * 55,
          phase: Math.random() * Math.PI * 2
        });
      }

      var ws = document.getElementById('csVeWorkspace');
      if (ws) ws.style.display = 'block';
      var trimBox = document.getElementById('csVeTrimControls');
      var genTimeline = document.getElementById('csVeGenTimelineControls');
      if (trimBox) trimBox.style.display = 'none';
      if (genTimeline) genTimeline.style.display = 'block';
      var trimReadout = document.getElementById('csVeTrimReadout');
      if (trimReadout) {
        trimReadout.textContent = '🎬 ' + (data.storyboard.title || 'فيديو الاستوديو') + ' — ' +
          (data.storyboard.scenes || []).length + ' مشاهد · المدة: ' + formatSec(videoEditState.genDuration);
      }

      var strip = document.getElementById('csVeScenesStrip');
      if (strip) {
        strip.innerHTML = (data.storyboard.scenes || []).map(function (sc, idx) {
          return '<button type="button" class="cs-scene-btn' + (idx === 0 ? ' is-active' : '') + '" data-ve-scene-jump="' + idx + '">' +
            (idx + 1) + '. ' + escHtml(sc.title || ('مشهد ' + (idx + 1))) +
          '</button>';
        }).join('');
        strip.querySelectorAll('[data-ve-scene-jump]').forEach(function (b) {
          b.onclick = function () {
            var idx = parseInt(b.getAttribute('data-ve-scene-jump'), 10);
            var total = (videoEditState.storyboard.scenes || []).length || 1;
            videoEditState.genElapsed = (idx / total) * videoEditState.genDuration;
            videoEditState.genLastSpoken = -1;
            videoEditState.playing = true;
          };
        });
      }

      var playBtn = document.getElementById('csVePlayBtn');
      if (playBtn) playBtn.textContent = '⏸ إيقاف المعاينة';

      if (statusEl) statusEl.textContent = '✅ تم إنشاء الفيديو بنجاح! يمكنك الآن تشغيله وتطبيق الفلاتر والنصوص عليه وتنزيله.';
      if (videoEditState.genMusic && !videoEditState.muted) {
        aiVideoState.playing = true;
        aiVideoState.paused = false;
        aiVideoState.musicEnabled = true;
        startAiMusic(data.storyboard.musicMood);
      }
      startVideoEditorRenderLoop();
    } catch (err) {
      if (statusEl) statusEl.textContent = '❌ ' + (err.message || 'تعذر إنشاء الفيديو');
      toast(err.message || 'تعذر إنشاء الفيديو');
    } finally {
      if (genBtn) { genBtn.disabled = false; genBtn.textContent = '🎬 إنشاء وتشغيل الفيديو داخل المحرر الآن'; }
    }
  }

  function handleUploadedVideo(file) {
    if (!file) return;
    if (videoEditState.objectUrl) {
      try { URL.revokeObjectURL(videoEditState.objectUrl); } catch (e) {}
    }
    videoEditState.mode = 'video';
    videoEditState.objectUrl = URL.createObjectURL(file);
    var v = videoEditState.videoEl;
    if (!v) {
      v = document.createElement('video');
      v.playsInline = true;
      v.crossOrigin = 'anonymous';
      videoEditState.videoEl = v;
    }
    v.src = videoEditState.objectUrl;
    v.onloadedmetadata = function () {
      videoEditState.duration = v.duration || 10;
      videoEditState.startTime = 0;
      videoEditState.endTime = videoEditState.duration;

      var sInput = document.getElementById('csVeTrimStart');
      var eInput = document.getElementById('csVeTrimEnd');
      if (sInput) { sInput.max = String(videoEditState.duration); sInput.value = '0'; }
      if (eInput) { eInput.max = String(videoEditState.duration); eInput.value = String(videoEditState.duration); }
      updateVeTrimLabels();

      var trimBox = document.getElementById('csVeTrimControls');
      var genTimeline = document.getElementById('csVeGenTimelineControls');
      if (trimBox) trimBox.style.display = 'block';
      if (genTimeline) genTimeline.style.display = 'none';

      var area = document.getElementById('csVeWorkspace');
      if (area) area.style.display = 'block';
      v.currentTime = 0;
      v.muted = videoEditState.muted;
      v.playbackRate = videoEditState.speed;
      startVideoEditorRenderLoop();
      toast('🎞️ تم تحميل الفيديو بنجاح! يمكنك قصه وتطبيق الفلاتر والنصوص الآن');
    };
  }

  function updateVeTrimLabels() {
    var l = document.getElementById('csVeTrimReadout');
    if (l && videoEditState.mode === 'video') {
      l.textContent = 'المقطع المحدد: من ' + formatSec(videoEditState.startTime) + ' إلى ' + formatSec(videoEditState.endTime) + ' (المدة: ' + formatSec(Math.max(0, videoEditState.endTime - videoEditState.startTime)) + ')';
    }
  }

  function buildVeCssFilter() {
    var parts = ['brightness(' + videoEditState.brightness + '%)', 'contrast(' + videoEditState.contrast + '%)'];
    if (videoEditState.filter === 'bw') parts.push('grayscale(100%)');
    else if (videoEditState.filter === 'warm') parts.push('sepia(45%) saturate(135%)');
    else if (videoEditState.filter === 'vivid') parts.push('saturate(165%)');
    else if (videoEditState.filter === 'cool') parts.push('hue-rotate(190deg) saturate(110%)');
    else if (videoEditState.filter === 'vintage') parts.push('sepia(78%) contrast(112%)');
    return parts.join(' ');
  }

  function startVideoEditorRenderLoop() {
    cancelAnimationFrame(videoEditState.raf);
    var canvasEl = document.getElementById('csVeCanvas');
    if (!canvasEl) return;
    if (videoEditState.mode === 'video' && !videoEditState.videoEl) return;
    if (videoEditState.mode === 'generated' && (!videoEditState.storyboard || !videoEditState.storyboard.scenes)) return;

    var ctx = canvasEl.getContext('2d');
    var W = canvasEl.width;
    var H = canvasEl.height;

    if (!videoEditState.genOffCanvas) {
      videoEditState.genOffCanvas = document.createElement('canvas');
      videoEditState.genOffCanvas.width = W;
      videoEditState.genOffCanvas.height = H;
    }

    if (videoEditState.stampDrawing) {
      var dc = bridge().getCanvas && bridge().getCanvas();
      if (dc) {
        var si = new Image();
        si.src = dc.toDataURL('image/png');
        videoEditState.stampImg = si;
      }
    }

    videoEditState.genLastTs = performance.now();

    function applyOverlaysAndReadout(timeLabelText) {
      // Drawing Stamp Watermark
      if (videoEditState.stampDrawing && videoEditState.stampImg && videoEditState.stampImg.complete) {
        ctx.save();
        ctx.globalAlpha = 0.85;
        ctx.drawImage(videoEditState.stampImg, W - 134, 16, 118, 82);
        ctx.restore();
      }
      // Text Overlay
      if (videoEditState.overlayText) {
        ctx.save();
        ctx.font = 'bold 26px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var ty = videoEditState.overlayPos === 'top' ? 42 : (videoEditState.overlayPos === 'middle' ? H / 2 : H - 42);
        var tw = ctx.measureText(videoEditState.overlayText).width + 28;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath();
        ctx.roundRect((W - tw) / 2, ty - 22, tw, 44, 10);
        ctx.fill();
        ctx.fillStyle = videoEditState.overlayColor || '#ffffff';
        ctx.fillText(videoEditState.overlayText, W / 2, ty);
        ctx.restore();
      }
      var tLbl = document.getElementById('csVeCurrTime');
      if (tLbl) tLbl.textContent = timeLabelText;
    }

    function renderFrame(now) {
      if (activeTab !== 'videoedit') return;

      if (videoEditState.mode === 'generated') {
        var dt = Math.min(0.05, ((now || performance.now()) - videoEditState.genLastTs) / 1000);
        videoEditState.genLastTs = now || performance.now();
        if (videoEditState.playing) {
          videoEditState.genElapsed += dt * Math.max(0.25, videoEditState.speed);
          if (videoEditState.genElapsed >= videoEditState.genDuration) {
            videoEditState.genElapsed = videoEditState.genDuration;
            videoEditState.playing = false;
            stopAiMusic();
            var pBtn = document.getElementById('csVePlayBtn');
            if (pBtn) pBtn.textContent = '🔄 إعادة التشغيل';
          }
        }
        var scenes = videoEditState.storyboard.scenes || [];
        var sceneDur = videoEditState.genDuration / Math.max(1, scenes.length);
        var sIdx = Math.min(scenes.length - 1, Math.floor(videoEditState.genElapsed / Math.max(0.1, sceneDur)));
        var localProgress = (videoEditState.genElapsed - sIdx * sceneDur) / Math.max(0.1, sceneDur);
        var scene = scenes[sIdx] || {};

        if (sIdx !== videoEditState.genLastSpoken && videoEditState.playing) {
          videoEditState.genLastSpoken = sIdx;
          if (videoEditState.genVoice && !videoEditState.muted) {
            aiVideoState.speechEnabled = true;
            speakArabicLine(scene.narration);
          }
          var subEl = document.getElementById('csVeGenSubtitle');
          if (subEl) subEl.textContent = scene.narration || scene.title || '';
          document.querySelectorAll('[data-ve-scene-jump]').forEach(function (b) {
            b.classList.toggle('is-active', parseInt(b.getAttribute('data-ve-scene-jump'), 10) === sIdx);
          });
        }

        var offCtx = videoEditState.genOffCanvas.getContext('2d');
        renderGeneratedSceneFrameToOffscreen(offCtx, W, H, scene, sIdx, scenes.length, localProgress, dt);

        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, W, H);
        ctx.translate(W / 2, H / 2);
        if (videoEditState.rotate) ctx.rotate((videoEditState.rotate * Math.PI) / 180);
        if (videoEditState.flipX) ctx.scale(-1, 1);
        ctx.filter = buildVeCssFilter();
        var rot90 = videoEditState.rotate === 90 || videoEditState.rotate === 270;
        var scFit = rot90 ? Math.min(W / H, H / W) : 1;
        ctx.drawImage(videoEditState.genOffCanvas, (-W * scFit) / 2, (-H * scFit) / 2, W * scFit, H * scFit);
        ctx.restore();

        var prog = document.getElementById('csVeGenProgress');
        if (prog) prog.style.width = ((videoEditState.genElapsed / Math.max(1, videoEditState.genDuration)) * 100).toFixed(1) + '%';

        applyOverlaysAndReadout(formatSec(videoEditState.genElapsed) + ' / ' + formatSec(videoEditState.genDuration));
        videoEditState.raf = requestAnimationFrame(renderFrame);
        return;
      }

      // Uploaded Video Mode
      var v = videoEditState.videoEl;
      if (v && v.readyState >= 2) {
        if (videoEditState.playing && v.currentTime >= videoEditState.endTime) {
          v.currentTime = videoEditState.startTime;
        }
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, W, H);
        ctx.translate(W / 2, H / 2);
        if (videoEditState.rotate) ctx.rotate((videoEditState.rotate * Math.PI) / 180);
        if (videoEditState.flipX) ctx.scale(-1, 1);
        ctx.filter = buildVeCssFilter();

        var vw = v.videoWidth || W;
        var vh = v.videoHeight || H;
        var rotated = videoEditState.rotate === 90 || videoEditState.rotate === 270;
        var fit = rotated ? Math.min(W / vh, H / vw) : Math.min(W / vw, H / vh);
        var dw = vw * fit;
        var dh = vh * fit;
        ctx.drawImage(v, -dw / 2, -dh / 2, dw, dh);
        ctx.restore();

        applyOverlaysAndReadout(formatSec(v.currentTime) + ' / ' + formatSec(videoEditState.duration));
      }

      videoEditState.raf = requestAnimationFrame(renderFrame);
    }

    videoEditState.raf = requestAnimationFrame(renderFrame);
  }

  function exportEditedVideo() {
    var canvasEl = document.getElementById('csVeCanvas');
    var statusEl = document.getElementById('csVeExportStatus');
    var stopBtn = document.getElementById('csVeStopExportBtn');
    var expBtn = document.getElementById('csVeExportBtn');
    if (!canvasEl || videoEditState.recording) return;

    if (videoEditState.mode === 'generated') {
      if (!videoEditState.storyboard) return;
      var totalLen = Math.max(2, videoEditState.genDuration / Math.max(0.25, videoEditState.speed));
      videoEditState.recording = true;
      videoEditState.genElapsed = 0;
      videoEditState.genLastSpoken = -1;
      videoEditState.playing = true;
      if (expBtn) expBtn.disabled = true;
      if (stopBtn) stopBtn.style.display = 'inline-flex';
      if (statusEl) statusEl.textContent = '🔴 جاري تسجيل وحفظ الفيديو (' + formatSec(totalLen) + ')... يمكنك الضغط على «إنهاء وحفظ الآن» في أي لحظة.';
      videoEditState.activeRecorder = recordCanvasToWebm(canvasEl, totalLen * 1000 + 300, statusEl, function () {
        videoEditState.recording = false;
        videoEditState.activeRecorder = null;
        if (expBtn) expBtn.disabled = false;
        if (stopBtn) stopBtn.style.display = 'none';
      });
      return;
    }

    var v = videoEditState.videoEl;
    if (!v) return;
    var lenSec = Math.max(1, (videoEditState.endTime - videoEditState.startTime) / Math.max(0.25, videoEditState.speed));
    videoEditState.recording = true;
    v.currentTime = videoEditState.startTime;
    v.playbackRate = videoEditState.speed;
    v.muted = videoEditState.muted;
    videoEditState.playing = true;
    v.play().catch(function () {});
    if (expBtn) expBtn.disabled = true;
    if (stopBtn) stopBtn.style.display = 'inline-flex';
    if (statusEl) statusEl.textContent = '🔴 جاري تصدير المقطع المعدّل (' + formatSec(lenSec) + ')... لا تغلق الشاشة.';
    videoEditState.activeRecorder = recordCanvasToWebm(canvasEl, lenSec * 1000 + 250, statusEl, function () {
      videoEditState.recording = false;
      videoEditState.activeRecorder = null;
      if (expBtn) expBtn.disabled = false;
      if (stopBtn) stopBtn.style.display = 'none';
      v.pause();
      videoEditState.playing = false;
    });
  }

  // =========================================================================
  // 5. Build & Mount Studio UI inside #drawingScreen
  // =========================================================================
  function closeMobileDrawers() {
    var toolsRail = document.getElementById('csToolsSidebar');
    var inspRail = document.getElementById('csInspectorSidebar');
    var backdrop = document.getElementById('csDrawerBackdrop');
    if (toolsRail) toolsRail.classList.remove('is-mobile-open');
    if (inspRail) inspRail.classList.remove('is-mobile-open');
    if (backdrop) backdrop.classList.remove('is-visible');
  }

  function openMobileDrawer(which) {
    closeMobileDrawers();
    var target = document.getElementById(which === 'inspector' ? 'csInspectorSidebar' : 'csToolsSidebar');
    var backdrop = document.getElementById('csDrawerBackdrop');
    if (target) target.classList.add('is-mobile-open');
    if (backdrop) backdrop.classList.add('is-visible');
  }

  function switchStudioTab(tabKey) {
    activeTab = tabKey;
    closeMobileDrawers();
    stopAllBackgroundLoops();

    var screen = document.getElementById('drawingScreen');
    if (screen) screen.setAttribute('data-cs-tab', tabKey);

    document.querySelectorAll('.cs-tab-btn').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-cs-tab') === tabKey);
    });

    var drawPanel = document.getElementById('csDrawPanel');
    if (drawPanel) drawPanel.classList.toggle('is-hidden', tabKey !== 'draw');

    ['animate', 'aivideo', 'videoedit'].forEach(function (k) {
      var p = document.getElementById('csPanel_' + k);
      if (p) p.classList.toggle('is-active', tabKey === k);
    });

    if (tabKey === 'draw') {
      setTimeout(function () {
        if (bridge().fitCanvas) bridge().fitCanvas();
      }, 60);
    } else if (tabKey === 'animate') {
      renderFramesStrip();
      startLiveDrawingAnimation();
    } else if (tabKey === 'videoedit' && videoEditState.videoEl) {
      startVideoEditorRenderLoop();
    }
  }

  function mountProCreativityStudio() {
    var screen = document.getElementById('drawingScreen');
    var content = screen && screen.querySelector('.content');
    var canvas = document.getElementById('fullDrawingCanvas');
    if (!content || !canvas || studioMounted) return;

    // Wait until creativity.js finishes building base controls before organizing into sidebars
    var metaRow = document.getElementById('creativeMetaRow');
    var paletteEl = document.getElementById('creativePalette');
    var brushRow = document.getElementById('creativeBrushRow');
    var extraToolbar = document.getElementById('creativeActionToolbar');
    var mainToolbar = document.getElementById('creativeMainToolbar');
    if (!metaRow || !paletteEl || !brushRow || !extraToolbar || !mainToolbar) {
      setTimeout(mountProCreativityStudio, 100);
      return;
    }

    studioMounted = true;
    screen.setAttribute('data-cs-tab', 'draw');

    // Tabs Bar (compact single line)
    var tabsBar = document.createElement('div');
    tabsBar.id = 'creativeStudioTabs';
    tabsBar.className = 'cs-tabs-bar';
    tabsBar.innerHTML =
      '<button type="button" class="cs-tab-btn is-active" data-cs-tab="draw">🎨 الرسم</button>' +
      '<button type="button" class="cs-tab-btn" data-cs-tab="animate">🎬 تحريك</button>' +
      '<button type="button" class="cs-tab-btn" data-cs-tab="aivideo">🎥 فيديو بالذكاء</button>' +
      '<button type="button" class="cs-tab-btn" data-cs-tab="videoedit">🎞️ محرر الفيديو</button>';

    // Draw Panel container
    var drawPanel = document.createElement('div');
    drawPanel.id = 'csDrawPanel';
    drawPanel.className = 'cs-draw-panel';

    // Top Micro-Bar (Quick canvas controls + desktop sidebar toggles + fullscreen)
    var drawTopbar = document.createElement('div');
    drawTopbar.className = 'cs-draw-topbar';

    mainToolbar.className = 'cs-topbar-group';
    mainToolbar.removeAttribute('style');

    var saveBtn = mainToolbar.querySelector('button[onclick*="drawingSave"]');
    var clearBtn = mainToolbar.querySelector('button[onclick*="drawingClearAll"]');
    var galleryBtn = document.getElementById('creativeGalleryBtn');
    var worksBtn = document.getElementById('creativeWorksBtn');
    var sendBtn = document.getElementById('sendToOwnerBtn');
    var focusBtn = document.getElementById('creativeFocusBtn');
    var eraserBtn = document.getElementById('creativeEraserBtn');

    if (saveBtn) { saveBtn.classList.add('cs-topbar-btn'); saveBtn.removeAttribute('style'); saveBtn.style.cssText = 'background:#e8f5e9;color:#1b5e20;border-color:#a5d6a7;'; }
    if (clearBtn) { clearBtn.classList.add('cs-topbar-btn'); clearBtn.removeAttribute('style'); clearBtn.style.cssText = 'background:#ffebee;color:#c62828;border-color:#ef9a9a;'; }

    var topEndGroup = document.createElement('div');
    topEndGroup.className = 'cs-topbar-group';

    var toggleToolsBtn = document.createElement('button');
    toggleToolsBtn.type = 'button';
    toggleToolsBtn.id = 'csToggleToolsRailBtn';
    toggleToolsBtn.className = 'cs-topbar-btn cs-desktop-only is-active';
    toggleToolsBtn.textContent = '◧ الأدوات';

    var toggleInspBtn = document.createElement('button');
    toggleInspBtn.type = 'button';
    toggleInspBtn.id = 'csToggleInspectorRailBtn';
    toggleInspBtn.className = 'cs-topbar-btn cs-desktop-only is-active';
    toggleInspBtn.textContent = '◨ الألوان';

    topEndGroup.appendChild(toggleToolsBtn);
    topEndGroup.appendChild(toggleInspBtn);
    if (focusBtn) {
      focusBtn.className = 'cs-topbar-btn';
      focusBtn.removeAttribute('style');
      focusBtn.textContent = '🔍 تكبير';
      topEndGroup.appendChild(focusBtn);
    }

    drawTopbar.appendChild(mainToolbar);
    drawTopbar.appendChild(topEndGroup);

    // Uploaded Image Edit Bar (hidden until image uploaded)
    var imageEditBar = document.createElement('div');
    imageEditBar.id = 'csImageEditBar';
    imageEditBar.className = 'cs-image-edit-bar';
    imageEditBar.innerHTML =
      '<span style="font-size:12px;font-weight:700;color:#1e40af;white-space:nowrap;">تعديل الصورة:</span>' +
      '<button type="button" class="cs-tool-chip" data-img-fx="none">أصلية</button>' +
      '<button type="button" class="cs-tool-chip" data-img-fx="brightness(125%) contrast(112%)">إشراق</button>' +
      '<button type="button" class="cs-tool-chip" data-img-fx="grayscale(100%)">أبيض وأسود</button>' +
      '<button type="button" class="cs-tool-chip" data-img-fx="sepia(80%)">كلاسيكي</button>' +
      '<button type="button" class="cs-tool-chip" id="csImgRotateBtn">↻ تدوير 90°</button>' +
      '<button type="button" class="cs-tool-chip" id="csImgFlipBtn">⇄ قلب أفقي</button>';

    // Studio 3-zone grid: Tools Sidebar | Canvas Stage | Inspector Sidebar
    var studioGrid = document.createElement('div');
    studioGrid.className = 'cs-studio-grid';

    // 1) Tools Sidebar (Right on Desktop, Slide-over Right Drawer on Mobile)
    var toolsRail = document.createElement('aside');
    toolsRail.id = 'csToolsSidebar';
    toolsRail.className = 'cs-side-rail cs-side-rail--tools';
    toolsRail.innerHTML =
      '<div class="cs-rail-drawer-header">' +
        '<span>🖌️ أدوات الرسم</span>' +
        '<button type="button" class="cs-drawer-close-btn" data-cs-close-drawer>✓ تم</button>' +
      '</div>';

    var toolsSec1 = document.createElement('div');
    toolsSec1.className = 'cs-rail-section';
    toolsSec1.innerHTML = '<div class="cs-rail-heading">الفرش والأشكال</div>';

    var proStrip = document.createElement('div');
    proStrip.id = 'csProToolsStrip';
    proStrip.className = 'cs-pro-tools-strip';
    proStrip.innerHTML =
      '<button type="button" class="cs-tool-chip is-active" data-pro-tool="pen">✏️ قلم</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="glow">✨ مضيء</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="spray">💨 رذاذ</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="fill">🪣 تعبئة</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="line">📏 خط</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="rect">▭ مربع</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="circle">◯ دائرة</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="star">⭐ نجمة</button>' +
      '<button type="button" class="cs-tool-chip" data-pro-tool="text">🔤 نص</button>' +
      '<button type="button" class="cs-tool-chip" id="csMirrorBtn">🪞 مرآة</button>';
    if (eraserBtn) {
      eraserBtn.className = 'cs-tool-chip';
      eraserBtn.removeAttribute('style');
      eraserBtn.style.gridColumn = '1 / -1';
      proStrip.appendChild(eraserBtn);
    }
    toolsSec1.appendChild(proStrip);

    // Brush size section
    var toolsSec2 = document.createElement('div');
    toolsSec2.className = 'cs-rail-section';
    toolsSec2.innerHTML = '<div class="cs-rail-heading">حجم الفرشاة</div>';
    var brushLabel = brushRow.querySelector('label');
    var brushDot = document.getElementById('creativeBrushDotPreview');
    var brushSlider = brushRow.querySelector('input[type="range"]');
    var brushVal = document.getElementById('creativeBrushValue');
    brushRow.innerHTML = '';
    var brushLine = document.createElement('div');
    brushLine.className = 'cs-brush-slider-line';
    if (brushDot) brushLine.appendChild(brushDot);
    if (brushSlider) brushLine.appendChild(brushSlider);
    if (brushVal) brushLine.appendChild(brushVal);
    if (brushLabel) {
      brushLabel.style.cssText = 'font-size:11.5px;font-weight:700;color:#475569;margin:0;';
      brushRow.appendChild(brushLabel);
    }
    brushRow.appendChild(brushLine);
    toolsSec2.appendChild(brushRow);

    // Background & Upload Image section
    var toolsSec3 = document.createElement('div');
    toolsSec3.className = 'cs-rail-section';
    toolsSec3.innerHTML =
      '<div class="cs-rail-heading">الخلفية والصورة</div>' +
      '<select id="csBackdropSelect" class="cs-select" style="min-height:38px;font-size:12px;" aria-label="خلفية اللوحة">' +
        '<option value="">🖼️ اختر خلفية جاهزة...</option>' +
        '<option value="white">لوحة بيضاء</option>' +
        '<option value="board">سبورة خضراء</option>' +
        '<option value="night">سماء ليلية</option>' +
        '<option value="grid">شبكة هندسية</option>' +
      '</select>' +
      '<label class="cs-tool-chip" style="width:100%;background:#e3f2fd;color:#1565c0;border-color:#90caf9;">📤 رفع صورة للتعديل<input type="file" id="csUploadImageInput" accept="image/*" style="display:none;"></label>';

    toolsRail.appendChild(toolsSec1);
    toolsRail.appendChild(toolsSec2);
    toolsRail.appendChild(toolsSec3);

    // 2) Center Canvas Stage
    var stage = canvas.parentElement;
    stage.className = 'cs-canvas-stage';
    stage.removeAttribute('style');
    if (!document.getElementById('creativeOnionOverlay')) {
      var onionImg = document.createElement('img');
      onionImg.id = 'creativeOnionOverlay';
      onionImg.className = 'cs-onion-overlay';
      onionImg.alt = '';
      stage.insertBefore(onionImg, canvas);
    }

    // 3) Inspector Sidebar (Left on Desktop, Slide-over Left Drawer on Mobile)
    var inspRail = document.createElement('aside');
    inspRail.id = 'csInspectorSidebar';
    inspRail.className = 'cs-side-rail cs-side-rail--inspector';
    inspRail.innerHTML =
      '<div class="cs-rail-drawer-header">' +
        '<span>🎨 الألوان والأعمال</span>' +
        '<button type="button" class="cs-drawer-close-btn" data-cs-close-drawer>✓ تم</button>' +
      '</div>';

    var inspSec1 = document.createElement('div');
    inspSec1.className = 'cs-rail-section';
    inspSec1.innerHTML = '<div class="cs-rail-heading">لوحة الألوان</div>';
    inspSec1.appendChild(paletteEl);

    var inspSec2 = document.createElement('div');
    inspSec2.className = 'cs-rail-section';
    inspSec2.innerHTML = '<div class="cs-rail-heading">بيانات اللوحة</div>';
    inspSec2.appendChild(metaRow);

    var inspSec3 = document.createElement('div');
    inspSec3.className = 'cs-rail-section';
    inspSec3.innerHTML = '<div class="cs-rail-heading">المشاركة والذكاء</div>';
    extraToolbar.className = 'cs-rail-actions-grid';
    extraToolbar.removeAttribute('style');
    if (galleryBtn) extraToolbar.appendChild(galleryBtn);
    if (worksBtn) extraToolbar.appendChild(worksBtn);
    if (sendBtn) {
      sendBtn.removeAttribute('style');
      sendBtn.style.cssText = 'background:#f9a825;color:#fff;';
      extraToolbar.appendChild(sendBtn);
    }
    inspSec3.appendChild(extraToolbar);

    inspRail.appendChild(inspSec1);
    inspRail.appendChild(inspSec2);
    inspRail.appendChild(inspSec3);

    studioGrid.appendChild(toolsRail);
    studioGrid.appendChild(stage);
    studioGrid.appendChild(inspRail);

    // Mobile Bottom Drawer Dock
    var mobileDock = document.createElement('div');
    mobileDock.className = 'cs-mobile-dock';
    mobileDock.innerHTML =
      '<button type="button" class="cs-dock-btn" data-cs-open-drawer="tools">🖌️ الأدوات</button>' +
      '<button type="button" class="cs-dock-btn" data-cs-open-drawer="inspector">🎨 الألوان والملف</button>' +
      '<label for="csUploadImageInput" class="cs-dock-btn cs-dock-btn--primary">📤 صورة</label>';

    var drawerBackdrop = document.createElement('div');
    drawerBackdrop.id = 'csDrawerBackdrop';
    drawerBackdrop.className = 'cs-drawer-backdrop';

    drawPanel.appendChild(drawTopbar);
    drawPanel.appendChild(imageEditBar);
    drawPanel.appendChild(studioGrid);
    drawPanel.appendChild(mobileDock);
    drawPanel.appendChild(drawerBackdrop);

    // Replace content cleanly with tabsBar + drawPanel
    content.innerHTML = '';
    content.appendChild(tabsBar);
    content.appendChild(drawPanel);

    // Panel 2: Animate Drawing Studio
    var animPanel = document.createElement('div');
    animPanel.id = 'csPanel_animate';
    animPanel.className = 'cs-panel';
    animPanel.innerHTML =
      '<div class="cs-card">' +
        '<div class="cs-card-header">' +
          '<h3 class="cs-card-title">🎬 استوديو تحريك الرسمة والصورة</h3>' +
          '<button type="button" class="cs-btn" id="csAnimRefreshBtn">🔄 تحديث من اللوحة</button>' +
        '</div>' +
        '<p class="cs-sub-text">حرّك رسمتك أو صورتك بتأثيرات سينمائية حيّة، أو أنشئ رسماً متحركاً إطاراً بإطار وصدّره كفيديو.</p>' +
        '<div class="cs-grid-2">' +
          '<div>' +
            '<canvas id="csAnimCanvas" class="cs-stage-canvas" width="768" height="432"></canvas>' +
            '<div class="cs-controls-row">' +
              '<button type="button" class="cs-btn cs-btn-primary" id="csAnimPlayToggle">⏸ إيقاف مؤقت</button>' +
              '<button type="button" class="cs-btn cs-btn-accent" id="csAnimExportBtn">🎥 تسجيل وتنزيل كفيديو (12 ثانية)</button>' +
            '</div>' +
            '<div id="csAnimStatus" class="cs-sub-text" style="margin-top:8px;"></div>' +
          '</div>' +
          '<div>' +
            '<label class="cs-field-label">نوع الحركة</label>' +
            '<select id="csAnimEffectSelect" class="cs-select">' +
              '<option value="breathe">نبض وتنفس ناعم</option>' +
              '<option value="fly">تحليق وطيران موجي</option>' +
              '<option value="bounce">قفز مرح</option>' +
              '<option value="wave">تموج مائي فني</option>' +
              '<option value="spin">دوران كوكبي</option>' +
              '<option value="magic">حركة إبداعية شاملة</option>' +
            '</select>' +
            '<label class="cs-field-label">تأثيرات جوية فوق الرسمة</label>' +
            '<select id="csAnimWeatherSelect" class="cs-select">' +
              '<option value="sparkles">نجوم وبريق ذهبي</option>' +
              '<option value="bubbles">فقاعات ملونة</option>' +
              '<option value="snow">ثلج لطيف</option>' +
              '<option value="rain">مطر منعش</option>' +
              '<option value="hearts">ورود وقلوب</option>' +
              '<option value="none">بدون تأثيرات</option>' +
            '</select>' +
            '<label class="cs-field-label">خلفية المشهد</label>' +
            '<select id="csAnimBackdropSelect" class="cs-select">' +
              '<option value="canvas">خلفية هادئة نظيفة</option>' +
              '<option value="sky">سماء نهارية مشمسة</option>' +
              '<option value="space">فضاء بالنجوم</option>' +
              '<option value="meadow">طبيعة ومروج خضراء</option>' +
            '</select>' +
            '<label class="cs-field-label">سرعة الحركة: <span id="csAnimSpeedVal">1.0x</span></label>' +
            '<input type="range" id="csAnimSpeedRange" min="0.4" max="2.5" step="0.1" value="1" style="width:100%;accent-color:#2e7d32;">' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="cs-card">' +
        '<div class="cs-card-header">' +
          '<h3 class="cs-card-title">🎞️ صانع الرسوم المتحركة إطاراً بإطار</h3>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button type="button" class="cs-btn cs-btn-primary" id="csAddFrameBtn">➕ التقط اللوحة كإطار</button>' +
            '<button type="button" class="cs-btn" id="csOnionToggleBtn">👻 شفافية الإطار السابق: متوقفة</button>' +
          '</div>' +
        '</div>' +
        '<div id="csFramesStrip" class="cs-frames-strip"></div>' +
        '<div class="cs-controls-row">' +
          '<button type="button" class="cs-btn cs-btn-accent" id="csPlayFramesBtn">▶️ تشغيل الإطارات المتتالية</button>' +
          '<button type="button" class="cs-btn" id="csDelFrameBtn">🗑️ حذف الإطار المحدد</button>' +
          '<label style="font-size:13px;font-weight:700;">السرعة: <span id="csFpsVal">4</span> إطار/ث</label>' +
          '<input type="range" id="csFpsRange" min="1" max="12" value="4" style="width:120px;accent-color:#1565c0;">' +
        '</div>' +
      '</div>';

    // Panel 3: Unified Pro AI Video Maker (Custom Vector Illustration + AI Voiceover + Image-to-Video — 100% Free)
    var aiPanel = document.createElement('div');
    aiPanel.id = 'csPanel_aivideo';
    aiPanel.className = 'cs-panel';
    aiPanel.innerHTML =
      '<div class="cs-card">' +
        '<div class="cs-card-header">' +
          '<h3 class="cs-card-title">🎥 استوديو الفيديو الذكي الاحترافي (مجاناً لجميع الحسابات)</h3>' +
        '</div>' +
        '<p class="cs-sub-text">اكتب أي موضوع أو درس أو قصة ليقوم المخرج الذكي برسم مشاهد توضيحية احترافية لكل لقطة، مع تعليق صوتي عربي واضح ومتزامن وموسيقى هادئة، أو ارفع صورك لتحريكها بدقة HD.</p>' +
        '<div class="cs-ai-mode-bar">' +
          '<button type="button" class="cs-ai-mode-btn is-active" data-ai-vmode="text_to_video">✍️ نص إلى فيديو</button>' +
          '<button type="button" class="cs-ai-mode-btn" data-ai-vmode="image_to_video">🖼️ تحريك صورة / صور</button>' +
          '<button type="button" class="cs-ai-mode-btn" data-ai-vmode="hybrid">✨ دمج رسمتي + صور + نص</button>' +
        '</div>' +
        '<div id="csAiPhotoBox" style="display:none;margin-bottom:10px;">' +
          '<div class="cs-controls-row" style="margin-top:0;margin-bottom:6px;">' +
            '<label class="cs-btn cs-btn-accent" style="display:inline-flex;align-items:center;">📤 اختر صورة أو صور للتحريك<input type="file" id="csAiImagesInput" accept="image/*" multiple style="display:none;"></label>' +
            '<span id="csAiImagesCount" class="cs-sub-text" style="margin:0;">لم تُرفع صور بعد (يمكنك رفع صورة واحدة لتحريكها أو حتى 12 صورة متتابعة)</span>' +
          '</div>' +
          '<div id="csAiImagesStrip" class="cs-ve-images-strip"></div>' +
        '</div>' +
        '<div class="cs-controls-row" style="margin-top:0;margin-bottom:10px;">' +
          '<button type="button" class="cs-tool-chip" data-ai-idea="رحلة صاروخ تعليمية لاستكشاف الفضاء والكواكب والمجموعة الشمسية بأسلوب وثائقي مشوق">🚀 رحلة فضاء</button>' +
          '<button type="button" class="cs-tool-chip" data-ai-idea="شرح دورة الماء في الطبيعة من التبخر إلى السحب والأمطار فوق الأرض">💧 دورة الماء</button>' +
          '<button type="button" class="cs-tool-chip" data-ai-idea="جولة تاريخية مشوقة عند أهرامات الجيزة ونهر النيل الخالد والحضارة المصرية">🏺 مصر والنيل</button>' +
          '<button type="button" class="cs-tool-chip" data-ai-idea="شرح مبسط لتركيب الذرة والطاقة الشمسية النظيفة لطلاب العلوم">⚛️ العلوم والذرة</button>' +
        '</div>' +
        '<textarea id="csAiPromptInput" class="cs-textarea" placeholder="اكتب فكرتك أو موضوع الشرح بالتفصيل... مثال: شرح ظاهرة الكسوف والخسوف بطريقة بصرية مبسطة للطلاب"></textarea>' +
        '<label class="cs-field-label">النمط الإخراجي للفيديو</label>' +
        '<div class="cs-style-grid">' +
          '<button type="button" class="cs-style-chip is-active" data-ai-style="cinematic">🎬 سينمائي دافئ</button>' +
          '<button type="button" class="cs-style-chip" data-ai-style="educational">🎓 وثائقي تعليمي</button>' +
          '<button type="button" class="cs-style-chip" data-ai-style="cartoon">🎨 قصصي مصوّر</button>' +
          '<button type="button" class="cs-style-chip" data-ai-style="space">🌌 فضائي مضيء</button>' +
          '<button type="button" class="cs-style-chip" data-ai-style="news">📰 تقرير معرفي</button>' +
        '</div>' +
        '<div class="cs-controls-row">' +
          '<div style="flex:1 1 180px;">' +
            '<label class="cs-field-label" style="margin-top:0;">المدة والمزامنة</label>' +
            '<select id="csAiDurationSelect" class="cs-select">' +
              '<option value="auto" selected>تلقائي متزامن مع الصوت (موصى به)</option>' +
              '<option value="30">30 ثانية — موجز</option>' +
              '<option value="45">45 ثانية — مثالي</option>' +
              '<option value="60">60 ثانية — دقيقة كاملة</option>' +
              '<option value="90">90 ثانية — دقيقة ونصف</option>' +
              '<option value="120">120 ثانية — دقيقتان</option>' +
              '<option value="180">180 ثانية — 3 دقائق</option>' +
              '<option value="300">300 ثانية — 5 دقائق</option>' +
            '</select>' +
          '</div>' +
          '<div style="flex:1 1 160px;">' +
            '<label class="cs-field-label" style="margin-top:0;">صوت المعلّق العربي</label>' +
            '<select id="csAiVoiceSelect" class="cs-select">' +
              '<option value="male" selected>🎙️ معلّق وثائقي (صوت ذكوري طبيعي)</option>' +
              '<option value="female">🎙️ معلّقة تعليمية (صوت نسائي واضح)</option>' +
              '<option value="none">🎵 موسيقى هادئة بدون تعليق صوتي</option>' +
            '</select>' +
          '</div>' +
          '<div style="flex:1 1 160px;">' +
            '<label class="cs-field-label" style="margin-top:0;">الأبعاد والدقة (HD)</label>' +
            '<select id="csAiAspectSelect" class="cs-select">' +
              '<option value="16:9" selected>16:9 أفقي HD (1280×720)</option>' +
              '<option value="9:16">9:16 طولي ريلز/شورتس (720×1280)</option>' +
              '<option value="1:1">1:1 مربع (900×900)</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="cs-controls-row" style="gap:16px;font-size:13px;font-weight:600;">' +
          '<label><input type="checkbox" id="csAiMusicChk" checked> 🎶 موسيقى خلفية هادئة مدمجة بالتصدير</label>' +
          '<label><input type="checkbox" id="csAiIncludeDraw"> 🎨 إدراج رسمتي الحالية من اللوحة</label>' +
          '<label><input type="checkbox" id="csAiHonorsChk"> 👑 إظهار شارة المتفوقين VIP</label>' +
        '</div>' +
        '<div class="cs-controls-row">' +
          '<button type="button" class="cs-btn cs-btn-primary" id="csAiGenerateBtn" style="flex:1;">✨ أنشئ الفيديو الاحترافي الآن (مجاناً)</button>' +
        '</div>' +
        '<div id="csAiGenProgressBox" class="cs-gen-progress-box" style="display:none;">' +
          '<div class="cs-gen-steps-row">' +
            '<span class="cs-gen-step" data-gen-step="1">1. السيناريو والمشاهد</span>' +
            '<span class="cs-gen-step" data-gen-step="2">2. الرسوم التوضيحية</span>' +
            '<span class="cs-gen-step" data-gen-step="3">3. الصوت العربي</span>' +
          '</div>' +
          '<div class="cs-progress-track" style="margin-top:8px;"><div id="csAiGenProgressFill" class="cs-progress-fill"></div></div>' +
          '<div id="csAiGenProgressLabel" class="cs-sub-text" style="margin:6px 0 0;font-weight:700;"></div>' +
        '</div>' +
        '<div id="csAiStatus" class="cs-sub-text" style="margin-top:8px;font-weight:700;"></div>' +
      '</div>' +
      '<div class="cs-card" id="csAiPlayerCard" style="display:none;">' +
        '<div class="cs-card-header">' +
          '<h3 class="cs-card-title" id="csAiMovieTitle">🎬 العرض السينمائي</h3>' +
          '<span id="csAiTimeLabel" style="font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;">00:00 / 00:45</span>' +
        '</div>' +
        '<div id="csAiStageWrap" class="cs-stage-wrap" data-aspect="16:9">' +
          '<canvas id="csAiVideoCanvas" class="cs-stage-canvas" width="1280" height="720"></canvas>' +
        '</div>' +
        '<div class="cs-progress-track"><div id="csAiProgressFill" class="cs-progress-fill"></div></div>' +
        '<div id="csAiSubtitle" class="cs-subtitle-bar">...</div>' +
        '<div id="csAiScenesStrip" class="cs-scene-strip"></div>' +
        '<div class="cs-controls-row">' +
          '<button type="button" class="cs-btn cs-btn-primary" id="csAiPlayPauseBtn">⏸ إيقاف مؤقت</button>' +
          '<button type="button" class="cs-btn" id="csAiRestartBtn">⏮ من البداية</button>' +
          '<button type="button" class="cs-btn cs-btn-accent" id="csAiRecordBtn">⬇️ تسجيل وتنزيل HD بالصوت</button>' +
          '<button type="button" class="cs-btn cs-btn-warn" id="csAiStopRecBtn" style="display:none;">⏹️ إنهاء وحفظ الآن</button>' +
        '</div>' +
        '<div id="csAiRecordStatus" class="cs-record-status-box" style="display:none;"></div>' +
        '<div class="cs-field-label" style="margin-top:14px;">📑 خطة المشاهد والتعليق الصوتي (اضغط على أي مشهد للانتقال إليه مباشرة)</div>' +
        '<div id="csAiSceneCards" class="cs-scene-cards-grid"></div>' +
      '</div>';

    // Panel 4: Integrated Video Creator (from Images/Text) + Uploaded Video Editor
    var vePanel = document.createElement('div');
    vePanel.id = 'csPanel_videoedit';
    vePanel.className = 'cs-panel';
    vePanel.innerHTML =
      '<div class="cs-card">' +
        '<div class="cs-card-header">' +
          '<h3 class="cs-card-title">🎞️ محرر ومنشئ الفيديو الطويل</h3>' +
        '</div>' +
        '<div class="cs-ve-mode-bar">' +
          '<button type="button" class="cs-ve-mode-btn is-active" data-ve-source="create">✨ إنشاء فيديو طويل (من صور أو نص)</button>' +
          '<button type="button" class="cs-ve-mode-btn" data-ve-source="upload">📤 رفع فيديو جاهز وتعديله</button>' +
        '</div>' +
        '<div id="csVeCreatePane">' +
          '<p class="cs-sub-text">ارفع صورة أو عدة صور من جهازك، أو اكتب فكرة ونصاً (أو اجمع بينهما)، واختر أكبر مدة حتى 15 دقيقة كاملة؛ ثم عدّل النتيجة بالفلاتر والنصوص وصدّرها.</p>' +
          '<div class="cs-controls-row" style="margin-top:0;margin-bottom:8px;">' +
            '<label class="cs-btn cs-btn-accent" style="display:inline-flex;align-items:center;">🖼️ رفع صور (صورة أو عدة صور)<input type="file" id="csVeImagesInput" accept="image/*" multiple style="display:none;"></label>' +
            '<span id="csVeImagesCount" class="cs-sub-text" style="margin:0;">لم تُرفع صور بعد (يمكنك رفع حتى 12 صورة أو الاكتفاء بالنص)</span>' +
          '</div>' +
          '<div id="csVeImagesStrip" class="cs-ve-images-strip"></div>' +
          '<textarea id="csVeGenPrompt" class="cs-textarea" placeholder="اكتب النص أو القصة أو الشرح الذي تريد تحويله إلى فيديو طويل... (اختياري إذا رفعت صوراً)"></textarea>' +
          '<div class="cs-controls-row">' +
            '<div style="flex:1 1 200px;">' +
              '<label class="cs-field-label" style="margin-top:0;">مدة الفيديو (أكبر وقت ممكن)</label>' +
              '<select id="csVeGenDuration" class="cs-select">' +
                '<option value="60">60 ثانية — دقيقة كاملة</option>' +
                '<option value="120">120 ثانية — دقيقتان</option>' +
                '<option value="180" selected>180 ثانية — 3 دقائق</option>' +
                '<option value="300">300 ثانية — 5 دقائق كاملة</option>' +
                '<option value="600">600 ثانية — 10 دقائق كاملة</option>' +
                '<option value="900">900 ثانية — 15 دقيقة (أقصى مدة)</option>' +
              '</select>' +
            '</div>' +
            '<div style="display:flex;flex-direction:column;gap:6px;flex:1 1 230px;font-size:13px;font-weight:600;">' +
              '<label><input type="checkbox" id="csVeGenIncludeDraw"> إدراج رسمتي من اللوحة داخل الفيديو</label>' +
              '<label><input type="checkbox" id="csVeGenVoice" checked> تعليق صوتي عربي تلقائي</label>' +
              '<label><input type="checkbox" id="csVeGenMusic" checked> موسيقى خلفية هادئة</label>' +
            '</div>' +
          '</div>' +
          '<div class="cs-controls-row">' +
            '<button type="button" class="cs-btn cs-btn-primary" id="csVeGenerateBtn" style="flex:1;">🎬 إنشاء وتشغيل الفيديو داخل المحرر الآن</button>' +
          '</div>' +
          '<div id="csVeGenStatus" class="cs-sub-text" style="margin-top:8px;"></div>' +
        '</div>' +
        '<div id="csVeUploadPane" style="display:none;">' +
          '<p class="cs-sub-text">ارفع أي فيديو من جهازك لقص البداية والنهاية، تسريعه أو إبطائه، إضافة فلاتر ألوان، تدويره، كتابة نص عربي، أو ختم رسمتك عليه.</p>' +
          '<label class="cs-btn cs-btn-primary" style="display:inline-flex;align-items:center;">📤 اختر فيديو من جهازك<input type="file" id="csUploadVideoInput" accept="video/*" style="display:none;"></label>' +
        '</div>' +
        '<div id="csVeWorkspace" style="display:none;margin-top:14px;padding-top:14px;border-top:1px solid rgba(0,0,0,0.08);">' +
          '<div class="cs-grid-2">' +
            '<div>' +
              '<canvas id="csVeCanvas" class="cs-stage-canvas" width="768" height="432"></canvas>' +
              '<div id="csVeGenTimelineControls" style="display:none;">' +
                '<div class="cs-progress-track"><div id="csVeGenProgress" class="cs-progress-fill"></div></div>' +
                '<div id="csVeGenSubtitle" class="cs-subtitle-bar">...</div>' +
                '<div id="csVeScenesStrip" class="cs-scene-strip"></div>' +
              '</div>' +
              '<div class="cs-controls-row">' +
                '<button type="button" class="cs-btn cs-btn-primary" id="csVePlayBtn">▶️ تشغيل المعاينة</button>' +
                '<button type="button" class="cs-btn" id="csVeMuteBtn">🔊 الصوت: مفعّل</button>' +
                '<span id="csVeCurrTime" style="font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;">00:00 / 00:00</span>' +
              '</div>' +
              '<div id="csVeTrimReadout" class="cs-sub-text" style="margin-top:8px;"></div>' +
              '<div class="cs-controls-row">' +
                '<button type="button" class="cs-btn cs-btn-accent" id="csVeExportBtn" style="flex:1;">💾 حفظ وتنزيل الفيديو (.webm)</button>' +
                '<button type="button" class="cs-btn cs-btn-warn" id="csVeStopExportBtn" style="display:none;">⏹️ إنهاء وحفظ الآن</button>' +
              '</div>' +
              '<div id="csVeExportStatus" class="cs-sub-text" style="margin-top:6px;"></div>' +
            '</div>' +
            '<div>' +
              '<div id="csVeTrimControls">' +
                '<label class="cs-field-label">قص البداية (ثانية)</label>' +
                '<input type="range" id="csVeTrimStart" min="0" max="10" step="0.2" value="0" style="width:100%;accent-color:#2e7d32;">' +
                '<label class="cs-field-label">قص النهاية (ثانية)</label>' +
                '<input type="range" id="csVeTrimEnd" min="0" max="10" step="0.2" value="10" style="width:100%;accent-color:#2e7d32;">' +
              '</div>' +
              '<div class="cs-controls-row">' +
                '<div style="flex:1;"><label class="cs-field-label" style="margin-top:0;">السرعة</label><select id="csVeSpeedSel" class="cs-select"><option value="0.5">0.5× بطيء</option><option value="1" selected>1× عادي</option><option value="1.5">1.5× سريع</option><option value="2">2× مضاعف</option></select></div>' +
                '<div style="flex:1;"><label class="cs-field-label" style="margin-top:0;">الفلتر</label><select id="csVeFilterSel" class="cs-select"><option value="none">أصلي</option><option value="warm">دافئ سينمائي</option><option value="vivid">إشراق حيوي</option><option value="bw">أبيض وأسود</option><option value="cool">أزرق بارد</option><option value="vintage">عتيق</option></select></div>' +
              '</div>' +
              '<label class="cs-field-label">السطوع (<span id="csVeBrightVal">100</span>%)</label>' +
              '<input type="range" id="csVeBrightRange" min="50" max="160" value="100" style="width:100%;accent-color:#1565c0;">' +
              '<label class="cs-field-label">التباين (<span id="csVeContVal">100</span>%)</label>' +
              '<input type="range" id="csVeContRange" min="60" max="170" value="100" style="width:100%;accent-color:#1565c0;">' +
              '<div class="cs-controls-row">' +
                '<button type="button" class="cs-btn" id="csVeRotateBtn">↻ تدوير 90°</button>' +
                '<button type="button" class="cs-btn" id="csVeFlipBtn">⇄ قلب أفقي</button>' +
                '<button type="button" class="cs-btn" id="csVeStampBtn">🖼️ إضافة رسمتي كختم</button>' +
              '</div>' +
              '<label class="cs-field-label">إضافة نص فوق الفيديو</label>' +
              '<input type="text" id="csVeTextOverlay" class="cs-input" placeholder="اكتب عنواناً يظهر على الفيديو...">' +
              '<div class="cs-controls-row">' +
                '<select id="csVeTextPos" class="cs-select" style="flex:1;"><option value="bottom">موضع النص: بالأسفل</option><option value="middle">في المنتصف</option><option value="top">بالأعلى</option></select>' +
                '<input type="color" id="csVeTextColor" value="#ffffff" style="width:48px;height:40px;border:1px solid #cbd5e1;border-radius:10px;padding:2px;background:#fff;">' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    content.appendChild(animPanel);
    content.appendChild(aiPanel);
    content.appendChild(vePanel);

    bindStudioEvents();
    setTimeout(function () {
      if (bridge().fitCanvas) bridge().fitCanvas();
    }, 100);
  }

  function bindStudioEvents() {
    // Tab switching
    document.querySelectorAll('.cs-tab-btn').forEach(function (btn) {
      btn.onclick = function () {
        switchStudioTab(btn.getAttribute('data-cs-tab'));
      };
    });

    // Mobile side drawers & Desktop sidebar collapse toggles
    document.querySelectorAll('[data-cs-open-drawer]').forEach(function (btn) {
      btn.onclick = function () {
        openMobileDrawer(btn.getAttribute('data-cs-open-drawer'));
      };
    });
    document.querySelectorAll('[data-cs-close-drawer]').forEach(function (btn) {
      btn.onclick = closeMobileDrawers;
    });
    var backdrop = document.getElementById('csDrawerBackdrop');
    if (backdrop) backdrop.onclick = closeMobileDrawers;

    var drawPanel = document.getElementById('csDrawPanel');
    var toggleToolsBtn = document.getElementById('csToggleToolsRailBtn');
    if (toggleToolsBtn && drawPanel) {
      toggleToolsBtn.onclick = function () {
        var collapsed = drawPanel.classList.toggle('is-collapsed-tools');
        toggleToolsBtn.classList.toggle('is-active', !collapsed);
        setTimeout(function () { if (bridge().fitCanvas) bridge().fitCanvas(); }, 80);
      };
    }
    var toggleInspBtn = document.getElementById('csToggleInspectorRailBtn');
    if (toggleInspBtn && drawPanel) {
      toggleInspBtn.onclick = function () {
        var collapsed = drawPanel.classList.toggle('is-collapsed-inspector');
        toggleInspBtn.classList.toggle('is-active', !collapsed);
        setTimeout(function () { if (bridge().fitCanvas) bridge().fitCanvas(); }, 80);
      };
    }

    // Pro drawing tools
    document.querySelectorAll('[data-pro-tool]').forEach(function (btn) {
      btn.onclick = function () {
        currentTool = btn.getAttribute('data-pro-tool');
        document.querySelectorAll('[data-pro-tool]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        installToolDelegate();
      };
    });

    var mirrorBtn = document.getElementById('csMirrorBtn');
    if (mirrorBtn) {
      mirrorBtn.onclick = function () {
        mirrorMode = !mirrorMode;
        window.__creativeMirrorMode = mirrorMode;
        mirrorBtn.classList.toggle('is-active', mirrorMode);
        toast(mirrorMode ? '🪞 تم تفعيل وضع الرسم المتماثل (المرآة)' : 'تم إيقاف وضع المرآة');
      };
    }

    var bgSel = document.getElementById('csBackdropSelect');
    if (bgSel) {
      bgSel.onchange = function () {
        if (bgSel.value) applyCanvasBackdrop(bgSel.value);
        bgSel.value = '';
      };
    }

    // Image upload & edits
    var imgRot = 0;
    var imgFlip = false;
    var imgFx = 'none';
    var imgInput = document.getElementById('csUploadImageInput');
    if (imgInput) {
      imgInput.onchange = function () {
        if (imgInput.files && imgInput.files[0]) {
          imgRot = 0; imgFlip = false; imgFx = 'none';
          closeMobileDrawers();
          handleUploadedImage(imgInput.files[0]);
        }
        imgInput.value = '';
      };
    }
    document.querySelectorAll('[data-img-fx]').forEach(function (b) {
      b.onclick = function () {
        imgFx = b.getAttribute('data-img-fx');
        drawUploadedImageWithFilter(imgFx, imgRot, imgFlip);
      };
    });
    var rotBtn = document.getElementById('csImgRotateBtn');
    if (rotBtn) rotBtn.onclick = function () { imgRot = (imgRot + 90) % 360; drawUploadedImageWithFilter(imgFx, imgRot, imgFlip); };
    var flipBtn = document.getElementById('csImgFlipBtn');
    if (flipBtn) flipBtn.onclick = function () { imgFlip = !imgFlip; drawUploadedImageWithFilter(imgFx, imgRot, imgFlip); };

    // Animation studio controls
    var animRefresh = document.getElementById('csAnimRefreshBtn');
    if (animRefresh) animRefresh.onclick = startLiveDrawingAnimation;
    var animToggle = document.getElementById('csAnimPlayToggle');
    if (animToggle) {
      animToggle.onclick = function () {
        animState.playing = !animState.playing;
        this.textContent = animState.playing ? '⏸ إيقاف مؤقت' : '▶️ تشغيل الحركة';
      };
    }
    var effSel = document.getElementById('csAnimEffectSelect');
    if (effSel) effSel.onchange = function () { animState.effect = this.value; animState.playingFrames = false; };
    var wthSel = document.getElementById('csAnimWeatherSelect');
    if (wthSel) wthSel.onchange = function () { animState.weather = this.value; };
    var bdSel = document.getElementById('csAnimBackdropSelect');
    if (bdSel) bdSel.onchange = function () { animState.backdrop = this.value; };
    var spdRange = document.getElementById('csAnimSpeedRange');
    if (spdRange) {
      spdRange.oninput = function () {
        animState.speed = parseFloat(this.value) || 1;
        var v = document.getElementById('csAnimSpeedVal');
        if (v) v.textContent = animState.speed.toFixed(1) + 'x';
      };
    }
    var animExport = document.getElementById('csAnimExportBtn');
    if (animExport) {
      animExport.onclick = function () {
        if (animState.recording) return;
        animState.recording = true;
        animExport.disabled = true;
        var st = document.getElementById('csAnimStatus');
        if (st) st.textContent = '🔴 جاري تسجيل فيديو الرسمة المتحركة (12 ثانية)...';
        recordCanvasToWebm(document.getElementById('csAnimCanvas'), 12000, st, function () {
          animState.recording = false;
          animExport.disabled = false;
        });
      };
    }

    // Stop-motion frames
    var addFrameBtn = document.getElementById('csAddFrameBtn');
    if (addFrameBtn) {
      addFrameBtn.onclick = function () {
        var c = bridge().getCanvas && bridge().getCanvas();
        if (!c) return;
        var url = c.toDataURL('image/png');
        var im = new Image();
        im.src = url;
        animState.frames.push({ dataUrl: url, _imgObj: im });
        animState.frameIndex = animState.frames.length - 1;
        renderFramesStrip();
        updateOnionOverlay();
        toast('➕ تم التقاط الإطار رقم ' + animState.frames.length);
      };
    }
    var onionBtn = document.getElementById('csOnionToggleBtn');
    if (onionBtn) {
      onionBtn.onclick = function () {
        animState.onionSkin = !animState.onionSkin;
        this.textContent = animState.onionSkin ? '👻 شفافية الإطار السابق: مفعّلة' : '👻 شفافية الإطار السابق: متوقفة';
        updateOnionOverlay();
      };
    }
    var playFramesBtn = document.getElementById('csPlayFramesBtn');
    if (playFramesBtn) {
      playFramesBtn.onclick = function () {
        if (animState.frames.length < 2) {
          toast('التقط إطارين على الأقل من لوحة الرسم لتشغيل الرسوم المتحركة');
          return;
        }
        animState.playingFrames = !animState.playingFrames;
        this.textContent = animState.playingFrames ? '⏹️ العودة للتحريك المباشر' : '▶️ تشغيل الإطارات المتتالية';
      };
    }
    var delFrameBtn = document.getElementById('csDelFrameBtn');
    if (delFrameBtn) {
      delFrameBtn.onclick = function () {
        if (!animState.frames.length) return;
        animState.frames.splice(animState.frameIndex, 1);
        animState.frameIndex = Math.max(0, animState.frameIndex - 1);
        if (animState.frames.length < 2) animState.playingFrames = false;
        renderFramesStrip();
        updateOnionOverlay();
      };
    }
    var fpsRange = document.getElementById('csFpsRange');
    if (fpsRange) {
      fpsRange.oninput = function () {
        animState.fps = parseInt(this.value, 10) || 4;
        var fv = document.getElementById('csFpsVal');
        if (fv) fv.textContent = String(animState.fps);
      };
    }

    // AI Video Maker Pro Controls
    function renderAiImagesStrip() {
      var strip = document.getElementById('csAiImagesStrip');
      var countEl = document.getElementById('csAiImagesCount');
      if (countEl) {
        countEl.textContent = aiVideoState.uploadedPhotos.length
          ? 'تم تجهيز ' + aiVideoState.uploadedPhotos.length + ' صورة للتحريك السينمائي'
          : 'لم تُرفع صور بعد (يمكنك رفع صورة واحدة لتحريكها أو حتى 12 صورة متتابعة)';
      }
      if (!strip) return;
      if (!aiVideoState.uploadedPhotos.length) { strip.innerHTML = ''; return; }
      strip.innerHTML = aiVideoState.uploadedPhotos.map(function (ph, idx) {
        return '<div class="cs-ve-img-card">' +
          '<img src="' + ph.dataUrl + '" alt="صورة ' + (idx + 1) + '">' +
          '<button type="button" class="cs-ve-img-remove" data-ai-rm-img="' + idx + '" aria-label="حذف">×</button>' +
          '<div class="cs-frame-num">صورة ' + (idx + 1) + '</div>' +
        '</div>';
      }).join('');
      strip.querySelectorAll('[data-ai-rm-img]').forEach(function (btn) {
        btn.onclick = function () {
          var idx = parseInt(btn.getAttribute('data-ai-rm-img'), 10);
          aiVideoState.uploadedPhotos.splice(idx, 1);
          renderAiImagesStrip();
        };
      });
    }

    document.querySelectorAll('[data-ai-vmode]').forEach(function (btn) {
      btn.onclick = function () {
        var mode = btn.getAttribute('data-ai-vmode');
        aiVideoState.visualMode = mode;
        document.querySelectorAll('[data-ai-vmode]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        var pBox = document.getElementById('csAiPhotoBox');
        if (pBox) pBox.style.display = (mode === 'image_to_video' || mode === 'hybrid') ? 'block' : 'none';
        var drawChk = document.getElementById('csAiIncludeDraw');
        if (drawChk && mode === 'hybrid') drawChk.checked = true;
      };
    });

    document.querySelectorAll('[data-ai-style]').forEach(function (btn) {
      btn.onclick = function () {
        aiVideoState.stylePreset = btn.getAttribute('data-ai-style');
        document.querySelectorAll('[data-ai-style]').forEach(function (b) { b.classList.toggle('is-active', b === btn); });
      };
    });

    var aiImgsInp = document.getElementById('csAiImagesInput');
    if (aiImgsInp) {
      aiImgsInp.onchange = function () {
        if (!aiImgsInp.files || !aiImgsInp.files.length) return;
        var remaining = Math.max(0, 12 - aiVideoState.uploadedPhotos.length);
        if (!remaining) { toast('الحد الأقصى 12 صورة'); aiImgsInp.value = ''; return; }
        var files = Array.prototype.slice.call(aiImgsInp.files, 0, remaining);
        Promise.all(files.map(compressImageFileToDataUrl)).then(function (items) {
          aiVideoState.uploadedPhotos = aiVideoState.uploadedPhotos.concat(items);
          renderAiImagesStrip();
          toast('🖼️ تم تجهيز ' + items.length + ' صورة للتحريك!');
        }).catch(function (err) {
          toast((err && err.message) || 'تعذر تحميل الصورة');
        });
        aiImgsInp.value = '';
      };
    }

    document.querySelectorAll('[data-ai-idea]').forEach(function (chip) {
      chip.onclick = function () {
        var inp = document.getElementById('csAiPromptInput');
        if (inp) inp.value = chip.getAttribute('data-ai-idea');
      };
    });
    var genBtn = document.getElementById('csAiGenerateBtn');
    if (genBtn) genBtn.onclick = generateAiVideoFromThought;

    var aiPlayPause = document.getElementById('csAiPlayPauseBtn');
    if (aiPlayPause) {
      aiPlayPause.onclick = function () {
        if (!aiVideoState.storyboard) return;
        if (aiVideoState.elapsed >= aiVideoState.durationSeconds) {
          aiVideoState.elapsed = 0;
          aiVideoState.lastSpokenScene = -1;
          aiVideoState.paused = false;
          startAiMusic(aiVideoState.storyboard.musicMood);
          this.textContent = '⏸ إيقاف مؤقت';
          return;
        }
        aiVideoState.paused = !aiVideoState.paused;
        this.textContent = aiVideoState.paused ? '▶️ استئناف' : '⏸ إيقاف مؤقت';
        if (aiVideoState.paused) {
          stopAiVoiceover();
          stopAiMusic();
        } else {
          startAiMusic(aiVideoState.storyboard.musicMood);
          var curInfo = getSceneAtElapsed(aiVideoState.elapsed, aiVideoState.storyboard.scenes, aiVideoState.sceneTimings);
          if (aiVideoState.storyboard.scenes && aiVideoState.storyboard.scenes[curInfo.sIdx]) {
            aiVideoState.lastSpokenScene = curInfo.sIdx;
            playSceneVoiceover(aiVideoState.storyboard.scenes[curInfo.sIdx]);
          }
        }
      };
    }
    var aiRestart = document.getElementById('csAiRestartBtn');
    if (aiRestart) {
      aiRestart.onclick = function () {
        if (!aiVideoState.storyboard) return;
        stopAiVoiceover();
        aiVideoState.elapsed = 0;
        aiVideoState.lastSpokenScene = -1;
        aiVideoState.paused = false;
        var pp = document.getElementById('csAiPlayPauseBtn');
        if (pp) pp.textContent = '⏸ إيقاف مؤقت';
        startAiMusic(aiVideoState.storyboard.musicMood);
      };
    }
    var aiRec = document.getElementById('csAiRecordBtn');
    var aiStopRec = document.getElementById('csAiStopRecBtn');
    if (aiRec) {
      aiRec.onclick = function () {
        if (!aiVideoState.storyboard || aiVideoState.recording) return;
        aiVideoState.recording = true;
        aiRec.disabled = true;
        if (aiStopRec) aiStopRec.style.display = 'inline-flex';
        stopAiVoiceover();
        aiVideoState.elapsed = 0;
        aiVideoState.lastSpokenScene = -1;
        aiVideoState.paused = false;
        var pp = document.getElementById('csAiPlayPauseBtn');
        if (pp) pp.textContent = '⏸ إيقاف مؤقت';
        startAiMusic(aiVideoState.storyboard.musicMood);
        var st = document.getElementById('csAiRecordStatus');
        if (st) {
          st.style.display = 'block';
          st.textContent = '🔴 جاري التسجيل والتصدير بجودة HD مع الصوت (' + formatSec(aiVideoState.durationSeconds) + ')...';
        }
        var remainMs = aiVideoState.durationSeconds * 1000 + 350;
        var wantAudio = Boolean(aiVideoState.musicEnabled || (aiVideoState.speechEnabled && aiVideoState.narratorVoice !== 'none'));
        aiVideoState.activeRecorder = recordCanvasToWebm(
          document.getElementById('csAiVideoCanvas'),
          remainMs,
          st,
          function () {
            aiVideoState.recording = false;
            aiVideoState.activeRecorder = null;
            aiRec.disabled = false;
            if (aiStopRec) aiStopRec.style.display = 'none';
          },
          { includeAudio: wantAudio }
        );
      };
    }
    if (aiStopRec) {
      aiStopRec.onclick = function () {
        if (aiVideoState.activeRecorder && typeof aiVideoState.activeRecorder.stopAndSaveNow === 'function') {
          aiVideoState.activeRecorder.stopAndSaveNow();
        }
      };
    }

    // Video Editor (both Long-Form Video Creator + Uploaded Video Editor)
    document.querySelectorAll('[data-ve-source]').forEach(function (btn) {
      btn.onclick = function () {
        var src = btn.getAttribute('data-ve-source');
        videoEditState.sourceTab = src;
        document.querySelectorAll('[data-ve-source]').forEach(function (b) {
          b.classList.toggle('is-active', b === btn);
        });
        var cp = document.getElementById('csVeCreatePane');
        var up = document.getElementById('csVeUploadPane');
        if (cp) cp.style.display = src === 'create' ? 'block' : 'none';
        if (up) up.style.display = src === 'upload' ? 'block' : 'none';
      };
    });

    var veImgsInput = document.getElementById('csVeImagesInput');
    if (veImgsInput) {
      veImgsInput.onchange = function () {
        if (veImgsInput.files && veImgsInput.files.length) handleVeMultiImages(veImgsInput.files);
        veImgsInput.value = '';
      };
    }

    var veGenBtn = document.getElementById('csVeGenerateBtn');
    if (veGenBtn) veGenBtn.onclick = generateLongVideoInEditor;

    var vidInput = document.getElementById('csUploadVideoInput');
    if (vidInput) {
      vidInput.onchange = function () {
        if (vidInput.files && vidInput.files[0]) handleUploadedVideo(vidInput.files[0]);
        vidInput.value = '';
      };
    }
    var vePlay = document.getElementById('csVePlayBtn');
    if (vePlay) {
      vePlay.onclick = function () {
        if (videoEditState.mode === 'generated') {
          if (!videoEditState.storyboard) return;
          if (videoEditState.genElapsed >= videoEditState.genDuration) {
            videoEditState.genElapsed = 0;
            videoEditState.genLastSpoken = -1;
            videoEditState.playing = true;
            if (videoEditState.genMusic && !videoEditState.muted) {
              aiVideoState.playing = true;
              aiVideoState.paused = false;
              aiVideoState.musicEnabled = true;
              startAiMusic(videoEditState.storyboard.musicMood);
            }
            this.textContent = '⏸ إيقاف المعاينة';
            return;
          }
          videoEditState.playing = !videoEditState.playing;
          this.textContent = videoEditState.playing ? '⏸ إيقاف المعاينة' : '▶️ تشغيل المعاينة';
          if (!videoEditState.playing) {
            stopAiMusic();
            try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
          } else if (videoEditState.genMusic && !videoEditState.muted) {
            aiVideoState.playing = true;
            aiVideoState.paused = false;
            aiVideoState.musicEnabled = true;
            startAiMusic(videoEditState.storyboard.musicMood);
          }
          return;
        }
        var v = videoEditState.videoEl;
        if (!v) return;
        if (videoEditState.playing) {
          v.pause();
          videoEditState.playing = false;
          this.textContent = '▶️ تشغيل المعاينة';
        } else {
          if (v.currentTime < videoEditState.startTime || v.currentTime >= videoEditState.endTime) {
            v.currentTime = videoEditState.startTime;
          }
          v.playbackRate = videoEditState.speed;
          v.muted = videoEditState.muted;
          v.play().catch(function () {});
          videoEditState.playing = true;
          this.textContent = '⏸ إيقاف المعاينة';
        }
      };
    }
    var veMute = document.getElementById('csVeMuteBtn');
    if (veMute) {
      veMute.onclick = function () {
        videoEditState.muted = !videoEditState.muted;
        if (videoEditState.videoEl) videoEditState.videoEl.muted = videoEditState.muted;
        if (videoEditState.muted) {
          stopAiMusic();
          try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
        } else if (videoEditState.mode === 'generated' && videoEditState.playing && videoEditState.genMusic && videoEditState.storyboard) {
          aiVideoState.playing = true;
          aiVideoState.paused = false;
          aiVideoState.musicEnabled = true;
          startAiMusic(videoEditState.storyboard.musicMood);
        }
        this.textContent = videoEditState.muted ? '🔇 الصوت: مكتوم' : '🔊 الصوت: مفعّل';
      };
    }
    var ts = document.getElementById('csVeTrimStart');
    var te = document.getElementById('csVeTrimEnd');
    if (ts) ts.oninput = function () {
      videoEditState.startTime = Math.min(parseFloat(this.value) || 0, Math.max(0, videoEditState.endTime - 0.5));
      if (videoEditState.videoEl) videoEditState.videoEl.currentTime = videoEditState.startTime;
      updateVeTrimLabels();
    };
    if (te) te.oninput = function () {
      videoEditState.endTime = Math.max(parseFloat(this.value) || 1, videoEditState.startTime + 0.5);
      updateVeTrimLabels();
    };
    var veSpd = document.getElementById('csVeSpeedSel');
    if (veSpd) veSpd.onchange = function () {
      videoEditState.speed = parseFloat(this.value) || 1;
      if (videoEditState.videoEl) videoEditState.videoEl.playbackRate = videoEditState.speed;
    };
    var veFlt = document.getElementById('csVeFilterSel');
    if (veFlt) veFlt.onchange = function () { videoEditState.filter = this.value; };
    var veBr = document.getElementById('csVeBrightRange');
    if (veBr) veBr.oninput = function () {
      videoEditState.brightness = parseInt(this.value, 10) || 100;
      var lb = document.getElementById('csVeBrightVal');
      if (lb) lb.textContent = String(videoEditState.brightness);
    };
    var veCt = document.getElementById('csVeContRange');
    if (veCt) veCt.oninput = function () {
      videoEditState.contrast = parseInt(this.value, 10) || 100;
      var lc = document.getElementById('csVeContVal');
      if (lc) lc.textContent = String(videoEditState.contrast);
    };
    var veRot = document.getElementById('csVeRotateBtn');
    if (veRot) veRot.onclick = function () { videoEditState.rotate = (videoEditState.rotate + 90) % 360; };
    var veFlp = document.getElementById('csVeFlipBtn');
    if (veFlp) veFlp.onclick = function () { videoEditState.flipX = !videoEditState.flipX; };
    var veStp = document.getElementById('csVeStampBtn');
    if (veStp) {
      veStp.onclick = function () {
        videoEditState.stampDrawing = !videoEditState.stampDrawing;
        this.classList.toggle('cs-btn-primary', videoEditState.stampDrawing);
        if (videoEditState.stampDrawing) {
          var dc = bridge().getCanvas && bridge().getCanvas();
          if (dc) {
            var si = new Image();
            si.src = dc.toDataURL('image/png');
            videoEditState.stampImg = si;
          }
        }
      };
    }
    var veTxt = document.getElementById('csVeTextOverlay');
    if (veTxt) veTxt.oninput = function () { videoEditState.overlayText = this.value; };
    var vePos = document.getElementById('csVeTextPos');
    if (vePos) vePos.onchange = function () { videoEditState.overlayPos = this.value; };
    var veCol = document.getElementById('csVeTextColor');
    if (veCol) veCol.oninput = function () { videoEditState.overlayColor = this.value; };
    var veExp = document.getElementById('csVeExportBtn');
    if (veExp) veExp.onclick = exportEditedVideo;
    var veStopExp = document.getElementById('csVeStopExportBtn');
    if (veStopExp) {
      veStopExp.onclick = function () {
        if (videoEditState.activeRecorder && typeof videoEditState.activeRecorder.stopAndSaveNow === 'function') {
          videoEditState.activeRecorder.stopAndSaveNow();
        }
      };
    }
  }

  window.openCreativeStudioTab = function (tabKey) {
    mountProCreativityStudio();
    switchStudioTab(tabKey || 'draw');
  };

  document.addEventListener('DOMContentLoaded', function () {
    setTimeout(mountProCreativityStudio, 150);
  });
  window.addEventListener('load', mountProCreativityStudio);

  var dsEl = document.getElementById('drawingScreen');
  if (dsEl && typeof MutationObserver !== 'undefined') {
    var dsObs = new MutationObserver(function () {
      if (dsEl.classList.contains('active')) {
        mountProCreativityStudio();
      } else {
        stopAllBackgroundLoops();
        if (studioMounted && activeTab !== 'draw') {
          switchStudioTab('draw');
        }
      }
    });
    dsObs.observe(dsEl, { attributes: true, attributeFilter: ['class'] });
  }
})();
