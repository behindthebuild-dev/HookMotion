import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {boardUrl,importBoard,planDialogue} from './videoagents.mjs'

const fixture=JSON.parse(readFileSync(new URL('./films/videoagents-board.example.json',import.meta.url),'utf8'))

test('VideoAgents board import preserves final and draft cut boundaries',()=>{
  const {story,index}=importBoard(fixture)
  assert.equal(index.frames,150)
  assert.deepEqual(index.shots.map(({cut,timing,startFrame,endFrame})=>[cut,timing,startFrame,endFrame]),
    [['sh001','final',0,72],['S01-02','draft',72,150]])
  assert.equal(index.shots[0].dialogue[0].speaker,'Courier')
  assert.deepEqual(story.captions.map(({start,end})=>[start,end]),[[0,2.4],[2.4,5]])
  assert.equal(story.audio,undefined)
})

test('preserves final splits and rejects invalid cut timing',()=>{
  const board=structuredClone(fixture)
  board.scenes[0].shots[0].final.push({shot_id:'sh002',duration_s:1.1})
  assert.deepEqual(importBoard(board).index.shots.map(row=>row.cut),['sh001','sh002','S01-02'])
  board.scenes[0].shots[0].final[1].duration_s=0
  assert.throws(()=>importBoard(board),/duration/)
  assert.throws(()=>importBoard({scenes:[]}),/no scenes/)
})

test('live API addresses only the selected local VideoAgents port',()=>{
  assert.equal(boardUrl('8630','my-project','ep01'),'http://127.0.0.1:8630/api/v1/projects/my-project/previews/board?ep=ep01')
  assert.throws(()=>boardUrl('8630','../project','ep01'),/slugs/)
  assert.throws(()=>boardUrl('8630@host','project','ep01'),/port/)
})

test('dialogue is positioned inside its selected cut with the matching script line',()=>{
  const {index}=importBoard(fixture)
  const cue={cut:'sh001',line:1,at:.25,duration:1.4,file:'courier.flac'}
  const [line]=planDialogue({cues:[cue]},index)
  assert.equal(line.start,.25)
  assert.equal(line.text,index.shots[0].dialogue[0].text)
  assert.throws(()=>planDialogue({cues:[{...cue,at:2}]},index),/must fit/)
  assert.throws(()=>planDialogue({cues:[cue,cue]},index),/duplicates/)
  assert.throws(()=>planDialogue({cues:[{...cue,line:2}]},index),/line number/)
})
