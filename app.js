// =========================================
// RegexPoint - Regex Tester & Debugger
// =========================================

(function() {
  'use strict';

  // State
  let flags = { g: true, i: false, m: false, s: false, u: false };
  let replaceMode = false;
  let matches = [];
  let lastRegex = null;

  // Elements
  const regexInput = document.getElementById('regexInput');
  const testString = document.getElementById('testString');
  const replaceInput = document.getElementById('replaceInput');
  const highlightOutput = document.getElementById('highlightOutput');
  const replaceOutput = document.getElementById('replaceOutput');
  const matchList = document.getElementById('matchList');
  const matchCount = document.getElementById('matchCount');
  const statusDot = document.getElementById('statusDot');
  const statusMsg = document.getElementById('statusMsg');
  const explainContent = document.getElementById('explainContent');
  const toastEl = document.getElementById('toast');

  // =========================================
  // Flags
  // =========================================
  document.querySelectorAll('.flag-btn').forEach(function(btn) {
    btn.addEventListener('click', function() {
      const flag = this.dataset.flag;
      flags[flag] = !flags[flag];
      this.classList.toggle('active', flags[flag]);
      runMatch();
    });
  });

  function getFlagsString() {
    return Object.keys(flags).filter(function(f) { return flags[f]; }).join('');
  }

  // =========================================
  // Core Match Engine
  // =========================================
  function runMatch() {
    const pattern = regexInput.value;
    const text = testString.value;

    if (!pattern) {
      showStatus('empty', 'Enter a regex pattern');
      highlightOutput.style.display = 'none';
      replaceOutput.style.display = 'none';
      testString.style.display = '';
      matchList.innerHTML = '<div style="color:var(--text-muted);font-size:0.8rem;padding:8px;">Enter a pattern to see matches</div>';
      matchCount.textContent = '';
      explainContent.innerHTML = '<span style="color:var(--text-muted);">Enter a pattern to see explanation</span>';
      updateURL();
      return;
    }

    let regex;
    try {
      regex = new RegExp(pattern, getFlagsString());
      lastRegex = regex;
      showStatus('valid', 'Valid pattern');
    } catch (e) {
      showStatus('invalid', e.message.replace(/^Invalid regular expression: /, ''));
      highlightOutput.style.display = 'none';
      replaceOutput.style.display = 'none';
      testString.style.display = '';
      matchList.innerHTML = '<div style="color:var(--error);font-size:0.8rem;padding:8px;">' + escapeHtml(e.message) + '</div>';
      matchCount.textContent = '';
      explainContent.innerHTML = '<span style="color:var(--error);">' + escapeHtml(e.message) + '</span>';
      return;
    }

    if (!text) {
      matchList.innerHTML = '<div style="color:var(--text-muted);font-size:0.8rem;padding:8px;">Enter test text to see matches</div>';
      matchCount.textContent = '';
      highlightOutput.style.display = 'none';
      replaceOutput.style.display = 'none';
      testString.style.display = '';
      explainRegex(pattern);
      updateURL();
      return;
    }

    // Find matches
    matches = [];
    let match;
    const isGlobal = flags.g;

    if (isGlobal) {
      regex.lastIndex = 0;
      let safety = 0;
      while ((match = regex.exec(text)) !== null && safety < 10000) {
        matches.push({
          value: match[0],
          index: match.index,
          length: match[0].length,
          groups: match.slice(1),
          namedGroups: match.groups || {}
        });
        if (match[0].length === 0) regex.lastIndex++;
        safety++;
      }
    } else {
      match = regex.exec(text);
      if (match) {
        matches.push({
          value: match[0],
          index: match.index,
          length: match[0].length,
          groups: match.slice(1),
          namedGroups: match.groups || {}
        });
      }
    }

    // Update highlight
    renderHighlight(text, matches);

    // Update replace preview
    if (replaceMode) {
      renderReplace(text, regex);
    }

    // Update match list
    renderMatches(matches);

    // Update explanation
    explainRegex(pattern);

    // Update URL
    updateURL();
  }

  // =========================================
  // Highlight Rendering
  // =========================================
  function renderHighlight(text, matches) {
    if (matches.length === 0) {
      highlightOutput.style.display = 'none';
      testString.style.display = '';
      matchCount.textContent = '0 matches';
      return;
    }

    testString.style.display = 'none';
    highlightOutput.style.display = '';

    // Sort matches by index
    const sorted = matches.slice().sort(function(a, b) { return a.index - b.index; });

    let html = '';
    let lastIndex = 0;

    sorted.forEach(function(m, i) {
      // Text before match
      if (m.index > lastIndex) {
        html += escapeHtml(text.substring(lastIndex, m.index));
      }
      // Match
      var colorClass = 'match-' + (i % 5);
      html += '<span class="match ' + colorClass + '" title="Match ' + (i + 1) + ': index ' + m.index + ', length ' + m.length + '">' + escapeHtml(m.value) + '</span>';
      lastIndex = m.index + m.length;
    });

    // Remaining text
    if (lastIndex < text.length) {
      html += escapeHtml(text.substring(lastIndex));
    }

    highlightOutput.innerHTML = html;
    matchCount.textContent = matches.length + ' match' + (matches.length !== 1 ? 'es' : '');
  }

  // =========================================
  // Replace Rendering
  // =========================================
  function renderReplace(text, regex) {
    const replacement = replaceInput.value;
    try {
      const result = text.replace(regex, replacement);
      replaceOutput.style.display = '';
      replaceOutput.innerHTML = escapeHtml(result);
    } catch(e) {
      replaceOutput.innerHTML = '<span style="color:var(--error);">' + escapeHtml(e.message) + '</span>';
    }
  }

  // =========================================
  // Match List Rendering
  // =========================================
  function renderMatches(matches) {
    if (matches.length === 0) {
      matchList.innerHTML = '<div style="color:var(--text-muted);font-size:0.8rem;padding:8px;">No matches found</div>';
      return;
    }

    let html = '';
    matches.forEach(function(m, i) {
      html += '<div class="match-item">';
      html += '<div class="match-label"><span class="match-badge match-badge-full">Match ' + (i + 1) + '</span></div>';
      html += '<div class="match-value">' + escapeHtml(m.value) + '</div>';
      html += '<div class="match-meta">Index: ' + m.index + ' | Length: ' + m.length + '</div>';

      if (m.groups.length > 0) {
        html += '<div class="match-groups">';
        m.groups.forEach(function(g, gi) {
          var label = 'Group ' + (gi + 1);
          var namedKeys = Object.keys(m.namedGroups);
          for (var k = 0; k < namedKeys.length; k++) {
            if (m.namedGroups[namedKeys[k]] === g) {
              label += ' (' + namedKeys[k] + ')';
              break;
            }
          }
          html += '<div class="group-item"><span class="group-label">' + label + '</span><span class="group-value">' + (g !== undefined ? escapeHtml(g) : '<em>undefined</em>') + '</span></div>';
        });
        html += '</div>';
      }

      html += '</div>';
    });

    matchList.innerHTML = html;
  }

  // =========================================
  // Regex Explanation
  // =========================================
  function explainRegex(pattern) {
    if (!pattern) {
      explainContent.innerHTML = '<span style="color:var(--text-muted);">Enter a pattern to see explanation</span>';
      return;
    }

    var tokens = tokenize(pattern);
    var html = '';
    tokens.forEach(function(t) {
      html += '<div style="margin-bottom:4px;">';
      html += '<span class="explain-token">' + escapeHtml(t.token) + '</span> ';
      html += '<span class="explain-desc">' + t.desc + '</span>';
      html += '</div>';
    });

    if (tokens.length === 0) {
      html = '<span style="color:var(--text-muted);">Matches the literal text: "' + escapeHtml(pattern) + '"</span>';
    }

    explainContent.innerHTML = html;
  }

  function tokenize(pattern) {
    var tokens = [];
    var i = 0;
    var len = pattern.length;

    while (i < len) {
      var c = pattern[i];

      // Character classes
      if (c === '[') {
        var end = pattern.indexOf(']', i + 1);
        if (end === -1) end = len;
        var cls = pattern.substring(i, end + 1);
        var neg = cls[1] === '^';
        tokens.push({ token: cls, desc: neg ? 'Any character NOT in: ' + cls.substring(2, cls.length - 1) : 'Any character in: ' + cls.substring(1, cls.length - 1) });
        i = end + 1;
        continue;
      }

      // Groups
      if (c === '(') {
        if (pattern[i+1] === '?' && pattern[i+2] === ':') {
          tokens.push({ token: '(?:', desc: 'Non-capturing group start' });
          i += 3;
          continue;
        }
        if (pattern[i+1] === '?' && pattern[i+2] === '=') {
          tokens.push({ token: '(?=', desc: 'Positive lookahead start' });
          i += 3;
          continue;
        }
        if (pattern[i+1] === '?' && pattern[i+2] === '!') {
          tokens.push({ token: '(?!', desc: 'Negative lookahead start' });
          i += 3;
          continue;
        }
        if (pattern[i+1] === '?' && pattern[i+2] === '<' && pattern[i+3] === '=') {
          tokens.push({ token: '(?<=', desc: 'Positive lookbehind start' });
          i += 4;
          continue;
        }
        if (pattern[i+1] === '?' && pattern[i+2] === '<' && pattern[i+3] === '!') {
          tokens.push({ token: '(?<!', desc: 'Negative lookbehind start' });
          i += 4;
          continue;
        }
        if (pattern[i+1] === '?' && pattern[i+2] === '<') {
          var nameEnd = pattern.indexOf('>', i + 3);
          if (nameEnd > i + 3) {
            var name = pattern.substring(i + 3, nameEnd);
            tokens.push({ token: '(?<' + name + '>', desc: 'Named capturing group "' + name + '" start' });
            i = nameEnd + 1;
            continue;
          }
        }
        tokens.push({ token: '(', desc: 'Capturing group start' });
        i++;
        continue;
      }

      if (c === ')') {
        tokens.push({ token: ')', desc: 'Group end' });
        i++;
        continue;
      }

      // Escaped characters
      if (c === '\\' && i + 1 < len) {
        var next = pattern[i + 1];
        var escMap = {
          'd': 'Any digit (0-9)',
          'D': 'Any non-digit',
          'w': 'Any word character (a-z, A-Z, 0-9, _)',
          'W': 'Any non-word character',
          's': 'Any whitespace character',
          'S': 'Any non-whitespace character',
          'b': 'Word boundary',
          'B': 'Non-word boundary',
          'n': 'Newline',
          'r': 'Carriage return',
          't': 'Tab',
          '0': 'Null character'
        };
        if (escMap[next]) {
          tokens.push({ token: '\\' + next, desc: escMap[next] });
        } else {
          tokens.push({ token: '\\' + next, desc: 'Escaped "' + next + '" (literal)' });
        }
        i += 2;
        continue;
      }

      // Anchors
      if (c === '^') { tokens.push({ token: '^', desc: 'Start of string (or line with m flag)' }); i++; continue; }
      if (c === '$') { tokens.push({ token: '$', desc: 'End of string (or line with m flag)' }); i++; continue; }

      // Quantifiers
      if (c === '*') {
        var lazy = (i + 1 < len && pattern[i + 1] === '?');
        tokens.push({ token: lazy ? '*?' : '*', desc: '0 or more' + (lazy ? ' (lazy/non-greedy)' : ' (greedy)') });
        i += lazy ? 2 : 1;
        continue;
      }
      if (c === '+') {
        var lazy2 = (i + 1 < len && pattern[i + 1] === '?');
        tokens.push({ token: lazy2 ? '+?' : '+', desc: '1 or more' + (lazy2 ? ' (lazy/non-greedy)' : ' (greedy)') });
        i += lazy2 ? 2 : 1;
        continue;
      }
      if (c === '?') {
        tokens.push({ token: '?', desc: '0 or 1 (optional)' });
        i++;
        continue;
      }

      // Range quantifiers {n,m}
      if (c === '{') {
        var braceEnd = pattern.indexOf('}', i);
        if (braceEnd > i) {
          var range = pattern.substring(i, braceEnd + 1);
          var inner = range.substring(1, range.length - 1);
          var parts = inner.split(',');
          var desc;
          if (parts.length === 1) {
            desc = 'Exactly ' + parts[0] + ' times';
          } else if (parts[1] === '') {
            desc = parts[0] + ' or more times';
          } else {
            desc = 'Between ' + parts[0] + ' and ' + parts[1] + ' times';
          }
          var lazyR = (braceEnd + 1 < len && pattern[braceEnd + 1] === '?');
          if (lazyR) {
            desc += ' (lazy)';
            range += '?';
          }
          tokens.push({ token: range, desc: desc });
          i = braceEnd + 1 + (lazyR ? 1 : 0);
          continue;
        }
      }

      // Alternation
      if (c === '|') {
        tokens.push({ token: '|', desc: 'OR (alternation)' });
        i++;
        continue;
      }

      // Dot
      if (c === '.') {
        tokens.push({ token: '.', desc: 'Any character' + (flags.s ? ' (including newline)' : ' (except newline)') });
        i++;
        continue;
      }

      // Literal characters - batch consecutive literals
      var lit = '';
      while (i < len && !isSpecial(pattern[i])) {
        lit += pattern[i];
        i++;
      }
      if (lit.length > 0) {
        if (lit.length === 1) {
          tokens.push({ token: lit, desc: 'Literal "' + lit + '"' });
        } else {
          tokens.push({ token: lit, desc: 'Literal text "' + lit + '"' });
        }
      }
    }

    return tokens;
  }

  function isSpecial(c) {
    return '^$.*+?{}[]()|\\.'.indexOf(c) >= 0;
  }

  // =========================================
  // Common Patterns Library
  // =========================================
  var commonPatterns = [
    { name: 'Email Address', pattern: '[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}', test: 'user@example.com\ninvalid@\ntest.user+tag@domain.co.uk' },
    { name: 'URL', pattern: 'https?://[\\w.-]+(?:\\.[\\w.-]+)+[\\w.,@?^=%&:/~+#-]*', test: 'Visit https://example.com or http://sub.domain.org/path?q=1' },
    { name: 'Phone (US)', pattern: '\\(?\\d{3}\\)?[-.\\s]?\\d{3}[-.\\s]?\\d{4}', test: '(555) 123-4567\n555.123.4567\n5551234567' },
    { name: 'IPv4 Address', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', test: '192.168.1.1\n10.0.0.255\n999.999.999.999 (invalid)' },
    { name: 'Date (YYYY-MM-DD)', pattern: '\\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\\d|3[01])', test: '2026-03-10\n2025-12-31\n2024-13-45 (invalid month)' },
    { name: 'Hex Color', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', test: '#fff\n#38bdc6\n#1a2236\ncolor: #xyz (invalid)' },
    { name: 'HTML Tag', pattern: '<\\/?[a-zA-Z][a-zA-Z0-9]*(?:\\s[^>]*)?\\/?>',  test: '<div class="test">\n  <img src="pic.jpg" />\n  <p>Hello</p>\n</div>' },
    { name: 'Password (8+ chars, upper, lower, digit)', pattern: '(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).{8,}', test: 'Passw0rd\nweak\nStr0ngP@ss!' }
  ];

  window.loadPattern = function(idx) {
    var p = commonPatterns[idx];
    regexInput.value = p.pattern;
    testString.value = p.test;
    flags.g = true;
    flags.i = false;
    flags.m = true;
    document.querySelectorAll('.flag-btn').forEach(function(btn) {
      btn.classList.toggle('active', flags[btn.dataset.flag]);
    });
    runMatch();
  };

  function renderPatterns() {
    var container = document.getElementById('patternList');
    var html = '';
    commonPatterns.forEach(function(p, i) {
      html += '<div class="pattern-item" onclick="loadPattern(' + i + ')">';
      html += '<span class="pattern-name">' + p.name + '</span>';
      html += '<span class="pattern-load">Load</span>';
      html += '</div>';
    });
    container.innerHTML = html;
  }

  // =========================================
  // Replace Mode Toggle
  // =========================================
  window.toggleReplace = function() {
    replaceMode = !replaceMode;
    document.getElementById('replaceBar').classList.toggle('visible', replaceMode);
    document.getElementById('replaceBtn').classList.toggle('active', replaceMode);

    if (replaceMode) {
      document.getElementById('replacePanel').style.display = '';
      replaceInput.focus();
    } else {
      document.getElementById('replacePanel').style.display = 'none';
      replaceOutput.style.display = 'none';
    }
    runMatch();
  };

  // =========================================
  // Copy Matches
  // =========================================
  window.copyMatches = function() {
    if (matches.length === 0) return showToast('No matches to copy', true);
    var text = matches.map(function(m) { return m.value; }).join('\n');
    navigator.clipboard.writeText(text).then(function() {
      showToast('Copied ' + matches.length + ' match' + (matches.length !== 1 ? 'es' : ''));
    }).catch(function() {
      showToast('Failed to copy', true);
    });
  };

  // =========================================
  // Copy Replace Result
  // =========================================
  window.copyReplace = function() {
    if (!lastRegex || !replaceMode) return;
    var result = testString.value.replace(lastRegex, replaceInput.value);
    navigator.clipboard.writeText(result).then(function() {
      showToast('Replaced text copied');
    }).catch(function() {
      showToast('Failed to copy', true);
    });
  };

  // =========================================
  // Clear All
  // =========================================
  window.clearAll = function() {
    regexInput.value = '';
    testString.value = '';
    replaceInput.value = '';
    matches = [];
    highlightOutput.style.display = 'none';
    replaceOutput.style.display = 'none';
    testString.style.display = '';
    showStatus('empty', 'Enter a regex pattern');
    matchList.innerHTML = '<div style="color:var(--text-muted);font-size:0.8rem;padding:8px;">Enter a pattern to see matches</div>';
    matchCount.textContent = '';
    explainContent.innerHTML = '<span style="color:var(--text-muted);">Enter a pattern to see explanation</span>';
    window.location.hash = '';
    regexInput.focus();
  };

  // =========================================
  // Theme Toggle
  // =========================================
  window.toggleTheme = function() {
    var current = document.documentElement.getAttribute('data-theme');
    var next = current === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('regexpoint-theme', next);
    document.getElementById('themeIcon').textContent = next === 'light' ? '\u2600\uFE0F' : '\uD83C\uDF19';
  };

  // =========================================
  // Cheatsheet Toggle
  // =========================================
  window.toggleCheatsheet = function() {
    var toggle = document.getElementById('cheatsheetToggle');
    var body = document.getElementById('cheatsheetBody');
    toggle.classList.toggle('open');
    body.classList.toggle('open');
  };

  // =========================================
  // Share via URL
  // =========================================
  function updateURL() {
    var data = {
      r: regexInput.value,
      f: getFlagsString(),
      t: testString.value
    };
    if (replaceMode && replaceInput.value) {
      data.rp = replaceInput.value;
    }
    if (data.r || data.t) {
      try {
        window.history.replaceState(null, '', '#' + btoa(unescape(encodeURIComponent(JSON.stringify(data)))));
      } catch(e) {}
    }
  }

  function loadFromURL() {
    var hash = window.location.hash.substring(1);
    if (!hash) return;

    try {
      var data = JSON.parse(decodeURIComponent(escape(atob(hash))));
      if (data.r) regexInput.value = data.r;
      if (data.t) testString.value = data.t;
      if (data.f) {
        Object.keys(flags).forEach(function(f) {
          flags[f] = data.f.indexOf(f) >= 0;
        });
        document.querySelectorAll('.flag-btn').forEach(function(btn) {
          btn.classList.toggle('active', flags[btn.dataset.flag]);
        });
      }
      if (data.rp) {
        replaceInput.value = data.rp;
        replaceMode = true;
        document.getElementById('replaceBar').classList.add('visible');
        document.getElementById('replaceBtn').classList.add('active');
        document.getElementById('replacePanel').style.display = '';
      }
      runMatch();
    } catch(e) {}
  }

  window.shareURL = function() {
    updateURL();
    navigator.clipboard.writeText(window.location.href).then(function() {
      showToast('Share URL copied to clipboard');
    }).catch(function() {
      showToast('Failed to copy URL', true);
    });
  };

  // =========================================
  // Status
  // =========================================
  function showStatus(type, msg) {
    statusDot.className = 'status-dot ' + type;
    statusMsg.className = 'status-msg ' + (type === 'valid' ? 'valid' : type === 'invalid' ? 'invalid' : '');
    statusMsg.textContent = msg;
  }

  // =========================================
  // Toast
  // =========================================
  var toastTimer = null;
  function showToast(msg, isError) {
    toastEl.textContent = msg;
    toastEl.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      toastEl.className = 'toast';
    }, 2500);
  }

  // =========================================
  // Utility
  // =========================================
  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // =========================================
  // Event Listeners
  // =========================================
  var debounceTimer;
  function debounceMatch() {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runMatch, 150);
  }

  regexInput.addEventListener('input', debounceMatch);
  testString.addEventListener('input', debounceMatch);
  replaceInput.addEventListener('input', debounceMatch);

  // Keyboard shortcuts
  document.addEventListener('keydown', function(e) {
    // Ctrl+Enter: run match
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      runMatch();
    }
    // Ctrl+/ : toggle cheatsheet
    if (e.ctrlKey && e.key === '/') {
      e.preventDefault();
      toggleCheatsheet();
    }
    // Escape: clear
    if (e.key === 'Escape') {
      regexInput.blur();
      testString.blur();
    }
  });

  // =========================================
  // Init
  // =========================================
  function init() {
    // Load theme
    var savedTheme = localStorage.getItem('regexpoint-theme');
    if (savedTheme) {
      document.documentElement.setAttribute('data-theme', savedTheme);
      document.getElementById('themeIcon').textContent = savedTheme === 'light' ? '\u2600\uFE0F' : '\uD83C\uDF19';
    }

    // Set initial flag state
    document.querySelectorAll('.flag-btn').forEach(function(btn) {
      btn.classList.toggle('active', flags[btn.dataset.flag]);
    });

    // Render patterns
    renderPatterns();

    // Load from URL hash
    loadFromURL();

    // Focus regex input
    regexInput.focus();
  }

  init();
})();
