export const DIRECTIONS = Object.freeze({
  science: 'Наука',
  art: 'Искусство',
  sport: 'Спорт',
  project: 'Проектная деятельность'
});

export const CLASSIC_CAMP_THEMES = Object.freeze(['lake', 'snow', 'violet', 'peach']);

export const CAMP_ART_KEYS = Object.freeze([
  'math',
  'physics',
  'astronomy',
  'informatics',
  'robotics',
  'gamedev',
  'chemistry',
  'biology',
  'medicine',
  'ecology',
  'geography',
  'literature',
  'languages',
  'history',
  'social',
  'economics',
  'oratory',
  'media',
  'watercolor',
  'ceramics',
  'symphony',
  'chess',
  'athletics',
  'project-lab'
]);

export const CAMP_COVER_LABELS = Object.freeze({
  lake: 'Закат',
  snow: 'Сияние',
  violet: 'Космос',
  peach: 'Рассвет',
  math: 'Математика',
  physics: 'Физика',
  astronomy: 'Астрономия',
  informatics: 'Информатика',
  robotics: 'Инженерия',
  gamedev: 'Геймдев',
  chemistry: 'Химия',
  biology: 'Биология',
  medicine: 'Медицина',
  ecology: 'Экология',
  geography: 'География',
  literature: 'Словесность',
  languages: 'Языки',
  history: 'История',
  social: 'Право',
  economics: 'Экономика',
  oratory: 'Дебаты',
  media: 'Медиа',
  watercolor: 'Живопись',
  ceramics: 'Керамика',
  symphony: 'Музыка',
  chess: 'Шахматы',
  athletics: 'Спорт',
  'project-lab': 'Проекты'
});

function entry(id, kind, title, shortTitle, aliases, direction, artKey, source, flags = {}) {
  return {
    id,
    kind,
    title,
    shortTitle,
    aliases,
    direction,
    artKey,
    source,
    flags: {
      online: Boolean(flags.online),
      teacher: Boolean(flags.teacher),
      olympiad: Boolean(flags.olympiad),
      archive: Boolean(flags.archive),
      inShift: flags.inShift !== undefined ? Boolean(flags.inShift) : true
    }
  };
}

