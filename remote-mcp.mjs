import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtemp, readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import express from 'express'
import {McpServer} from '@modelcontextprotocol/sdk/server/mcp.js'
import {StreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/streamableHttp.js'

const port=Number(process.env.PORT??8787)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('PORT must be a valid TCP port')
const base=new URL(process.env.HOOKMOTION_PUBLIC_URL??'http://127.0.0.1:'+port)
if(base.href!==base.origin+'/'||
  (base.protocol!=='https:'&&!(base.protocol==='http:'&&base.hostname==='127.0.0.1'))){
  throw Error('HOOKMOTION_PUBLIC_URL must be an HTTPS origin or the local loopback URL')
}

const root=fileURLToPath(new URL('.',import.meta.url))
const output=await mkdtemp(join(tmpdir(),'hookmotion-remote-'))
const preview=join(output,'Paper-Lantern-Preview.mp4')
let job={status:'idle',seconds:48}
const snapshot=()=>({...job})

function render(){
  if(job.status!=='idle')return snapshot()
  job={status:'rendering',seconds:48}
  const child=spawn(process.execPath,[join(root,'paper-lantern.mjs'),output],{cwd:root,stdio:'ignore',windowsHide:true})
  const failed=()=>{job={status:'failed',seconds:48,message:'Render failed on the worker.'}}
  child.once('error',failed)
  child.once('exit',async code=>{
    if(code!==0){failed();return}
    try{
      const sha256=createHash('sha256').update(await readFile(preview)).digest('hex')
      job={status:'ready',seconds:48,frames:1440,sha256,previewUrl:new URL('/preview.mp4',base).href}
    }catch{failed()}
  })
  return snapshot()
}

const result=data=>({structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]})
function makeServer(){
  const server=new McpServer({name:'hookmotion-paper-lantern',version:'0.1.0'})
  server.registerTool('render_paper_lantern',{
    description:'Start or reuse the one public 48-second Paper Lantern render with Burmese dialogue, music and effects. Poll paper_lantern_status for the preview URL.',
    annotations:{readOnlyHint:false,destructiveHint:false,idempotentHint:true,openWorldHint:false}
  },()=>result(render()))
  server.registerTool('paper_lantern_status',{
    description:'Read the Paper Lantern render status and obtain its HTTPS preview URL and SHA-256 when ready.',
    annotations:{readOnlyHint:true,openWorldHint:false}
  },()=>result(snapshot()))
  return server
}

const app=express()
app.disable('x-powered-by')
app.use((req,res,next)=>{
  const localHost='127.0.0.1:'+port
  if(![base.host,localHost].includes(req.get('host'))||
    (req.get('origin')&&![base.origin,'http://'+localHost].includes(req.get('origin')))){
    return res.sendStatus(403)
  }
  next()
})
app.get('/preview.mp4',(_req,res)=>{
  if(job.status!=='ready')return res.sendStatus(404)
  res.sendFile(preview)
})
app.post('/mcp',express.json({limit:'16kb'}),async(req,res)=>{
  const server=makeServer()
  const transport=new StreamableHTTPServerTransport({sessionIdGenerator:undefined,enableJsonResponse:true})
  res.once('close',()=>{void server.close()})
  try{
    await server.connect(transport)
    await transport.handleRequest(req,res,req.body)
  }catch{
    if(!res.headersSent)res.status(500).json({jsonrpc:'2.0',error:{code:-32603,message:'MCP request failed'},id:null})
  }
})
app.all('/mcp',(_req,res)=>res.set('Allow','POST').sendStatus(405))
app.listen(port,'127.0.0.1',()=>console.log('Paper Lantern MCP listening at '+new URL('/mcp',base).href))
