// Run only from the working Git checkout. Output is a private staging folder, never an upload.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,lstatSync,mkdirSync,mkdtempSync,readFileSync,realpathSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {compose} from './links.mjs'

const root=realpathSync(fileURLToPath(new URL('../../../',import.meta.url)))
const local=join(root,'local-run')
mkdirSync(local,{recursive:true,mode:0o700})
assert.equal(realpathSync(local),local)
const blank={app:'',repo:'',notebook:'',video:''}
const input=join(local,'entry-links.json')
let links=blank
if(existsSync(input)){
  assert.ok(lstatSync(input).isFile()&&lstatSync(input).size<4096,'Use a small regular JSON file')
  try{links=JSON.parse(readFileSync(input,'utf8'))}catch{throw Error('Invalid JSON in local link file')}
}
const src=file=>readFileSync(join(root,file))
const md=file=>src('submission/'+file).toString()
const result=compose(md('writeup.md'),links)
if(result.invalid.length)throw Error('Use canonical public page URLs for '+result.invalid.join(', '))
if(process.argv.includes('--require-links')&&!result.linked)throw Error('Public links missing for '+result.missing.join(', '))
execFileSync(process.execPath,['ops/pack-public.mjs'],{cwd:root,stdio:'inherit'})
const archive='PawRelay-v'+JSON.parse(src('package.json')).version+'-public.zip'
const pkg=src('local-run/release/'+archive)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(src('local-run/release/'+archive+'.sha256').toString().trim(),sha(pkg)+'  '+archive)
const dest=mkdtempSync(join(local,'Kaggle-review-'))
const list=[]
function put(file,data){
  const path=join(dest,file)
  mkdirSync(dirname(path),{recursive:true,mode:0o700})
  writeFileSync(path,data,{mode:0o600,flag:'wx'})
  list.push(sha(data)+'  '+file)
}
const gallery=md('gallery.md')
const chapters=gallery.split('## Chapters\n')[1].split('## Gallery order')[0].trim().replace(/\n\n/g,'\n')
const videoText=gallery.split('## Video description\n')[1].split('## Chapters')[0].trim()
const title=md('writeup.md').split('\n')[0].replace(/^# /,'')
put('01-Writeup/title.txt',title+'\n')
put('01-Writeup/'+(result.linked?'Review-linked.md':'Draft-missing-links.md'),result.linked||md('writeup.md'))
const captions=[]
for(const [,num,label,name,caption] of gallery.matchAll(/^(\d+)\. \[([^\]]+)\]\(([^)]+)\) — (.+)$/gm)){
  const target='0'+num+'-'+name.split('/').at(-1)
  assert.match(target,/^0[1-9]-[a-z0-9-]+\.png$/)
  put('02-Gallery/'+target,src('submission/'+name))
  captions.push(target+'  '+label+'\n'+caption)
}
assert.equal(captions.length,9)
put('02-Gallery/captions.txt',captions.join('\n\n')+'\n')
for(const ext of ['mp4','srt'])put('03-YouTube/PawRelay.'+ext,src('submission/PawRelay.'+ext))
put('03-YouTube/description.txt',videoText+'\n\n'+chapters+'\n')
put('04-Notebook/pawrelay.ipynb',src('ml/pawrelay.ipynb'))
put('05-Repository/'+archive,pkg)
put('06-Shelter-review/PawRelay-shelter-brief.pdf',src('submission/PawRelay-shelter-brief.pdf'))
put('06-Shelter-review/partner.html',src('submission/partner.html'))
put('06-Shelter-review/economics.md',md('economics.md')
  .replace('[Open the comparison](judge.html#additional) · [Check the model and payment walk-through](judge.html)', 'Extract the source ZIP and open submission/judge.html → Added value.')
  .replace('[local container run](../ops/deploy/docker-benchmark.json)','local container run (ops/deploy/docker-benchmark.json in the source ZIP)'))
put('links-template.json',JSON.stringify(blank,null,2)+'\n')
put('status.json',JSON.stringify({state:'LOCAL_REVIEW_ONLY',words:result.words,missingLinks:result.missing,
  checkedReachability:false,verifiedKaggleExecution:false,verifiedEligibility:false,submitted:false,
  sourceArchiveSha256:sha(pkg)},null,2)+'\n')
put('00-先读我.md',`# PawRelay 私人参赛准备目录

本机核对用，尚未提交。不要将整个目录、Git 历史、交接记录、原始数据或凭据上传。当前正文 ${result.words} 词，按空白分词。链接待补项为 ${result.missing.join('、')||'无，尚未验收可访问性'}。线上运行、账号资格、材料授权、匿名访问与平台回执均须另核。

1. 先核对个人资格、团队信息、AI 使用与素材许可。仅在明确授权后启动外部流程。
2. 04-Notebook 里只有已执行的正式 Notebook，本机运行不能代替 Kaggle。使用授权竞赛输入验证干净运行，检查输出、七个代码单元和模型结果。公开版本附到 Project Files，严禁附加私有数据集、演练本或凭据。
3. 05-Repository 里的干净源码包供检查。若获准公开，解压后用干净目录建立公开仓库，单独部署供评委测试新输入的 HTTPS 演示。不要把 ZIP 当作在线入口。复核 Fig 月龄变化、两会话补齐与退款。保持链接在线至评审结束。
4. 03-YouTube 中的 168 秒实录、英文字幕和分章说明供获准后发布。02-Gallery 按编号首张封面、其余截图与对应图注。Media Gallery 还需加入可匿名观看的 YouTube 链接。06-Shelter-review 仅作补充演练，不代表真实合作。
5. 从 links-template.json 复制四个字段到项目根下 local-run/entry-links.json，填写已获批的公开页面。app 为可操作演示，repo 为仓库首页，notebook 为公开 Notebook，video 为视频。无需账号、密钥或查询令牌。然后在原项目运行 node ops/judging/entry/prepare.mjs --require-links 生成新目录。格式通过不说明链接可达。
6. 01-Writeup 的 title.txt 用于标题，正文首行重复标题可在 Kaggle 编辑器中删掉。核对字数、图片、视频与四个实际链接，在未登录窗口逐项打开。仅在本人确认后提交一份并核对平台状态，草稿不参与评审。将回执保存在私人位置。

[比赛要求](https://www.kaggle.com/competitions/petfinder-ai-fur-good/overview) · [正式规则](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules)
`)
writeFileSync(join(dest,'SHA256SUMS'),list.join('\n')+'\n',{mode:0o600,flag:'wx'})
for(const line of list)assert.equal(sha(readFileSync(join(dest,line.slice(66)))),line.slice(0,64))
console.log('Private staging only ·',list.length,'verified files · missing public links:',result.missing.length)
console.log(dest)
