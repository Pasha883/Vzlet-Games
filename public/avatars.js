// Stable indices are stored in saved games. Add new characters at the end.
// name, colour, shadow, silhouette, markings, optional accent
const faces=[
  ['Зайка','#ff89bd','#dc4887','M3 8V2h3v2h1v3h4V4h1V2h3v6h1v6h-2v2H4v-2H2V8z','M4 3h1v4H4zm9 0h1v4h-1z'],
  ['Пришелец','#55f2d5','#17bda3','M2 7h2V5h2V3H4V1h2v2h2v2h2V3h2V1h2v2h-2v2h2v2h2v2h1v4h-2v2h-2v1H5v-1H3v-2H1V9h1z','M4 12h2v2H4zm8 0h2v2h-2z'],
  ['Кот','#ffdf49','#f09725','M2 5V2h2v1h2v2h6V3h2V2h2v12h-2v2H4v-2H2z','M6 6h1v2H6zm3 0h1v3H9zm3 0h1v2h-1z'],
  ['Мышка','#c19aff','#8351dc','M1 4h3v2h2V4h6v2h2V4h3v6h-1v3h-2v3H4v-3H2v-3H1z','M2 6h1v2h2v2H2zm14 0h-1v2h-2v2h3z'],
  ['Осьминог','#ff9053','#ea4934','M4 4h2V2h6v2h2v2h2v7h1v2h-3v-1h-2v2h-2v-2H8v2H6v-2H4v1H1v-2h1V6h2z','M4 12h2v2H4zm8 0h2v2h-2z'],
  ['Робот','#8cc6ff','#5389fa','M2 7V5h5V3H6V1h6v2h-1v2h5v2h1v6h-2v3H3v-3H1V7z','M3 7h12v6H3z'],
  ['Лягушка','#92e760','#4cb854','M2 7V4h1V3h4v1h1v2h2V4h1V3h4v1h1v3h1v7h-2v2H3v-2H1V7z','M3 13h12v2H3z','M4 5h2v2H4zm8 0h2v2h-2z'],
  ['Лиса','#ff9149','#f14b27','M1 2h2v1h2v2h2v1h4V5h2V3h2V2h2v7h-1v2h1v2h-3v2h-3v1H7v-1H4v-2H1v-2h1V9H1z','M2 4h1v1h2v2H2zm14 0h-1v1h-2v2h3z','M2 11h3v1h3v2h2v-2h3v-1h3v2h-3v1h-2v1H7v-1H5v-1H2z'],
  ['Панда','#fffcf1','#46416e','M2 7V5H1V3h1V2h4v1h1v2h4V3h1V2h4v1h1v3h-2v2h1v6h-2v2H4v-2H2z','M2 3h4v3H2zm10 0h4v3h-4zM4 9h3v4H3v-3h1zm7 0h3v1h1v3h-4z','M5 9h2v1H5zm6 0h2v1h-2z'],
  ['Привидение','#c0e8ff','#7f95ee','M2 8h1V5h2V3h8v2h2v3h1v8h-2v-2h-2v2h-2v-2H8v2H6v-2H4v2H2z','M13 5h1v2h1v7h-2zM3 13h3v1H3z'],
  ['Медвежонок','#d69464','#995045','M1 4h1V3h4v2h6V3h4v1h1v4h-2v2h1v4h-2v2H4v-2H2v-4h1V8H1z','M3 5h2v2H3zm10 0h2v2h-2z','M7 11h4v1h1v3H6v-3h1z'],
  ['Дракон','#59d480','#11936d','M1 6h2V2h2v2h2v2h4V4h2V2h2v4h2v3h-2v3h1v2h-2v2H4v-2H2v-2h1V9H1z','M1 7h3v2H1zm13 0h3v2h-3zM6 13h6v2H6z','M3 2h2v3H3zm10 0h2v3h-2z'],
  ['Пингвин','#5859a4','#393769','M2 8h1V5h2V3h3V2h2v1h3v2h2v3h1v5h1v2h-4v1H5v-1H1v-2h1z','M2 11h2v4H2zm12 0h2v4h-2z','M5 7h3v1h2V7h3v1h1v6h-2v1H6v-1H4V8h1z'],
  ['Совёнок','#fdaf78','#ad5650','M2 3h2v1h2v1h6V4h2V3h2v11h-2v2H4v-2H2z','M3 5h2v1h2v1H3zm8 1h2V5h2v2h-4z','M3 8h5v5H3zm7 0h5v5h-5z'],
  ['Молния','#fff065','#ff953c','M1 7h4V5h2V3h1V1h5v2h-2v3h5v2h1v5h-4v2h-2v2H6v-3H2v-2H1z','M6 6h4V4h1V3H9v2H6zm2 8h4v1H8z'],
  ['Акула','#66cffb','#3885cc','M1 9h2V7h4V4H6V2h3v1h2v1h1v3h3v2h2v4h-2v2h-2v1H4v-2H1z','M8 3h1v1h2v2H8z','M3 13h3v1h6v-1h3v1h-2v1H4v-1H3z'],
  ['Тыква','#ff862d','#dc4231','M1 8h1V6h2V5h4V2h3v2h-1v1h4v1h2v2h1v5h-2v2h-3v1H6v-1H3v-2H1z','M4 7h1v7H4zm9 0h1v7h-1zM8 2h3v3H8z'],
  ['Утёнок','#ffdb44','#ff8534','M2 8h1V6h2V5h2V2h2v1h2v2h3v2h2v6h-1v2h-2v1H5v-1H3v-2H2z','M7 11h4v1h2v2H5v-2h2zM2 11h2v1H2zm12 0h2v1h-2z'],
  ['Пчёлка','#ffde42','#48375d','M1 9h2V7h2V5H4V3H3V2h3v3h6V2h3v1h-1v2h-1v2h2v2h2v4h-3v2h-3v1H7v-1H4v-2H1z','M5 6h8v1H5zM4 13h10v1H4z','M1 9h3v4H1zm13 0h3v4h-3z'],
  ['Космонавт','#f4e3ff','#4ec8ef','M1 8h1V5h2V3h3V2h5v1h2v2h2v3h1v5h-2v2h-2v1H5v-1H3v-2H1z','M4 7h10v1h1v5h-1v1H4v-1H3V8h1z','M6 7h4v1H6z'],
  ['Аксолотль','#ff95ba','#ed4487','M1 4h2v2h2V5h8v1h2V4h2v4h-2v2h2v2h-2v1h2v2h-4v1H5v-1H1v-2h2v-1H1v-2h2V8H1z','M2 6h2v2H2zm12 0h2v2h-2zM1 10h3v2H1zm13 0h3v2h-3z'],
  ['Краб','#ff6756','#c83950','M1 3h1v2h2V3h1v5h8V3h1v2h2V3h1v7h-2v2h2v2h-3v2h-2v-2H6v2H4v-2H1v-2h2v-2H1z','M2 7h3v2H2zm11 0h3v2h-3z'],
  ['Грибок','#ff6262','#fcab85','M1 7h1V5h2V3h3V2h4v1h3v2h2v2h1v3h-3v5h-2v1H6v-1H4v-5H1z','M5 9h8v6H5z','M3 6h3v2H3zm5-3h3v3H8zm5 3h2v2h-2zM5 9h8v6H5z'],
  ['Волк','#a9b5ed','#706fac','M2 2h2v2h2v2h6V4h2V2h2v8h1v3h-3v2h-3v1H7v-1H4v-2H1v-3h1z','M4 7h3v1H4zm7 0h3v1h-3z','M6 12h6v3H6z'],
  ['Кактус','#98dc62','#20a970','M1 9h2v2h2V5h1V3h6v2h1v6h2V7h2v6h-2v1h-2v2H5v-2H3v-1H1z','M7 5h1v3H7zm3-1h1v3h-1zm-2 10h3v2H8z'],
  ['Кристалл','#8ffaff','#15b9d1','M1 7h1V5h2V3h10v2h2v2h1v3h-2v2h-2v2h-2v2H7v-2H5v-2H3v-2H1z','M2 7h14v1H2zm1 2h2v2H3zm10 0h2v2h-2z','M6 4h5v2H6z'],
  ['Росток','#c4f86c','#21b676','M2 2h5v1h2v2h1V3h2V2h4v3h-2v1h-3v1h3v1h2v6h-2v2H4v-2H2V8h2V7h4V6H4V5H2z','M2 2h5v1h2v3H4V5H2zm8 1h2V2h4v3h-2v1h-4z'],
  ['Енот','#bcb7cc','#686080','M2 3h3v2h8V3h3v6h1v4h-2v1h-2v2H5v-2H3v-1H1V9h1z','M2 8h5v1h1v3H2zm9 0h5v4h-6V9h1z','M6 13h6v2H6z'],
  ['Принц','#ffb79b','#ffb92c','M2 2h2v2h2v1h1V3h1V1h2v2h1v2h1V4h2V2h2v11h-2v2h-2v1H6v-1H4v-2H2z','M2 3h2v2h3v1h4V5h3V3h2v5H2z','M8 4h2v3H8z'],
  ['Кит','#9a9dff','#7474e9','M1 5h2v2h2v2h1V7h2V5h2V3h2v2h2v2h2v2h1v5h-2v2H5v-2H3v-3H1z','M3 9h1v3H3z','M5 13h10v2H5z']
]
export const heroes=faces.map(([name])=>name)
export const validAvatar=id=>Number.isInteger(id)&&id>=0&&id<faces.length
// Legacy rooms used six icons based on join order.
export const avatarOf=team=>validAvatar(team.avatar)?team.avatar:team.id%6
export function sprite(team){
  const id=avatarOf(team)
  const [,color,shade,body,marks,accent]=faces[id]
  return `<svg class="pal" data-avatar="${id}" viewBox="0 0 18 18" aria-hidden="true">
    <path d="${body}" stroke="#211437" stroke-width="2" fill="${color}" paint-order="stroke"/>
    <path d="${marks}" fill="${shade}"/>${accent?`<path d="${accent}" fill="#fff6da"/>`:''}<path d="M4 8h2V7H4z" fill="#fff9df"/>
    <path class="eyes" d="M5 9h2v3H5zm6 0h2v3h-2z" fill="#211437"/>
    <path d="M8 12h2v1H8z" fill="#211437"/></svg>`
}
