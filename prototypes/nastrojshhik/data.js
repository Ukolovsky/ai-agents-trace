// Prototype Data: Настройщик (AI-02) + Фабрика пресетов
// Sources: Figma 1417:135197, Figma 159:27097, ai-test.business-pad.com/processes,
// Protocol 17.12.2026 (Фабрика пресетов), Yandex Wiki AI-02 (Спецификация, Фабрика пресетов, Паспорт сервиса, Паспорт ОКВЭД)

window.PROTO_DATA = {
  roles: [
    { id: "admin", label: "Администратор" },
    { id: "moderator", label: "Модератор фабрики" },
    { id: "viewer", label: "Без прав правки" },
  ],

  starterPacks: [
    {
      id: "wholesale",
      name: "Оптовая торговля",
      okved: "ОКВЭД 46.90",
      match: 94,
      badge: "Оптимальный",
      processes: 12,
      stages: 56,
      roles: 4,
      tags: ["Продажи B2B", "Склад", "Интеграция 1С", "Прайсы"],
      desc: "Полный цикл оптовой сделки: от лида и расчёта экономики до согласования скидок, отгрузки со склада и контроля дебиторки.",
      processList: [
        { code: "CPT-001", name: "Рабочая среда (Сделка)", role: "Основной процесс", stages: 7 },
        { code: "DCM-002", name: "Контрагенты и проверка реквизитов", role: "Связанный процесс", stages: 5 },
        { code: "MFL-001", name: "Материальный поток (Отгрузка)", role: "Связанный процесс", stages: 6 },
        { code: "FIN-003", name: "Финансовые операции и оплаты", role: "Связанный процесс", stages: 5 },
        { code: "CPQ-004", name: "Коммерческое предложение", role: "Связанный процесс", stages: 4 },
      ],
    },
    {
      id: "b2b-dist",
      name: "Дистрибуция B2B и дилеры",
      okved: "ОКВЭД 46.19",
      match: 81,
      badge: "Подходит",
      processes: 9,
      stages: 42,
      roles: 4,
      tags: ["Дилеры", "Лимиты", "Заявки"],
      desc: "Работа с дилерской сетью, квотирование остатков, многоуровневые прайс-листы и контроль отсрочки платежей.",
      processList: [
        { code: "DST-001", name: "Заказ дилера", role: "Основной процесс", stages: 6 },
        { code: "DCM-002", name: "Аккредитация дилера", role: "Связанный процесс", stages: 4 },
      ],
    },
    {
      id: "retail-supply",
      name: "Поставки в торговые сети",
      okved: "ОКВЭД 46.39",
      match: 68,
      badge: "Частично",
      processes: 8,
      stages: 38,
      roles: 3,
      tags: ["EDI", "Штрафы SLA", "Отгрузка"],
      desc: "Регулярные отгрузки по графику сетей с контролем EDI-документов, возвратов и сроков годности.",
      processList: [
        { code: "RTL-001", name: "Поставка в сеть", role: "Основной процесс", stages: 6 },
      ],
    },
    {
      id: "service-b2b",
      name: "Сервисная компания и выездные работы",
      okved: "ОКВЭД 33.12",
      match: 38,
      badge: "Низкое совпадение",
      processes: 6,
      stages: 28,
      roles: 3,
      tags: ["Заявки", "Инженеры", "Акты"],
      desc: "Приём заявок на обслуживание, планирование выездов инженеров, списание запчастей и закрытие актов.",
      processList: [
        { code: "SRV-001", name: "Сервисная заявка", role: "Основной процесс", stages: 5 },
      ],
    },
  ],

  processesTable: [
    { name: "Рабочая среда (Сделка)", desc: "Управление полным жизненным циклом оптовой сделки от лида до закрытия", count: 1 },
    { name: "Контрагенты", desc: "Регистрация и квалификация контрагентов для допуска к работе", count: 0 },
    { name: "Материальный поток", desc: "Управление движением товара в рамках сделки оптовой торговли", count: 1 },
    { name: "Финансовые операции", desc: "Управление денежными потоками по сделке оптовой торговли", count: 0 },
    { name: "Коммерческое предложение", desc: "Формирование и отправка коммерческого предложения клиенту", count: 0 },
    { name: "Претензионная работа", desc: "Взыскание дебиторской задолженности: просрочка оплаты свыше 14 дней", count: 0 },
    { name: "Первичные документы", desc: "Регистрация и учёт первичных документов (накладные, акты, счета)", count: 0 },
    { name: "Задачи", desc: "Постановка и контроль исполнения поручений в оптовой торговле", count: 0 },
    { name: "Договоры", desc: "Заключение и исполнение договоров с контрагентами: черновик и подписание", count: 0 },
    { name: "Продажа офисных кресел", desc: "Процесс продажи офисных кресел: от нового запроса клиента до отгрузки", count: 2 },
  ],

  // Canonical BPM Canvas definitions
  canvases: {
    empty: {
      title: "Конструктор процесса",
      version: "V1",
      status: "Черновик",
      statusClass: "chip-grey",
      stagesCount: 0,
      transitionsCount: 0,
      lanes: [
        { name: "Зона ответственности", nodes: [{ type: "start" }, { type: "arrow" }, { type: "end" }] },
        { name: "Зона ответственности", nodes: [] },
      ],
    },

    wholesaleDemo: {
      title: "Демо стартерпака · Оптовая торговля (CPT-001)",
      version: "Эталон 46.90",
      status: "Предпросмотр",
      statusClass: "chip-blue",
      stagesCount: 7,
      transitionsCount: 8,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент", "Контакт", "Источник"], state: "normal" },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер · Прайс 1С", duration: "4 часа", fields: ["Номенклатура", "Прайс", "Остатки 1С", "Скидка %"], state: "normal" },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "fork", id: "fk-disc", label: "◇", tooltip: "Скидка > 10%?" },
            { type: "arrow" },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП · Коммерческий директор", duration: "4 часа", fields: ["Обоснование скидки", "Резолюция"], state: "normal" },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-ship", name: "Резерв и отгрузка со склада", role: "Кладовщик · Логист", duration: "1 день", fields: ["Склад", "ТТН", "Статус отгрузки"], state: "normal" },
            { type: "arrow" },
            { type: "stage", id: "st-close", name: "Оплата и закрытие сделки", role: "Бухгалтер · Менеджер", duration: "Без срока", fields: ["Счёт", "Оплата", "УПД"], state: "normal" },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    wholesaleBuilt: {
      title: "Рабочая среда (Сделка) · CPT-001",
      version: "V1",
      status: "Черновик",
      statusClass: "chip-grey",
      stagesCount: 7,
      transitionsCount: 8,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент", "Контакт", "Источник"], buildStep: 0 },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер · Прайс 1С", duration: "4 часа", fields: ["Номенклатура", "Прайс", "Остатки 1С"], buildStep: 1 },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "fork", id: "fk-disc", label: "◇", buildStep: 2 },
            { type: "arrow" },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП · Коммерческий директор", duration: "4 часа", fields: ["Обоснование скидки", "Резолюция"], buildStep: 2 },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-ship", name: "Резерв и отгрузка со склада", role: "Кладовщик · Логист", duration: "1 день", fields: ["Склад", "ТТН"], buildStep: 3 },
            { type: "arrow" },
            { type: "stage", id: "st-close", name: "Оплата и закрытие сделки", role: "Бухгалтер · Менеджер", duration: "Без срока", fields: ["Счёт", "Оплата", "УПД"], buildStep: 3 },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    wholesaleWithCreditPreview: {
      title: "Рабочая среда (Сделка) · CPT-001",
      version: "V2",
      status: "Черновик (дифф)",
      statusClass: "chip-yellow",
      stagesCount: 8,
      transitionsCount: 9,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент", "Контакт"] },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер · Прайс 1С", duration: "4 часа", fields: ["Номенклатура", "Прайс", "Остатки 1С"] },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "stage", id: "st-credit", name: "Проверка кредитного лимита", role: "Финансовый контролёр", duration: "2 часа", fields: ["Кредитный лимит", "Дебиторка 1С"], state: "new", badge: "+ Новый этап" },
            { type: "arrow", highlight: true },
            { type: "fork", id: "fk-disc", label: "◇" },
            { type: "arrow" },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП · Коммерческий директор", duration: "4 часа", fields: ["Обоснование скидки"] },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-ship", name: "Резерв и отгрузка со склада", role: "Кладовщик", duration: "1 день", fields: ["Склад", "ТТН"] },
            { type: "arrow" },
            { type: "stage", id: "st-close", name: "Оплата и закрытие сделки", role: "Бухгалтер", duration: "Без срока", fields: ["Счёт", "УПД"] },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    wholesaleRiskyDiff: {
      title: "Рабочая среда (Сделка) · CPT-001",
      version: "V2 (риск)",
      status: "Требует проверки",
      statusClass: "chip-yellow",
      stagesCount: 8,
      transitionsCount: 10,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент"], state: "warn", badge: "Возврат цикла" },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер", duration: "4 часа", fields: ["Прайс"] },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "stage", id: "st-comp", name: "Ручной аудит комплаенс", role: "Комплаенс-офицер (нет роли)", duration: "Без срока", fields: ["Заключение"], state: "error", badge: "Нет роли" },
            { type: "arrow" },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП", duration: "4 часа", fields: ["Резолюция"], state: "error", badge: "Нет выхода" },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-close", name: "Закрытие → Возврат в Лид", role: "Бухгалтер", duration: "Без срока", fields: ["Счёт"], state: "error", badge: "Цикл без выхода" },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    wholesaleValidationClean: {
      title: "Рабочая среда (Сделка) · CPT-001",
      version: "V2",
      status: "Активен",
      statusClass: "chip-green",
      stagesCount: 8,
      transitionsCount: 9,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент", "ИНН (обяз.)"], state: "ok", badge: "✓ OK" },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер · Прайс 1С", duration: "4 часа", fields: ["Номенклатура", "Прайс"], state: "ok", badge: "✓ OK" },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "stage", id: "st-credit", name: "Проверка кредитного лимита", role: "Финансовый контролёр", duration: "2 часа", fields: ["Кредитный лимит"], state: "ok", badge: "✓ OK" },
            { type: "arrow" },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП · Коммерческий директор", duration: "4 часа", fields: ["Резолюция"], state: "ok", badge: "✓ OK" },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-ship", name: "Резерв и отгрузка", role: "Кладовщик", duration: "1 день", fields: ["Склад", "ТТН"], state: "ok", badge: "✓ OK" },
            { type: "arrow" },
            { type: "stage", id: "st-close", name: "Оплата и закрытие", role: "Бухгалтер", duration: "Без срока", fields: ["Счёт", "УПД"], state: "ok", badge: "✓ OK" },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    wholesaleWikiSync: {
      title: "Рабочая среда (Сделка) · CPT-001",
      version: "V3 (Вики v2.3)",
      status: "Сверка с Вики",
      statusClass: "chip-magic",
      stagesCount: 9,
      transitionsCount: 10,
      lanes: [
        {
          name: "Менеджер по продажам",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-lead", name: "Новый лид", role: "Менеджер по продажам", duration: "2 часа", fields: ["Контрагент", "ИНН"] },
            { type: "arrow" },
            { type: "stage", id: "st-econ", name: "Расчёт экономики сделки", role: "Менеджер", duration: "4 часа", fields: ["Прайс", "Обоснование скидки (новое)"], state: "wiki", badge: "+ Поле (Вики)" },
          ],
        },
        {
          name: "Согласующие",
          nodes: [
            { type: "fork", id: "fk-sum", label: "◇", state: "new" },
            { type: "arrow", highlight: true },
            { type: "stage", id: "st-cfo", name: "Согласование Финдиректора", role: "Финансовый директор (>500 тыс. ₽)", duration: "4 часа (SLA)", fields: ["Сумма сделки", "Резолюция ФД"], state: "wiki", badge: "+ Из Вики v2.3" },
            { type: "arrow", highlight: true },
            { type: "stage", id: "st-appr", name: "Согласование сделки", role: "РОП", duration: "4 часа (автоэскалация)", fields: ["Резолюция"], state: "wiki", badge: "~ SLA 4 ч" },
          ],
        },
        {
          name: "Склад и исполнение",
          nodes: [
            { type: "stage", id: "st-ship", name: "Отгрузка и закрытие", role: "Кладовщик · Бухгалтер", duration: "1 день", fields: ["ТТН", "УПД"] },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },

    fromScratch: {
      title: "Согласование маркетингового бюджета",
      version: "V1",
      status: "Черновик (с нуля)",
      statusClass: "chip-lavender",
      stagesCount: 4,
      transitionsCount: 4,
      lanes: [
        {
          name: "Маркетинг",
          nodes: [
            { type: "start" },
            { type: "arrow" },
            { type: "stage", id: "st-m1", name: "Заявка на кампанию", role: "Маркетолог", duration: "1 день", fields: ["Канал", "Бюджет", "KPI"], buildStep: 0 },
          ],
        },
        {
          name: "Финансы",
          nodes: [
            { type: "stage", id: "st-m2", name: "Проверка бюджета", role: "Финансовый контролёр", duration: "4 часа", fields: ["Статья БДДС", "Лимит"], buildStep: 1 },
            { type: "arrow" },
            { type: "stage", id: "st-m3", name: "Утверждение", role: "Директор по маркетингу", duration: "1 день", fields: ["Резолюция"], buildStep: 2 },
          ],
        },
        {
          name: "Закупки",
          nodes: [
            { type: "stage", id: "st-m4", name: "Оплата подрядчику", role: "Бухгалтер", duration: "2 дня", fields: ["Счёт", "Акт"], buildStep: 3 },
            { type: "arrow" },
            { type: "end" },
          ],
        },
      ],
    },
  },

  // Grouped Use Cases (Wiki Hub 03 Left Sidebar)
  groups: [
    {
      id: "g1",
      title: "1. Вход и способ старта",
      ucs: [
        {
          id: "UC-01",
          roles: ["admin", "moderator"],
          title: "Переход по «Создать процесс» и выбор способа старта",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Экран «Процессы» — точка входа",
              precond: "Пользователь в разделе «Процессы» (ai-test.business-pad.com/processes). Сайдпейдж MagicPad закрыт.",
              view: "processes",
              sidepageOpen: false,
              highlightMagicBtn: true,
              hint: "Нажмите на кнопку MagicPad (справа вверху) или оранжевый «+», чтобы начать создание процесса.",
            },
            {
              type: "click",
              typeLabel: "Нажатие",
              title: "Сайдпейдж MagicPad — кнопка «Создать процесс»",
              precond: "Открыт правый сайдпейдж MagicPad (стиль Figma 159:27588 + живой стенд).",
              view: "processes",
              sidepageOpen: true,
              chatMode: "welcome",
              highlightAction: "create-process",
            },
            {
              type: "click",
              typeLabel: "Нажатие",
              title: "Выбор способа старта: описать процесс или выбрать из списка",
              precond: "Открылся Конструктор процесса (V1, Черновик). Феликс предлагает два способа старта.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Создать процесс", time: "14:10" },
                {
                  from: "felix",
                  text: "Помогу собрать бизнес-процесс. Как удобнее начать?",
                  time: "14:10",
                  choices: [
                    { title: "Описать свой процесс", sub: "Расскажите своими словами — подберу стартерпаки с % соответствия или соберу с нуля", action: "goto:UC-03:0" },
                    { title: "Выбрать из списка стартерпаков", sub: "Открыть выпадающий список или каталог готовых отраслевых пресетов", action: "goto:UC-02:0" },
                  ],
                  dropdownPreset: true,
                },
              ],
              inputPlaceholder: "Опишите ваш бизнес-процесс или нажмите вариант выше...",
            },
          ],
        },
      ],
    },
    {
      id: "g2",
      title: "2. Подбор стартерпака (ветки A, B, C)",
      ucs: [
        {
          id: "UC-02",
          roles: ["admin", "moderator"],
          title: "Ветка A: Выбор стартерпака из списка и предложение демо",
          steps: [
            {
              type: "click",
              typeLabel: "Нажатие",
              title: "Выбор стартерпака из списка / сайдпейджа каталога",
              precond: "Клиент нажал «Выбрать из списка». Доступен выпадающий список и кнопка открытия полного каталога.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Выбрать из списка стартерпаков", time: "14:11" },
                {
                  from: "felix",
                  text: "Выберите подходящий отраслевой стартерпак из списка ниже или откройте полный каталог в сайдпейдже:",
                  time: "14:11",
                  presetSelectorList: true,
                  openCatalogBtn: true,
                },
              ],
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Описание стартерпака и предложение демонстрации",
              precond: "Выбран стартерпак «Оптовая торговля» (ОКВЭД 46.90).",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Оптовая торговля (ОКВЭД 46.90)", time: "14:11" },
                {
                  from: "felix",
                  text: "Отличный выбор. Вот состав стартерпака «Оптовая торговля» — перед созданием можем посмотреть его в интерактивной демонстрации:",
                  time: "14:11",
                  presetDetailCard: "wholesale",
                  buttons: [
                    { label: "Перейти на демонстрацию стартерпака", style: "secondary", action: "goto:UC-05:0" },
                    { label: "Создать сразу без демо", style: "outlined", action: "goto:UC-05:2" },
                    { label: "Выбрать другой из списка", style: "neutral", action: "open-catalog" },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "UC-03",
          roles: ["admin", "moderator"],
          title: "Ветка B: Текстовое описание → список с % соответствия → демо",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Клиент описывает свой процесс текстом",
              precond: "Выбран способ «Описать свой процесс». Клиент вводит детали работы компании.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "felix", text: "Опишите, как сейчас устроен процесс: кто участвует, какие есть этапы и что важно контролировать.", time: "14:12" },
                {
                  from: "user",
                  text: "Оптовая торговля стройматериалами. 6 менеджеров принимают заявки, проверяют остатки в 1С, при скидке свыше 10% согласуют с РОПом, дальше 2 кладовщика отгружают, бухгалтерия контролирует оплату.",
                  time: "14:12",
                },
              ],
              inputValue: "",
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Живая обработка: анализ описания и расчёт % соответствия",
              precond: "Настройщик анализирует текст, определяет ОКВЭД 46.90 и ранжирует стартерпаки Фабрики.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Оптовая торговля стройматериалами: 6 менеджеров, 1С, согласование скидок, 2 кладовщика...", time: "14:12" },
              ],
              processing: {
                title: "Подбор стартерпаков",
                steps: [
                  { sentence: "Анализирую описание бизнеса и выделяю роли и этапы...", agent: "router", duration: "0.7 с" },
                  { sentence: "Определяю отрасль и код ОКВЭД 46.90 (Оптовая торговля)...", agent: "okved-rag", duration: "0.9 с" },
                  { sentence: "Сравниваю требования с каталогом Фабрики пресетов и считаю % соответствия...", agent: "preset_matcher", duration: "1.1 с" },
                  { sentence: "Готово: подобраны 3 наиболее релевантных стартерпака.", agent: "preset_matcher", duration: "0.4 с" },
                ],
              },
            },
            {
              type: "click",
              typeLabel: "Нажатие",
              title: "Список релевантных БП с % соответствия + ссылка на весь список",
              precond: "Показаны топ-3 стартерпака с процентом совпадения и кнопка открытия полного списка в сайдпейдже.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Нашёл наиболее подходящие бизнес-процессы по вашему описанию (ОКВЭД 46.90):",
                  time: "14:13",
                  rankedPresets: ["wholesale", "b2b-dist", "retail-supply"],
                  openCatalogBtn: true,
                },
              ],
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Описание выбранного варианта и переход к демонстрации",
              precond: "Клиент выбрал «Оптовая торговля (94%)» из ранжированного списка.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Выбираю «Оптовая торговля» (94%)", time: "14:13" },
                {
                  from: "felix",
                  text: "Стартерпак «Оптовая торговля» покрывает 94% вашего описания (включая 1С-остатки, согласование скидок с РОПом и отгрузку). Перейдём на демонстрацию, чтобы посмотреть этапы и роли?",
                  time: "14:13",
                  presetDetailCard: "wholesale",
                  buttons: [
                    { label: "Посмотреть демонстрацию стартерпака", style: "secondary", action: "goto:UC-05:0" },
                    { label: "Открыть весь список стартерпаков", style: "outlined", action: "open-catalog" },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "UC-04",
          roles: ["admin", "moderator"],
          title: "Альтернатива C: Низкий % совпадения → сборка с нуля или уточнения",
          steps: [
            {
              type: "alt",
              typeLabel: "Альтернатива",
              title: "Ни один стартерпак не подходит (совпадение 38%)",
              precond: "Клиент описал нестандартный процесс согласования маркетингового бюджета. Высоких совпадений в каталоге нет.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Нужен процесс согласования маркетинговых кампаний: заявка, проверка лимита БДДС, утверждение директором и оплата подрядчику.", time: "14:14" },
                {
                  from: "felix",
                  text: "В каталоге нет стартерпака с высоким совпадением (ближайший — «Сервисная компания», всего 38%). Предлагаю собрать процесс с нуля по вашему описанию или уточнить пару деталей:",
                  time: "14:14",
                  warnBox: "Совпадение с готовыми пресетами ниже порога 60% — лучше создать индивидуальный процесс.",
                  choices: [
                    { title: "Собрать процесс с нуля по описанию", sub: "Создам дорожки, 4 этапа и поля БДДС в черновике", action: "next" },
                    { title: "Ответить на 3 уточняющих вопроса", sub: "Уточним SLA, пороги сумм и уведомления перед сборкой", action: "goto:UC-10:0" },
                    { title: "Открыть весь список стартерпаков", sub: "Посмотреть каталог вручную", action: "open-catalog" },
                  ],
                },
              ],
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Живая сборка процесса с нуля",
              precond: "Клиент выбрал «Собрать процесс с нуля». Полотно слева собирается в реальном времени.",
              view: "canvas",
              canvasKey: "fromScratch",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Собрать процесс с нуля по описанию", time: "14:14" },
              ],
              processing: {
                title: "Сборка процесса с нуля",
                liveCanvasBuild: true,
                steps: [
                  { sentence: "Создаю процесс «Согласование маркетингового бюджета» и этап заявки...", agent: "builder", duration: "0.9 с" },
                  { sentence: "Добавляю дорожку «Финансы» и этап проверки лимита БДДС...", agent: "builder", duration: "1.0 с" },
                  { sentence: "Настраиваю этап утверждения директором по маркетингу...", agent: "builder", duration: "0.8 с" },
                  { sentence: "Добавляю оплату подрядчику, проверяю связи и завершаю черновик.", agent: "verifier", duration: "0.9 с" },
                ],
              },
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Процесс собран с нуля и готов к донастройке",
              precond: "4 этапа и 3 дорожки созданы. Можно кликнуть по любому этапу на полотне, чтобы открыть его оверлей.",
              view: "canvas",
              canvasKey: "fromScratch",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Черновик процесса «Согласование маркетингового бюджета» готов (3 дорожки, 4 этапа). Кликните по любому этапу на полотне для просмотра настроек или напишите, что доработать.",
                  time: "14:15",
                  buttons: [
                    { label: "Перейти к основному сценарию (Оптовая торговля)", style: "outlined", action: "goto:UC-05:0" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "g3",
      title: "3. Демонстрация стартерпака и живое создание",
      ucs: [
        {
          id: "UC-05",
          roles: ["admin", "moderator"],
          title: "Демонстрация стартерпака → «Создать» → Живая сборка на полотне",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Интерактивная демонстрация стартерпака «Оптовая торговля»",
              precond: "Режим предпросмотра эталона (ОКВЭД 46.90). Клиент изучает дорожки, этапы и кликает по этапам на полотне.",
              view: "canvas",
              canvasKey: "wholesaleDemo",
              alertBanner: { type: "info", text: "Режим демонстрации стартерпака «Оптовая торговля» (12 процессов · 56 этапов). Изменения на стенд ещё не применены." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Вы в режиме демонстрации стартерпака «Оптовая торговля». На полотне слева открыт основной процесс «Сделка (CPT-001)» — кликните по любому этапу, чтобы увидеть роли, сроки и поля.",
                  time: "14:16",
                  processListMini: "wholesale",
                  buttons: [
                    { label: "Создать процесс", style: "secondary", action: "next" },
                    { label: "Доработать перед созданием", style: "outlined", action: "goto:UC-06:0" },
                    { label: "Выбрать другой стартерпак", style: "neutral", action: "open-catalog" },
                  ],
                },
              ],
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Живое создание в реальном времени (спиннер + пошаговое полотно)",
              precond: "Клиент нажал «Создать». Слева в реальном времени появляются этапы, справа крутится спиннер со статусом в одно предложение.",
              view: "canvas",
              canvasKey: "wholesaleBuilt",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Создать процесс по стартерпаку «Оптовая торговля»", time: "14:17" },
              ],
              processing: {
                title: "Развёртывание стартерпака",
                liveCanvasBuild: true,
                steps: [
                  { sentence: "Создаю структуру процесса, дорожки ролей и стартовый этап «Новый лид»...", agent: "builder", duration: "1.1 с" },
                  { sentence: "Настраиваю этап «Расчёт экономики сделки», прайсы и связь с остатками 1С...", agent: "builder", duration: "1.2 с" },
                  { sentence: "Добавляю шлюз скидок и этап «Согласование сделки» для РОПа и комдира...", agent: "builder", duration: "1.2 с" },
                  { sentence: "Создаю отгрузку со склада, закрытие сделки и проверяю маршруты и права доступа...", agent: "verifier", duration: "1.1 с" },
                  { sentence: "Готово, процесс «Рабочая среда (Сделка)» создан и открыт в черновике.", agent: "verifier", duration: "0.5 с" },
                ],
              },
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Процесс создан — готов к правкам или публикации",
              precond: "Все 7 этапов и 8 переходов развёрнуты в V1 Черновик. Существующие роли тенанта переиспользованы без дублей.",
              view: "canvas",
              canvasKey: "wholesaleBuilt",
              alertBanner: { type: "success", text: "Процесс «Рабочая среда (Сделка)» создан на основе стартерпака «Оптовая торговля» (V1 Черновик)." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Готово! Развернул «Рабочая среда (Сделка)» и связанные процессы стартерпака. Роли и поля, которые уже были в системе, переиспользованы без дублей. Можете добавить этапы или опубликовать.",
                  time: "14:18",
                  buttons: [
                    { label: "Добавить этап (нормальное изменение)", style: "primary", action: "goto:UC-06:0" },
                    { label: "Проверить рискованное изменение", style: "outlined", action: "goto:UC-07:0" },
                    { label: "Запустить валидацию и публикацию", style: "secondary", action: "goto:UC-08:0" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "g4",
      title: "4. Редактирование: добавление этапа и откат",
      ucs: [
        {
          id: "UC-06",
          roles: ["admin", "moderator"],
          title: "Нормальное изменение: список правок → оценка → «Точно?» → дифф и откат",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Запрос клиента на добавление этапа",
              precond: "Открыт созданный процесс CPT-001 (V1). Клиент просит добавить этап проверки кредитного лимита.",
              view: "canvas",
              canvasKey: "wholesaleBuilt",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "user",
                  text: "Добавь этап «Проверка кредитного лимита» перед согласованием сделки. Ответственный — Финансовый контролёр, срок 2 часа.",
                  time: "14:20",
                },
              ],
              processing: {
                title: "Анализ запроса на изменение",
                steps: [
                  { sentence: "Разбираю запрос и ищу точку вставки перед этапом «Согласование сделки»...", agent: "dialog_analyst", duration: "0.8 с" },
                  { sentence: "Проверяю наличие роли «Финансовый контролёр» и целостность переходов...", agent: "verifier", duration: "0.9 с" },
                  { sentence: "Готовлю список изменений и оценку влияния на логику процесса.", agent: "dialog_analyst", duration: "0.6 с" },
                ],
              },
            },
            {
              type: "validation",
              typeLabel: "Валидация",
              title: "Список изменений, оценка «Нормально» и вопрос «Точно?»",
              precond: "Пауза ⏸1 перед изменением. Настройщик показывает список изменений, зелёную оценку и спрашивает подтверждение.",
              view: "canvas",
              canvasKey: "wholesaleWithCreditPreview",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Подготовил план изменений. Логика процесса не нарушается — изменение безопасное.",
                  time: "14:21",
                  assessment: {
                    ok: true,
                    badge: "Оценка агента: нормально",
                    text: "Роль «Финансовый контролёр» есть в системе, циклов и тупиков не возникает, связи со смежными процессами сохранены.",
                  },
                  changeList: [
                    "+ Новый этап «Проверка кредитного лимита» в дорожке «Согласующие»",
                    "~ Перенаправление перехода: «Расчёт экономики» → «Проверка кредитного лимита» → Шлюз скидок",
                    "+ Поля этапа: «Кредитный лимит» (число), «Дебиторка 1С» (автозагрузка)",
                    "+ Срок этапа (SLA): 2 часа",
                  ],
                  confirmQuestion: "Точно применяем эти изменения в черновик V2?",
                  buttons: [
                    { label: "Да, точно — применить", style: "primary", action: "next" },
                    { label: "Изменить запрос", style: "outlined", action: "prev" },
                    { label: "Отменить", style: "neutral", action: "goto:UC-05:2" },
                  ],
                },
              ],
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Применение подтверждённого изменения со спиннером",
              precond: "Клиент подтвердил «Да, точно». Настройщик обновляет схему и перепроверяет переходы.",
              view: "canvas",
              canvasKey: "wholesaleWithCreditPreview",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Да, точно — применить", time: "14:21" },
              ],
              processing: {
                title: "Внесение изменений в V2",
                steps: [
                  { sentence: "Создаю версию V2 черновика и добавляю этап «Проверка кредитного лимита»...", agent: "builder", duration: "1.0 с" },
                  { sentence: "Переключаю переходы и привязываю поля «Кредитный лимит» и «Дебиторка 1С»...", agent: "builder", duration: "1.0 с" },
                  { sentence: "Запускаю проверку связей и ролей после правки — 0 ошибок.", agent: "verifier", duration: "0.9 с" },
                ],
              },
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Показ диффа на полотне и предложение откатить назад",
              precond: "Новый этап подсвечен оранжевой рамкой новизны на полотне. Доступен мгновенный откат к V1.",
              view: "canvas",
              canvasKey: "wholesaleWithCreditPreview",
              alertBanner: { type: "success", text: "Изменения применены (версия V2). Новый этап подсвечен на полотне. При необходимости можно откатить к V1." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Готово! Этап «Проверка кредитного лимита» добавлен и подсвечен на полотне. Посмотрите результат — если не уверены, можем сразу откатить назад к версии V1.",
                  time: "14:22",
                  buttons: [
                    { label: "Оставить изменения", style: "primary", action: "goto:UC-08:0" },
                    { label: "Откатить назад к V1", style: "outlined", action: "goto:UC-07:3" },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: "UC-07",
          roles: ["admin", "moderator"],
          title: "Рискованное изменение: предупреждение агента → применение → откат",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Клиент просит рискованное изменение",
              precond: "Клиент просит добавить этап с несуществующей ролью и замкнуть финальный этап обратно в старт без условия выхода.",
              view: "canvas",
              canvasKey: "wholesaleBuilt",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "user",
                  text: "Добавь этап «Ручной аудит комплаенс» на роль «Комплаенс-офицер», убери выход при отказе и сделай возврат из «Закрытия сделки» обратно в «Новый лид».",
                  time: "14:24",
                },
              ],
              processing: {
                title: "Проверка рисков изменения",
                steps: [
                  { sentence: "Анализирую запрос и моделирую граф переходов после правки...", agent: "dialog_analyst", duration: "0.9 с" },
                  { sentence: "Обнаружены критические нарушения логики: цикл без выхода и отсутствующая роль...", agent: "verifier", duration: "1.0 с" },
                ],
              },
            },
            {
              type: "error",
              typeLabel: "Ошибка",
              title: "Оценка агента: ненормальное изменение + предупреждение",
              precond: "Агент выявил 3 проблемы и предупреждает клиента до применения.",
              view: "canvas",
              canvasKey: "wholesaleRiskyDiff",
              alertBanner: { type: "warning", text: "Настройщик обнаружил риски: запрошенные правки нарушают целостность маршрута (цикл и отсутствующая роль)." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Не рекомендую применять это изменение в таком виде — оно ломает исполнение процесса:",
                  time: "14:25",
                  assessment: {
                    ok: false,
                    badge: "Оценка агента: рискованно",
                    text: "Выявлено 3 критических риска, которые заблокируют публикацию процесса.",
                  },
                  issues: [
                    { sev: "critical", stageId: "st-close", title: "Бесконечный цикл без условия выхода", desc: "Возврат «Закрытие сделки → Новый лид» не имеет шлюза завершения." },
                    { sev: "critical", stageId: "st-comp", title: "Роль «Комплаенс-офицер» не найдена", desc: "Роли нет в справочнике тенанта — задачи останутся без исполнителя." },
                    { sev: "critical", stageId: "st-appr", title: "Тупиковый этап «Согласование сделки»", desc: "Нет исходящего перехода при отклонении сделки." },
                  ],
                  confirmQuestion: "Как поступим? Могу исправить по безопасному варианту или применить как есть в черновик.",
                  buttons: [
                    { label: "Исправить по совету агента", style: "primary", action: "goto:UC-08:2" },
                    { label: "Всё равно применить в черновик", style: "outlined", action: "next" },
                    { label: "Отменить", style: "neutral", action: "goto:UC-05:2" },
                  ],
                },
              ],
            },
            {
              type: "alt",
              typeLabel: "Альтернатива",
              title: "Применено в черновик с диффом — предложение откатить назад",
              precond: "Клиент решил посмотреть результат на полотне. Все проблемные узлы подсвечены красным, доступна кнопка отката.",
              view: "canvas",
              canvasKey: "wholesaleRiskyDiff",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Всё равно применить в черновик", time: "14:26" },
                {
                  from: "felix",
                  text: "Применил изменения в черновик V2 (публикация заблокирована до устранения 3 ошибок). На полотне слева подсвечены проблемные этапы. Если результат не устраивает — откачу всё назад по журналу.",
                  time: "14:26",
                  warnBox: "Откат по журналу удалит только объекты, созданные Настройщиком в этой сессии, и не затронет системные роли.",
                  buttons: [
                    { label: "Откатить назад к V1", style: "secondary", action: "next" },
                    { label: "Исправить ошибки через валидацию", style: "outlined", action: "goto:UC-08:1" },
                  ],
                },
              ],
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Откат выполнен — процесс возвращён к версии V1",
              precond: "Пауза ⏸2 подтверждена. Builder откатил правки в обратном порядке по журналу.",
              view: "canvas",
              canvasKey: "wholesaleBuilt",
              alertBanner: { type: "info", text: "Выполнен откат к версии V1. Все рискованные изменения удалены из черновика." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Откатить назад к V1", time: "14:27" },
                {
                  from: "felix",
                  text: "Откат завершён. Удалил этап «Ручной аудит комплаенс» и цикл возврата, восстановил переходы версии V1. Существующие роли и поля тенанта не затронуты.",
                  time: "14:27",
                  buttons: [
                    { label: "Перейти к валидации и публикации", style: "primary", action: "goto:UC-08:0" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "g5",
      title: "5. Валидация перед публикацией",
      ucs: [
        {
          id: "UC-08",
          roles: ["admin", "moderator"],
          title: "Проверка процесса (L1–L5) → ошибки → автоисправление → публикация",
          steps: [
            {
              type: "error",
              typeLabel: "Ошибка",
              title: "Ошибка публикации — запуск проверки Настройщиком",
              precond: "Как в Figma 2883:359330: при попытке публикации обнаружены ошибки в черновике.",
              view: "canvas",
              canvasKey: "wholesaleRiskyDiff",
              alertBanner: { type: "error", text: "Ошибка публикации: процесс содержит 2 критических замечания и 1 предупреждение." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Опубликовать процесс", time: "14:30" },
                {
                  from: "felix",
                  text: "Не удалось опубликовать процесс «Рабочая среда (Сделка)». Валидатор обнаружил замечания, которые мешают исполнению. Запустить подробную диагностику?",
                  time: "14:30",
                  buttons: [
                    { label: "Проверить и показать ошибки", style: "secondary", action: "next" },
                  ],
                },
              ],
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Живая валидация процесса (спиннер + уровни L1–L4)",
              precond: "Verifier проверяет схему, переходы, справочник ролей и обязательные поля инициации.",
              view: "canvas",
              canvasKey: "wholesaleRiskyDiff",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Проверить и показать ошибки", time: "14:30" },
              ],
              processing: {
                title: "Валидация конфигурации",
                steps: [
                  { sentence: "Проверяю схему JSON и структуру графа (уровень L1)...", agent: "verifier", duration: "0.7 с" },
                  { sentence: "Ищу тупиковые этапы, циклы и разорванные переходы...", agent: "verifier", duration: "0.9 с" },
                  { sentence: "Сверяю роли этапов со справочником ролей тенанта и поля инициации...", agent: "verifier", duration: "1.0 с" },
                  { sentence: "Сформировал список из 2 критических ошибок и 1 предупреждения.", agent: "verifier", duration: "0.4 с" },
                ],
              },
            },
            {
              type: "validation",
              typeLabel: "Валидация",
              title: "Кликабельный список ошибок с подсветкой на полотне",
              precond: "Клик по любой карточке замечания в чате подсвечивает проблемный этап на полотне слева.",
              view: "canvas",
              canvasKey: "wholesaleRiskyDiff",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Найдены следующие замечания (нажмите на карточку, чтобы подсветить этап на полотне):",
                  time: "14:31",
                  issues: [
                    { sev: "critical", stageId: "st-appr", title: "[Критическое] Нет перехода при отказе", desc: "Этап «Согласование сделки» должен вести на доработку или закрытие." },
                    { sev: "critical", stageId: "st-comp", title: "[Критическое] Роль «Комплаенс-офицер» не найдена", desc: "Заменить на существующую роль «Финансовый контролёр»." },
                    { sev: "warning", stageId: "st-lead", title: "[Предупреждение] Поле «ИНН» не обязательно", desc: "Рекомендуется отметить «ИНН» обязательным в параметрах инициации." },
                  ],
                  buttons: [
                    { label: "Исправить автоматически и опубликовать", style: "secondary", action: "next" },
                  ],
                },
              ],
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Валидация пройдена (0 ошибок) — процесс опубликован",
              precond: "Все замечания устранены, статус процесса сменён на «Активен V2».",
              view: "canvas",
              canvasKey: "wholesaleValidationClean",
              alertBanner: { type: "success", text: "Валидация пройдена (0 ошибок). Процесс «Рабочая среда (Сделка)» V2 успешно опубликован." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Исправил 2 критических замечания, отметил «ИНН» обязательным и повторно прогнал проверку — 0 ошибок. Версия V2 опубликована и доступна сотрудникам.",
                  time: "14:32",
                  buttons: [
                    { label: "Перейти к обновлению из Вики (W2)", style: "primary", action: "goto:UC-09:0" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "g6",
      title: "6. Обновление из обновлённой Вики (W2)",
      ucs: [
        {
          id: "UC-09",
          roles: ["admin", "moderator"],
          title: "Синхронизация процесса при изменении регламента в Вики",
          steps: [
            {
              type: "start",
              typeLabel: "Старт",
              title: "Уведомление об обновлении регламента в Вики (W2)",
              precond: "В Вики обновилась статья «Регламент работы с оптовыми сделками v2.3».",
              view: "canvas",
              canvasKey: "wholesaleValidationClean",
              alertBanner: { type: "info", text: "В Вики (W2) обновился связанный регламент «Оптовые сделки v2.3». Есть 3 расхождения с текущим процессом." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Обнаружил новую версию регламента в Вики: «Регламент работы с оптовыми сделками v2.3» (обновлён сегодня). Сверить его с процессом «Рабочая среда (Сделка)» и подготовить правки?",
                  time: "14:35",
                  buttons: [
                    { label: "Сверить процесс с обновлённой Вики", style: "secondary", action: "next" },
                    { label: "Напомнить позже", style: "neutral", action: "goto:UC-05:2" },
                  ],
                },
              ],
            },
            {
              type: "processing",
              typeLabel: "Обработка",
              title: "Живая сверка процесса со статьёй Вики (спиннер)",
              precond: "Настройщик читает регламент v2.3, извлекает новые правила и сравнивает с текущим BPM-графом.",
              view: "canvas",
              canvasKey: "wholesaleValidationClean",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Сверить процесс с обновлённой Вики", time: "14:35" },
              ],
              processing: {
                title: "Синхронизация с Вики (W2)",
                steps: [
                  { sentence: "Читаю обновлённую статью «Регламент работы с оптовыми сделками v2.3»...", agent: "wiki_sync", duration: "0.9 с" },
                  { sentence: "Извлекаю новые правила согласования, пороги сумм и SLA этапов...", agent: "dialog_analyst", duration: "1.0 с" },
                  { sentence: "Сравниваю с текущей схемой процесса CPT-001 и формирую список правок...", agent: "verifier", duration: "1.0 с" },
                ],
              },
            },
            {
              type: "validation",
              typeLabel: "Валидация",
              title: "Список расхождений между Вики v2.3 и процессом",
              precond: "На полотне фиолетовой рамкой подсвечены блоки, затронутые регламентом v2.3.",
              view: "canvas",
              canvasKey: "wholesaleWikiSync",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Нашёл 3 расхождения между регламентом Вики v2.3 и текущим процессом:",
                  time: "14:36",
                  issues: [
                    { sev: "wiki", stageId: "st-cfo", title: "+ Шлюз и этап «Согласование Финдиректора»", desc: "По п. 4.2 регламента сделки > 500 000 ₽ требуют согласования ФД (SLA 4 ч)." },
                    { sev: "wiki", stageId: "st-appr", title: "~ Изменение SLA на «Согласование сделки»", desc: "Установить срок 4 часа с автоэскалацией на коммерческого директора." },
                    { sev: "wiki", stageId: "st-econ", title: "+ Обязательное поле «Обоснование скидки»", desc: "Обязательно при скидке > 10% на этапе расчёта экономики." },
                  ],
                  confirmQuestion: "Применить обновления из Вики v2.3 в версию V3?",
                  buttons: [
                    { label: "Применить правки из Вики", style: "primary", action: "next" },
                    { label: "Отклонить", style: "neutral", action: "goto:UC-08:3" },
                  ],
                },
              ],
            },
            {
              type: "success",
              typeLabel: "Успех",
              title: "Процесс синхронизирован с Вики v2.3 (версия V3)",
              precond: "Все 3 правки применены, ссылка на Вики v2.3 сохранена, доступен откат к V2.",
              view: "canvas",
              canvasKey: "wholesaleWikiSync",
              alertBanner: { type: "success", text: "Процесс «Рабочая среда (Сделка)» обновлён до V3 и синхронизирован с регламентом Вики v2.3." },
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                {
                  from: "felix",
                  text: "Готово! Процесс обновлён до V3 в соответствии с регламентом Вики v2.3. Если нужно вернуться к прошлой схеме — доступен откат к V2.",
                  time: "14:37",
                  buttons: [
                    { label: "Откатить к V2", style: "outlined", action: "goto:UC-08:3" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: "g7",
      title: "7. Краевые случаи, дубликаты и права",
      ucs: [
        {
          id: "UC-10",
          roles: ["admin", "moderator"],
          title: "Уточняющие вопросы и защита от дубликата (изменение уже есть)",
          steps: [
            {
              type: "alt",
              typeLabel: "Альтернатива",
              title: "Неясный запрос — Феликс задаёт уточняющие вопросы",
              precond: "Клиент ввёл слишком общий запрос без указания этапов и ролей.",
              view: "canvas",
              canvasKey: "empty",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Сделай мне нормальный процесс продаж как лучше", time: "14:40" },
                {
                  from: "felix",
                  text: "Чтобы подобрать точный стартерпак и не настроить лишнего, уточните 3 момента:",
                  time: "14:40",
                  choices: [
                    { title: "1. Тип продаж: B2B опт / B2C розница / услуги?", sub: "Определяет набор этапов и работу с контрагентами", action: "next" },
                    { title: "2. Нужна ли цепочка согласования скидок?", sub: "Добавим шлюз Fork и роль РОПа", action: "next" },
                    { title: "3. Есть ли интеграция с 1С по остаткам и счетам?", sub: "Подключим автозаполнение полей из 1С", action: "next" },
                  ],
                },
              ],
            },
            {
              type: "validation",
              typeLabel: "Валидация",
              title: "Изменение не выполнено — уже существует в процессе (Figma 2883:374682)",
              precond: "Клиент просит добавить поле ИНН, но оно уже есть на этапе «Новый лид».",
              view: "canvas",
              canvasKey: "wholesaleValidationClean",
              sidepageOpen: true,
              chatMode: "dialog",
              messages: [
                { from: "user", text: "Добавь обязательное поле ИНН на этап «Новый лид»", time: "14:41" },
                {
                  from: "felix",
                  text: "Изменение не выполнено: обязательное поле «ИНН» уже существует на этапе «Новый лид» в процессе CPT-001. Дубликат не создан.",
                  time: "14:41",
                  assessment: {
                    ok: true,
                    badge: "Защита от дубликатов",
                    text: "Настройщик проверил текущую конфигурацию и предотвратил создание дублирующего поля.",
                  },
                },
              ],
            },
          ],
        },
        {
          id: "UC-11",
          roles: ["viewer", "admin"],
          title: "Нет прав на редактирование процесса (Figma 2883:375896)",
          steps: [
            {
              type: "noright",
              typeLabel: "Нет права",
              title: "Режим просмотра — изменение через MagicPad заблокировано",
              precond: "Пользователь без прав администратора процесса открыл MagicPad на полотне.",
              view: "canvas",
              canvasKey: "wholesaleValidationClean",
              alertBanner: { type: "info", text: "Вы в режиме просмотра. Для редактирования процесса требуются права администратора." },
              sidepageOpen: true,
              chatMode: "dialog",
              readonlyInput: true,
              messages: [
                {
                  from: "felix",
                  text: "У вас нет прав на редактирование процесса «Рабочая среда (Сделка)». Я могу ответить на вопросы по текущим этапам и регламенту, но вносить изменения в схему может только администратор.",
                  time: "14:45",
                  warnBox: "Режим «Чат без изменений»: операции создания, правки и публикации недоступны для вашей роли.",
                  buttons: [
                    { label: "Запросить права у администратора", style: "outlined", action: "noop" },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],

  // Flat Screens list for the "Экраны" tab in Wiki Hub 03 shell
  screens: [
    { id: "S01", name: "Процессы (список + точка входа MagicPad)", ucId: "UC-01", stepIdx: 0 },
    { id: "S02", name: "Сайдпейдж MagicPad (Я Феликс · Создать процесс)", ucId: "UC-01", stepIdx: 1 },
    { id: "S03", name: "Конструктор процесса — выбор способа старта", ucId: "UC-01", stepIdx: 2 },
    { id: "S04", name: "Выбор стартерпака из списка / каталога (ветка A)", ucId: "UC-02", stepIdx: 0 },
    { id: "S05", name: "Подбор стартерпаков с % соответствия (ветка B)", ucId: "UC-03", stepIdx: 2 },
    { id: "S06", name: "Демонстрация стартерпака «Оптовая торговля»", ucId: "UC-05", stepIdx: 0 },
    { id: "S07", name: "Живое создание процесса (спиннер + полотно)", ucId: "UC-05", stepIdx: 1 },
    { id: "S08", name: "Правка этапа: список изменений, оценка, «Точно?»", ucId: "UC-06", stepIdx: 1 },
    { id: "S09", name: "Рискованное изменение, предупреждение и откат", ucId: "UC-07", stepIdx: 1 },
    { id: "S10", name: "Валидация (L1–L4) и список ошибок на полотне", ucId: "UC-08", stepIdx: 2 },
    { id: "S11", name: "Синхронизация с обновлённой Вики (W2)", ucId: "UC-09", stepIdx: 2 },
    { id: "S12", name: "Нет прав на редактирование (режим просмотра)", ucId: "UC-11", stepIdx: 0 },
  ],
};