const RAW_PROGRAMS = [
  // === Предметы · Наука (direction: 'science') ===
  entry(
    'subj-math',
    'subject',
    'Математика',
    'Математика',
    ['мат', 'матем', 'матметоды', 'олмат', 'пош', 'эйлер', 'математический кружок'],
    'science',
    'math',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=12',
      section: 'calendar / subject_id=12',
      note: '123 потока (2019–2027), очные смены, дистанционные курсы и олимпиадная подготовка ВсОШ/ПОШ.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-physics',
    'subject',
    'Физика',
    'Физика',
    ['физ', 'физика', 'максвелл', 'всош физика'],
    'science',
    'physics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=19',
      section: 'calendar / subject_id=19',
      note: '48 потоков (2019–2026), очные сборы и дистанционная подготовка к ВсОШ и олимпиаде им. Максвелла.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-astronomy',
    'subject',
    'Астрономия',
    'Астрономия',
    ['астро', 'астрон', 'струве', 'космос'],
    'science',
    'astronomy',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=2',
      section: 'calendar / subject_id=2',
      note: '141 поток (2019–2027), очные смены и дистанционные курсы к ВсОШ и олимпиаде им. В. Я. Струве.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-informatics',
    'subject',
    'Информатика',
    'Информатика',
    ['инф', 'информ', 'инфа', 'икт', 'алгоритмы'],
    'science',
    'informatics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=5',
      section: 'calendar / subject_id=5',
      note: '44 потока (2019–2026), базовая олимпиадная информатика и дистанционные курсы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-informatics-programming',
    'subject',
    'Информатика (программирование)',
    'Программирование',
    ['прог', 'программирование', 'инф прог', 'кодинг', 'спортивное программирование'],
    'science',
    'informatics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=125',
      section: 'calendar / subject_id=125',
      note: 'Выделенный профиль информатики в 2026 г. (в таблице программ отображается как «Программирование»).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-informatics-ai',
    'subject',
    'Информатика (искусственный интеллект)',
    'Искусственный интеллект',
    ['ии', 'нейросети', 'машинное обучение', 'ml', 'ai', 'инф ии'],
    'science',
    'informatics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=126',
      section: 'calendar / subject_id=126',
      note: 'Выделенный профиль информатики в 2026 г. (очные смены и дистант, базовая и продвинутая группы).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-informatics-infosec',
    'subject',
    'Информатика (информационная безопасность)',
    'Инфобезопасность',
    ['иб', 'кибербезопасность', 'инфобез', 'ctf', 'информационная безопасность'],
    'science',
    'informatics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=127',
      section: 'calendar / subject_id=127',
      note: 'Выделенный очный профиль информатики в 2026 г. (в таблице программ — «Информационная безопасность»).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-informatics-robotics',
    'subject',
    'Информатика (робототехника)',
    'Робототехника',
    ['робот', 'роботы', 'робототехника', 'инф робот'],
    'science',
    'robotics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=128',
      section: 'calendar / subject_id=128',
      note: 'Выделенный очный профиль информатики (2025–2026, в таблице программ — «Робототехника»).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-chemistry',
    'subject',
    'Химия',
    'Химия',
    ['хим', 'неорганика', 'органика', 'всош химия'],
    'science',
    'chemistry',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=22',
      section: 'calendar / subject_id=22',
      note: '69 потоков (2019–2027), очные смены и дистанционная подготовка.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-biology',
    'subject',
    'Биология',
    'Биология',
    ['био', 'биол', 'ботаника', 'зоология', 'всош биология'],
    'science',
    'biology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=3',
      section: 'calendar / subject_id=3',
      note: '116 потоков (2019–2026), очные сборы, регулярные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-ecology',
    'subject',
    'Экология',
    'Экология',
    ['эко', 'экол', 'природа', 'всош экология'],
    'science',
    'ecology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=23',
      section: 'calendar / subject_id=23',
      note: '52 потока (2019–2027), очные смены и дистанционная подготовка.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-geography',
    'subject',
    'География',
    'География',
    ['гео', 'геогр', 'карты', 'всош география'],
    'science',
    'geography',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=4',
      section: 'calendar / subject_id=4',
      note: '65 потоков (2019–2026), очные смены и дистанционные курсы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-russian',
    'subject',
    'Русский язык',
    'Русский язык',
    ['рус', 'русский', 'ря', 'словесность', 'всош русский'],
    'science',
    'literature',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=17',
      section: 'calendar / subject_id=17',
      note: '70 потоков (2019–2027), очные и дистанционные олимпиадные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-literature',
    'subject',
    'Литература',
    'Литература',
    ['лит', 'литра', 'литер', 'всош литература'],
    'science',
    'literature',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=11',
      section: 'calendar / subject_id=11',
      note: '92 потока (2019–2027), очные сборы, регулярные и кураторские группы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-english',
    'subject',
    'Английский язык',
    'Английский язык',
    ['англ', 'инглиш', 'english', 'енг', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=1',
      section: 'calendar / subject_id=1',
      note: '88 потоков (2019–2027), очные смены и дистанционные модули.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-german',
    'subject',
    'Немецкий язык',
    'Немецкий язык',
    ['нем', 'немец', 'deutsch', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=13',
      section: 'calendar / subject_id=13',
      note: '42 потока (2019–2026), очные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-french',
    'subject',
    'Французский язык',
    'Французский язык',
    ['франц', 'фр', 'francais', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=21',
      section: 'calendar / subject_id=21',
      note: '58 потоков (2019–2027), очные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-spanish',
    'subject',
    'Испанский язык',
    'Испанский язык',
    ['исп', 'испан', 'espanol', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=7',
      section: 'calendar / subject_id=7',
      note: '40 потоков (2019–2026), очные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-italian',
    'subject',
    'Итальянский язык',
    'Итальянский язык',
    ['итал', 'итальян', 'italiano', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=9',
      section: 'calendar / subject_id=9',
      note: '36 потоков (2019–2026), очные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-chinese',
    'subject',
    'Китайский язык',
    'Китайский язык',
    ['кит', 'китай', 'chinese', 'иностранный язык'],
    'science',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=10',
      section: 'calendar / subject_id=10',
      note: '47 потоков (2019–2027), очные и дистанционные программы.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-history',
    'subject',
    'История',
    'История',
    ['ист', 'истор', 'всош история'],
    'science',
    'history',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=8',
      section: 'calendar / subject_id=8',
      note: '78 потоков (2019–2026), очные смены и дистанционная подготовка.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-social',
    'subject',
    'Обществознание',
    'Обществознание',
    ['общ', 'обществ', 'общество', 'всош обществознание'],
    'science',
    'social',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=15',
      section: 'calendar / subject_id=15',
      note: '96 потоков (2019–2027), очные смены и дистанционная подготовка.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-law',
    'subject',
    'Право',
    'Право',
    ['прав', 'юриспруденция', 'конституционное право', 'всош право'],
    'science',
    'social',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=16',
      section: 'calendar / subject_id=16',
      note: '122 потока (2019–2027), очные смены и дистанционная подготовка.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-economics',
    'subject',
    'Экономика',
    'Экономика',
    ['экон', 'финансы', 'всош экономика'],
    'science',
    'economics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=24',
      section: 'calendar / subject_id=24',
      note: '68 потоков (2019–2027), очные смены и дистанционные модули.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-mhk',
    'subject',
    'Искусство (МХК)',
    'Искусство (МХК)',
    ['мхк', 'мировая художественная культура', 'всош мхк', 'искусство'],
    'science',
    'history',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=6',
      section: 'calendar / subject_id=6',
      note: '75 потоков (2019–2027), на сайте olympmo.ru относится к направлению «Наука» (олимпиадный предмет ВсОШ).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-technology',
    'subject',
    'Технология',
    'Технология',
    ['тех', 'технол', 'кддт', 'тттт', 'всош технология'],
    'science',
    'robotics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=18',
      section: 'calendar / subject_id=18',
      note: '63 потока (2019–2027), профили КДДТ и ТТТТ, очные и беззаездные потоки.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-obzr',
    'subject',
    'ОБЗР',
    'ОБЗР',
    ['обзр', 'основы безопасности и защиты родины', 'безопасность'],
    'science',
    'athletics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=86',
      section: 'calendar / subject_id=86',
      note: '3 очных потока (2025–2026), преемник олимпиадного предмета ОБЖ.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-obzh',
    'subject',
    'ОБЖ',
    'ОБЖ',
    ['обж', 'основы безопасности жизнедеятельности'],
    'science',
    'athletics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=14',
      section: 'calendar / subject_id=14',
      note: '13 потоков (2019–2022), архивный предмет ВсОШ до переименования в ОБЗР.'
    },
    { olympiad: true, archive: true, inShift: true }
  ),
  entry(
    'subj-pe',
    'subject',
    'Физическая культура',
    'Физкультура',
    ['физра', 'фк', 'физкультура', 'всош фк'],
    'science',
    'athletics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=20',
      section: 'calendar / subject_id=20',
      note: '42 потока (2019–2027), олимпиадный предмет ВсОШ в направлении «Наука» на olympmo.ru.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'subj-psychology',
    'subject',
    'Психология',
    'Психология',
    ['псих', 'психол', 'self-менеджмент', 'саморегуляция'],
    'science',
    'medicine',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=79',
      section: 'calendar / subject_id=79',
      note: '3 дистанционных потока для школьников («Self-менеджмент», 2023–2025) без очных смен.'
    },
    { online: true, archive: true, inShift: false }
  ),
  entry(
    'subj-natural-science',
    'subject',
    'Естественные науки и инженерное дело',
    'Естественные науки',
    ['естествознание', 'кентавр', 'инженерная олимпиада'],
    'science',
    'biology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=108',
      section: 'calendar / subject_id=108',
      note: '1 очный поток (апрель 2025, «Вторая инженерная олимпиада „Кентавр“»).'
    },
    { olympiad: true, archive: true, inShift: true }
  ),

  // === Предметы · Искусство (direction: 'art') ===
  entry(
    'subj-watercolor',
    'subject',
    'Основы многослойной акварельной живописи',
    'Акварельная живопись',
    ['акварель', 'живопись', 'рисование', 'андрияка', 'изо'],
    'art',
    'watercolor',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=25',
      section: 'direction/art / subject_id=25',
      note: '32 потока (2019–2026) совместно с Академией акварели и изящных искусств С. Андрияки.'
    },
    { inShift: true }
  ),
  entry(
    'subj-monumental-painting',
    'subject',
    'Монументальная и станковая живопись',
    'Станковая живопись',
    ['живопись', 'станковая живопись', 'монументальная живопись', 'суриковский'],
    'art',
    'watercolor',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=81',
      section: 'direction/art / subject_id=81',
      note: 'Очная программа с МГАХИ им. В. И. Сурикова (февраль 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'subj-pottery',
    'subject',
    'Основы гончарного искусства',
    'Гончарное искусство',
    ['гончар', 'керамика', 'глина', 'гончарное дело'],
    'art',
    'ceramics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=68',
      section: 'direction/art / subject_id=68',
      note: '5 очных потоков (2022–2026) совместно с Академией С. Андрияки.'
    },
    { inShift: true }
  ),
  entry(
    'subj-sculpture',
    'subject',
    'Основы анималистической скульптуры',
    'Скульптура',
    ['скульптура', 'лепка', 'анималистика'],
    'art',
    'ceramics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=67',
      section: 'direction/art / subject_id=67',
      note: '5 очных потоков (2022–2026) совместно с Академией С. Андрияки.'
    },
    { inShift: true }
  ),
  entry(
    'subj-stained-glass',
    'subject',
    'Основы витражного искусства',
    'Витражное искусство',
    ['витраж', 'витражное искусство', 'стекло'],
    'art',
    'watercolor',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=83',
      section: 'direction/art / subject_id=83',
      note: 'Очный поток (апрель 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'subj-mosaic',
    'subject',
    'Римская мозаика',
    'Римская мозаика',
    ['мозаика', 'римская мозаика'],
    'art',
    'watercolor',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=82',
      section: 'direction/art / subject_id=82',
      note: 'Очный поток (апрель 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'subj-architecture',
    'subject',
    'Архитектура',
    'Архитектура',
    ['архит', 'композиционное моделирование', 'макетирование'],
    'art',
    'watercolor',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=80',
      section: 'direction/art / subject_id=80',
      note: 'Очный поток «Основы дизайна и композиционного моделирования» (февраль 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'subj-decorative-art',
    'subject',
    'Основы декоративно-прикладного искусства',
    'Декоративное искусство',
    ['дпи', 'фарфор', 'роспись по фарфору', 'декоративно-прикладное'],
    'art',
    'ceramics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=66',
      section: 'direction/art / subject_id=66',
      note: 'Очный поток «Художественно-стилевые особенности росписи по фарфору» (ноябрь 2021).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'subj-choir',
    'subject',
    'Хоровое пение',
    'Хоровое пение',
    ['хор', 'вокал', 'пение', 'музыка', 'консерватория'],
    'art',
    'symphony',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=113',
      section: 'direction/art / subject_id=113',
      note: '2 очных потока (декабрь 2025, декабрь 2026) с АМУ при МГК им. П. И. Чайковского.'
    },
    { inShift: true }
  ),
  entry(
    'subj-orchestra',
    'subject',
    'Оркестр',
    'Оркестр',
    ['оркестровое исполнительство', 'музыка', 'инструменты'],
    'art',
    'symphony',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=114',
      section: 'direction/art / subject_id=114',
      note: 'Очный поток «Оркестровое исполнительство» (октябрь 2026).'
    },
    { inShift: true }
  ),

  // === Предметы · Спорт (direction: 'sport') ===
  entry(
    'subj-chess',
    'subject',
    'Шахматы',
    'Шахматы',
    ['шахм', 'белая ладья', 'гроссмейстер'],
    'sport',
    'chess',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=29',
      section: 'direction/sport / subject_id=29',
      note: '34 очных потока (2020–2026), включая подготовку к турниру «Белая ладья».'
    },
    { olympiad: true, inShift: true }
  ),

  // === Проектные программы (kind: 'project', direction: 'project') ===
  entry(
    'proj-big-challenges',
    'project',
    'Большие вызовы',
    'Большие вызовы',
    ['бв', 'сириус', 'конкурс', 'научно-технологические проекты'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/olympiad/big-challenges',
      section: 'direction/project / subject_id=63',
      note: 'Региональный трек конкурса и очные проектные смены (2021–2026).'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'proj-project-school',
    'project',
    'Подмосковная проектная школа',
    'Проектная школа',
    ['ппш', 'проектная школа', 'проектирование'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=94',
      section: 'direction/project / subject_id=94',
      note: '14+ потоков (2020–2026), включая тематические потоки подготовки к «Большим вызовам».'
    },
    { inShift: true }
  ),
  entry(
    'proj-space-tech',
    'project',
    'Космические технологии',
    'Космические технологии',
    ['космос', 'спутники', 'ракеты', 'большие вызовы космос'],
    'project',
    'astronomy',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=59',
      section: 'direction/project / subject_id=59',
      note: '6 очных потоков (2020–2026), в том числе направление «Больших вызовов».'
    },
    { inShift: true }
  ),
  entry(
    'proj-big-data',
    'project',
    'Большие данные',
    'Большие данные',
    ['big data', 'данные', 'ии', 'информационная безопасность', 'бв'],
    'project',
    'informatics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=118',
      section: 'direction/project / subject_id=118',
      note: 'Проектные смены 2026 г. («Большие вызовы» и Подмосковная проектная школа).'
    },
    { inShift: true }
  ),
  entry(
    'proj-genetics',
    'project',
    'Генетика и биомедицина',
    'Генетика и биомедицина',
    ['генетика', 'биомедицина', 'днк', 'бв'],
    'project',
    'biology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=119',
      section: 'direction/project / subject_id=119',
      note: 'Направление конкурса «Большие вызовы» (март 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-cognitive',
    'project',
    'Когнитивные исследования',
    'Когнитивные исследования',
    ['когнитивистика', 'междисциплинарные исследования', 'мозг'],
    'project',
    'medicine',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=89',
      section: 'direction/project / subject_id=89',
      note: 'Проектные смены 2021 и 2026 гг. (включая направление «Больших вызовов»).'
    },
    { inShift: true }
  ),
  entry(
    'proj-nano',
    'project',
    'Нанотехнологии и микроэлектроника',
    'Нанотехнологии',
    ['нано', 'новые материалы', 'микроэлектроника', 'бв'],
    'project',
    'robotics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=121',
      section: 'direction/project / subject_id=121',
      note: 'Направление конкурса «Большие вызовы» (март 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-neurotech',
    'project',
    'Природоподобные и нейротехнологии',
    'Нейротехнологии',
    ['нейро', 'природоподобные технологии', 'бв'],
    'project',
    'medicine',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=122',
      section: 'direction/project / subject_id=122',
      note: 'Направление конкурса «Большие вызовы» (март 2026, также трек ППШ 2025).'
    },
    { inShift: true }
  ),
  entry(
    'proj-energy',
    'project',
    'Современная энергетика',
    'Энергетика',
    ['энергия', 'энергетика', 'инэнерджи', 'бв'],
    'project',
    'physics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=61',
      section: 'direction/project / subject_id=61',
      note: '3 очных потока (2020–2026), включая направление «Больших вызовов».'
    },
    { inShift: true }
  ),
  entry(
    'proj-unmanned',
    'project',
    'Беспилотные технологии',
    'Беспилотные технологии',
    ['бпла', 'дроны', 'транспортно-логистические системы', 'авиация', 'морские системы'],
    'project',
    'robotics',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=123',
      section: 'direction/project / subject_id=123',
      note: 'Проектные смены 2026 г. («Большие вызовы» и ППШ, март и октябрь 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-ecology-climate',
    'project',
    'Экология и изучение изменений климата',
    'Экология и климат',
    ['климат', 'экология и климат', 'бв'],
    'project',
    'ecology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=120',
      section: 'direction/project / subject_id=120',
      note: 'Проектные смены 2026 г. («Большие вызовы» и ППШ, март и октябрь 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-biotech',
    'project',
    'Агропромышленные и биотехнологии',
    'Биотехнологии',
    ['агро', 'биотех', 'биотехнологии', 'агробиотехнологии', 'бв'],
    'project',
    'biology',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=117',
      section: 'direction/project / subject_id=117',
      note: 'Проектные смены 2026 г. («Большие вызовы» и ППШ, март и октябрь 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-step-to-medicine',
    'project',
    'Шаг в медицину',
    'Шаг в медицину',
    ['мед', 'медицина', 'врач', 'клиническая медицина'],
    'project',
    'medicine',
    {
      url: 'https://olympmo.ru/program/id/2327',
      section: 'direction/project / subject_id=91',
      note: '3 очных потока (2024, 2025, ноябрь–декабрь 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-med-science',
    'project',
    'Медицинская наука, генетика и биомедицина',
    'Медицинская наука',
    ['медицина', 'биомедицина', 'генетика'],
    'project',
    'medicine',
    {
      url: 'https://olympmo.ru/program/id/1472',
      section: 'direction/project / id=1472',
      note: 'Самостоятельная очная научно-образовательная программа (ноябрь 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-linguistics',
    'project',
    'Лингвистика',
    'Лингвистика',
    ['лингв', 'языкознание', 'грамматика открытий', 'фонетика'],
    'project',
    'languages',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=69',
      section: 'direction/project / subject_id=69',
      note: '16 потоков (2022–2026), очные смены (в т. ч. «Грамматика открытий») и дистанционные курсы.'
    },
    { inShift: true }
  ),
  entry(
    'proj-literature-creative',
    'project',
    'Литературное творчество',
    'Литературное творчество',
    ['литтворчество', 'писательство', 'поэзия', 'проза'],
    'project',
    'literature',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=62',
      section: 'direction/project / subject_id=62',
      note: '4 очных потока (2021–апрель 2026).'
    },
    { inShift: true }
  ),
  entry(
    'proj-debate',
    'project',
    'Искусство дебатов',
    'Искусство дебатов',
    ['дебаты', 'риторика', 'чемпионат по дебатам'],
    'project',
    'oratory',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=104',
      section: 'direction/project / subject_id=104',
      note: '4 очных потока (2024–октябрь/ноябрь 2026), включая Всероссийский чемпионат по дебатам.'
    },
    { olympiad: true, inShift: true }
  ),
  entry(
    'proj-design',
    'project',
    'Коммуникативный дизайн',
    'Коммуникативный дизайн',
    ['дизайн', 'коммуникационный дизайн', 'графика и дизайн'],
    'project',
    'media',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=124',
      section: 'direction/project / subject_id=124',
      note: 'Очные смены 2022 и сентября 2026 г. («Коммуникационный дизайн», «Программа по дизайну»).'
    },
    { inShift: true }
  ),
  entry(
    'proj-visual-workshop',
    'project',
    'Мастерская визуальных проектов',
    'Визуальные проекты',
    ['визуальные проекты', 'графика и дизайн'],
    'project',
    'media',
    {
      url: 'https://olympmo.ru/program/id/335',
      section: 'direction/science / subject_id=87',
      note: 'Очная программа (июнь 2021).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-journalism',
    'project',
    'Журналистика',
    'Журналистика',
    ['журналистика', 'тексты новой природы', 'литература и журналистика'],
    'project',
    'media',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=90',
      section: 'direction/project / subject_id=90',
      note: '2 очных потока (2023 «Журналистика», 2024 «Журналистика. Тексты новой природы»).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-media',
    'project',
    'Мастерская медиакоммуникаций',
    'Медиакоммуникации',
    ['медиа', 'медиакоммуникации', 'сми'],
    'project',
    'media',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=102',
      section: 'direction/project / subject_id=102',
      note: 'Очный поток (июнь 2022).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-museum',
    'project',
    'Музейная программа',
    'Музейная программа',
    ['музей', 'музейный путеводитель', 'музейный видеогид'],
    'project',
    'history',
    {
      url: 'https://olympmo.ru/programs-table?subject_id=99',
      section: 'direction/project / subject_id=99',
      note: '2 очных потока: «Мастерская по созданию музейного видеогида» (2023) и «путеводителя» (2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-digital-lab',
    'project',
    'Цифровая лаборатория',
    'Цифровая лаборатория',
    ['цифра', 'лаборатория', 'датчики'],
    'project',
    'informatics',
    {
      url: 'https://olympmo.ru/program/id/1485',
      section: 'direction/project / subject_id=101',
      note: 'Очный поток (ноябрь–декабрь 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-pedagogy-future',
    'project',
    'Педагогика будущего',
    'Педагогика будущего',
    ['педагогика', 'наставничество'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/program/id/1613',
      section: 'direction/project / subject_id=105',
      note: 'Очная профильная смена для школьников (февраль 2025).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-lawmaking',
    'project',
    'Правотворчество в области конституционного права',
    'Правотворчество',
    ['политология', 'конституционное право', 'правотворчество'],
    'project',
    'social',
    {
      url: 'https://olympmo.ru/program/id/950',
      section: 'direction/project / subject_id=92',
      note: 'Очная программа (октябрь 2023).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-applied-politology',
    'project',
    'Прикладная политология и государственное управление',
    'Политология',
    ['политология', 'госуправление', 'государственное управление'],
    'project',
    'social',
    {
      url: 'https://olympmo.ru/program/id/573',
      section: 'direction/project / id=573',
      note: 'Очная программа (сентябрь 2022).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-young-entrepreneur',
    'project',
    'Школа молодого предпринимателя',
    'Предпринимательство',
    ['шмп', 'бизнес', 'стартап', 'предпринимательство'],
    'project',
    'economics',
    {
      url: 'https://olympmo.ru/program/id/1005',
      section: 'direction/project / subject_id=93',
      note: '2 очных потока (2022, 2023).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-young-manager',
    'project',
    'Школа молодого управленца',
    'Школа управленца',
    ['управление', 'менеджмент', 'управленец'],
    'project',
    'economics',
    {
      url: 'https://olympmo.ru/program/id/1322',
      section: 'direction/project / id=1322',
      note: 'Очная программа (август 2024).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-zapovednaya',
    'project',
    'Заповедная школа',
    'Заповедная школа',
    ['заповедник', 'экология', 'экспедиция'],
    'project',
    'ecology',
    {
      url: 'https://olympmo.ru/program/id/847',
      section: 'direction/project / subject_id=88',
      note: 'Очная программа (июнь 2023).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-future-tech',
    'project',
    'Технологии будущего',
    'Технологии будущего',
    ['будущее', 'инженерия', 'технологии'],
    'project',
    'robotics',
    {
      url: 'https://olympmo.ru/program/id/602',
      section: 'direction/project / subject_id=97',
      note: 'Очная программа (сентябрь 2022).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-social-design',
    'project',
    'Социальное проектирование',
    'Социальное проектирование',
    ['соцпроекты', 'социальные проекты'],
    'project',
    'social',
    {
      url: 'https://olympmo.ru/program/id/331',
      section: 'direction/project / subject_id=96',
      note: 'Очная программа (май–июнь 2021).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-mobile-gamedev',
    'project',
    'Mobile GameDev Bootcamp',
    'Mobile GameDev Bootcamp',
    ['геймдев', 'игры', 'samsung', 'мобильная разработка', 'it-технологии'],
    'project',
    'gamedev',
    {
      url: 'https://olympmo.ru/program/id/1039',
      section: 'direction/project / subject_id=98',
      note: 'Очная программа по мобильной разработке игр (декабрь 2023).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-smart-city',
    'project',
    'Умный город',
    'Умный город',
    ['smart city', 'iot', 'урбанистика', 'it-технологии'],
    'project',
    'robotics',
    {
      url: 'https://olympmo.ru/program/id/740',
      section: 'direction/project / subject_id=98',
      note: 'Очная программа (январь–февраль 2023).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-gamedev-camp',
    'project',
    'GameDev Camp',
    'GameDev Camp',
    ['геймдев', 'разработка игр', 'it-технологии'],
    'project',
    'gamedev',
    {
      url: 'https://olympmo.ru/program/id/395',
      section: 'direction/science / subject_id=98',
      note: 'Очная программа по разработке игр (ноябрь 2021).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-3d-tech',
    'project',
    '3D технологии',
    '3D технологии',
    ['3д', 'моделирование', 'графика', 'it-технологии'],
    'project',
    'gamedev',
    {
      url: 'https://olympmo.ru/program/id/346',
      section: 'direction/science / subject_id=98',
      note: 'Очная программа (сентябрь 2021).'
    },
    { archive: true, inShift: true }
  ),
  entry(
    'proj-vzlet-online',
    'project',
    'Взлёт.Онлайн',
    'Взлёт.Онлайн',
    ['взлет онлайн', 'дистанционные курсы', 'вебинары', 'всош онлайн'],
    'project',
    'informatics',
    {
      url: 'https://olympmo.ru/vzlet-online-2025-2026.html',
      section: 'главная / vzlet-online-2025-2026',
      note: 'Всероссийские дистанционные курсы олимпиадной подготовки по 7 предметам (5–9 классы).'
    },
    { online: true, olympiad: true, inShift: false }
  ),
  entry(
    'proj-sirius-leto',
    'project',
    'Сириус.Лето: начни свой проект',
    'Сириус.Лето',
    ['сириус лето', 'наставники', 'проектная работа'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/sirius-leto.html',
      section: 'главная / sirius-leto',
      note: 'Внешняя программа проектного наставничества ОЦ «Сириус» (без отдельной очной смены в календаре).'
    },
    { inShift: false }
  ),
  entry(
    'proj-lessons-present',
    'project',
    'Уроки настоящего',
    'Уроки настоящего',
    ['студии', 'сириус', 'исследования'],
    'project',
    'informatics',
    {
      url: 'https://olympmo.ru/lessons-of-the-present.html',
      section: 'главная / lessons-of-the-present',
      note: 'Дистанционная научно-проектная программа ОЦ «Сириус» на базе школьных студий.'
    },
    { online: true, inShift: false }
  ),
  entry(
    'proj-open-day-spbu',
    'project',
    'День СПбГУ в Образовательном центре «Взлёт»',
    'День СПбГУ',
    ['день открытых дверей', 'спбгу', 'профориентация'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/program/id/1186',
      section: 'direction/project / subject_id=103',
      note: 'Однодневное профориентационное мероприятие (февраль 2024).'
    },
    { archive: true, inShift: false }
  ),
  entry(
    'proj-teacher-conf',
    'project',
    'Педагогическая конференция',
    'Педконференция',
    ['августовская конференция', 'педагоги', 'траектория взлета'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/conference-aug-2026.html',
      section: 'главная / subject_id=85',
      note: 'Ежегодная августовская областная педагогическая конференция (в т. ч. 2026 г.).'
    },
    { teacher: true, inShift: false }
  ),
  entry(
    'proj-teacher-vsosh',
    'project',
    'Семинары и курсы для учителей (ВсОШ)',
    'Семинары для учителей',
    ['педагоги', 'учителя', 'жюри', 'всош учителя', 'кружок для учителей'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/direction/teachers-classes',
      section: 'direction/teachers-classes',
      note: '76 программ и семинаров для педагогов Московской области (2020–2027).'
    },
    { teacher: true, olympiad: true, inShift: false }
  ),
  entry(
    'proj-teacher-admin',
    'project',
    'Мероприятия для директоров и координаторов',
    'Для координаторов',
    ['директора', 'координаторы', 'руководители площадок', 'предметы всош'],
    'project',
    'project-lab',
    {
      url: 'https://olympmo.ru/direction/teachers-classes',
      section: 'calendar / participant=teachers',
      note: 'Организационно-методические вебинары и совещания по проведению ВсОШ и ПОШ (2020–2024).'
    },
    { teacher: true, olympiad: true, archive: true, inShift: false }
  )
];

function deepFreeze(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  Object.freeze(obj);
  for (const val of Object.values(obj)) deepFreeze(val);
  return obj;
}

export const PROGRAMS = deepFreeze(RAW_PROGRAMS);
export const PROGRAMS_BY_ID = new Map(PROGRAMS.map(p => [p.id, p]));
export const PROGRAM_IDS = new Set(PROGRAMS.map(p => p.id));

const VALID_COVERS = new Set([...CLASSIC_CAMP_THEMES, ...CAMP_ART_KEYS]);

export function normalizeProgramText(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');
}

export function matchProgram(entryItem, query) {
  const q = normalizeProgramText(query);
  if (!q) return true;
  if (!entryItem) return false;
  const fields = [
    entryItem.title,
    entryItem.shortTitle,
    ...(entryItem.aliases || []),
    DIRECTIONS[entryItem.direction] || ''
  ].map(normalizeProgramText);
  if (fields.some(f => f.includes(q))) return true;
  const tokens = q.split(' ').filter(Boolean);
  return tokens.length > 1 && tokens.every(t => fields.some(f => f.includes(t)));
}

export function suggestCampCover(programIds, currentTheme) {
  const fallback = typeof currentTheme === 'string' && VALID_COVERS.has(currentTheme) ? currentTheme : 'lake';
  if (!Array.isArray(programIds) || programIds.length === 0) return fallback;
  const selected = [];
  for (const id of programIds) {
    const item = PROGRAMS_BY_ID.get(id);
    if (item) selected.push(item);
  }
  if (!selected.length) return fallback;
  const counts = new Map();
  for (const item of selected) {
    counts.set(item.artKey, (counts.get(item.artKey) || 0) + 1);
  }
  let bestKey = selected[0].artKey;
  let bestCount = 0;
  for (const [key, count] of counts) {
    if (count > bestCount) {
      bestKey = key;
      bestCount = count;
    }
  }
  if (bestCount === 1 && selected.length >= 3) {
    if (selected.every(item => item.direction === 'project')) return 'project-lab';
    if (selected.every(item => item.direction === 'art')) return 'watercolor';
  }
  return bestKey;
}
