import {check} from './validate.mjs'
import {formats} from './public/file-types.js'

const office={
  pptx:'ppt/presentation.xml',docx:'word/document.xml',xlsx:'xl/workbook.xml',
  odt:'content.xml',ods:'content.xml',odp:'content.xml'
}
const invalid='Содержимое файла не соответствует его формату. Выберите другой файл.'

async function readAt(file,start,count){
  const buf=Buffer.alloc(count)
  const {bytesRead}=await file.read(buf,0,count,start)
  check(bytesRead===count,invalid)
  return buf
}

// Inspect the ZIP directory only. Never unpack documents or process their XML.
async function checkOffice(file,size,head,ext){
  check(head.readUInt32LE(0)===0x04034b50&&size>=22,invalid)
  const tail=await readAt(file,Math.max(0,size-65557),Math.min(size,65557))
  const end=tail.lastIndexOf(Buffer.from('504b0506','hex'))
  check(end>=0&&end+22<=tail.length&&end+22+tail.readUInt16LE(end+20)===tail.length,invalid)
  const count=tail.readUInt16LE(end+10),len=tail.readUInt32LE(end+12),offset=tail.readUInt32LE(end+16)
  check(len<=8*1024**2&&offset+len===size-tail.length+end,invalid)
  const dir=await readAt(file,offset,len),names=new Set()
  let pos=0
  for(let i=0;i<count;i++){
    check(pos+46<=len&&dir.readUInt32LE(pos)===0x02014b50,invalid)
    const flags=dir.readUInt16LE(pos+8),n=dir.readUInt16LE(pos+28)
    const next=pos+46+n+dir.readUInt16LE(pos+30)+dir.readUInt16LE(pos+32)
    check(next<=len&&!(flags&1)&&dir.readUInt32LE(pos+42)<offset,invalid)
    const name=dir.toString('utf8',pos+46,pos+46+n)
    check(!/(^|\/)vbaProject\.bin$|^(Basic|Scripts)\//i.test(name),'Документы с макросами не поддерживаются.')
    names.add(name)
    pos=next
  }
  check(pos===len&&names.has(office[ext]),invalid)
  if(ext.startsWith('od')){
    // OpenDocument stores the MIME type in the first, uncompressed entry.
    const start=30+head.readUInt16LE(26)+head.readUInt16LE(28)
    check(names.has('mimetype')&&head.toString('ascii',30,38)==='mimetype'&&
      head.toString('ascii',start,start+formats[ext].length)===formats[ext],invalid)
  }else check(names.has('[Content_Types].xml')&&names.has('_rels/.rels'),invalid)
}

export function fileCheck(ext){
  let head=Buffer.alloc(0)
  const decoder=formats[ext].startsWith('text/')?new TextDecoder('utf-8',{fatal:true}):null
  function decode(data,stream){
    const message='Сохраните текстовый файл в кодировке UTF-8.'
    let text
    try{text=decoder.decode(data,{stream})}catch{check(false,message)}
    check(!text.includes('\0'),message)
  }
  return {
    add(chunk){
      if(head.length<256)head=Buffer.concat([head,chunk.subarray(0,256-head.length)])
      if(decoder)decode(chunk,true)
    },
    async verify(file,size){
      if(decoder)return decode(undefined,false)
      if(Object.hasOwn(office,ext)){
        check(size>=64,invalid)
        return checkOffice(file,size,head,ext)
      }
      const at=(s,i=0)=>head.toString('latin1',i,i+s.length)===s
      const matches={
        jpg:()=>at('\xff\xd8\xff'),png:()=>at('\x89PNG\r\n\x1a\n'),
        webp:()=>at('RIFF')&&at('WEBP',8),gif:()=>at('GIF87a')||at('GIF89a'),
        avif:()=>at('ftyp',4)&&(at('avif',8)||at('avis',8)),
        pdf:()=>at('%PDF-'),mp4:()=>at('ftyp',4),mov:()=>at('ftypqt  ',4)||at('moov',4)||at('mdat',4),
        webm:()=>at('\x1a\x45\xdf\xa3'),
        wav:()=>at('RIFF')&&at('WAVE',8),ogg:()=>at('OggS'),m4a:()=>at('ftyp',4),
        mp3:()=>at('ID3')||head[0]===255&&(head[1]&224)===224
      }
      check(matches[ext]?.(),invalid)
    }
  }
}

