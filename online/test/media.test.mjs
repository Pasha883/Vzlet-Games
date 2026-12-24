import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {builtin,normalizeTemplate,drawnGame} from '../cabinet.mjs'
import {create,move,view,expire} from '../engine.mjs'
import {bank} from '../questions.mjs'
import {assets} from '../content/assets.mjs'
import {createHash} from 'node:crypto'

test('Музыкальные записи проходят через банк, редактор и генератор без замены треков',()=>{
  const hashes=new Set()
  for(let n=3;n<=7;n++){
    const pack=builtin('music',false,String(n))
    const cards=normalizeTemplate(pack).questions
    assert.equal(cards.length,8)
    assert.deepEqual(drawnGame('music',[cards.map(c=>c.track)]).questions,cards)
    for(const card of cards){
      assert.deepEqual(bank.music[card.track].audio,card.audio)
      const {recording}=card.audio
      assert.match(recording,/^t\d{2}$/)
      const file=readFileSync(new URL('../public/media/'+recording+'.mp3',import.meta.url))
      assert.ok(file.length>=159000&&file.length<162000)
      hashes.add(createHash('sha256').update(file).digest('hex'))
    }
    const r=create('123456','music',null,normalizeTemplate(pack))
    const key=move(r,'',{action:'join',name:'А'})
    move(r,r.host,{action:'start',turn:r.turn,seconds:10})
    for(const id of [key,'']){
      const {current}=view(r,id)
      assert.equal(current.recording,true)
      assert.equal(current.a,undefined)
      assert.equal(current.audio,undefined)
    }
    assert.deepEqual(view(r,r.host).current.audio,cards[0].audio)
  }
  assert.equal(hashes.size,40)
})

test('Два медиатура, все файлы на месте, редактор и случайная подборка сохраняют вложения',()=>{
  const keys=new Set()
  for(const n of [23,24]){
    const pack=builtin('board',false,String(n))
    const {questions}=normalizeTemplate(pack)
    const ids=bank.board.flatMap((q,i)=>q.round===n?[i]:[])
    assert.deepEqual(drawnGame('board',[ids]).questions,questions)
    assert.equal(questions.filter(t=>t.picture).length,9)
    assert.equal(questions.filter(t=>t.audio?.recording).length,9)
    for(const card of questions){
      assert.ok(!keys.has(card.media))
      keys.add(card.media)
      const file=id=>readFileSync(new URL('../public/media/'+id,import.meta.url))
      if(card.picture){
        const {id,open,zone:[x,y,w,h]}=card.picture
        assert.equal(id,card.media)
        assert.ok(x>=0&&y>=0&&w>0&&h>0&&x+w<=100&&y+h<=100)
        const masked=file(id+'.webp'),original=file(open+'.webp')
        for(const buffer of [masked,original])assert.equal(buffer.toString('ascii',8,12),'WEBP')
        assert.ok(!masked.equals(original))
      }else{
        assert.equal(card.audio.recording,card.media)
        assert.ok(file(card.media+'.mp3').length>3000)
      }
    }
  }
  assert.equal(keys.size,Object.keys(assets).length)
})
test('Редактор принимает только ключи из банка и не доверяет присланным ссылкам',()=>{
  const pack=builtin('board',false,'23')
  const [card]=pack.questions
  const save=changes=>normalizeTemplate({...pack,questions:[{...card,...changes}]}).questions[0]
  assert.throws(()=>save({media:'../etc'}))
  assert.throws(()=>save({media:'constructor'}))
  assert.throws(()=>save({track:1}))
  assert.deepEqual(save({picture:{open:'bad'}}).picture,card.picture)
  assert.deepEqual(save({media:'s01',audio:{recording:'bad'}}).audio,{recording:'s01'})
})
test('До показа ответа доступна только закрытая картинка, при переигровке она закрывается снова',()=>{
  const pack=builtin('board',false,'23')
  const r=create('123456','board',null,normalizeTemplate(pack))
  const act=(action,id)=>move(r,r.host,{turn:r.turn,action,id})
  const a=move(r,'',{action:'join',name:'А'})
  const b=move(r,'',{action:'join',name:'Б'})
  move(r,r.host,{action:'start',turn:r.turn,seconds:20})
  const hidden=()=>{
    for(const key of ['',a,b,r.host]){
      const state=view(r,key)
      assert.equal(state.current.picture.id,'p01')
      assert.ok(!JSON.stringify(state).includes(pack.questions[0].picture.open))
    }
  }
  act('pick',0)
  assert.equal(view(r,a).current,undefined)
  expire(r,r.current.until);hidden()
  act('buzz',0);hidden()
  act('wrong');hidden()
  act('buzz',1);act('right')
  for(const key of ['',a,b,r.host])assert.equal(view(r,key).current.picture.open,pack.questions[0].picture.open)
  act('redo');hidden()
  act('cancel');act('pick',3);expire(r,r.current.until)
  assert.ok(view(r,'').current.recording)
  assert.equal(view(r,r.host).current.audio.recording,'s01')
  assert.equal(view(r,a).current.audio,undefined)
})
