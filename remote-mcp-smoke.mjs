import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile} from 'node:fs/promises'
import {setTimeout} from 'node:timers/promises'
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'

const endpoint=new URL(process.argv[2]??'http://127.0.0.1:8787/mcp')
const reference=process.argv[3]
const client=new Client({name:'hookmotion-render-check',version:'0.1.0'})
await client.connect(new StreamableHTTPClientTransport(endpoint))
try{
  const {tools}=await client.listTools()
  assert.deepEqual(tools.map(tool=>tool.name).sort(),['paper_lantern_status','render_paper_lantern'])
  async function call(name){
    const result=await client.callTool({name,arguments:{}})
    assert.ok(!result.isError,JSON.stringify(result.content))
    return result.structuredContent
  }
  let state=await call('render_paper_lantern')
  const end=Date.now()+240000
  while(state.status==='rendering'&&Date.now()<end){
    await setTimeout(2000)
    state=await call('paper_lantern_status')
  }
  assert.equal(state.status,'ready')
  assert.equal(state.seconds,48)
  assert.equal(state.frames,1440)
  assert.equal(new URL(state.previewUrl).origin,endpoint.origin)
  const response=await fetch(state.previewUrl)
  assert.ok(response.ok)
  assert.match(response.headers.get('content-type')??'',/^video\/mp4/)
  const digest=createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex')
  assert.equal(digest,state.sha256)
  if(reference)assert.equal(digest,createHash('sha256').update(await readFile(reference)).digest('hex'))
  assert.deepEqual(await call('render_paper_lantern'),state)
  console.log(JSON.stringify(state))
}finally{
  await client.close()
}
