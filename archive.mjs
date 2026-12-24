import {createReadStream} from 'node:fs'
import {join} from 'node:path'
import {Readable} from 'node:stream'
import {crc32} from 'node:zlib'
import {check} from './validate.mjs'

// A flat archive, including when two attachments share a name.
function safeName(name){
  const clean=name.replace(/[\\/:*?"<>|\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'_').replace(/^[. ]+|[. ]+$/g,'')
  return clean.replace(/^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i,'_$1')||'Взлёт'
}
export function disposition(mode,original,ext){
  const name=encodeURIComponent(safeName(original||'vzlet.'+ext)).replace(/['()*]/g,c=>'%'+c.charCodeAt(0).toString(16))
  return `${mode}; filename="vzlet.${ext}"; filename*=UTF-8''${name}`
}
function uniqueName(name,used){
  const clean=safeName(name),dot=clean.lastIndexOf('.')
  const base=dot>0?clean.slice(0,dot):clean,ext=dot>0?clean.slice(dot):''
  let attempt=1,candidate
  do{
    const suffix=(attempt===1?'':' ('+attempt+')')+ext
    let stem=base
    while(Buffer.byteLength(stem+suffix)>240)stem=Array.from(stem).slice(0,-1).join('')
    candidate=stem+suffix
    attempt++
  }while(used.has(candidate.toLowerCase()))
  used.add(candidate.toLowerCase())
  return Buffer.from(candidate)
}

// Classic ZIP, stored entries with UTF-8 names and a data descriptor. Only the
// small central directory is retained in memory while the files are streamed.
export function archiveStream(dir,assets){
  const used=new Set()
  const records=assets.map(a=>({...a,label:uniqueName(a.name,used)}))
  const length=records.reduce((n,a)=>n+30+a.label.length+a.bytes+16+46+a.label.length,22)
  check(length<=0xffffffff,'Слишком большой архив. Скачайте файлы по отдельности.')
  async function* generate(){
    let offset=0
    const index=[]
    for(const {id,label,bytes,created} of records){
      const time=new Date(created)
      const local=Buffer.alloc(30)
      local.writeUInt32LE(0x04034b50,0)
      local.writeUInt16LE(20,4)
      local.writeUInt16LE(0x808,6)
      local.writeUInt16LE(time.getUTCHours()<<11|time.getUTCMinutes()<<5|time.getUTCSeconds()>>1,10)
      local.writeUInt16LE((time.getUTCFullYear()-1980)<<9|(time.getUTCMonth()+1)<<5|time.getUTCDate(),12)
      local.writeUInt16LE(label.length,26)
      yield local
      yield label
      let crc=0,total=0
      for await(const part of createReadStream(join(dir,id))){
        crc=crc32(part,crc)
        total+=part.length
        yield part
      }
      if(total!==bytes)throw Error('Размер вложения изменился')
      const descriptor=Buffer.alloc(16)
      descriptor.writeUInt32LE(0x08074b50,0)
      descriptor.writeUInt32LE(crc,4)
      descriptor.writeUInt32LE(bytes,8)
      descriptor.writeUInt32LE(bytes,12)
      yield descriptor
      const central=Buffer.alloc(46)
      central.writeUInt32LE(0x02014b50,0)
      central.writeUInt16LE(20,4)
      local.copy(central,6,4,14)
      descriptor.copy(central,16,4)
      central.writeUInt16LE(label.length,28)
      central.writeUInt32LE(offset,42)
      index.push(central,label)
      offset+=local.length+label.length+bytes+descriptor.length
    }
    const directory=Buffer.concat(index)
    yield directory
    const end=Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50,0)
    end.writeUInt16LE(records.length,8)
    end.writeUInt16LE(records.length,10)
    end.writeUInt32LE(directory.length,12)
    end.writeUInt32LE(offset,16)
    yield end
  }
  return {length,stream:()=>Readable.from(generate(),{objectMode:false})}
}

