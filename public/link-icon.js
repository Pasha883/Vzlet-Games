// Pixel silhouettes on a 16 × 16 grid. The label of a link never chooses a service.
const glyphs={
  link:['#88efd8','M8 1h6v1h1v6h-1v1h-1v1h-2V8h1V7h1V3H9v1H8v1H6V3h1V2h1ZM1 8h1V7h1V6h2v2H4v1H3v4h4v-1h1v-1h2v2H9v1H8v1H2v-1H1ZM5 9h1V8h1V7h1V6h1V5h2v2h-1v1H9v1H8v1H7v1H5Z'],
  telegram:['#228bd9','M1 7h2V6h2V5h2V4h2V3h3V2h3v3h-1v4h-1v4h-1v1h-2v-1H9v-1H8v-1H7v1H6v1H5V9H3V8H1ZM5 8v1h2V8h1V7h1V6h1V5H9v1H7v1H6v1Z','#fff'],
  max:['#6141e5','M5 1h6v1h2v1h1v2h1v6h-1v2h-2v1h-2v1H6v-1H4v1H1v-2h1V9H1V5h1V3h2V2h1ZM6 4v1H5v1H4v5h2v1h4v-1h1v-1h1V6h-1V5h-1V4Z','#fff'],
  video:['#ff9fc6','M1 3h14v10H1ZM6 5v6h2v-1h2V9h2V7h-2V6H8V5Z'],
  doc:['#95cbff','M3 1h7v1h1v1h1v1h1v11H3ZM5 3v10h6V6H8V3ZM6 7h4v1H6ZM6 9h4v2H6Z'],
  sheet:['#6ae7ab','M1 2h14v12H1ZM3 6v2h3V6ZM8 6v2h5V6ZM3 10v2h3v-2ZM8 10v2h5v-2Z'],
  folder:['#ffdb68','M1 2h6v1h2v1h6v10H1ZM3 5v2h10V6H7V5Z']
}
export function linkIcon(url,video=false){
  let key='link'
  try{
    const {hostname:h,pathname:p}=new URL(url)
    if(['t.me','telegram.me','telegram.org'].includes(h))key='telegram'
    else if(h==='max.ru'||h.endsWith('.max.ru'))key='max'
    else if(video||['youtube.com','www.youtube.com','youtu.be','rutube.ru','vkvideo.ru'].includes(h)||p.startsWith('/videos/'))key='video'
    else if(p.startsWith('/spreadsheets/')||/\.(xlsx?|csv)$/i.test(p))key='sheet'
    else if(h==='drive.google.com'&&p.includes('/folders/'))key='folder'
    else if(['docs.google.com','drive.google.com'].includes(h)||/\.(pdf|docx?|pptx?)$/i.test(p))key='doc'
  }catch{}
  const [bg,path,fill='#22183e']=glyphs[key]
  return `<i class="cp-link" data-glyph="${key}" style="background:${bg}" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 16 16"><path d="${path}" fill="${fill}" fill-rule="evenodd"/></svg></i>`
}
