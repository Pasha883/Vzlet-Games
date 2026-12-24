import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {schema,invite} from './auth.mjs'

const dir=process.env.GAMES_DATA||fileURLToPath(new URL('./data/',import.meta.url))
mkdirSync(dir,{recursive:true})
const db=new DatabaseSync(join(dir,'games.sqlite'))
schema(db)
const prehashed=process.argv[2]==='--hash'
if(prehashed&&!process.argv[3])throw Error('Нужен хеш кода')
const result=invite(db,null,prehashed?process.argv[3]:null)
console.log('Приглашение администратора №'+result.id+' до '+new Date(result.expires).toISOString())
if(result.code)console.log(result.code)
db.close()
