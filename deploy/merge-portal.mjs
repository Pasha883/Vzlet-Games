import {initLibrary} from '../library.mjs'

// One-time import for the existing .online installation. The .ru accounts,
// room history, templates, invitation codes and active sessions stay in place.
export function mergePortal(target,source,{verifyOnly=false}={}){
  source.exec('BEGIN')
  try{
    for(const table of ['rooms','templates','assets']){
      if(source.prepare('SELECT 1 FROM '+table+' LIMIT 1').get())throw Error('Additional migration required: '+table)
    }
    const users=source.prepare('SELECT login,admin FROM curators').all()
    if(users.length!==1||!users[0].admin||
      !target.prepare('SELECT 1 FROM curators WHERE login=? AND admin=1').get(users[0].login))
      throw Error('Review portal accounts before import')
    if(source.prepare('SELECT 1 FROM invitations WHERE revoked IS NULL AND used IS NULL AND expires>?').get(Date.now()))
      throw Error('Pending portal invitations')
    const columns='id,kind,title,description,parent,url,cover,attachment,updated,version'
    const entries=source.prepare('SELECT '+columns+' FROM entries ORDER BY id').all()
    if(entries.some(e=>e.cover||e.attachment))throw Error('Files need migration')
    target.exec(verifyOnly?'BEGIN':'BEGIN IMMEDIATE')
    try{
      if(!verifyOnly){
        initLibrary(target)
        target.exec('PRAGMA defer_foreign_keys=ON')
      }
      const get=target.prepare('SELECT '+columns+' FROM entries WHERE id=?')
      const insert=verifyOnly?null:target.prepare('INSERT INTO entries('+columns+') VALUES(?,?,?,?,?,?,?,?,?,?)')
      let added=0
      for(const row of entries){
        const prior=get.get(row.id)
        if(prior||verifyOnly){
          if(JSON.stringify(prior)!==JSON.stringify(row))throw Error('Portal entry mismatch: '+row.id)
        }else{
          insert.run(...Object.values(row))
          added++
        }
      }
      if(target.prepare('PRAGMA foreign_key_check(entries)').get())throw Error('Invalid folder reference')
      target.exec('COMMIT')
      return {checked:entries.length,added}
    }catch(error){
      target.exec('ROLLBACK')
      throw error
    }
  }finally{source.exec('ROLLBACK')}
}

