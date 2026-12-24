import {DatabaseSync} from 'node:sqlite'
import {writeFileSync,renameSync} from 'node:fs'
import {completed} from './activities.mjs'

// A separate timer reads the source in read-only mode. The web service sees only the resulting JSON.
const [src,dest]=process.argv.slice(2)
if(!src||!dest||!dest.endsWith('.json'))throw Error('Нужны пути к базе игр и выгрузке JSON.')
const source=new DatabaseSync(src,{readOnly:true,timeout:1500})
try{
  source.exec('PRAGMA query_only=ON')
  const events=completed(source,'ru')
  const temp=dest+'.tmp'
  writeFileSync(temp,JSON.stringify({updated:Date.now(),events}),{mode:0o640})
  renameSync(temp,dest)
  console.log('Обновлено мероприятий:',events.length)
}finally{source.close()}
