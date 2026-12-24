// Материалы из предоставленного комплекта для кураторов v20.
const phases=['Подготовительный день','День заезда','Типовой день','День выезда'], meals=['Отдежурить на основных приёмах пищи','Отдежурить на вторых приёмах пищи'],pairs='Перед каждой парой проверить присутствие участников и отметить посещаемость',morning=['Встать и собраться до подъёма детей','Проверить готовность детей во всех комнатах, при необходимости разбудить',...meals,pairs],night=['Провести вечерний обход комнат и сообщить в чат о завершении','Выполнить вечерние дежурства','Отдохнуть и лечь спать'],reports=['Заполнить психологический мониторинг','Заполнить журнал посещаемости','Выставить коины'],lists=[
['Приехать в центр и заселиться в кампус','Познакомиться с кураторами и администраторами','Принять участие в общем сборе','Получить и привести в порядок кураторскую форму','В мессенджерах поставить фото в форме, указать фамилию и имя','Получить у администраторов чек-листы чистоты и развесить по комнатам','По форме проверить комнаты команды на наличие поломок','Подготовить приветственную доску','Продумать мастерскую и написать педагогу-организатору','Продумать первую встречу с командой','Распечатать QR-коды чатов направления и разместить на ресепшене, рядом и по кампусу','Лечь спать пораньше'],
['Встать и собраться до завтрака','Свериться с дежурствами на заезд, выполнить свои и помочь коллегам','Уточнить число заехавших по направлению','С администратором выяснить, кто не приехал, отслеживать прибытие',pairs,...meals,'Подготовить сведения об участниках к общему сбору','Принять участие в общем сборе','Подготовить журнал инструктажа','Подготовиться к сбору команды','Принять участие в открытии и помочь с организацией','Провести инструктаж и проверить подписи всех участников в журнале','Провести сбор команды',...night],
[...morning,'Проверить чистоту комнат во время 1–2-й пары',...reports.map(x=>x+' за вчера до 12:00'),'Подготовить сведения об участниках к сбору кураторов','Принять участие в сборе кураторов','Подготовиться к вечернему мероприятию до 17:00','Провести вечернее мероприятие и принять в нём участие',...night],
[...morning,'После освобождения комнат проверить их по форме, вернуть забытые вещи до отъезда',...reports.map(x=>x+' за вчера до 12:00 и за сегодня до 17:00'),'Подготовить конверты с письмами и стикерами к закрытию','Принять участие в закрытии и помочь с организацией','Сопроводить выезд и проверить наличие необходимых документов','Оставить кампус в чистоте и порядке','Попрощаться с командой и отправиться домой']]

const links={map:[['Кампус → раздевалка','https://docs.google.com/videos/d/1JealeQ58zg-cUqQYcQVtnJaPSTx1xszfLNAfD0hxSsE/edit'],
['Раздевалка → столовая','https://docs.google.com/videos/d/1qAE8LnhiHID8lBGy0RZrBQCe3lzDmf2xqTbLwhadYUo/edit'],
['Медпункт жёлтого корпуса','https://docs.google.com/videos/d/1_QpHSMXf4sKPg-ZPmty5wqqFf6n5wKU41yxsctl8jxo/edit'],
['Медпункт гимназии','https://docs.google.com/videos/d/1b1JdqiNxHG_F9dUpajnMZcZjVHJDDDtlQKsUKynnTVc/edit'],
['Лекционный зал 2 этаж · 240–245','https://docs.google.com/videos/d/10QEcf6tn2Xeztx791ZyV_TIQLaSCpezdXijemaGtBHs/edit'],
['Лекционный зал 1 этаж · 140–145','https://docs.google.com/videos/d/18saFx3jBt2k3SIyAd7hUGgT_VeFgG0cmJwSxEoj5kRk/edit']],
duties:[],
plan:[['План-сетка','https://docs.google.com/spreadsheets/d/1Sqp-LYd_5u37n8GzekJ1bykBvZdFva7sQuQ2PsuLDks/edit?gid=1791320854']],
checks:[['Подготовительный день','https://drive.google.com/file/d/1OL_rq2hBgViGxrRVc2bO-UYR9E-As3-1/view'],
['День заезда','https://drive.google.com/file/d/1IqIT-SuckvOGEdTj1mH31u69nZevTgyc/view'],
['Типовой день','https://drive.google.com/file/d/1ExMAgdECiikXofJLLYksnD2f1NYxaWmB/view'],
['День выезда','https://drive.google.com/file/d/1LTehlxXajUj3q2cCL8ebJvEvZzA8LKtJ/view'],
['По отдельным задачам','https://drive.google.com/file/d/1Duykbt_9Jx1yvD34j0_2m9s8NmB5xB_B/view']],
brief:[['Материалы инструктажа','https://drive.google.com/drive/folders/1oCXuS41POdA7blPjhVYM071kBd4u5Z1p']],
forms:[['Самостоятельный выход','https://drive.google.com/file/d/1BTDNgAwV-sj1XjqRxUCDP4BndYrXX4UH/view'],
['Отчисление','https://drive.google.com/file/d/1VQHuKRxIyAc8xODZehUGRsmhLL-6MYGl/view']],
rules:[['Для участников','https://drive.google.com/file/d/1PuN_GrRe4CczvA4GACzNKqjTKSdgsjzy/view'],
['Для кураторов','https://drive.google.com/file/d/1b0al3nK4a_2hOPNhTBfdrGq9kwe7nmeP/view']],
awards:[['Памятка 1','https://drive.google.com/file/d/1Tz7jrdC1KadE8OxEpiG0GVHyKfi-E7Mf/view'],
['Памятка 2','https://drive.google.com/file/d/1onJzRMX3hAMR3c9hQQaK2oyICd1yTor9/view']],
psy:[['Telegram','https://t.me/psychologicalService_bot'],
['MAX','https://web.max.ru/259610246']],
wifi:[]};
const steps=[['Выезд участника','Откройте шаблон и отправьте родителю. Попросите подписать заявление и прислать скан. Передайте его администратору для проверки.','forms'],
['Инструктаж группы','Подготовьте журнал, покажите презентацию и соберите подписи всех участников.','brief'],
['Нарушение правил','Сверьтесь с памяткой, зафиксируйте обстоятельства и сообщите администратору.','rules'],
['Запрос на встречу с психологом','Откройте контакты службы и выберите удобный мессенджер.','psy']]
export const initial={
  ...Object.fromEntries(Object.entries(links).map(([key,links])=>[key,{note:'',links}])),
  guide:{note:'',links:[],steps},
  psy:{note:'Кабинет 106 · Зелёный корпус',links:links.psy},
  wifi:{note:'Сеть Primakov_iMacs',links:[]},
  ...Object.fromEntries(lists.map((tasks,i)=>['list'+i,tasks])),
  pool:[]
}
export {phases}
