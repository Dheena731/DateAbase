(() => {
  const personColumns = [
    "id",
    "profile_id",
    "name",
    "age",
    "match_score",
    "city",
    "location",
    "status",
    "relationship_status",
    "hobby",
    "tech_stack",
    "last_seen",
    "created_at",
  ];

  const schema = {
    matches: {
      description: "People matched by DateAbase's Cupid-core",
      columns: personColumns,
    },
    users: {
      description: "User directory powering matches search",
      columns: personColumns.filter((col) => col !== "profile_id"),
    },
    profiles: {
      description: "User bios and prefs",
      columns: [
        "id",
        "name",
        "age",
        "city",
        "interests",
        "is_premium",
        "favorite_cuisine",
      ],
    },
    venues: {
      description: "Places DateAbase suggests for meetups",
      columns: [
        "id",
        "name",
        "city",
        "mood",
        "price_level",
        "capacity",
      ],
    },
  };

  const fallbackMatches = [
    {
      id: "match_001",
      profile_id: "user_priya",
      name: "Priya",
      age: 29,
      city: "Mumbai",
      location: "Mumbai",
      status: "open",
      relationship_status: "committed_to_commit",
      hobby: "coding",
      tech_stack: "React, Node.js, PostgreSQL",
      match_score: 96,
      last_seen: "2024-05-21T10:00:00Z",
      created_at: "2023-12-10T12:00:00Z",
      role: "Frontend Dev",
      tagline: "Loves Python & Chai",
    },
    {
      id: "match_002",
      profile_id: "user_rohan",
      name: "Rohan",
      age: 32,
      city: "Bengaluru",
      location: "SF",
      status: "open",
      relationship_status: "single",
      hobby: "hiking",
      tech_stack: "Python, Spark, Airflow",
      match_score: 91,
      last_seen: "2024-05-20T15:30:00Z",
      created_at: "2024-01-15T09:00:00Z",
      role: "Data Scientist",
      tagline: "Bollywood fanatic",
    },
    {
      id: "match_003",
      profile_id: "user_anjali",
      name: "Anjali",
      age: 27,
      city: "Hyderabad",
      location: "Hyderabad",
      status: "open",
      relationship_status: "single",
      hobby: "biryani",
      tech_stack: "Figma, React, GSAP",
      match_score: 88,
      last_seen: "2024-05-18T20:45:00Z",
      created_at: "2024-02-01T11:25:00Z",
      role: "UX Designer",
      tagline: "Biryani connoisseur",
    },
    {
      id: "match_004",
      profile_id: "user_sameer",
      name: "Sameer",
      age: 31,
      city: "Delhi",
      location: "Delhi",
      status: "open",
      relationship_status: "single",
      hobby: "star_wars",
      tech_stack: "Go, Rust, Kubernetes",
      match_score: 85,
      last_seen: "2024-05-17T18:30:00Z",
      created_at: "2023-11-22T08:10:00Z",
      role: "Backend Engineer",
      tagline: "Star Wars geek",
    },
  ];

  const fallbackQueryLog = [
    {
      timestamp: "2024-05-21 10:15:30",
      query: "SELECT * FROM matches WHERE city = 'Mumbai'",
      status: "success",
      message: "3 matches found",
    },
    {
      timestamp: "2024-05-21 09:45:12",
      query: "SELECT name FROM matches WHERE hobby = 'hiking'",
      status: "success",
      message: "Filtered hiking enthusiasts",
    },
    {
      timestamp: "2024-05-20 18:20:05",
      query: "SELECT * FROM matches WHERE age > 99",
      status: "error",
      message: "No one meets that filter",
    },
  ];

  const fallbackSeed = {
    matches: fallbackMatches,
    profiles: [],
    venues: [],
    queryLog: fallbackQueryLog,
  };

  const seedData =
    (typeof window !== "undefined" && window.DateAbaseSeed) || fallbackSeed;
  const candidateProfiles =
    (seedData.matches && seedData.matches.length && seedData.matches) ||
    fallbackMatches;
  const seedQueryLog =
    (seedData.queryLog && seedData.queryLog.length && seedData.queryLog) ||
    fallbackQueryLog;

  const sqlKeywords = [
    "SELECT",
    "FROM",
    "WHERE",
    "AND",
    "OR",
    "INNER JOIN",
    "LEFT JOIN",
    "RIGHT JOIN",
    "ON",
    "GROUP BY",
    "ORDER BY",
    "LIMIT",
    "OFFSET",
    "COUNT",
    "SUM",
    "AVG",
    "MIN",
    "MAX",
    "HAVING",
    "LIKE",
    "IN",
    "IS NULL",
    "NOT NULL",
  ];

  const dom = {
    validationList: document.querySelector("[data-validation-list]"),
    errorCount: document.querySelector("[data-error-count]"),
    statusPill: document.querySelector("[data-status-pill]"),
    hintFeed: document.querySelector("[data-hint-feed]"),
    schemaBoard: document.querySelector("[data-schema-board]"),
    matchList: document.querySelector("[data-match-list]"),
    logBody: document.querySelector("[data-log-body]"),
    executeBtn: document.querySelector(".cta"),
  };

  const state = {
    markers: [],
    lastHints: [],
    logEntries: seedQueryLog.slice(0, 5),
    lastResults: candidateProfiles.slice(0, 4),
  };

  renderSchemaBoard();
  renderLog();
  renderMatches(state.lastResults);
  dom.executeBtn?.addEventListener("click", handleExecute);

  // Create an editor abstraction. Use CodeMirror when available,
  // otherwise fall back to the plain textarea so the app remains functional.
  let editor;
  const textarea = document.getElementById("query-input");
  let usingCodeMirror = false;

  function insertAtCursor(text) {
    if (usingCodeMirror && typeof editor.replaceRange === "function") {
      const cm = editor;
      const cursor = cm.getCursor();
      cm.replaceRange(text, cursor);
      cm.focus();
      runValidation();
      return;
    }
    // textarea fallback
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const before = textarea.value.slice(0, start);
    const after = textarea.value.slice(end);
    textarea.value = before + text + after;
    const caret = start + text.length;
    textarea.setSelectionRange(caret, caret);
    textarea.focus();
    runValidation();
  }

  function simpleAutocomplete() {
    const pos = textarea.selectionStart;
    const text = textarea.value;
    // find token bounds
    let start = pos;
    while (start > 0 && /[A-Za-z0-9_.]/.test(text[start - 1])) start--;
    let end = pos;
    while (end < text.length && /[A-Za-z0-9_.]/.test(text[end])) end++;
    const currentWord = text.slice(start, pos).trim();
    const table = detectActiveTable(text);
    const candidates = [];
    sqlKeywords.forEach((k) => candidates.push({ type: "keyword", text: k }));
    const tableColumns = table && schema[table] ? schema[table].columns : [];
    tableColumns.forEach((c) => candidates.push({ type: "column", text: c }));
    const needle = currentWord.toUpperCase();
    const filtered = candidates.filter((c) => !needle || c.text.toUpperCase().includes(needle));
    const list = filtered.slice(0, 6);
    refreshHintFeed(list, table);
    // attach click handlers to insert text (refreshHintFeed will create chips with text content)
    const feed = dom.hintFeed;
    Array.from(feed.querySelectorAll(".hint-chip")).forEach((chip) => {
      chip.style.cursor = "pointer";
      chip.addEventListener("click", () => {
        insertAtCursor(chip.textContent.split("\u00B7")[0].trim() + (chip.textContent.endsWith(" ") ? "" : " "));
      });
    });
  }

  if (typeof window.CodeMirror !== "undefined" && typeof CodeMirror.fromTextArea === "function") {
    usingCodeMirror = true;
    editor = CodeMirror.fromTextArea(textarea, {
      mode: "text/x-sql",
      theme: "material-darker",
      lineNumbers: true,
      autofocus: true,
      extraKeys: {
        "Ctrl-Space": triggerAutocomplete,
        "Cmd-Space": triggerAutocomplete,
        "Ctrl-Enter": runValidation,
        "Cmd-Enter": runValidation,
      },
    });

    if (CodeMirror.registerHelper) {
      CodeMirror.registerHelper("hint", "dateabase", buildHintHints);
    }
    if (CodeMirror.commands) {
      CodeMirror.commands.autocomplete = triggerAutocomplete;
    }

    editor.on(
      "change",
      debounce(() => {
        runValidation();
      }, 200)
    );
    editor.on("blur", () => runValidation());
    editor.on("inputRead", (cm, change) => {
      if (change.origin === "complete") return;
      const text = change.text.join("");
      if (/[A-Za-z0-9_.]/.test(text)) {
        triggerAutocomplete(cm);
      }
    });
  } else {
    // Lightweight fallback so the UI still works without CodeMirror.
    editor = {
      getValue: () => textarea.value,
      setValue: (v) => (textarea.value = v),
      on: (evt, handler) => {
        if (evt === "change") {
          textarea.addEventListener("input", debounce(() => handler(editor), 200));
        }
        if (evt === "blur") {
          textarea.addEventListener("blur", () => handler(editor));
        }
      },
      showHint: () => {},
      getDoc: () => ({
        markText: () => ({ clear: () => {} }),
      }),
    };

    // Keyboard shortcuts for the textarea fallback
    textarea.addEventListener("keydown", (e) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      if (isCtrl && e.key === "Enter") {
        e.preventDefault();
        runValidation();
      }
      if (isCtrl && (e.key === " " || e.code === "Space")) {
        e.preventDefault();
        simpleAutocomplete();
      }
    });

    // Mirror CodeMirror's change/blur handlers
    textarea.addEventListener("input", debounce(() => runValidation(), 200));
    textarea.addEventListener("blur", () => runValidation());
  }

  // Run an initial validation pass so UI shows correct state on load
  runValidation();

  function runValidation() {
    const query = editor.getValue();
    const result = analyzeQuery(query);
    renderValidation(result);
    highlightErrors(query, result.errors);
    return result;
  }

  function analyzeQuery(query) {
    const errors = [];
    const warnings = [];
    const trimmed = query.trim();

    if (!trimmed) {
      return { errors, warnings, meta: {} };
    }

    const selectMatch = /\bselect\b/i.exec(query);
    const fromMatch = /\bfrom\b/i.exec(query);

    if (!selectMatch) {
      errors.push({
        title: "Missing SELECT keyword",
        detail: "Begin your query with SELECT to list columns.",
        start: 0,
        end: Math.min(query.length, 6),
      });
    }

    if (!fromMatch) {
      errors.push({
        title: "Missing FROM clause",
        detail: "Use FROM to choose which table to query.",
        start: trimmed ? query.indexOf(trimmed[0]) : 0,
        end: trimmed ? query.indexOf(trimmed[0]) + trimmed[0].length : 4,
      });
    }

    const tableMatch = query.match(
      /\bfrom\s+([a-zA-Z0-9_]+)(?:\s+([a-zA-Z0-9_]+))?/i
    );
    let tableName = null;
    let tableAlias = null;

    if (tableMatch) {
      tableName = tableMatch[1].toLowerCase();
      tableAlias = tableMatch[2] ? tableMatch[2].toLowerCase() : null;
      if (!schema[tableName]) {
        errors.push({
          title: "Unknown table",
          detail: `'${tableMatch[1]}' is not in the DateAbase schema.`,
          start: tableMatch.index + 5,
          end: tableMatch.index + 5 + tableMatch[1].length,
        });
      }
    } else if (fromMatch) {
      errors.push({
        title: "Provide a table name",
        detail: "Add a table name right after FROM.",
        start: fromMatch.index,
        end: fromMatch.index + 4,
      });
    }

    const selectSegmentMatch = query.match(
      /\bselect\s+([\s\S]+?)\bfrom\b/i
    );
    const selectColumns = [];

    if (selectSegmentMatch) {
      const segment = selectSegmentMatch[1];
      const segmentStart =
        selectSegmentMatch.index + selectSegmentMatch[0].indexOf(segment);
      let cursor = 0;

      segment
        .split(",")
        .map((col) => col)
        .forEach((col) => {
          const rel = segment.indexOf(col, cursor);
          cursor = rel + col.length;
          const start = segmentStart + rel;
          const end = start + col.length;
          const cleaned = col
            .replace(/\s+AS\s+\w+/gi, "")
            .replace(/["'`]/g, "")
            .trim();
          const normalized = cleaned
            .replace(/\(.*?\)/g, "")
            .replace(/\s+/g, " ")
            .trim();

          if (normalized && normalized !== "*") {
            const finalToken = normalized.split(/\s+/).pop();
            selectColumns.push({
              token: normalizeColumnToken(finalToken),
              label: cleaned || finalToken,
              start,
              end,
            });
          }
        });

      if (!segment.trim()) {
        errors.push({
          title: "List at least one column",
          detail: "Specify column names between SELECT and FROM.",
          start: selectSegmentMatch.index,
          end: selectSegmentMatch.index + selectSegmentMatch[0].length,
        });
      }
    }

    if (tableName && schema[tableName]) {
      selectColumns.forEach((col) => {
        if (!schema[tableName].columns.includes(col.token)) {
          errors.push({
            title: `Unknown column '${col.label.trim()}'`,
            detail: `Column is not available on '${tableName}'.`,
            start: col.start,
            end: col.end,
          });
        }
      });
    }

    const whereMatch = query.match(/\bwhere\b/i);
    if (whereMatch && tableName && schema[tableName]) {
      const whereStart = whereMatch.index;
      const afterWhere = query.slice(whereStart);
      const boundaryMatch = afterWhere.match(
        /\b(order\s+by|group\s+by|limit|offset)\b/i
      );
      const whereBody = boundaryMatch
        ? afterWhere.slice(0, boundaryMatch.index)
        : afterWhere;

      const predicateRegex =
        /([a-zA-Z_][\w\.]*)\s*(=|!=|<>|>=|<=|>|<|like|in)\s*/gi;
      let predicate;
      const predicateRanges = [];
      while ((predicate = predicateRegex.exec(whereBody))) {
        const rawColumn = predicate[1];
        const normalizedColumn = normalizeColumnToken(rawColumn);
        // record range so we can avoid flagging identifiers that are part of valid predicates
        predicateRanges.push({ start: predicate.index, end: predicate.index + predicate[0].length });
        if (
          normalizedColumn &&
          !schema[tableName].columns.includes(normalizedColumn)
        ) {
          const start = whereStart + predicate.index;
          errors.push({
            title: `Unknown column '${rawColumn}'`,
            detail: `Column referenced in WHERE is not on '${tableName}'.`,
            start,
            end: start + rawColumn.length,
          });
        }
      }

      // detect identifiers in WHERE that are NOT followed by an operator (likely incomplete predicates)
      // e.g. "... AND match_score" (no operator/value) should be a validation error
      const identRegex = /([a-zA-Z_][\w\.]*)/g;
      let idMatch;
      const sqlWords = ["and", "or", "not", "like", "in", "is", "null"];
      while ((idMatch = identRegex.exec(whereBody))) {
        const rel = idMatch.index;
        // skip identifiers that are inside already-detected predicate ranges
        const inPredicate = predicateRanges.some((r) => rel >= r.start && rel <= r.end);
        if (inPredicate) continue;
        const word = idMatch[1].toLowerCase();
        if (sqlWords.includes(word)) continue;
        // look ahead to see if an operator follows this identifier
        const after = whereBody.slice(rel + idMatch[0].length);
        if (!/^\s*(=|!=|<>|>=|<=|>|<|like|in)\b/i.test(after)) {
          const start = whereStart + rel;
          errors.push({
            title: `Incomplete WHERE predicate`,
            detail: `Predicate starting at '${idMatch[1]}' looks incomplete. Add an operator and value.`,
            start,
            end: start + idMatch[1].length,
          });
        }
      }
    }

    if (errors.length === 0 && warnings.length === 0) {
      warnings.push({
        title: "Looks valid",
        detail: "No blocking issues detected. Ship it! 🚀",
      });
    }

    return {
      errors,
      warnings,
      meta: {
        tableName,
        tableAlias,
      },
    };
  }

  function renderValidation({ errors, warnings }) {
    const list = dom.validationList;
    list.innerHTML = "";

    if (errors.length === 0 && warnings.length === 0) {
      const item = document.createElement("li");
      item.className = "empty-state";
      item.textContent = "No feedback yet. Start typing!";
      list.appendChild(item);
      updateStatus("Ready", "neutral");
      dom.errorCount.textContent = "0";
      return;
    }

    [...errors, ...warnings].forEach((entry) => {
      const item = document.createElement("li");
      item.classList.add(errors.includes(entry) ? "error" : "warning");
      const title = document.createElement("span");
      title.className = "title";
      title.textContent = entry.title;

      const detail = document.createElement("span");
      detail.className = "meta";
      detail.textContent = entry.detail;
      item.append(title, detail);
      list.appendChild(item);
    });

    dom.errorCount.textContent = String(errors.length);
    updateStatus(
      errors.length ? "Fix required" : "All clear",
      errors.length ? "negative" : "positive"
    );
  }

  function handleExecute(event) {
    event?.preventDefault();
    const query = editor.getValue().trim();
    if (!query) {
      updateStatus("Enter a query", "negative");
      return;
    }
    const validation = runValidation();
    if (!validation) return;

    const timestamp = formatTimestamp(new Date());
    if (validation.errors.length) {
      appendLogEntry({
        timestamp,
        query,
        status: "error",
        message: validation.errors[0]?.title ?? "Validation failed",
      });
      return;
    }

    const matches = runMatchQuery(query, validation.meta.tableName);
    const message = matches.length
      ? `Matched ${matches.length} candidate${matches.length === 1 ? "" : "s"}`
      : "No matches fit those filters";

    updateMatches(matches);
    appendLogEntry({
      timestamp,
      query,
      status: matches.length ? "success" : "neutral",
      message,
    });
  }

  function appendLogEntry(entry) {
    state.logEntries.unshift(entry);
    state.logEntries = state.logEntries.slice(0, 5);
    renderLog();
  }

  function renderLog() {
    const body = dom.logBody;
    if (!body) return;
    body.innerHTML = "";

    if (!state.logEntries.length) {
      const row = document.createElement("tr");
      row.className = "empty-state-row";
      const cell = document.createElement("td");
      cell.colSpan = 3;
      cell.textContent = "No queries yet. Execute one to get started.";
      row.appendChild(cell);
      body.appendChild(row);
      return;
    }

    state.logEntries.forEach((entry) => {
      const row = document.createElement("tr");
      if (entry.message) {
        row.title = entry.message;
      }

      const ts = document.createElement("td");
      ts.textContent = entry.timestamp;
      const queryCell = document.createElement("td");
      queryCell.textContent = entry.query;
      const statusCell = document.createElement("td");
      const chip = document.createElement("span");
      const statusClass =
        entry.status === "error"
          ? "error"
          : entry.status === "success"
          ? "success"
          : "neutral";
      chip.className = `chip ${statusClass}`;
      chip.textContent =
        entry.status === "error"
          ? "Error"
          : entry.status === "success"
          ? "Success"
          : "No Results";
      statusCell.appendChild(chip);

      row.append(ts, queryCell, statusCell);
      body.appendChild(row);
    });
  }

  function updateMatches(matches) {
    state.lastResults = matches;
    renderMatches(matches);
  }

  function renderMatches(matches = []) {
    const list = dom.matchList;
    if (!list) return;
    list.innerHTML = "";

    if (!matches.length) {
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "No matches yet. Try relaxing your filters.";
      list.appendChild(empty);
      return;
    }

    matches
      .slice(0, 4)
      .forEach(({ name, age, role, tagline }) => {
        const item = document.createElement("li");
        const avatar = document.createElement("div");
        avatar.className = "avatar avatar-photo";
        avatar.textContent = name.charAt(0);
        const body = document.createElement("div");
        const title = document.createElement("strong");
        title.textContent = `${name}, ${age}`;
        const meta = document.createElement("p");
        meta.textContent = `${role} · ${tagline}`;
        body.append(title, meta);
        const heart = document.createElement("span");
        heart.className = "heart";
        heart.textContent = "❤️";
        item.append(avatar, body, heart);
        list.appendChild(item);
      });
  }

  function highlightErrors(query, errors) {
    // Clear previous markers/selections
    state.markers.forEach((marker) => {
      try {
        marker.clear();
      } catch (e) {}
    });
    state.markers = [];
    // If using CodeMirror, mark ranges; otherwise select the first error in textarea
    if (usingCodeMirror) {
      const doc = editor.getDoc();
      errors.forEach((err) => {
        if (
          typeof err.start !== "number" ||
          typeof err.end !== "number" ||
          err.start === err.end
        ) {
          return;
        }
        const from = indexToPos(query, err.start);
        const to = indexToPos(query, err.end);
        state.markers.push(
          doc.markText(from, to, {
            className: "error-highlight",
          })
        );
      });
    } else {
      // textarea fallback: clear previous class
      textarea.classList.remove("textarea-error");
      if (!errors || errors.length === 0) return;
      const err = errors[0];
      if (typeof err.start !== "number" || typeof err.end !== "number") return;
      // focus and select the error range
      textarea.focus();
      textarea.setSelectionRange(err.start, err.end);
      textarea.classList.add("textarea-error");
      // scroll to selection
      const line = textarea.value.slice(0, err.start).split("\n").length - 1;
      const approxTop = line * 20;
      textarea.scrollTop = approxTop;
    }
  }

  function buildHintHints(cm) {
    const cursor = cm.getCursor();
    const token = cm.getTokenAt(cursor);
    const currentWord = token.string.trim();
    const table = detectActiveTable(cm.getValue());

    const candidates = [];
    sqlKeywords.forEach((keyword) =>
      candidates.push({ type: "keyword", value: keyword })
    );

    const tableColumns = table && schema[table] ? schema[table].columns : [];
    tableColumns.forEach((col) =>
      candidates.push({ type: "column", value: col })
    );

    const needle = currentWord.toUpperCase();
    const filtered = candidates.filter((candidate) => {
      if (!needle) return true;
      return candidate.value.toUpperCase().includes(needle);
    });

    const from = {
      line: cursor.line,
      ch: token.start,
    };
    const to = {
      line: cursor.line,
      ch: token.end,
    };

    const list = filtered.map((candidate) => ({
      text: candidate.value,
      render: (el) => {
        el.textContent = candidate.value;
        el.classList.add(
          candidate.type === "keyword" ? "cm-hint-keyword" : "cm-hint-column"
        );
      },
    }));

    refreshHintFeed(list.slice(0, 3), table);

    return {
      list: list.length ? list : [{ text: "No suggestions" }],
      from,
      to,
    };
  }

  function triggerAutocomplete(cm = editor) {
    if (!cm) return;
    if (usingCodeMirror) {
      cm.showHint({
        hint: CodeMirror.hint.dateabase,
        completeSingle: false,
      });
      return;
    }
    // fallback
    simpleAutocomplete();
  }

  function refreshHintFeed(hints, table) {
    const feed = dom.hintFeed;
    feed.innerHTML = "";

    if (!hints || hints.length === 0) {
      feed.textContent = "No hints yet. Start typing!";
      return;
    }

    hints.forEach((hint) => {
      const chip = document.createElement("div");
      chip.className = "hint-chip";
      chip.innerHTML = `<strong>${hint.text}</strong>${
        table ? `<span>· ${table}</span>` : ""
      }`;
      feed.appendChild(chip);
    });
  }

  function detectActiveTable(text) {
    const tableMatch = text.match(
      /\bfrom\s+([a-zA-Z0-9_]+)(?:\s+[a-zA-Z0-9_]+)?/i
    );
    if (tableMatch && schema[tableMatch[1].toLowerCase()]) {
      return tableMatch[1].toLowerCase();
    }
    return null;
  }

  function updateStatus(label, mode) {
    const pill = dom.statusPill;
    pill.textContent = label;
    pill.classList.remove("positive", "negative", "neutral");
    pill.classList.add(mode ?? "neutral");
  }

  function renderSchemaBoard() {
    const board = dom.schemaBoard;
    board.innerHTML = "";
    Object.entries(schema).forEach(([table, info]) => {
      const card = document.createElement("div");
      card.className = "schema-card";
      const title = document.createElement("h4");
      title.textContent = table;
      const desc = document.createElement("p");
      desc.textContent = info.description;
      desc.className = "meta";
      const list = document.createElement("ul");
      info.columns.forEach((col) => {
        const li = document.createElement("li");
        li.textContent = col;
        list.appendChild(li);
      });
      card.append(title, desc, list);
      board.appendChild(card);
    });
  }

  function runMatchQuery(query, explicitTable) {
    const detectedTable = explicitTable || detectActiveTable(query) || "matches";
    const table = detectedTable.toLowerCase();
    const dataset =
      table === "matches" || table === "users" ? candidateProfiles : [];
    if (!dataset.length) return [];

    const filters = buildWhereFilters(query);
    if (!filters.length) {
      return dataset.slice().sort((a, b) => b.match_score - a.match_score);
    }

    return dataset
      .filter((profile) => filters.every((fn) => fn(profile)))
      .sort((a, b) => b.match_score - a.match_score);
  }

  function buildWhereFilters(query) {
    const whereMatch = query.match(/\bwhere\b([\s\S]*)/i);
    if (!whereMatch) return [];

    let body = whereMatch[1];
    const boundary = body.match(/\b(order\s+by|group\s+by|limit|offset)\b/i);
    if (boundary) {
      body = body.slice(0, boundary.index);
    }

    return body
      .split(/\band\b/i)
      .map((segment) => segment.trim())
      .filter(Boolean)
      .map(buildFilterFunction)
      .filter(Boolean);
  }

  function buildFilterFunction(clause) {
    const condition = clause.match(
      /^([a-zA-Z_][\w\.]*)\s*(=|!=|>=|<=|>|<|like)\s*(.+)$/i
    );
    if (!condition) return null;

    const column = normalizeColumnToken(condition[1]);
    const operator = condition[2].toLowerCase();
    let rawValue = condition[3].trim();
    rawValue = rawValue.replace(/;+$/, "");
    if (rawValue.endsWith(",")) {
      rawValue = rawValue.slice(0, -1);
    }
    const value = coerceFilterValue(rawValue);

    return (row) => compareValues(row[column], value, operator);
  }

  function coerceFilterValue(input) {
    if (
      (input.startsWith("'") && input.endsWith("'")) ||
      (input.startsWith('"') && input.endsWith('"'))
    ) {
      return input.slice(1, -1);
    }
    const numeric = Number(input);
    if (!Number.isNaN(numeric)) {
      return numeric;
    }
    return input;
  }

  function compareValues(target, value, operator) {
    if (target === undefined) return false;

    const normalize = (val) =>
      typeof val === "number" ? val : String(val).toLowerCase();

    const left = normalize(target);
    const right = normalize(value);

    switch (operator) {
      case "=":
        return left === right;
      case "!=":
        return left !== right;
      case ">":
        return Number(left) > Number(right);
      case "<":
        return Number(left) < Number(right);
      case ">=":
        return Number(left) >= Number(right);
      case "<=":
        return Number(left) <= Number(right);
      case "like":
        return String(left).includes(String(right));
      default:
        return false;
    }
  }

  function formatTimestamp(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  function normalizeColumnToken(token) {
    if (!token) return "";
    const sanitized = token.trim().toLowerCase();
    if (sanitized.includes(".")) {
      return sanitized.split(".").pop();
    }
    return sanitized;
  }

  function indexToPos(str, idx) {
    const lines = str.slice(0, idx).split("\n");
    const line = lines.length - 1;
    const ch = lines[lines.length - 1]?.length ?? 0;
    return { line, ch };
  }

  function debounce(fn, wait = 200) {
    let handle;
    return (...args) => {
      clearTimeout(handle);
      handle = setTimeout(() => fn.apply(this, args), wait);
    };
  }
})();

