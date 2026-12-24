export const themes={
  clay:['Лепка из глины','Мастерская',90],
  cinema:['Киноклуб','Кино',120],
  debate:['Дебаты','Дискуссия',60],
  games:['Настольные игры','Игротека',90],
  sport:['Спортивный час','Спорт',60],
  paint:['Картины из страз','Творчество',75],
  yarn:['Игрушки из фетра','Рукоделие',90],
  candle:['Свечи из вощины','Мастерская',60],
  music:['Музыкальный вечер','Музыка',60],
  lake:['Закат у озера','Пейзажи',60],
  snow:['Северное сияние','Пейзажи',60],
  peach:['Персиковое небо','Градиенты',60],
  violet:['Неоновые звёзды','Градиенты',60]
}
export const isScene=key=>['lake','snow','peach','violet'].includes(key)
export const outingEnd=e=>(e.starts??e.date)+e.duration*60000
export const outingRevision=e=>String(e.version)+(e.ended?'-ended':e.qrExpires?'-'+e.qrExpires:'')
