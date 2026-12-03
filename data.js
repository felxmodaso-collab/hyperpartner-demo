/* HyperPartner demo v19 «Метаморф» (the data are those of v18) — configuration and the five cases (HP_DOCS came from v16 unchanged; HP_V18 is at the end).

   The facts are taken from v15/data.js without changes (one company, АО «Гермес Трейд», a wholesaler of auto parts;
   every finding is a discrepancy between the incoming document and a source the robot is connected to).
   Here only what the scene shows is kept: the role and the minutes of manual work, the robot's time, four checks
   (name — short status, the last one is the finding), one phrase of the result.
   The minutes of manual work are working assumptions until the client confirms them.

   Per case:
     dept, tab      — the pill: department and the document
     role, min, hum — the person: who, minutes by hand, what he does step by step; humK — where he reads (keys of layouts.js)
     humDone        — the line after his time has run out
     time, work     — the robot: seconds and the status while it works; done — the status after it: the sources are named
     pii            — what the depersonalisation closes in this very document
     checks         — k: keys of the places on the sheet, n: what is checked, s: its status, err: the finding
     res            — t: the phrase, big: the number (no sign in front of it), cap: one line under it that adds a fact
                      (never repeats the status of the check); good: no finding (the mail). A number stands on the screen once:
                      the result of the mail is the order itself, not the time that is already on the clock

   Fill HP_CONFIG before publishing; an empty leadEndpoint switches the form to demo mode (nothing is sent). */
window.HP_CONFIG = {
  leadEndpoint: '',
  metrikaId: 0,
  policyUrl: 'https://hyperpartner.ru/docs/privacy-policy.pdf'
};

window.HP_TERMS = {
  in: 'Входящий документ',
  dep: 'Деперсонализация данных',
  chk: 'Сверка с источниками',
  order: 'Заказ в 1С',
  wait: 'ждёт документ',
  fast: 'время ускорено'
};

