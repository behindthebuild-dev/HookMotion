import assert from 'node:assert/strict'
import test from 'node:test'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {access} from 'node:fs/promises'
import {search,styleSpec} from './catalog.mjs'
import {readcheck,validateStory} from './compose.mjs'
import {loadStage} from './native.mjs'
import example from './example.json' with {type:'json'}

test('all eight catalog collections have local demos and guides',async()=>{
  const catalog=search()
  assert.equal(catalog.length,133)
  assert.equal(new Set(catalog.map(s=>s.id)).size,catalog.length)
  assert.equal(new Set(catalog.map(s=>s.station)).size,8)
  for(const style of catalog){
    const dir=new URL('./vendor/styles/'+style.id+'/',import.meta.url)
    await access(new URL('STYLE.md',dir))
    await access(new URL('demo/index.html',dir))
  }
  assert.equal(styleSpec('3d-globe-network').duration,24)
})

test('scene timeline, aspect and safe text checks',async()=>{
  assert.equal(validateStory(example).frames,270)
  for(const aspect of ['16:9','9:16']){
    const stage=await loadStage('infographics-flat-motion',aspect)
    assert.equal(stage.W,aspect==='16:9'?1920:1080)
    stage.seekTo(stage.meta.duration*.48)
    assert.ok(stage.frameTexts.length>0)
  }
  assert.deepEqual(readcheck({width:100,height:100,texts:[
    {text:'Title',x0:71,y0:23,x1:105,y1:47,alpha:1}
  ],obstacles:[]}),['Clipped: Title'])
})

test('MCP serves the catalog, guide and app resource',()=>{
  const requests=[
    ['initialize',{protocolVersion:'2025-03-26'}],
    ['tools/list',{}],
    ['tools/call',{name:'list_explainer_styles',arguments:{}}],
    ['tools/call',{name:'get_style_spec',arguments:{styleId:'3d-globe-network'}}],
    ['resources/read',{uri:'ui://explainer-video/studio.html'}]
  ]
  const run=spawnSync(process.execPath,[fileURLToPath(new URL('./vendor/core/mcp/server.mjs',import.meta.url))],{
    input:requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})).join('\n')+'\n',
    encoding:'utf8',maxBuffer:4*1024*1024
  })
  assert.equal(run.status,0,run.stderr)
  const replies=run.stdout.trim().split('\n').map(line=>JSON.parse(line).result)
  assert.ok(replies[0].serverInfo)
  assert.equal(replies[1].tools.length,3)
  assert.equal(replies[2].structuredContent.styles.length,133)
  assert.match(replies[3].structuredContent.styleMd,/3D/i)
  assert.ok(replies[4].contents[0].text.includes('<html'))
})
