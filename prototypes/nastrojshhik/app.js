// Interactive Prototype Engine: Настройщик (AI-02) · Wiki Hub 03 Shell
(function () {
  const D = window.PROTO_DATA;

  const state = {
    role: "admin",
    tab: "scenarios",
    ucId: "UC-01",
    stepIdx: 0,
    canvasTab: "Полотно",
    procActiveIdx: 0,
    procPaused: false,
    procTimer: null,
    selectedStage: null,
    overlayTab: "Общие настройки",
    sideOpen: true,
    headCollapsed: false,
  };

  function allUCs() {
    const list = [];
    for (const g of D.groups) {
      for (const uc of g.ucs) list.push(uc);
    }
    return list;
  }

  function findUC(id) {
    return allUCs().find((u) => u.id === id) || allUCs()[0];
  }

  function visibleGroups() {
    return D.groups
      .map((g) => ({
        ...g,
        ucs: g.ucs.filter((u) => !u.roles || u.roles.includes(state.role)),
      }))
      .filter((g) => g.ucs.length > 0);
  }

  function clearProcTimer() {
    if (state.procTimer) {
      clearInterval(state.procTimer);
      state.procTimer = null;
    }
  }

  function startProcAnimation(step) {
    clearProcTimer();
    if (!step.processing) return;
    state.procActiveIdx = 0;
    state.procPaused = false;
    const total = step.processing.steps.length;
    state.procTimer = setInterval(() => {
      if (state.procPaused) return;
      if (state.procActiveIdx < total - 1) {
        state.procActiveIdx++;
        renderViewportOnly();
      } else {
        clearProcTimer();
      }
    }, 1400);
  }

  function goTo(ucId, stepIdx) {
    const uc = findUC(ucId);
    state.ucId = uc.id;
    state.stepIdx = Math.max(0, Math.min(stepIdx, uc.steps.length - 1));
    state.canvasTab = "Полотно";
    const step = uc.steps[state.stepIdx];
    startProcAnimation(step);
    updateHash();
    renderAll();
  }

  function nextStep() {
    const uc = findUC(state.ucId);
    if (state.stepIdx < uc.steps.length - 1) {
      goTo(uc.id, state.stepIdx + 1);
    } else {
      const vis = visibleGroups().flatMap((g) => g.ucs);
      const idx = vis.findIndex((u) => u.id === uc.id);
      if (idx >= 0 && idx < vis.length - 1) {
        goTo(vis[idx + 1].id, 0);
      }
    }
  }

  function prevStep() {
    const uc = findUC(state.ucId);
    if (state.stepIdx > 0) {
      goTo(uc.id, state.stepIdx - 1);
    } else {
      const vis = visibleGroups().flatMap((g) => g.ucs);
      const idx = vis.findIndex((u) => u.id === uc.id);
      if (idx > 0) {
        const prevUc = vis[idx - 1];
        goTo(prevUc.id, prevUc.steps.length - 1);
      }
    }
  }

  function handleAction(action) {
    if (!action || action === "noop") return;
    if (action === "next") { nextStep(); return; }
    if (action === "prev") { prevStep(); return; }
    if (action === "open-catalog") { openCatalog(); return; }
    if (action.startsWith("goto:")) {
      const [, ucId, st] = action.split(":");
      goTo(ucId, parseInt(st || "0", 10));
    }
  }

  function updateHash() {
    try {
      history.replaceState(null, "", "#uc=" + state.ucId + "&step=" + (state.stepIdx + 1));
    } catch (_) {}
  }

  function parseHash() {
    const h = (location.hash || "").replace(/^#/, "");
    const params = new URLSearchParams(h);
    const ucId = params.get("uc");
    const st = parseInt(params.get("step") || "1", 10);
    if (ucId && findUC(ucId)) {
      state.ucId = ucId;
      state.stepIdx = Math.max(0, Math.min(st - 1, findUC(ucId).steps.length - 1));
    }
  }

  // ===== Render Left Sidebar =====
  function setRole(roleId) {
    state.role = roleId;
    const vis = visibleGroups().flatMap((g) => g.ucs);
    if (!vis.some((u) => u.id === state.ucId) && vis.length) {
      goTo(vis[0].id, 0);
    } else {
      renderAll();
    }
  }

  function renderRoles() {
    const sel = document.getElementById("role-select");
    sel.innerHTML = D.roles.map((r) => `<option value="${r.id}" ${state.role === r.id ? "selected" : ""}>${r.label}</option>`).join("");
    sel.onchange = () => setRole(sel.value);
    const total = allUCs().length;
    const avail = visibleGroups().flatMap((g) => g.ucs).length;
    document.getElementById("role-avail").textContent = `Доступно: ${avail} из ${total} сценариев`;
    const el = document.getElementById("role-switcher");
    el.innerHTML = D.roles
      .map((r) => `<button class="role-btn ${state.role === r.id ? "active" : ""}" data-role="${r.id}" type="button">${r.label}</button>`)
      .join("");
    el.querySelectorAll(".role-btn").forEach((btn) => btn.addEventListener("click", () => setRole(btn.dataset.role)));
  }

  function renderSidebarList() {
    const container = document.getElementById("sidebar-list");
    const groups = visibleGroups();
    const totalUCs = groups.reduce((acc, g) => acc + g.ucs.length, 0);
    document.getElementById("uc-count-badge").textContent = String(totalUCs);
    document.getElementById("scr-count-badge").textContent = String(D.screens.length);

    if (state.tab === "scenarios") {
      container.innerHTML = groups
        .map(
          (g) => `
          <div class="nav-group">
            <div class="nav-group-title">${g.title}</div>
            ${g.ucs
              .map(
                (u) => `
              <button class="nav-item ${state.ucId === u.id ? "active" : ""}" data-uc="${u.id}" type="button">
                <div class="nav-item-top">
                  <span class="nav-item-code">${u.id}</span>
                  <span class="nav-item-steps">${u.steps.length} ${pluralSteps(u.steps.length)}</span>
                </div>
                <div class="nav-item-name">${u.title}</div>
              </button>`
              )
              .join("")}
          </div>`
        )
        .join("");

      container.querySelectorAll(".nav-item").forEach((btn) => {
        btn.addEventListener("click", () => goTo(btn.dataset.uc, 0));
      });
    } else {
      container.innerHTML = D.screens
        .map((s) => {
          const active = state.ucId === s.ucId && state.stepIdx === s.stepIdx;
          return `
            <button class="nav-item ${active ? "active" : ""}" data-uc="${s.ucId}" data-step="${s.stepIdx}" type="button">
              <div class="nav-item-top">
                <span class="nav-item-code">${s.id}</span>
                <span class="nav-item-steps">${s.ucId} · шаг ${s.stepIdx + 1}</span>
              </div>
              <div class="nav-item-name">${s.name}</div>
            </button>`;
        })
        .join("");

      container.querySelectorAll(".nav-item").forEach((btn) => {
        btn.addEventListener("click", () => goTo(btn.dataset.uc, parseInt(btn.dataset.step, 10)));
      });
    }
  }

  function pluralSteps(n) {
    if (n === 1) return "шаг";
    if (n >= 2 && n <= 4) return "шага";
    return "шагов";
  }

  // ===== Render Topbar =====
  const KIND_COLOR = {
    "Старт": "lightGrey", "Нажатие": "lightGrey", "Действие": "lightGrey", "Событие": "pastelBlue",
    "Обработка": "pastelBlue", "Успех": "pastelGreen", "Альтернатива": "pastelBlue",
    "Валидация": "pastelYellow", "Предупреждение": "pastelYellow",
    "Ошибка": "pastelOrange", "Нет права": "pastelLavender",
  };
  const BRANCH_KINDS = ["Успех", "Альтернатива", "Ошибка", "Нет права"];

  function ucCode(uc) { return "UC-НАСТ-" + uc.id.replace(/^UC-0?/, ""); }

  function flatVisible() { return visibleGroups().flatMap((g) => g.ucs); }

  function renderTopbar() {
    const uc = findUC(state.ucId);
    const step = uc.steps[state.stepIdx];
    const pos = `${state.stepIdx + 1} из ${uc.steps.length}`;
    document.getElementById("step-counter").textContent = pos;
    document.getElementById("uc-title").textContent = `${ucCode(uc)} «${uc.title}»`;

    const chip = document.getElementById("step-type-chip");
    chip.className = "hchip head-kind hk-" + (KIND_COLOR[step.typeLabel] || "lightGrey");
    chip.textContent = step.typeLabel;

    const role = D.roles.find((r) => r.id === state.role);
    document.getElementById("head-role").textContent = "Роль: " + (role ? role.label : "");

    let n = 0;
    document.getElementById("head-steps").innerHTML = uc.steps
      .map((st, idx) => {
        const branch = BRANCH_KINDS.includes(st.typeLabel);
        if (!branch) n++;
        const label = (branch ? "" : n + ". ") + st.typeLabel;
        const active = idx === state.stepIdx;
        const color = active ? "active" : (KIND_COLOR[st.typeLabel] || "lightGrey");
        return `<button class="hchip hk-${color}" data-step="${idx}" data-step-idx="${idx}" type="button">${label}</button>`;
      })
      .join("");
    document.querySelectorAll("#head-steps [data-step-idx]").forEach((b) => {
      b.addEventListener("click", () => goTo(uc.id, parseInt(b.dataset.stepIdx, 10)));
    });

    document.getElementById("step-precond").textContent = step.precond || step.title || "";

    const vis = flatVisible();
    const ui = vis.findIndex((u) => u.id === uc.id);
    const atStart = state.stepIdx === 0 && ui <= 0;
    const atEnd = state.stepIdx === uc.steps.length - 1 && ui === vis.length - 1;
    ["btn-prev", "head-prev", "sb-prev"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = atStart; });
    ["btn-next", "head-next", "sb-next"].forEach((id) => { const b = document.getElementById(id); if (b) b.disabled = atEnd; });

    document.getElementById("sb-pos").innerHTML = `${pos}<span class="sb-kind">: ${step.typeLabel}</span>`;
    applyShellState();
  }

  function applyShellState() {
    const side = document.querySelector(".proto-sidebar");
    side.classList.toggle("hidden", !state.sideOpen);
    document.getElementById("side-open").classList.toggle("hidden", state.sideOpen);
    const head = document.getElementById("proto-head");
    head.classList.toggle("collapsed", state.headCollapsed);
    document.getElementById("head-body").style.display = state.headCollapsed ? "none" : "";
    document.querySelector(".headnav").style.display = state.headCollapsed ? "none" : "";
    document.querySelector(".head-titles").style.display = state.headCollapsed ? "none" : "";
    document.getElementById("ctl-toggle").innerHTML = state.headCollapsed ? "Показать панель&nbsp;управления" : "Скрыть панель&nbsp;управления";
    document.getElementById("stepbar").classList.toggle("hidden", !state.headCollapsed);
  }

  // ===== Render BusinessPad Viewport =====
  function renderViewportOnly() {
    const uc = findUC(state.ucId);
    const step = uc.steps[state.stepIdx];
    const vp = document.getElementById("bp-viewport");

    const alertHtml = step.alertBanner
      ? `<div class="bp-alert-banner bp-alert-${step.alertBanner.type}">
           <span>${step.alertBanner.type === "error" ? "⛔" : step.alertBanner.type === "success" ? "✓" : step.alertBanner.type === "warning" ? "⚠" : "ℹ"} ${step.alertBanner.text}</span>
         </div>`
      : "";

    const leftContent = step.view === "processes" ? renderProcessesView(step) : renderCanvasView(step);
    const rightSidepage = step.sidepageOpen ? renderMagicSidepage(step) : "";

    vp.innerHTML = `
      <div class="bp-shell">
        ${renderRail(step.view)}
        <div class="bp-work">
          ${alertHtml}
          <div class="bp-app-header">
            <div class="bp-breadcrumbs">
              ${
                step.view === "canvas"
                  ? `<span class="bp-back-link">← Назад</span> <span>Настройки системы</span> <span>›</span> <strong style="color:var(--text-primary)">Конструктор процесса</strong>`
                  : `<strong style="color:var(--text-primary)">Процессы</strong>`
              }
            </div>
            <div class="bp-header-right">
              <div class="bp-global-search">🔍 Поиск по системе</div>
              <div class="bp-avatar" title="Алексей Уколов">АУ</div>
            </div>
          </div>
          ${renderPageHeading(step)}
          <div class="bp-split">
            ${leftContent}
            ${rightSidepage}
          </div>
        </div>
      </div>
    `;

    wireViewportEvents(step);
  }

  function renderRail(view) {
    return `
      <nav class="bp-rail" aria-label="Меню BusinessPad">
        <div class="bp-rail-logo">BP</div>
        <div class="bp-rail-item" title="Задачи">☑</div>
        <div class="bp-rail-item ${view === "processes" ? "active" : ""}" title="Процессы">💼</div>
        <div class="bp-rail-item" title="Отчёты">📊</div>
        <div class="bp-rail-item" title="Контрагенты">🏢</div>
        <div class="bp-rail-item ${view === "canvas" ? "active" : ""}" title="Настройки системы">⚙</div>
        <div class="bp-rail-spacer"></div>
        <div class="bp-rail-item" title="Чат">💬</div>
        <div class="bp-rail-item" title="Уведомления">🔔<span class="bp-rail-badge">10+</span></div>
      </nav>
    `;
  }

  function renderPageHeading(step) {
    if (step.view === "processes") {
      return `
        <div class="bp-page-head">
          <div class="bp-page-title-row">
            <span style="font-size:20px">💼</span>
            <h1 class="bp-page-title">Процессы</h1>
          </div>
          <div class="bp-head-actions">
            <div class="bp-select-pill">Рабочая среда <span>▾</span></div>
            <button class="bp-btn bp-btn-secondary bp-btn-sm" data-action="goto:UC-01:1" type="button">+ Создать процесс</button>
            <button class="bp-magic-btn ${step.highlightMagicBtn ? "pulse" : ""}" data-action="goto:UC-01:1" title="Открыть MagicPad (Феликс)" type="button">✦</button>
          </div>
        </div>
      `;
    }
    const c = D.canvases[step.canvasKey || "empty"];
    return `
      <div class="bp-page-head">
        <div class="bp-page-title-row">
          <span style="font-size:18px;color:var(--text-secondary)">🧩</span>
          <h1 class="bp-page-title">${c.title}</h1>
          <span class="bp-chip chip-grey">${c.version}</span>
          <span class="bp-chip ${c.statusClass}">${c.status}</span>
        </div>
        <div class="bp-head-actions">
          <div class="bp-select-pill">CFF <span>▾</span></div>
          <button class="bp-magic-btn" title="MagicPad открыт" type="button">✦</button>
          <button class="icon-btn-outline" title="Ещё">⋮</button>
        </div>
      </div>
    `;
  }

  function renderProcessesView() {
    const rows = D.processesTable
      .map(
        (r) => `
        <tr>
          <td class="link-cell" data-action="goto:UC-06:0">${r.name}</td>
          <td style="color:var(--text-secondary)">${r.desc}</td>
          <td>${r.count}</td>
          <td style="width:36px;text-align:center;color:var(--text-secondary)">⋮</td>
        </tr>`
      )
      .join("");

    return `
      <section class="bp-left-pane">
        <div class="table-head-bar">
          <div class="table-head-left">
            <h2 class="table-head-title">Список процессов</h2>
            <span class="bp-chip chip-grey">60</span>
            <button class="icon-btn-orange-plus" data-action="goto:UC-01:1" title="Создать процесс" type="button">+</button>
          </div>
        </div>
        <div class="uni-table-wrap">
          <table class="uni-table">
            <thead>
              <tr>
                <th>Название</th>
                <th>Описание</th>
                <th>Экземпляров процесса</th>
                <th style="width:36px"></th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderCanvasView(step) {
    const c = D.canvases[step.canvasKey || "empty"];
    const tabs = ["Полотно", "Настройки процесса", "Роли", "Поля и переменные"];
    const liveBuild = !!(step.processing && step.processing.liveCanvasBuild);

    // Count visible stages/transitions during live build
    let visibleStages = 0;
    for (const lane of c.lanes) {
      for (const n of lane.nodes) {
        if (n.type === "stage") {
          if (!liveBuild || (n.buildStep ?? 0) <= state.procActiveIdx) visibleStages++;
        }
      }
    }
    const stagesDisp = liveBuild ? visibleStages : c.stagesCount;
    const transDisp = liveBuild ? Math.max(0, visibleStages) : c.transitionsCount;

    let bodyHtml = "";
    if (state.canvasTab === "Полотно") {
      const lanesHtml = c.lanes
        .map((lane) => {
          const nodesHtml = lane.nodes
            .map((n) => {
              if (n.type === "start") return `<div class="bpm-start-node" title="Старт"></div>`;
              if (n.type === "end") return `<div class="bpm-end-node" title="Завершение"></div>`;
              if (n.type === "arrow") return `<div class="bpm-arrow ${n.highlight ? "highlight" : ""}"></div>`;
              if (n.type === "fork") {
                const pending = liveBuild && (n.buildStep ?? 0) > state.procActiveIdx;
                return `<div class="bpm-fork ${n.state === "new" ? "node-new" : ""}" style="${pending ? "opacity:0.2" : ""}" title="${n.tooltip || "Шлюз Fork"}"><span>${n.label || "◇"}</span></div>`;
              }
              if (n.type === "stage") {
                let cls = "bpm-stage";
                if (liveBuild) {
                  const bs = n.buildStep ?? 0;
                  if (bs > state.procActiveIdx) cls += " node-pending";
                  else if (bs === state.procActiveIdx) cls += " node-building";
                  else cls += " node-ok";
                } else if (n.state) {
                  cls += " node-" + n.state;
                }
                const badge = n.badge
                  ? `<span class="bpm-stage-badge">${n.badge}</span>`
                  : liveBuild && (n.buildStep ?? 0) === state.procActiveIdx
                  ? `<span class="bpm-stage-badge" style="background:var(--magic-800);color:#fff">Настраиваю...</span>`
                  : "";
                return `
                  <div class="${cls}" data-stage-id="${n.id}" title="Нажмите, чтобы открыть оверлей этапа">
                    ${badge}
                    <div class="bpm-stage-icon">▢</div>
                    <div class="bpm-stage-info">
                      <div class="bpm-stage-name">${n.name}</div>
                      <div class="bpm-stage-role">${n.role}</div>
                    </div>
                    <span style="color:var(--text-secondary)">⋮</span>
                  </div>`;
              }
              return "";
            })
            .join("");

          return `
            <div class="swimlane">
              <div class="swimlane-label">${lane.name}</div>
              <div class="swimlane-body">${nodesHtml}</div>
            </div>`;
        })
        .join("");

      bodyHtml = `
        <div class="bpm-canvas-wrap">
          <div class="bpm-stats-box">
            <div>Этапы: <strong>${stagesDisp}</strong></div>
            <div>Переходы: <strong>${transDisp}</strong></div>
          </div>
          ${lanesHtml}
        </div>
        <div class="bpm-bottom-controls">
          <div class="bpm-zoom-pill"><span>−</span><strong>100 %</strong><span>+</span><span>⛶</span></div>
          <div class="bpm-palette-pill"><span>▢ Процессы ▾</span><span>◇ Шлюзы ▾</span><span>⟳ Циклы ▾</span><span>⊞ Ещё ▾</span></div>
          <span style="font-size:11px;color:var(--text-secondary)">Клик по этапу → оверлей настроек</span>
        </div>
      `;
    } else if (state.canvasTab === "Роли") {
      bodyHtml = `
        <div class="tab-panel-table">
          <table class="uni-table">
            <thead><tr><th>Роль</th><th>Источник</th><th>Этапов в процессе</th></tr></thead>
            <tbody>
              <tr><td><strong>Менеджер по продажам</strong></td><td>Переиспользована из тенанта</td><td>2</td></tr>
              <tr><td><strong>РОП / Коммерческий директор</strong></td><td>Переиспользована из тенанта</td><td>1</td></tr>
              <tr><td><strong>Финансовый контролёр</strong></td><td>Справочник ролей BP</td><td>1</td></tr>
              <tr><td><strong>Кладовщик / Бухгалтер</strong></td><td>Переиспользована из тенанта</td><td>2</td></tr>
            </tbody>
          </table>
        </div>`;
    } else if (state.canvasTab === "Поля и переменные") {
      bodyHtml = `
        <div class="tab-panel-table">
          <table class="uni-table">
            <thead><tr><th>Поле / переменная</th><th>Тип</th><th>Обязательность (инициация)</th></tr></thead>
            <tbody>
              <tr><td><strong>Контрагент / ИНН</strong></td><td>Справочник контрагентов</td><td>Обязательно</td></tr>
              <tr><td><strong>Номенклатура и остатки 1С</strong></td><td>Интеграция 1С</td><td>Обязательно</td></tr>
              <tr><td><strong>Скидка % / Обоснование скидки</strong></td><td>Число / Текст</td><td>При скидке &gt; 10%</td></tr>
              <tr><td><strong>Кредитный лимит / Дебиторка 1С</strong></td><td>Число (₽)</td><td>Автозагрузка</td></tr>
            </tbody>
          </table>
        </div>`;
    } else {
      bodyHtml = `
        <div class="tab-panel-table" style="display:flex;flex-direction:column;gap:10px">
          <div><div class="overlay-field-lbl">Название процесса</div><div class="overlay-field-val">${c.title}</div></div>
          <div><div class="overlay-field-lbl">Источник конфигурации</div><div class="overlay-field-val">Фабрика пресетов · Оптовая торговля (ОКВЭД 46.90, единый JSON)</div></div>
          <div><div class="overlay-field-lbl">Версия и аудит</div><div class="overlay-field-val">${c.version} · ${c.status} · Эталонный пресет неизменяем, правки создают клиентскую версию с откатом</div></div>
        </div>`;
    }

    return `
      <section class="bp-left-pane">
        <div class="canvas-tabs">
          ${tabs
            .map(
              (t) =>
                `<button class="canvas-tab ${state.canvasTab === t ? "active" : ""}" data-canvas-tab="${t}" type="button">${t}</button>`
            )
            .join("")}
        </div>
        ${bodyHtml}
      </section>
    `;
  }

  // ===== Render Right MagicPad Sidepage =====
  function renderMagicSidepage(step) {
    let bodyContent = "";

    if (step.chatMode === "welcome") {
      bodyContent = `
        <div class="felix-banner">
          <div class="felix-banner-text">
            <div class="felix-banner-title">Я Феликс. Знаю BusinessPad наизусть</div>
            <div class="felix-banner-sub">Подберу стартерпак, настрою бизнес-процесс, проверю логику и синхронизирую с Вики</div>
          </div>
          <img class="felix-banner-img" src="felix_fox.png" alt="Феликс" />
        </div>
        <div class="quick-group-title">Что вы хотите сделать?</div>
        <button class="quick-card ${step.highlightAction === "create-process" ? "highlight" : ""}" data-action="next" type="button">
          <div class="quick-card-ico">✦</div>
          <div>
            <div class="quick-card-title">Создать процесс</div>
            <div class="quick-card-desc">Описать свой процесс или выбрать стартерпак из Фабрики пресетов</div>
          </div>
        </button>
        <button class="quick-card" data-action="goto:UC-06:0" type="button">
          <div class="quick-card-ico">⚙</div>
          <div>
            <div class="quick-card-title">Настроить существующий процесс</div>
            <div class="quick-card-desc">Добавить этап, проверить риски или обновить из Вики</div>
          </div>
        </button>
        <button class="quick-card" data-action="open-catalog" type="button">
          <div class="quick-card-ico">📦</div>
          <div>
            <div class="quick-card-title">Открыть каталог стартерпаков</div>
            <div class="quick-card-desc">Посмотреть готовые отраслевые пресеты и их демо</div>
          </div>
        </button>
        <button class="quick-card" data-action="noop" type="button">
          <div class="quick-card-ico">📄</div>
          <div>
            <div class="quick-card-title">Импорт из файла</div>
            <div class="quick-card-desc">Распознать документ или загрузить регламент</div>
          </div>
        </button>
      `;
    } else {
      const msgsHtml = (step.messages || []).map((m) => renderChatMessage(m)).join("");
      const procHtml = step.processing ? renderLiveProcessing(step.processing) : "";
      bodyContent = msgsHtml + procHtml;
    }

    const inputPlaceholder = step.readonlyInput
      ? "Режим «Чат без изменений» — задайте вопрос по процессу"
      : step.inputPlaceholder || "Напишите сообщение";

    return `
      <aside class="magic-sidepage" aria-label="Сайдпейдж MagicPad">
        <div class="magic-sp-header">
          <div class="magic-sp-head-left">
            <button class="icon-btn-outline" data-action="goto:UC-01:0" title="Закрыть MagicPad" type="button">✕</button>
            <span class="magic-sp-title">MagicPad</span>
          </div>
          <button class="icon-btn-outline" title="Развернуть" type="button">⛶</button>
        </div>
        <div class="magic-sp-body" id="magic-sp-body">
          ${bodyContent}
        </div>
        <div class="magic-input-wrap">
          <div class="magic-input-box ${step.readonlyInput ? "readonly" : ""}">
            <div class="magic-input-text placeholder">${inputPlaceholder}</div>
            <div class="magic-input-foot">
              <div class="magic-input-tools">
                <span class="magic-tool-btn">+</span>
                <span class="magic-tool-btn">☺</span>
                <span class="magic-tool-btn">/</span>
              </div>
              <button class="magic-send-btn ${step.readonlyInput ? "" : "active"}" data-action="next" title="Отправить" type="button">↑</button>
            </div>
          </div>
        </div>
      </aside>
    `;
  }

  function renderChatMessage(m) {
    if (m.from === "user") {
      return `
        <div class="chat-msg user">
          <div class="bubble-user">
            <div>${m.text}</div>
            <div class="bubble-time">✓ ${m.time || ""}</div>
          </div>
        </div>`;
    }

    let extras = "";

    // 1. Choices buttons
    if (m.choices) {
      extras += m.choices
        .map(
          (ch) => `
          <button class="felix-choice-btn" data-action="${ch.action || "next"}" type="button">
            <div class="felix-choice-title">${ch.title}</div>
            <div class="felix-choice-sub">${ch.sub}</div>
          </button>`
        )
        .join("");
    }

    // 2. Quick Dropdown selector for Starter Packs
    if (m.dropdownPreset) {
      extras += `
        <div class="dropdown-box">
          <select id="inline-preset-select" class="bp-select" aria-label="Выбрать стартерпак из списка">
            <option value="">Быстрый выбор из списка стартерпаков...</option>
            ${D.starterPacks.map((p) => `<option value="${p.id}">${p.name} (${p.okved} · ${p.processes} процессов)</option>`).join("")}
          </select>
          <button class="bp-btn bp-btn-outlined bp-btn-sm" data-action="open-catalog" type="button">Весь список</button>
        </div>`;
    }

    // 3. Preset selector list (Branch A)
    if (m.presetSelectorList) {
      extras += D.starterPacks
        .slice(0, 3)
        .map(
          (p) => `
          <button class="felix-choice-btn" data-action="goto:UC-02:1" type="button">
            <div class="felix-choice-title">${p.name} <span style="font-weight:400;color:var(--text-secondary)">· ${p.okved}</span></div>
            <div class="felix-choice-sub">${p.processes} процессов · ${p.stages} этапов · ${p.roles} роли</div>
          </button>`
        )
        .join("");
    }

    // 4. Ranked Presets with % Match (Branch B)
    if (m.rankedPresets) {
      extras += m.rankedPresets
        .map((id, i) => {
          const p = D.starterPacks.find((x) => x.id === id);
          if (!p) return "";
          const pctCls = p.match >= 85 ? "match-high" : p.match >= 70 ? "match-mid" : "match-low";
          return `
            <div class="match-row ${i === 0 ? "best" : ""}" data-action="goto:UC-03:3">
              <div class="match-row-head">
                <strong style="font-size:13px">${p.name}</strong>
                <span class="match-pct ${pctCls}">${p.match}% совпадение</span>
              </div>
              <div class="match-bar"><div class="match-bar-fill" style="width:${p.match}%"></div></div>
              <div style="font-size:11px;color:var(--text-secondary)">${p.okved} · ${p.processes} процессов · ${p.stages} этапов · ${p.tags.slice(0,3).join(", ")}</div>
            </div>`;
        })
        .join("");
    }

    if (m.openCatalogBtn) {
      extras += `<button class="bp-btn bp-btn-outlined bp-btn-sm bp-btn-full" data-action="open-catalog" type="button">📦 Открыть сайдпейдж и посмотреть весь список</button>`;
    }

    // 5. Preset Detail Card
    if (m.presetDetailCard) {
      const p = D.starterPacks.find((x) => x.id === m.presetDetailCard);
      if (p) {
        extras += `
          <div class="preset-card recommended">
            <div class="preset-card-top">
              <span class="preset-card-name">${p.name}</span>
              <span class="bp-chip chip-primary">${p.badge}</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.35">${p.desc}</div>
            <div class="preset-meta">
              <span>Процессов: <strong>${p.processes}</strong></span>
              <span>Этапов: <strong>${p.stages}</strong></span>
              <span>Ролей: <strong>${p.roles}</strong></span>
            </div>
            <div class="preset-tags">${p.tags.map((t) => `<span class="preset-tag">${t}</span>`).join("")}</div>
          </div>`;
      }
    }

    // 6. Mini Process List inside Demo
    if (m.processListMini) {
      const p = D.starterPacks.find((x) => x.id === m.processListMini);
      if (p) {
        extras += `
          <div class="mini-proc-list">
            ${p.processList
              .map(
                (pr, idx) => `
                <div class="mini-proc-item ${idx === 0 ? "main" : ""}">
                  <div><strong>${pr.code}</strong> · ${pr.name}</div>
                  <span style="color:var(--text-secondary);font-size:11px">${pr.stages} эт.</span>
                </div>`
              )
              .join("")}
          </div>`;
      }
    }

    // 7. Assessment Box (Normal vs Risky)
    if (m.assessment) {
      extras += `
        <div class="assess-box ${m.assessment.ok ? "assess-ok" : "assess-risk"}">
          <div class="assess-badge">${m.assessment.ok ? "✓" : "⚠"} ${m.assessment.badge}</div>
          <div>${m.assessment.text}</div>
        </div>`;
    }

    // 8. Change List (Diff)
    if (m.changeList) {
      extras += `
        <div class="change-list">
          ${m.changeList
            .map((line) => {
              const cls = line.startsWith("+") ? "ch-add" : line.startsWith("~") ? "ch-mod" : "";
              return `<div class="change-item ${cls}">${line}</div>`;
            })
            .join("")}
        </div>`;
    }

    // 9. Validation / Wiki Issues (Clickable -> focus stage on canvas)
    if (m.issues) {
      extras += m.issues
        .map(
          (iss) => `
          <div class="issue-card sev-${iss.sev}" data-focus-stage="${iss.stageId}">
            <div class="issue-head">
              <span class="issue-title">${iss.title}</span>
              <span style="font-size:11px;color:var(--primary)">Показать →</span>
            </div>
            <div class="issue-desc">${iss.desc}</div>
          </div>`
        )
        .join("");
    }

    // 10. Warning Box
    if (m.warnBox) {
      extras += `<div class="plan-warn-box"><span>⚠</span><span>${m.warnBox}</span></div>`;
    }

    // 11. Confirm Question ("Точно?")
    if (m.confirmQuestion) {
      extras += `<div class="confirm-q">${m.confirmQuestion}</div>`;
    }

    // 12. Action Buttons
    if (m.buttons) {
      extras += m.buttons
        .map(
          (b) =>
            `<button class="bp-btn bp-btn-${b.style || "primary"} bp-btn-sm bp-btn-full" data-action="${b.action || "next"}" type="button">${b.label}</button>`
        )
        .join("");
    }

    return `
      <div class="chat-msg felix">
        <img class="felix-avatar" src="felix_fox.png" alt="Феликс" />
        <div class="bubble-felix">
          <div class="bubble-felix-name">Феликс</div>
          <div class="bubble-text">${m.text}</div>
          ${extras}
          ${m.time ? `<div class="bubble-time">${m.time}</div>` : ""}
        </div>
      </div>`;
  }

  // ===== Live Processing Widget (Spinner + Single-Sentence Dynamic Status) =====
  function renderLiveProcessing(proc) {
    const total = proc.steps.length;
    const activeIdx = Math.min(state.procActiveIdx, total - 1);
    const activeStep = proc.steps[activeIdx];
    const isFinished = activeIdx === total - 1 && !state.procTimer;
    const pct = Math.round(((activeIdx + 1) / total) * 100);

    const rowsHtml = proc.steps
      .map((s, idx) => {
        const st = idx < activeIdx ? "done" : idx === activeIdx ? (isFinished ? "done" : "active") : "pending";
        const ico =
          st === "done"
            ? `<span class="proc-check">✓</span>`
            : st === "active"
            ? `<span class="bp-spinner-sm"></span>`
            : `<span class="proc-dot"></span>`;
        return `
          <div class="proc-step state-${st}" data-proc-idx="${idx}" title="Нажмите, чтобы зафиксировать этот этап обработки">
            <span class="proc-step-ico">${ico}</span>
            <span style="flex:1">${s.sentence}</span>
            <span class="proc-agent-tag">${s.agent}</span>
          </div>`;
      })
      .join("");

    return `
      <div class="chat-msg felix">
        <img class="felix-avatar" src="felix_fox.png" alt="Феликс" />
        <div class="proc-card" style="flex:1;min-width:0">
          <div class="proc-header">
            <div class="proc-status-row">
              ${isFinished ? `<span class="proc-check" style="font-size:16px">✓</span>` : `<span class="bp-spinner"></span>`}
              <div class="proc-live-sentence">${activeStep.sentence}</div>
            </div>
          </div>
          <div class="proc-progress-bar"><div class="proc-progress-fill" style="width:${pct}%"></div></div>
          <div class="proc-steps">${rowsHtml}</div>
          <div class="proc-controls" style="justify-content:space-between;padding-top:4px;border-top:1px solid #F0F1F8">
            <span style="font-size:11px;color:var(--text-secondary)">Шаг обработки ${activeIdx + 1} из ${total}</span>
            <div style="display:flex;gap:5px">
              <button class="proc-ctrl-btn" id="proc-replay" type="button">↻ Повторить</button>
              <button class="proc-ctrl-btn" id="proc-toggle" type="button">${state.procPaused ? "▶ Старт" : "⏸ Пауза"}</button>
              <button class="proc-ctrl-btn" id="proc-step-next" type="button">Следующий →</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function wireViewportEvents(step) {
    const vp = document.getElementById("bp-viewport");

    vp.querySelectorAll("[data-action]").forEach((el) => {
      el.addEventListener("click", () => handleAction(el.dataset.action));
    });

    const inlineSelect = vp.querySelector("#inline-preset-select");
    if (inlineSelect) {
      inlineSelect.addEventListener("change", () => {
        if (inlineSelect.value) goTo("UC-02", 1);
      });
    }

    vp.querySelectorAll("[data-canvas-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.canvasTab = btn.dataset.canvasTab;
        renderViewportOnly();
      });
    });

    vp.querySelectorAll("[data-stage-id]").forEach((node) => {
      node.addEventListener("click", () => {
        const c = D.canvases[step.canvasKey || "empty"];
        for (const lane of c.lanes) {
          const found = lane.nodes.find((n) => n.id === node.dataset.stageId);
          if (found) {
            openStageOverlay(found, lane.name);
            break;
          }
        }
      });
    });

    vp.querySelectorAll("[data-focus-stage]").forEach((card) => {
      card.addEventListener("click", () => {
        const target = vp.querySelector(`[data-stage-id="${card.dataset.focusStage}"]`);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
          target.classList.remove("flash-focus");
          void target.offsetWidth;
          target.classList.add("flash-focus");
        }
      });
    });

    // Live processing controls
    if (step.processing) {
      const replay = vp.querySelector("#proc-replay");
      const toggle = vp.querySelector("#proc-toggle");
      const stepNext = vp.querySelector("#proc-step-next");
      if (replay) replay.addEventListener("click", () => { startProcAnimation(step); renderViewportOnly(); });
      if (toggle) toggle.addEventListener("click", () => { state.procPaused = !state.procPaused; renderViewportOnly(); });
      if (stepNext) {
        stepNext.addEventListener("click", () => {
          clearProcTimer();
          state.procPaused = true;
          if (state.procActiveIdx < step.processing.steps.length - 1) {
            state.procActiveIdx++;
            renderViewportOnly();
          } else {
            nextStep();
          }
        });
      }
      vp.querySelectorAll("[data-proc-idx]").forEach((row) => {
        row.addEventListener("click", () => {
          clearProcTimer();
          state.procPaused = true;
          state.procActiveIdx = parseInt(row.dataset.procIdx, 10);
          renderViewportOnly();
        });
      });
    }

    const bodyScroll = vp.querySelector("#magic-sp-body");
    if (bodyScroll) bodyScroll.scrollTop = bodyScroll.scrollHeight;
  }

  // ===== Stage Overlay Modal =====
  function openStageOverlay(stage, laneName) {
    state.selectedStage = { ...stage, laneName };
    state.overlayTab = "Общие настройки";
    document.getElementById("stage-overlay-backdrop").classList.remove("hidden");
    renderStageOverlay();
  }

  function renderStageOverlay() {
    const st = state.selectedStage;
    if (!st) return;
    document.getElementById("overlay-stage-title").textContent = `Этап: ${st.name}`;
    document.getElementById("overlay-stage-sub").textContent = `Дорожка: ${st.laneName} · Организм Canvas / Stage`;
    const tabs = ["Общие настройки", "Ответственные", "Длительность", "Поля и переменные", "ИИ-агент на этапе"];
    const tabsEl = document.getElementById("overlay-tabs");
    tabsEl.innerHTML = tabs
      .map((t) => `<button class="overlay-vtab ${state.overlayTab === t ? "active" : ""}" data-otab="${t}" type="button">${t}</button>`)
      .join("");
    tabsEl.querySelectorAll(".overlay-vtab").forEach((b) => {
      b.addEventListener("click", () => {
        state.overlayTab = b.dataset.otab;
        renderStageOverlay();
      });
    });

    const content = document.getElementById("overlay-content");
    if (state.overlayTab === "Общие настройки") {
      content.innerHTML = `
        <div><div class="overlay-field-lbl">Название этапа</div><div class="overlay-field-val">${st.name}</div></div>
        <div><div class="overlay-field-lbl">Зона ответственности (Swimlane)</div><div class="overlay-field-val">${st.laneName}</div></div>
        <div><div class="overlay-field-lbl">Тип этапа</div><div class="overlay-field-val">Стандартный этап бизнес-процесса (BPMN)</div></div>`;
    } else if (state.overlayTab === "Ответственные") {
      content.innerHTML = `
        <div><div class="overlay-field-lbl">Назначенная роль</div><div class="overlay-field-val">${st.role}</div></div>
        <div><div class="overlay-field-lbl">Правило назначения</div><div class="overlay-field-val">Автоназначение по роли из оргструктуры тенанта</div></div>`;
    } else if (state.overlayTab === "Длительность") {
      content.innerHTML = `
        <div><div class="overlay-field-lbl">Режим длительности</div><div class="overlay-field-val">${st.duration || "Без срока"}</div></div>
        <div><div class="overlay-field-lbl">Действие по окончанию таймера</div><div class="overlay-field-val">Уведомление руководителя · без автоперехода</div></div>`;
    } else if (state.overlayTab === "Поля и переменные") {
      content.innerHTML = `
        <div class="overlay-field-lbl">Поля этапа (обязательность задаётся в параметрах инициации)</div>
        ${(st.fields || ["Контрагент", "Комментарий"]).map((f) => `<div class="overlay-field-val">☑ ${f}</div>`).join("")}`;
    } else {
      content.innerHTML = `
        <div><div class="overlay-field-lbl">Автоматизация этапа</div><div class="overlay-field-val">Агент проверяет заполнение обязательных полей и подсказывает следующий шаг</div></div>`;
    }
  }

  // ===== Starter Packs Catalog Sidepage =====
  function openCatalog() {
    const body = document.getElementById("catalog-body");
    body.innerHTML = D.starterPacks
      .map(
        (p) => `
        <div class="preset-card ${p.id === "wholesale" ? "recommended" : ""}">
          <div class="preset-card-top">
            <div>
              <div class="preset-card-name">${p.name}</div>
              <div style="font-size:11px;color:var(--text-secondary)">${p.okved}</div>
            </div>
            <span class="match-pct ${p.match >= 85 ? "match-high" : p.match >= 65 ? "match-mid" : "match-low"}">${p.match}%</span>
          </div>
          <div style="font-size:12px;color:var(--text-secondary);line-height:1.4">${p.desc}</div>
          <div class="preset-meta">
            <span>Процессов: <strong>${p.processes}</strong></span>
            <span>Этапов: <strong>${p.stages}</strong></span>
            <span>Ролей: <strong>${p.roles}</strong></span>
          </div>
          <div class="preset-tags">${p.tags.map((t) => `<span class="preset-tag">${t}</span>`).join("")}</div>
          <div class="preset-card-foot">
            <button class="bp-btn bp-btn-outlined bp-btn-sm" data-cat-demo="${p.id}" type="button">Посмотреть демо</button>
            <button class="bp-btn bp-btn-secondary bp-btn-sm" data-cat-select="${p.id}" type="button">Выбрать стартерпак</button>
          </div>
        </div>`
      )
      .join("");

    body.querySelectorAll("[data-cat-demo]").forEach((b) => {
      b.addEventListener("click", () => {
        closeCatalog();
        goTo("UC-05", 0);
      });
    });
    body.querySelectorAll("[data-cat-select]").forEach((b) => {
      b.addEventListener("click", () => {
        closeCatalog();
        goTo("UC-02", 1);
      });
    });

    document.getElementById("catalog-backdrop").classList.remove("hidden");
  }

  function closeCatalog() {
    document.getElementById("catalog-backdrop").classList.add("hidden");
  }

  function renderAll() {
    renderRoles();
    renderSidebarList();
    renderTopbar();
    renderViewportOnly();
  }

  // ===== Global Listeners =====
  document.querySelectorAll(".proto-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      document.querySelectorAll(".proto-tab").forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      renderSidebarList();
    });
  });

  document.getElementById("btn-prev").addEventListener("click", prevStep);
  document.getElementById("btn-next").addEventListener("click", nextStep);
  document.getElementById("btn-reset").addEventListener("click", () => goTo(state.ucId, 0));
  ["head-prev", "sb-prev"].forEach((id) => document.getElementById(id).addEventListener("click", prevStep));
  ["head-next", "sb-next"].forEach((id) => document.getElementById(id).addEventListener("click", nextStep));
  document.getElementById("sb-reset").addEventListener("click", () => goTo(state.ucId, 0));
  document.getElementById("ctl-toggle").addEventListener("click", () => { state.headCollapsed = !state.headCollapsed; applyShellState(); });
  document.getElementById("side-close").addEventListener("click", () => { state.sideOpen = false; applyShellState(); });
  document.getElementById("side-open").addEventListener("click", () => { state.sideOpen = true; applyShellState(); });

  document.getElementById("overlay-close").addEventListener("click", () => document.getElementById("stage-overlay-backdrop").classList.add("hidden"));
  document.getElementById("overlay-cancel").addEventListener("click", () => document.getElementById("stage-overlay-backdrop").classList.add("hidden"));
  document.getElementById("overlay-save").addEventListener("click", () => document.getElementById("stage-overlay-backdrop").classList.add("hidden"));

  document.getElementById("catalog-close").addEventListener("click", closeCatalog);
  document.getElementById("catalog-close-btn").addEventListener("click", closeCatalog);

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") nextStep();
    if (e.key === "ArrowLeft") prevStep();
    if (e.key === "Escape") {
      document.getElementById("stage-overlay-backdrop").classList.add("hidden");
      closeCatalog();
    }
  });

  // Expose debug API for headless verification
  window.__PROTO__ = { goTo, nextStep, prevStep, openCatalog, closeCatalog, state, allUCs };

  parseHash();
  const initialUc = findUC(state.ucId);
  startProcAnimation(initialUc.steps[state.stepIdx]);
  renderAll();
})();