window.HP_DOCS = [
  {
    id: 'invoice', dept: 'Закупки', tab: 'Счёт на оплату',
    role: 'Менеджер по закупкам', min: 7,
    hum: ['сверяет реквизиты с карточкой в 1С', 'открывает заказ поставщику', 'сверяет цены с заказом', 'проверяет, не оплачен ли счёт'],
    humK: [['bank', 'seller'], ['basis'], ['rows'], ['title']],
    humDone: 'проверил счёт вручную',
    time: 3.4, work: 'сверяет с 1С', done: 'сверено с 1С',
    pii: 'ФИО, телефоны и подписи',
    checks: [
      { k: ['bank', 'seller'], n: 'Расчётный счёт и ИНН', s: 'как в 1С' },
      { k: ['basis'], n: 'Договор № 118-П', s: 'действует' },
      { k: ['title'], n: 'Оплата по счёту', s: 'не проводилась' },
      { k: ['price2'], n: 'Цена в строке 2', s: 'выше заказа', err: true }
    ],
    res: { t: 'Счёт дороже заказа на', big: '33 600 ₽', cap: '48 дисков, каждый на 700 ₽ дороже' }
  },
  {
    id: 'mail', dept: 'Продажи', tab: 'Письмо → 1С',
    role: 'Менеджер по продажам', min: 5,
    hum: ['ищет клиента и договор в 1С', 'проверяет остаток на складе', 'вносит товары по артикулам', 'указывает склад и дату', 'проводит заказ'],
    humK: [['contract'], ['g1', 'g2'], ['g1', 'g2'], ['wh', 'date'], ['contract']],
    humDone: 'внёс заказ вручную',
    time: 4.1, work: 'создаёт заказ в 1С', done: 'заказ проведён в 1С',
    pii: 'ФИО, e-mail и телефоны',
    checks: [
      { k: ['client'], n: 'Клиент', s: 'АвтоПарк Сервис' },
      { k: ['contract'], n: 'Договор', s: '№ 54-К' },
      { k: ['g1', 'g2'], n: 'Товары', s: '2 позиции' },
      { k: ['date', 'wh'], n: 'Самовывоз', s: 'до 25.09, Подольск', last: true }
    ],
    res: { t: 'Заказ клиента создан в 1С', big: 'ГТ00-001126', cap: 'Товары — из письма, цены — из 1С', good: true }
  },
  {
    id: 'akt', dept: 'Бухгалтерия', tab: 'Акт сверки',
    role: 'Бухгалтер', min: 15,
    hum: ['формирует акт сверки в 1С', 'сверяет начальное сальдо', 'сверяет акт построчно', 'ищет причину расхождения'],
    humK: [['head'], ['open'], ['ok'], ['r3340']],
    humDone: 'сверил акт вручную',
    time: 3.8, work: 'сверяет с 1С и ЭДО', done: 'сверено с 1С и ЭДО',
    pii: 'ФИО и подписи',
    checks: [
      { k: ['head'], n: 'Стороны и договор', s: 'как в 1С' },
      { k: ['open'], n: 'Сальдо на 01.07.2026', s: 'совпадает' },
      { k: ['ok'], n: 'Оплаты и продажи', s: '5 из 6 совпали' },
      { k: ['r3340'], n: 'Продажа № 3340', s: 'нет в 1С и ЭДО', err: true }
    ],
    res: { t: 'В 1С не отражено поступление на', big: '178 120 ₽', cap: 'Продажа поставщика от 29.09.2026. Акт не подписан' }
  },
  {
    id: 'contract', dept: 'Юридический отдел', tab: 'Договор поставки',
    role: 'Юрист', min: 20,
    hum: ['проверяет поставщика по ЕГРЮЛ', 'сверяет оплату и подсудность с регламентом', 'сверяет неустойки с регламентом', 'составляет протокол разногласий'],
    humK: [['inn'], ['pay', 'court'], ['pen61', 'pen'], ['pen']],
    humDone: 'проверил договор вручную',
    time: 4.2, work: 'сверяет с ЕГРЮЛ и регламентом', done: 'сверено с ЕГРЮЛ и регламентом',
    pii: 'ФИО',
    checks: [
      { k: ['p1', 'inn'], n: 'Поставщик в ЕГРЮЛ', s: 'действует' },
      { k: ['pay'], n: 'Оплата, п. 2.2', s: 'по регламенту' },
      { k: ['court'], n: 'Подсудность, п. 8.2', s: 'по регламенту' },
      { k: ['pen'], n: 'Неустойка, п. 6.2', s: 'выше регламента', err: true }
    ],
    res: { t: 'Неустойка покупателя выше регламента', big: 'в 5 раз', cap: 'В проекте 0,5 % в день, по регламенту 0,1 %' }
  },
  {
    id: 'cert', dept: 'ВЭД', tab: 'Сертификат соответствия',
    role: 'Специалист ВЭД', min: 10,
    hum: ['ищет сертификат в реестре', 'сверяет изготовителя и модели с инвойсом', 'сверяет код с проектом ДТ', 'проверяет статус и срок действия'],
    humK: [['num'], ['maker', 'product'], ['code'], ['term']],
    humDone: 'проверил сертификат вручную',
    time: 3.6, work: 'сверяет с реестром и инвойсом', done: 'сверено с реестром и инвойсом',
    pii: 'ФИО и подписи',
    checks: [
      { k: ['num'], n: 'Номер сертификата', s: 'есть в реестре' },
      { k: ['maker', 'product'], n: 'Изготовитель и модели', s: 'как в инвойсе' },
      { k: ['code'], n: 'Код ТН ВЭД', s: 'как в проекте ДТ' },
      { k: ['term'], n: 'Статус в реестре', s: 'прекращён', err: true }
    ],
    res: { t: 'Действие сертификата прекращено', big: '14.08.2026', cap: 'Подавать декларацию с ним нельзя' }
  }
];

/* v18: the verdict of every document.
   act — what the digital employee did; accent — the one big thing (money, a ratio or a business status);
   badge — a technical code in small; note — one line that explains the accent; proof — two lines of real data beside the
   figure, hot — which of them is the discrepancy; done — the line of sources when it differs from HP_DOCS.done.
   A word or a number of the finding stands on the screen once: what the proof says the verdict does not repeat.
   Facts are those of v15/data.js. No signs in front of numbers. */
window.HP_V18 = {
  invoice: { act: 'Счёт не передан на оплату', accent: '33 600 ₽', note: '48 дисков, каждый на 700 ₽ дороже', proof: [['Цена в счёте', '13 150,00 ₽'], ['Цена в заказе 1С', '12 450,00 ₽']], hot: 0 },
  mail: { act: 'Из письма собран заказ клиента', accent: 'Заказ проведён', badge: 'ГТ00-001126', note: 'Товары — из письма, цены — из 1С', proof: [['В письме', '2 позиции, самовывоз'], ['В 1С', 'резерв до 25.09']], done: 'сверено с 1С', good: true },
  akt: { act: 'Акт не подписан', accent: '178 120 ₽', note: 'Расхождение с данными поставщика', proof: [['У поставщика', 'продажа № 3340 от 29.09'], ['В 1С и ЭДО', 'поступления нет']], hot: 1 },
  contract: { act: 'Готов протокол разногласий', accent: 'в 5 раз', note: 'Неустойка покупателя выше регламента', proof: [['Проект, п. 6.2', '0,5 % в день'], ['Регламент', '0,1 % в день']], hot: 0 },
  cert: { act: 'Подача декларации остановлена', accent: 'Сертификат не действует', note: 'Подавать декларацию с ним нельзя', proof: [['На бланке', 'по 31.08.2027'], ['В реестре', 'прекращён 14.08.2026']], hot: 1 }
};
