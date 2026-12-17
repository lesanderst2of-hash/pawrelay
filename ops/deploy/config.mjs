// Offline checks only. Reading the directory never opens the ledger or contacts the host.
import {accessSync,constants,lstatSync,realpathSync} from 'node:fs'
import {isAbsolute,resolve,sep} from 'node:path'
import {pathToFileURL} from 'node:url'
import {isIP} from 'node:net'

export function checkConfig(env,root){
  const {PAW_PUBLIC_ORIGIN:origin,PAW_USAGE:mode,PAW_DATA:data,PORT:port}=env
  if(env.PAW_LAN_ORIGIN || !['demo','trial'].includes(mode))throw Error('Use demo or trial mode without a LAN override.')
  if(!/^[1-9]\d{0,4}$/.test(port)||Number(port)>65535)throw Error('Check the port.')
  let u
  try{u=new URL(origin)}catch{throw Error('Supply the authorized HTTPS origin.')}
  const host=u.hostname
  const reserved=/(^|\.)(example\.(com|org|net)|invalid|test|localhost|example|local)$/
  if(u.origin!==origin || u.protocol!=='https:' || u.port || isIP(host) || !host.includes('.') ||
     reserved.test(host) || !host.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x)))
    throw Error('Replace the placeholder with the exact authorized HTTPS origin on port 443.')
  if(!data||!isAbsolute(data)||resolve(data)!==data||data==='/'||data===root||data.startsWith(root+sep))
    throw Error('Use a separate absolute persistent data directory.')
  try{
    if(realpathSync(data)!==data || !lstatSync(data).isDirectory())throw Error()
    accessSync(data,constants.R_OK|constants.W_OK|constants.X_OK)
  }catch{throw Error('Check persistent mount, ownership and directory permissions.')}
  return host
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  try{console.log(checkConfig(process.env,realpathSync(process.cwd())))}
  catch(e){console.error(e.message);process.exitCode=1}
}
