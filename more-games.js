// more-games.js - ألعاب الذكاء والتحدي الإضافية لمنصة الأستاذ حافظ التعليمية
(function () {
  'use strict';

  var activeCleanups = [];

  function registerCleanup(fn) {
    if (typeof fn === 'function') activeCleanups.push(fn);
  }

  function cleanupActiveGames() {
    while (activeCleanups.length > 0) {
      var fn = activeCleanups.pop();
      try { fn(); } catch (e) {}
    }
  }

  function shared() {
    return window.GamesShared || {};
  }

  function sfx(type) {
    if (typeof shared().playSound === 'function') {
      shared().playSound(type);
    }
  }

  function givePoints(pts) {
    if (typeof shared().awardPoints === 'function') {
      shared().awardPoints(pts);
    }
  }

  function backToHub() {
    cleanupActiveGames();
    if (typeof window.openEducationalGames === 'function') {
      window.openEducationalGames();
    }
  }

  function shuffleArray(arr) {
    var copy = arr.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // =========================================================================
  // 1. تحدي X-O الذكي (ضد الأستاذ الذكي أو لاعبين + وضع الأسئلة الاختياري)
  // =========================================================================
  var XO_QUIZ_BANK = [
    { q: 'ما هي عاصمة جمهورية مصر العربية؟', opts: ['الإسكندرية', 'القاهرة', 'أسوان', 'الأقصر'], a: 1 },
    { q: 'كم عدد أركان الإسلام؟', opts: ['4', '5', '6', '7'], a: 1 },
    { q: 'ناتج ضرب: 7 × 8 = ؟', opts: ['54', '56', '58', '64'], a: 1 },
    { q: 'أطول نهر في العالم يمر بمصر هو:', opts: ['دجلة', 'النيل', 'الفرات', 'الأمازون'], a: 1 },
    { q: 'الكوكب الأقرب إلى الشمس هو:', opts: ['الأرض', 'عطارد', 'المريخ', 'زحل'], a: 1 },
    { q: 'كم عدد أيام الأسبوع؟', opts: ['5', '6', '7', '8'], a: 2 },
    { q: 'الغاز الذي نتنفسه لنعيش هو:', opts: ['النيتروجين', 'الأكسجين', 'الهيليوم', 'ثاني أكسيد الكربون'], a: 1 },
    { q: 'مضاد كلمة "النور" هو:', opts: ['الضياء', 'الظلام', 'الفجر', 'الإشراق'], a: 1 },
    { q: 'أكبر قارات العالم مساحة هي:', opts: ['أفريقيا', 'أوروبا', 'آسيا', 'أستراليا'], a: 2 },
    { q: 'كم دقيقة في الساعة الواحدة؟', opts: ['30', '45', '60', '90'], a: 2 },
    { q: 'نصف العدد 50 يساوي:', opts: ['20', '25', '30', '15'], a: 1 },
    { q: 'جمع كلمة "كتاب":', opts: ['كتائب', 'كتب', 'كاتبون', 'مكاتب'], a: 1 }
  ];

  function startXoGame() {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var state = {
      board: Array(9).fill(''),
      turn: 'X',
      mode: 'smart', // smart | easy | pvp
      quizMode: false,
      scores: { X: 0, O: 0, draw: 0 },
      locked: false,
      winLine: null,
      over: false,
      pendingCell: null
    };

    var botTimer = null;
    registerCleanup(function () {
      clearTimeout(botTimer);
    });

    var WIN_LINES = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];

    function checkWinner(b) {
      for (var i = 0; i < WIN_LINES.length; i++) {
        var line = WIN_LINES[i];
        var a = line[0], c = line[1], d = line[2];
        if (b[a] && b[a] === b[c] && b[a] === b[d]) {
          return { winner: b[a], line: line };
        }
      }
      if (b.every(function (cell) { return cell !== ''; })) {
        return { winner: 'draw', line: null };
      }
      return null;
    }

    function minimax(b, isMax, depth) {
      var res = checkWinner(b);
      if (res) {
        if (res.winner === 'O') return 10 - depth;
        if (res.winner === 'X') return depth - 10;
        return 0;
      }
      var best = isMax ? -100 : 100;
      for (var i = 0; i < 9; i++) {
        if (!b[i]) {
          b[i] = isMax ? 'O' : 'X';
          var val = minimax(b, !isMax, depth + 1);
          b[i] = '';
          best = isMax ? Math.max(best, val) : Math.min(best, val);
        }
      }
      return best;
    }

    function pickBotMove() {
      var empty = [];
      for (var i = 0; i < 9; i++) {
        if (!state.board[i]) empty.push(i);
      }
      if (empty.length === 0) return -1;

      if (state.mode === 'easy') {
        if (Math.random() < 0.65) {
          return empty[Math.floor(Math.random() * empty.length)];
        }
      }

      // Smart bot using Minimax (first move center/corner variety)
      if (empty.length === 9 || (empty.length === 8 && !state.board[4])) {
        if (!state.board[4]) return 4;
      }
      var bestScore = -999;
      var bestMoves = [];
      for (var k = 0; k < empty.length; k++) {
        var idx = empty[k];
        state.board[idx] = 'O';
        var sc = minimax(state.board, false, 0);
        state.board[idx] = '';
        if (sc > bestScore) {
          bestScore = sc;
          bestMoves = [idx];
        } else if (sc === bestScore) {
          bestMoves.push(idx);
        }
      }
      return bestMoves[Math.floor(Math.random() * bestMoves.length)];
    }

    function resetBoard() {
      clearTimeout(botTimer);
      state.board = Array(9).fill('');
      state.turn = 'X';
      state.locked = false;
      state.winLine = null;
      state.over = false;
      state.pendingCell = null;
      render();
    }

    function commitMove(idx, player) {
      if (state.board[idx] || state.over) return;
      state.board[idx] = player;
      sfx('click');

      var result = checkWinner(state.board);
      if (result) {
        state.over = true;
        state.winLine = result.line;
        if (result.winner === 'draw') {
          state.scores.draw += 1;
          givePoints(5);
          sfx('click');
        } else {
          state.scores[result.winner] += 1;
          if (result.winner === 'X' || state.mode === 'pvp') {
            givePoints(20);
            sfx('win');
          } else {
            sfx('wrong');
          }
        }
        render();
        return;
      }

      state.turn = player === 'X' ? 'O' : 'X';
      render();

      if (state.mode !== 'pvp' && state.turn === 'O' && !state.over) {
        state.locked = true;
        render();
        botTimer = setTimeout(function () {
          state.locked = false;
          var move = pickBotMove();
          if (move !== -1) commitMove(move, 'O');
        }, 450);
      }
    }

    function openQuizForMove(idx) {
      var qBox = document.getElementById('xoQuizPrompt');
      if (!qBox) return;
      state.pendingCell = idx;
      state.locked = true;
      var item = XO_QUIZ_BANK[Math.floor(Math.random() * XO_QUIZ_BANK.length)];

      qBox.style.display = 'block';
      qBox.innerHTML =
        '<div style="font-weight:700;margin-bottom:10px;font-size:15px;">أجب لحجز المربع (' + state.turn + '): ' + escHtml(item.q) + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">' +
        item.opts.map(function (opt, oi) {
          return '<button type="button" class="ga-btn-secondary xo-q-opt" data-oi="' + oi + '" style="min-height:42px;">' + escHtml(opt) + '</button>';
        }).join('') +
        '</div>';

      qBox.querySelectorAll('.xo-q-opt').forEach(function (btn) {
        btn.onclick = function () {
          var chosen = parseInt(btn.getAttribute('data-oi'), 10);
          state.locked = false;
          qBox.style.display = 'none';
          if (chosen === item.a) {
            sfx('correct');
            givePoints(5);
            commitMove(idx, state.turn);
          } else {
            sfx('wrong');
            state.turn = state.turn === 'X' ? 'O' : 'X';
            render();
            var statusEl = document.getElementById('xoStatus');
            if (statusEl) statusEl.textContent = 'إجابة خاطئة! انتقل الدور إلى ' + state.turn;
            if (state.mode !== 'pvp' && state.turn === 'O' && !state.over) {
              state.locked = true;
              botTimer = setTimeout(function () {
                state.locked = false;
                var move = pickBotMove();
                if (move !== -1) commitMove(move, 'O');
              }, 500);
            }
          }
        };
      });
    }

    function render() {
      var oLabel = state.mode === 'pvp' ? 'اللاعب O' : 'المنافس';
      var statusText = 'دور: ' + (state.turn === 'X' ? 'اللاعب X' : oLabel);
      if (state.over) {
        var res = checkWinner(state.board);
        if (res && res.winner === 'draw') statusText = 'تعادل متكافئ بين الطرفين';
        else if (res && res.winner === 'X') statusText = 'فاز اللاعب X بجدارة (+20 نجمة)';
        else statusText = 'فاز ' + oLabel + ' في هذه الجولة';
      } else if (state.locked && state.turn === 'O' && state.mode !== 'pvp') {
        statusText = 'يفكر المنافس في حركته...';
      }

      container.innerHTML =
        '<div class="ga-wrap"><div class="ga-stage">' +
          '<div class="ga-hud">' +
            '<div class="ga-hud-title">⭕❌ تحدي X-O الذكي</div>' +
            '<div class="ga-hud-stats">' +
              '<span>X: ' + state.scores.X + '</span>' +
              '<span>· تعادل: ' + state.scores.draw + '</span>' +
              '<span>· ' + oLabel + ': ' + state.scores.O + '</span>' +
            '</div>' +
            '<button type="button" class="ga-btn-secondary" id="xoExitBtn">العودة للألعاب</button>' +
          '</div>' +
          '<div class="ga-mode-row">' +
            '<button type="button" class="ga-mode-btn' + (state.mode === 'smart' ? ' is-active' : '') + '" data-xo-mode="smart">الكمبيوتر الذكي</button>' +
            '<button type="button" class="ga-mode-btn' + (state.mode === 'easy' ? ' is-active' : '') + '" data-xo-mode="easy">مبتدئ</button>' +
            '<button type="button" class="ga-mode-btn' + (state.mode === 'pvp' ? ' is-active' : '') + '" data-xo-mode="pvp">لاعبان</button>' +
          '</div>' +
          '<div style="display:flex;justify-content:center;align-items:center;gap:10px;margin-bottom:10px;">' +
            '<button type="button" class="ga-btn-secondary" id="xoQuizToggle" style="' + (state.quizMode ? 'border-color:#2e7d32;background:#e8f5e9;color:#1b5e20;' : '') + '">' +
              (state.quizMode ? '✅ وضع الأسئلة: مفعّل' : '⚡ وضع الأسئلة: متوقف (لعب سريع)') +
            '</button>' +
          '</div>' +
          '<div id="xoStatus" style="text-align:center;font-weight:700;font-size:15px;margin:8px 0;">' + escHtml(statusText) + '</div>' +
          '<div id="xoQuizPrompt" style="display:none;margin:12px 0;padding:14px;border-radius:14px;border:1px solid #cbd5e1;background:#f8fafc;"></div>' +
          '<div class="ga-xo-board">' +
            state.board.map(function (val, idx) {
              var winClass = state.winLine && state.winLine.indexOf(idx) !== -1 ? ' is-win' : '';
              var markClass = val === 'X' ? ' is-x' : (val === 'O' ? ' is-o' : '');
              return '<button type="button" class="ga-xo-cell' + markClass + winClass + '" data-idx="' + idx + '"' + (val || state.over || state.locked ? ' disabled' : '') + '>' +
                (val ? val : '') +
              '</button>';
            }).join('') +
          '</div>' +
          '<div class="ga-summary-actions">' +
            '<button type="button" class="ga-btn-primary" id="xoNewRound">جولة جديدة</button>' +
          '</div>' +
        '</div></div>';

      document.getElementById('xoExitBtn').onclick = backToHub;
      document.getElementById('xoNewRound').onclick = resetBoard;
      document.getElementById('xoQuizToggle').onclick = function () {
        state.quizMode = !state.quizMode;
        resetBoard();
      };
      container.querySelectorAll('[data-xo-mode]').forEach(function (btn) {
        btn.onclick = function () {
          state.mode = btn.getAttribute('data-xo-mode');
          state.scores = { X: 0, O: 0, draw: 0 };
          resetBoard();
        };
      });
      container.querySelectorAll('.ga-xo-cell').forEach(function (cell) {
        cell.onclick = function () {
          var idx = parseInt(cell.getAttribute('data-idx'), 10);
          if (state.locked || state.over || state.board[idx]) return;
          if (state.quizMode) {
            openQuizForMove(idx);
          } else {
            commitMove(idx, state.turn);
          }
        };
      });
    }

    render();
  }

  // =========================================================================
  // 2. ثعبان الأرقام والمعرفة (HTML5 Canvas Snake Arcade)
  // =========================================================================
  function startSnakeGame() {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var GRID = 16;
    var CELL = 22;
    var CANVAS_SIZE = GRID * CELL; // 352
    var speedMs = 145;
    var loopId = null;
    var bestScore = Number(localStorage.getItem('ga_snake_best') || 0);

    var state = {
      snake: [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      score: 0,
      lives: 3,
      paused: false,
      over: false,
      prompt: '',
      targetVal: 0,
      targetFood: null,
      decoyFood: null,
      decoyVal: 0
    };

    function randomFreeCell(excludeList) {
      for (var tries = 0; tries < 200; tries++) {
        var cx = Math.floor(Math.random() * GRID);
        var cy = Math.floor(Math.random() * GRID);
        var clash = excludeList.some(function (p) { return p && p.x === cx && p.y === cy; });
        if (!clash) return { x: cx, y: cy };
      }
      return { x: 0, y: 0 };
    }

    function spawnChallenge() {
      var ops = ['+', '-', '×'];
      var op = ops[Math.floor(Math.random() * ops.length)];
      var a, b, ans;
      if (op === '+') {
        a = Math.floor(Math.random() * 14) + 2;
        b = Math.floor(Math.random() * 14) + 2;
        ans = a + b;
      } else if (op === '-') {
        a = Math.floor(Math.random() * 18) + 6;
        b = Math.floor(Math.random() * (a - 1)) + 1;
        ans = a - b;
      } else {
        a = Math.floor(Math.random() * 8) + 2;
        b = Math.floor(Math.random() * 8) + 2;
        ans = a * b;
      }
      var delta = (Math.floor(Math.random() * 4) + 1) * (Math.random() > 0.5 ? 1 : -1);
      var wrong = Math.max(1, ans + delta);
      if (wrong === ans) wrong = ans + 2;

      state.prompt = a + ' ' + op + ' ' + b + ' = ؟';
      state.targetVal = ans;
      state.decoyVal = wrong;
      state.targetFood = randomFreeCell(state.snake);
      state.decoyFood = randomFreeCell(state.snake.concat([state.targetFood]));
    }

    function setDirection(dx, dy) {
      if (state.over || state.paused) return;
      if (dx === -state.dir.x && dy === -state.dir.y) return;
      state.nextDir = { x: dx, y: dy };
    }

    function onKeyDown(e) {
      var gs = document.getElementById('gamesScreen');
      if (!gs || !gs.classList.contains('active')) return;
      var k = e.key;
      if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); setDirection(0, -1); }
      else if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); setDirection(0, 1); }
      else if (k === 'ArrowLeft' || k === 'a' || k === 'A') { e.preventDefault(); setDirection(-1, 0); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { e.preventDefault(); setDirection(1, 0); }
    }

    window.addEventListener('keydown', onKeyDown);
    registerCleanup(function () {
      clearInterval(loopId);
      window.removeEventListener('keydown', onKeyDown);
    });

    function renderShell() {
      container.innerHTML =
        '<div class="ga-wrap"><div class="ga-stage">' +
          '<div class="ga-hud">' +
            '<div class="ga-hud-title">🐍 ثعبان الأرقام والمعرفة</div>' +
            '<div class="ga-hud-stats">' +
              '<span>النقاط: <strong id="snScore">0</strong></span>' +
              '<span>· المحاولات: <strong id="snLives">❤️❤️❤️</strong></span>' +
              '<span>· الأفضل: <strong id="snBest">' + bestScore + '</strong></span>' +
            '</div>' +
            '<div style="display:flex;gap:8px;">' +
              '<button type="button" class="ga-btn-secondary" id="snPauseBtn">إيقاف مؤقت</button>' +
              '<button type="button" class="ga-btn-secondary" id="snExitBtn">العودة للألعاب</button>' +
            '</div>' +
          '</div>' +
          '<div class="ga-mode-row">' +
            '<button type="button" class="ga-mode-btn' + (speedMs === 180 ? ' is-active' : '') + '" data-sn-speed="180">سرعة هادئة</button>' +
            '<button type="button" class="ga-mode-btn' + (speedMs === 145 ? ' is-active' : '') + '" data-sn-speed="145">متوسطة</button>' +
            '<button type="button" class="ga-mode-btn' + (speedMs === 105 ? ' is-active' : '') + '" data-sn-speed="105">سريعة</button>' +
          '</div>' +
          '<div class="ga-snake-layout">' +
            '<div class="ga-snake-prompt" id="snPrompt">التقط التفاحة الذهبية التي تحمل ناتج: <span dir="ltr">' + escHtml(state.prompt) + '</span></div>' +
            '<canvas id="snCanvas" class="ga-snake-canvas" width="' + CANVAS_SIZE + '" height="' + CANVAS_SIZE + '"></canvas>' +
            '<div id="snControlsArea">' +
              '<div class="ga-dpad" aria-label="أزرار الاتجاه">' +
                '<div></div>' +
                '<button type="button" class="ga-dpad-btn" id="snUp" aria-label="أعلى">⬆️</button>' +
                '<div></div>' +
                '<button type="button" class="ga-dpad-btn" id="snLeft" aria-label="يسار">⬅️</button>' +
                '<button type="button" class="ga-dpad-btn" id="snDown" aria-label="أسفل">⬇️</button>' +
                '<button type="button" class="ga-dpad-btn" id="snRight" aria-label="يمين">➡️</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div></div>';

      document.getElementById('snExitBtn').onclick = backToHub;
      document.getElementById('snPauseBtn').onclick = function () {
        if (state.over) return;
        state.paused = !state.paused;
        this.textContent = state.paused ? 'استئناف' : 'إيقاف مؤقت';
      };

      container.querySelectorAll('[data-sn-speed]').forEach(function (btn) {
        btn.onclick = function () {
          speedMs = parseInt(btn.getAttribute('data-sn-speed'), 10);
          container.querySelectorAll('[data-sn-speed]').forEach(function (b) {
            b.classList.toggle('is-active', b === btn);
          });
          clearInterval(loopId);
          if (!state.over) loopId = setInterval(tick, speedMs);
        };
      });

      document.getElementById('snUp').onclick = function () { setDirection(0, -1); };
      document.getElementById('snDown').onclick = function () { setDirection(0, 1); };
      document.getElementById('snLeft').onclick = function () { setDirection(-1, 0); };
      document.getElementById('snRight').onclick = function () { setDirection(1, 0); };

      // Touch swipe support on canvas
      var canvasEl = document.getElementById('snCanvas');
      var touchStart = null;
      canvasEl.addEventListener('touchstart', function (ev) {
        if (ev.touches && ev.touches[0]) {
          touchStart = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
        }
      }, { passive: true });
      canvasEl.addEventListener('touchend', function (ev) {
        if (!touchStart || !ev.changedTouches || !ev.changedTouches[0]) return;
        var dx = ev.changedTouches[0].clientX - touchStart.x;
        var dy = ev.changedTouches[0].clientY - touchStart.y;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 18) return;
        if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
        else setDirection(0, dy > 0 ? 1 : -1);
        touchStart = null;
      }, { passive: true });
    }

    function updateHud() {
      var sEl = document.getElementById('snScore');
      var lEl = document.getElementById('snLives');
      var bEl = document.getElementById('snBest');
      var pEl = document.getElementById('snPrompt');
      if (sEl) sEl.textContent = state.score;
      if (lEl) lEl.textContent = state.lives > 0 ? '❤️'.repeat(state.lives) : '0';
      if (bEl) bEl.textContent = bestScore;
      if (pEl) pEl.innerHTML = 'التقط الكرة الخضراء لناتج: <span dir="ltr">' + escHtml(state.prompt) + '</span>';
    }

    function draw() {
      var canvas = document.getElementById('snCanvas');
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (var i = 1; i < GRID; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, CANVAS_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(CANVAS_SIZE, i * CELL);
        ctx.stroke();
      }

      // Draw Target & Decoy Numbered Orbs
      function drawOrb(food, val, fill, stroke) {
        if (!food) return;
        var cx = food.x * CELL + CELL / 2;
        var cy = food.y * CELL + CELL / 2;
        ctx.beginPath();
        ctx.arc(cx, cy, CELL * 0.48, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = stroke;
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), cx, cy + 1);
      }

      drawOrb(state.targetFood, state.targetVal, '#16a34a', '#bbf7d0');
      drawOrb(state.decoyFood, state.decoyVal, '#dc2626', '#fecaca');

      // Draw Snake
      state.snake.forEach(function (seg, idx) {
        ctx.fillStyle = idx === 0 ? '#facc15' : (idx % 2 === 0 ? '#38bdf8' : '#0284c7');
        var pad = idx === 0 ? 1 : 2;
        ctx.beginPath();
        ctx.roundRect(seg.x * CELL + pad, seg.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5);
        ctx.fill();
      });

      if (state.paused && !state.over) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 20px Cairo, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('اللعبة متوقفة مؤقتاً', CANVAS_SIZE / 2, CANVAS_SIZE / 2);
      }
    }

    function endSnake() {
      state.over = true;
      clearInterval(loopId);
      sfx('win');
      if (state.score > bestScore) {
        bestScore = state.score;
        localStorage.setItem('ga_snake_best', String(bestScore));
      }
      var ctrl = document.getElementById('snControlsArea');
      if (ctrl) {
        ctrl.innerHTML =
          '<div class="ga-summary-box">' +
            '<h3 style="margin:0 0 8px;">انتهت الجولة — نتيجتك: ' + state.score + ' نقطة</h3>' +
            '<div class="ga-summary-actions">' +
              '<button type="button" class="ga-btn-primary" id="snPlayAgain">العب مرة أخرى</button>' +
              '<button type="button" class="ga-btn-secondary" id="snBackHub">قائمة الألعاب</button>' +
            '</div>' +
          '</div>';
        document.getElementById('snPlayAgain').onclick = startSnakeGame;
        document.getElementById('snBackHub').onclick = backToHub;
      }
      updateHud();
    }

    function tick() {
      if (state.paused || state.over) {
        draw();
        return;
      }

      state.dir = state.nextDir;
      var head = {
        x: (state.snake[0].x + state.dir.x + GRID) % GRID,
        y: (state.snake[0].y + state.dir.y + GRID) % GRID
      };

      // Self collision check
      var hitSelf = state.snake.some(function (seg) { return seg.x === head.x && seg.y === head.y; });
      if (hitSelf) {
        state.lives -= 1;
        sfx('wrong');
        if (state.lives <= 0) {
          endSnake();
          return;
        }
        state.snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
        state.dir = { x: 1, y: 0 };
        state.nextDir = { x: 1, y: 0 };
        updateHud();
        draw();
        return;
      }

      state.snake.unshift(head);

      if (state.targetFood && head.x === state.targetFood.x && head.y === state.targetFood.y) {
        sfx('correct');
        state.score += 15;
        givePoints(5);
        if (state.score > bestScore) {
          bestScore = state.score;
          localStorage.setItem('ga_snake_best', String(bestScore));
        }
        spawnChallenge();
        updateHud();
      } else if (state.decoyFood && head.x === state.decoyFood.x && head.y === state.decoyFood.y) {
        state.snake.pop();
        state.lives -= 1;
        sfx('wrong');
        if (state.lives <= 0) {
          endSnake();
          return;
        }
        spawnChallenge();
        updateHud();
      } else {
        state.snake.pop();
      }

      draw();
    }

    spawnChallenge();
    renderShell();
    updateHud();
    draw();
    loopId = setInterval(tick, speedMs);
  }

  // =========================================================================
  // 3. صائد الكلمات وترتيب الحروف (Arabic Word Scramble)
  // =========================================================================
  var WORD_BANK = [
    { word: 'القاهرة', cat: 'مدن مصر', hint: 'عاصمة جمهورية مصر العربية' },
    { word: 'المريخ', cat: 'الفضاء', hint: 'يُلقب بالكوكب الأحمر' },
    { word: 'الأكسجين', cat: 'علوم', hint: 'الغاز الضروري للتنفس' },
    { word: 'الفراشة', cat: 'الطبيعة', hint: 'حشرة جميلة بأجنحة ملونة' },
    { word: 'البوصلة', cat: 'العلوم', hint: 'أداة تحدد الاتجاهات الأربعة' },
    { word: 'الأهرامات', cat: 'التاريخ', hint: 'بناها المصريون القدماء في الجيزة' },
    { word: 'الحاسوب', cat: 'التقنية', hint: 'جهاز ذكي نستخدمه في التعلم والبرمجة' },
    { word: 'السفينة', cat: 'المواصلات', hint: 'وسيلة نقل تبحر في البحار والمحيطات' },
    { word: 'المكتبة', cat: 'المدرسة', hint: 'مكان هادئ يضم آلاف الكتب للقراءة' },
    { word: 'الإسكندرية', cat: 'مدن مصر', hint: 'عروس البحر الأبيض المتوسط' },
    { word: 'الكهرباء', cat: 'علوم', hint: 'طاقة تضيء المصابيح وتشغل الأجهزة' },
    { word: 'الزرافة', cat: 'الحيوانات', hint: 'أطول حيوان بري على وجه الأرض' },
    { word: 'المجهر', cat: 'علوم', hint: 'جهاز يكبّر الأجسام الدقيقة جداً' },
    { word: 'الرياضيات', cat: 'المواد الدراسية', hint: 'مادة الأعداد والهندسة والحساب' },
    { word: 'الأطلس', cat: 'الجغرافيا', hint: 'كتاب يضم خرائط العالم والقارات' },
    { word: 'التمساح', cat: 'الحيوانات', hint: 'زاحف قوي يعيش قرب الأنهار' },
    { word: 'الجاذبية', cat: 'فيزياء', hint: 'القوة التي تشد الأجسام نحو الأرض' },
    { word: 'المستقبل', cat: 'لغة عربية', hint: 'الزمن القادم الذي نبنيه بالعلم' }
  ];

  function startWordScrambleGame() {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var rounds = shuffleArray(WORD_BANK).slice(0, 8);
    var roundIdx = 0;
    var score = 0;
    var solvedCount = 0;

    function loadRound() {
      if (roundIdx >= rounds.length) {
        sfx('win');
        givePoints(25);
        container.innerHTML =
          '<div class="ga-wrap"><div class="ga-stage"><div class="ga-summary-box">' +
            '<div style="font-size:52px;margin-bottom:8px;">🏆</div>' +
            '<h2 style="margin:0 0 8px;">ممتاز في تكوين الكلمات!</h2>' +
            '<p style="margin:0 0 12px;">أتممت <strong>' + solvedCount + '</strong> من ' + rounds.length + ' كلمات · رصيدك: <strong>' + score + '</strong> نقطة (+25 نجمة)</p>' +
            '<div class="ga-summary-actions">' +
              '<button type="button" class="ga-btn-primary" id="wsReplay">العب مجموعة جديدة</button>' +
              '<button type="button" class="ga-btn-secondary" id="wsBack">قائمة الألعاب</button>' +
            '</div>' +
          '</div></div></div>';
        document.getElementById('wsReplay').onclick = startWordScrambleGame;
        document.getElementById('wsBack').onclick = backToHub;
        return;
      }

      var item = rounds[roundIdx];
      var targetLetters = item.word.split('');
      var bankLetters = shuffleArray(targetLetters.map(function (ch, idx) {
        return { ch: ch, id: idx, used: false };
      }));
      // Ensure not already identical order
      if (bankLetters.map(function (x) { return x.ch; }).join('') === item.word) {
        bankLetters.reverse();
      }
      var slots = Array(targetLetters.length).fill(null);
      var hintsUsed = 0;
      var feedback = '';

      function renderRound() {
        container.innerHTML =
          '<div class="ga-wrap"><div class="ga-stage">' +
            '<div class="ga-hud">' +
              '<div class="ga-hud-title">🔤 صائد الكلمات</div>' +
              '<div class="ga-hud-stats">' +
                '<span>الكلمة ' + (roundIdx + 1) + ' / ' + rounds.length + '</span>' +
                '<span>· النقاط: ' + score + '</span>' +
              '</div>' +
              '<button type="button" class="ga-btn-secondary" id="wsExit">العودة للألعاب</button>' +
            '</div>' +
            '<div style="text-align:center;">' +
              '<div style="font-size:13px;color:#64748b;margin-bottom:4px;">' + escHtml(item.cat) + ' · ' + targetLetters.length + ' أحرف</div>' +
              '<div style="font-size:17px;font-weight:700;margin-bottom:6px;">تلميح المعنى: ' + escHtml(item.hint) + '</div>' +
            '</div>' +
            '<div class="ga-word-slots">' +
              slots.map(function (s, si) {
                return '<button type="button" class="ga-word-slot' + (s ? ' is-filled' : '') + '" data-slot="' + si + '">' +
                  (s ? escHtml(s.ch) : '') +
                '</button>';
              }).join('') +
            '</div>' +
            (feedback ? '<div style="text-align:center;font-weight:700;margin:8px 0;color:#b91c1c;">' + escHtml(feedback) + '</div>' : '') +
            '<div class="ga-letter-bank">' +
              bankLetters.map(function (b, bi) {
                return '<button type="button" class="ga-letter-btn" data-bank="' + bi + '"' + (b.used ? ' disabled' : '') + '>' +
                  escHtml(b.ch) +
                '</button>';
              }).join('') +
            '</div>' +
            '<div class="ga-summary-actions">' +
              '<button type="button" class="ga-btn-secondary" id="wsHint">💡 كشف حرف (' + (2 - hintsUsed) + ')</button>' +
              '<button type="button" class="ga-btn-secondary" id="wsClear">مسح الحروف</button>' +
            '</div>' +
          '</div></div>';

        document.getElementById('wsExit').onclick = backToHub;

        container.querySelectorAll('[data-bank]').forEach(function (btn) {
          btn.onclick = function () {
            var bi = parseInt(btn.getAttribute('data-bank'), 10);
            var letterObj = bankLetters[bi];
            if (!letterObj || letterObj.used) return;
            var emptyPos = slots.indexOf(null);
            if (emptyPos === -1) return;
            sfx('click');
            letterObj.used = true;
            slots[emptyPos] = letterObj;
            feedback = '';
            checkCompletion();
          };
        });

        container.querySelectorAll('[data-slot]').forEach(function (btn) {
          btn.onclick = function () {
            var si = parseInt(btn.getAttribute('data-slot'), 10);
            if (!slots[si]) return;
            sfx('click');
            slots[si].used = false;
            slots[si] = null;
            feedback = '';
            renderRound();
          };
        });

        document.getElementById('wsClear').onclick = function () {
          sfx('click');
          bankLetters.forEach(function (b) { b.used = false; });
          slots = Array(targetLetters.length).fill(null);
          feedback = '';
          renderRound();
        };

        document.getElementById('wsHint').onclick = function () {
          if (hintsUsed >= 2) return;
          for (var p = 0; p < targetLetters.length; p++) {
            if (!slots[p] || slots[p].ch !== targetLetters[p]) {
              if (slots[p]) slots[p].used = false;
              var match = bankLetters.find(function (b) { return !b.used && b.ch === targetLetters[p]; });
              if (!match) {
                // Free it from another wrong slot
                for (var q = 0; q < slots.length; q++) {
                  if (slots[q] && slots[q].ch === targetLetters[p] && q !== p) {
                    slots[q].used = false;
                    slots[q] = null;
                    break;
                  }
                }
                match = bankLetters.find(function (b) { return !b.used && b.ch === targetLetters[p]; });
              }
              if (match) {
                match.used = true;
                slots[p] = match;
                hintsUsed += 1;
                sfx('click');
                checkCompletion();
              }
              break;
            }
          }
        };
      }

      function checkCompletion() {
        if (slots.indexOf(null) !== -1) {
          renderRound();
          return;
        }
        var formed = slots.map(function (s) { return s.ch; }).join('');
        if (formed === item.word) {
          sfx('correct');
          score += Math.max(10, 20 - hintsUsed * 5);
          solvedCount += 1;
          givePoints(10);
          renderRound();
          var t = setTimeout(function () {
            roundIdx += 1;
            loadRound();
          }, 550);
          registerCleanup(function () { clearTimeout(t); });
        } else {
          sfx('wrong');
          feedback = 'الترتيب غير صحيح بعد — اضغط على أي حرف لإعادته وجرّب مجدداً';
          renderRound();
        }
      }

      renderRound();
    }

    loadRound();
  }

  // =========================================================================
  // 4. صائد البالونات السريع (Balloon Pop Arcade)
  // =========================================================================
  var BALLOON_WAVES = [
    { prompt: 'فرقع البالون الذي يحمل ناتج: 4 × 6', good: ['24'], bad: ['18', '20', '28', '16'] },
    { prompt: 'فرقع البالون الذي يحمل عدداً زوجياً', good: ['14', '28', '42'], bad: ['13', '27', '35', '19'] },
    { prompt: 'فرقع البالون الذي يحمل معنى: Book', good: ['كتاب'], bad: ['قلم', 'مدرسة', 'شمس', 'باب'] },
    { prompt: 'فرقع البالون الذي يحمل ناتج: 19 - 7', good: ['12'], bad: ['11', '13', '14', '9'] },
    { prompt: 'فرقع البالون الذي يحمل معنى: Sun', good: ['شمس'], bad: ['قمر', 'نجم', 'بحر', 'سماء'] },
    { prompt: 'فرقع البالون الذي يحمل عاصمة مصر', good: ['القاهرة'], bad: ['طنطا', 'المنيا', 'بورسعيد', 'سوهاج'] },
    { prompt: 'فرقع البالون الذي يحمل ناتج: 9 × 3', good: ['27'], bad: ['21', '24', '30', '18'] },
    { prompt: 'فرقع البالون الذي يحمل معنى: Water', good: ['ماء'], bad: ['نار', 'هواء', 'تراب', 'شجر'] }
  ];

  var BALLOON_COLORS = ['#e11d48', '#7c3aed', '#059669', '#d97706', '#2563eb'];

  function startBalloonPopGame() {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var best = Number(localStorage.getItem('ga_balloon_best') || 0);
    var state = {
      score: 0,
      lives: 3,
      timeLeft: 45,
      streak: 0,
      wave: BALLOON_WAVES[0],
      waveIdx: 0,
      balloons: [],
      over: false
    };

    var rafId = null;
    var secTimer = null;
    var spawnTimer = null;
    var lastTs = 0;
    var nextId = 1;

    registerCleanup(function () {
      cancelAnimationFrame(rafId);
      clearInterval(secTimer);
      clearInterval(spawnTimer);
    });

    function pickWave() {
      state.waveIdx = (state.waveIdx + 1) % BALLOON_WAVES.length;
      if (state.waveIdx === 0) BALLOON_WAVES = shuffleArray(BALLOON_WAVES);
      state.wave = BALLOON_WAVES[state.waveIdx];
      var pEl = document.getElementById('bpPrompt');
      if (pEl) pEl.textContent = state.wave.prompt;
    }

    function spawnBalloon() {
      if (state.over) return;
      var arena = document.getElementById('bpArena');
      if (!arena) return;
      var w = arena.clientWidth || 320;
      var isGood = Math.random() < 0.48;
      var labelPool = isGood ? state.wave.good : state.wave.bad;
      var label = labelPool[Math.floor(Math.random() * labelPool.length)];
      var x = Math.max(8, Math.min(w - 88, Math.random() * (w - 86)));
      var speed = 62 + Math.random() * 48;
      var color = BALLOON_COLORS[Math.floor(Math.random() * BALLOON_COLORS.length)];

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'ga-balloon';
      btn.style.backgroundColor = color;
      btn.textContent = label;

      var obj = { id: nextId++, x: x, y: 370, speed: speed, isGood: isGood, el: btn, popped: false };
      btn.style.transform = 'translate3d(' + obj.x + 'px, ' + obj.y + 'px, 0)';

      btn.onclick = function () {
        if (state.over || obj.popped) return;
        obj.popped = true;
        if (btn.parentNode) btn.parentNode.removeChild(btn);
        if (obj.isGood) {
          sfx('correct');
          state.streak += 1;
          var pts = 10 + Math.min(20, state.streak * 2);
          state.score += pts;
          givePoints(4);
          if (state.streak % 3 === 0) pickWave();
        } else {
          sfx('wrong');
          state.streak = 0;
          state.lives -= 1;
          if (state.lives <= 0) finishGame();
        }
        updateHud();
      };

      arena.appendChild(btn);
      state.balloons.push(obj);
    }

    function updateHud() {
      var tEl = document.getElementById('bpTime');
      var sEl = document.getElementById('bpScore');
      var lEl = document.getElementById('bpLives');
      if (tEl) tEl.textContent = state.timeLeft + ' ث';
      if (sEl) sEl.textContent = state.score;
      if (lEl) lEl.textContent = state.lives > 0 ? '❤️'.repeat(state.lives) : '0';
    }

    function finishGame() {
      if (state.over) return;
      state.over = true;
      cancelAnimationFrame(rafId);
      clearInterval(secTimer);
      clearInterval(spawnTimer);
      sfx('win');
      if (state.score > best) {
        best = state.score;
        localStorage.setItem('ga_balloon_best', String(best));
      }
      var stage = document.getElementById('bpStageBody');
      if (stage) {
        stage.innerHTML =
          '<div class="ga-summary-box">' +
            '<div style="font-size:52px;margin-bottom:8px;">🎈🏆</div>' +
            '<h2 style="margin:0 0 8px;">انتهى التحدي!</h2>' +
            '<p style="margin:0 0 12px;">نقاطك: <strong>' + state.score + '</strong> · أعلى رقم قياسي: <strong>' + best + '</strong></p>' +
            '<div class="ga-summary-actions">' +
              '<button type="button" class="ga-btn-primary" id="bpAgain">العب مرة أخرى</button>' +
              '<button type="button" class="ga-btn-secondary" id="bpBack">قائمة الألعاب</button>' +
            '</div>' +
          '</div>';
        document.getElementById('bpAgain').onclick = startBalloonPopGame;
        document.getElementById('bpBack').onclick = backToHub;
      }
    }

    function loop(ts) {
      if (state.over) return;
      if (!lastTs) lastTs = ts;
      var dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      state.balloons = state.balloons.filter(function (b) {
        if (b.popped) return false;
        b.y -= b.speed * dt;
        if (b.y < -100) {
          if (b.el.parentNode) b.el.parentNode.removeChild(b.el);
          return false;
        }
        b.el.style.transform = 'translate3d(' + b.x + 'px, ' + b.y.toFixed(1) + 'px, 0)';
        return true;
      });

      rafId = requestAnimationFrame(loop);
    }

    BALLOON_WAVES = shuffleArray(BALLOON_WAVES);
    state.wave = BALLOON_WAVES[0];

    container.innerHTML =
      '<div class="ga-wrap"><div class="ga-stage">' +
        '<div class="ga-hud">' +
          '<div class="ga-hud-title">🎈 صائد البالونات السريع</div>' +
          '<div class="ga-hud-stats">' +
            '<span>الوقت: <strong id="bpTime">45 ث</strong></span>' +
            '<span>· النقاط: <strong id="bpScore">0</strong></span>' +
            '<span>· المحاولات: <strong id="bpLives">❤️❤️❤️</strong></span>' +
          '</div>' +
          '<button type="button" class="ga-btn-secondary" id="bpExit">العودة للألعاب</button>' +
        '</div>' +
        '<div id="bpStageBody">' +
          '<div class="ga-snake-prompt" id="bpPrompt" style="max-width:none;margin-bottom:12px;">' + escHtml(state.wave.prompt) + '</div>' +
          '<div class="ga-balloon-arena" id="bpArena"></div>' +
        '</div>' +
      '</div></div>';

    document.getElementById('bpExit').onclick = backToHub;

    spawnBalloon();
    spawnBalloon();
    spawnTimer = setInterval(spawnBalloon, 780);
    secTimer = setInterval(function () {
      if (state.over) return;
      state.timeLeft -= 1;
      if (state.timeLeft > 0 && state.timeLeft % 12 === 0) pickWave();
      updateHud();
      if (state.timeLeft <= 0) finishGame();
    }, 1000);
    rafId = requestAnimationFrame(loop);
  }

  // =========================================================================
  // 5. لغز ترتيب الأرقام (Sliding Puzzle 3x3 & 4x4)
  // =========================================================================
  function startSlidingPuzzleGame(size) {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var n = size === 4 ? 4 : 3;
    var total = n * n;
    var board = [];
    for (var i = 1; i < total; i++) board.push(i);
    board.push(0);

    // Guaranteed solvable shuffle via valid random slides from solved state
    var emptyIdx = total - 1;
    var lastMoved = -1;
    for (var s = 0; s < n * 45; s++) {
      var r = Math.floor(emptyIdx / n);
      var c = emptyIdx % n;
      var nbrs = [];
      if (r > 0) nbrs.push(emptyIdx - n);
      if (r < n - 1) nbrs.push(emptyIdx + n);
      if (c > 0) nbrs.push(emptyIdx - 1);
      if (c < n - 1) nbrs.push(emptyIdx + 1);
      var valid = nbrs.filter(function (x) { return x !== lastMoved; });
      var pick = valid[Math.floor(Math.random() * valid.length)];
      board[emptyIdx] = board[pick];
      board[pick] = 0;
      lastMoved = emptyIdx;
      emptyIdx = pick;
    }

    var moves = 0;
    var seconds = 0;
    var solved = false;
    var bestKey = 'ga_puzzle_best_' + n;
    var bestMoves = Number(localStorage.getItem(bestKey) || 0);

    var timer = setInterval(function () {
      if (solved) return;
      seconds += 1;
      var tEl = document.getElementById('spTime');
      if (tEl) tEl.textContent = seconds + ' ث';
    }, 1000);
    registerCleanup(function () { clearInterval(timer); });

    function isSolved() {
      for (var k = 0; k < total - 1; k++) {
        if (board[k] !== k + 1) return false;
      }
      return board[total - 1] === 0;
    }

    function tryMove(tileIdx) {
      if (solved) return;
      var er = Math.floor(emptyIdx / n);
      var ec = emptyIdx % n;
      var tr = Math.floor(tileIdx / n);
      var tc = tileIdx % n;
      if (Math.abs(er - tr) + Math.abs(ec - tc) !== 1) return;

      board[emptyIdx] = board[tileIdx];
      board[tileIdx] = 0;
      emptyIdx = tileIdx;
      moves += 1;
      sfx('click');

      if (isSolved()) {
        solved = true;
        clearInterval(timer);
        sfx('win');
        givePoints(n === 4 ? 45 : 25);
        if (!bestMoves || moves < bestMoves) {
          bestMoves = moves;
          localStorage.setItem(bestKey, String(bestMoves));
        }
      }
      render();
    }

    function render() {
      container.innerHTML =
        '<div class="ga-wrap"><div class="ga-stage">' +
          '<div class="ga-hud">' +
            '<div class="ga-hud-title">🧩 لغز ترتيب الأرقام</div>' +
            '<div class="ga-hud-stats">' +
              '<span>الحركات: <strong>' + moves + '</strong></span>' +
              '<span>· الوقت: <strong id="spTime">' + seconds + ' ث</strong></span>' +
              (bestMoves ? '<span>· الأفضل: <strong>' + bestMoves + ' حركة</strong></span>' : '') +
            '</div>' +
            '<button type="button" class="ga-btn-secondary" id="spExit">العودة للألعاب</button>' +
          '</div>' +
          '<div class="ga-mode-row">' +
            '<button type="button" class="ga-mode-btn' + (n === 3 ? ' is-active' : '') + '" id="spMode3">شبكة 3×3 (سهل)</button>' +
            '<button type="button" class="ga-mode-btn' + (n === 4 ? ' is-active' : '') + '" id="spMode4">شبكة 4×4 (تحدي)</button>' +
          '</div>' +
          (solved
            ? '<div class="ga-summary-box">' +
                '<div style="font-size:52px;margin-bottom:8px;">🎉🧩</div>' +
                '<h2 style="margin:0 0 8px;">رائع! رتّبت جميع الأرقام!</h2>' +
                '<p style="margin:0 0 12px;">أتممت اللغز في <strong>' + moves + ' حركة</strong> خلال <strong>' + seconds + ' ثانية</strong> (+' + (n === 4 ? 45 : 25) + ' نجمة)</p>' +
                '<div class="ga-summary-actions">' +
                  '<button type="button" class="ga-btn-primary" id="spAgain">جولة جديدة</button>' +
                  '<button type="button" class="ga-btn-secondary" id="spBackHub">قائمة الألعاب</button>' +
                '</div>' +
              '</div>'
            : '<div class="ga-puzzle-grid" style="grid-template-columns:repeat(' + n + ',1fr);">' +
                board.map(function (val, idx) {
                  var isHome = val !== 0 && val === idx + 1;
                  return '<button type="button" class="ga-puzzle-tile' + (val === 0 ? ' is-empty' : (isHome ? ' is-home' : '')) + '" data-tile="' + idx + '"' + (val === 0 ? ' disabled' : '') + '>' +
                    (val === 0 ? '' : val) +
                  '</button>';
                }).join('') +
              '</div>' +
              '<div class="ga-summary-actions">' +
                '<button type="button" class="ga-btn-secondary" id="spShuffle">خلط الأرقام من جديد</button>' +
              '</div>'
          ) +
        '</div></div>';

      document.getElementById('spExit').onclick = backToHub;
      document.getElementById('spMode3').onclick = function () { startSlidingPuzzleGame(3); };
      document.getElementById('spMode4').onclick = function () { startSlidingPuzzleGame(4); };
      if (solved) {
        document.getElementById('spAgain').onclick = function () { startSlidingPuzzleGame(n); };
        document.getElementById('spBackHub').onclick = backToHub;
      } else {
        document.getElementById('spShuffle').onclick = function () { startSlidingPuzzleGame(n); };
        container.querySelectorAll('[data-tile]').forEach(function (btn) {
          btn.onclick = function () {
            tryMove(parseInt(btn.getAttribute('data-tile'), 10));
          };
        });
      }
    }

    render();
  }

  // =========================================================================
  // 6. تحدي سرعة الألوان والتركيز (Stroop Focus Game)
  // =========================================================================
  var STROOP_COLORS = [
    { id: 'red', label: 'أحمر', hex: '#dc2626' },
    { id: 'blue', label: 'أزرق', hex: '#2563eb' },
    { id: 'green', label: 'أخضر', hex: '#16a34a' },
    { id: 'amber', label: 'ذهبي', hex: '#d97706' }
  ];

  function startStroopFocusGame() {
    cleanupActiveGames();
    var container = document.getElementById('gamesContent');
    if (!container) return;

    var best = Number(localStorage.getItem('ga_stroop_best') || 0);
    var state = {
      score: 0,
      streak: 0,
      correctCount: 0,
      totalCount: 0,
      timeLeft: 30,
      askInk: true,
      wordColor: STROOP_COLORS[0],
      inkColor: STROOP_COLORS[1],
      over: false
    };

    function nextPrompt() {
      state.askInk = Math.random() > 0.35;
      var wIdx = Math.floor(Math.random() * STROOP_COLORS.length);
      var iIdx = Math.floor(Math.random() * STROOP_COLORS.length);
      if (iIdx === wIdx) iIdx = (wIdx + 1) % STROOP_COLORS.length;
      state.wordColor = STROOP_COLORS[wIdx];
      state.inkColor = STROOP_COLORS[iIdx];
    }

    var timer = setInterval(function () {
      if (state.over) return;
      state.timeLeft -= 1;
      var tEl = document.getElementById('stTime');
      if (tEl) tEl.textContent = state.timeLeft + ' ث';
      if (state.timeLeft <= 0) finish();
    }, 1000);
    registerCleanup(function () { clearInterval(timer); });

    function finish() {
      state.over = true;
      clearInterval(timer);
      sfx('win');
      if (state.score > best) {
        best = state.score;
        localStorage.setItem('ga_stroop_best', String(best));
      }
      var acc = state.totalCount ? Math.round((state.correctCount / state.totalCount) * 100) : 0;
      container.innerHTML =
        '<div class="ga-wrap"><div class="ga-stage"><div class="ga-summary-box">' +
          '<div style="font-size:52px;margin-bottom:8px;">🎨⚡</div>' +
          '<h2 style="margin:0 0 8px;">تقرير التركيز والانتباه</h2>' +
          '<p style="margin:0 0 12px;">النقاط: <strong>' + state.score + '</strong> · الدقة: <strong>' + acc + '%</strong> · أعلى رقم قياسي: <strong>' + best + '</strong></p>' +
          '<div class="ga-summary-actions">' +
            '<button type="button" class="ga-btn-primary" id="stAgain">العب مرة أخرى</button>' +
            '<button type="button" class="ga-btn-secondary" id="stBack">قائمة الألعاب</button>' +
          '</div>' +
        '</div></div></div>';
      document.getElementById('stAgain').onclick = startStroopFocusGame;
      document.getElementById('stBack').onclick = backToHub;
    }

    function render() {
      container.innerHTML =
        '<div class="ga-wrap"><div class="ga-stage">' +
          '<div class="ga-hud">' +
            '<div class="ga-hud-title">🎨 تحدي التركيز والألوان</div>' +
            '<div class="ga-hud-stats">' +
              '<span>الوقت: <strong id="stTime">' + state.timeLeft + ' ث</strong></span>' +
              '<span>· النقاط: <strong>' + state.score + '</strong></span>' +
              '<span>· التتالي: <strong>' + state.streak + '</strong></span>' +
            '</div>' +
            '<button type="button" class="ga-btn-secondary" id="stExit">العودة للألعاب</button>' +
          '</div>' +
          '<div class="ga-stroop-stage">' +
            '<div style="font-size:15px;font-weight:700;color:#475569;">' +
              (state.askInk ? '🖌️ اختر لون الحبر المكتوب به' : '📝 اختر الكلمة المكتوبة نفسها') +
            '</div>' +
            '<div class="ga-stroop-word" style="color:' + state.inkColor.hex + ';">' + escHtml(state.wordColor.label) + '</div>' +
          '</div>' +
          '<div class="ga-stroop-grid">' +
            STROOP_COLORS.map(function (c) {
              return '<button type="button" class="ga-stroop-btn" data-cid="' + c.id + '">' +
                '<span class="ga-color-swatch" style="background:' + c.hex + ';"></span>' +
                '<span>' + escHtml(c.label) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</div></div>';

      document.getElementById('stExit').onclick = backToHub;
      container.querySelectorAll('[data-cid]').forEach(function (btn) {
        btn.onclick = function () {
          if (state.over) return;
          var chosen = btn.getAttribute('data-cid');
          var expected = state.askInk ? state.inkColor.id : state.wordColor.id;
          state.totalCount += 1;
          if (chosen === expected) {
            sfx('correct');
            state.streak += 1;
            state.correctCount += 1;
            state.score += 10 + Math.min(10, state.streak);
            givePoints(3);
          } else {
            sfx('wrong');
            state.streak = 0;
            state.score = Math.max(0, state.score - 4);
          }
          nextPrompt();
          render();
        };
      });
    }

    nextPrompt();
    render();
  }

  window.startXoGame = startXoGame;
  window.startSnakeGame = startSnakeGame;
  window.startWordScrambleGame = startWordScrambleGame;
  window.startBalloonPopGame = startBalloonPopGame;
  window.startSlidingPuzzleGame = startSlidingPuzzleGame;
  window.startStroopFocusGame = startStroopFocusGame;
  window.__cleanupMoreGames = cleanupActiveGames;

  var gamesScreenEl = document.getElementById('gamesScreen');
  if (gamesScreenEl && typeof MutationObserver !== 'undefined') {
    var obs = new MutationObserver(function () {
      if (!gamesScreenEl.classList.contains('active')) {
        cleanupActiveGames();
      }
    });
    obs.observe(gamesScreenEl, { attributes: true, attributeFilter: ['class'] });
  }
})();
