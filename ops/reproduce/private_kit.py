"""Create an ignored local checklist and two offline inboxes. No platform activity."""
import hashlib
import json
from pathlib import Path
import sys
import tempfile
from prepare import build
from replay import ROOT, require
from verify_download import verify


def receive(inbox):
    require(inbox.name in ('development','submission'), 'Unknown inbox')
    notebooks=list(inbox.glob('*.ipynb'))
    require(len(notebooks)==1, '请只放一份运行后的 Notebook。')
    final=inbox.name=='submission'
    folder='pawrelay-run' if final else 'pawrelay-dev-check'
    require((inbox/folder).is_dir(), '缺少解压后的 '+folder+' 文件夹。')
    return verify(notebooks[0],inbox/folder,final)


def create():
    local=ROOT/'local-run'
    local.mkdir(mode=0o700,exist_ok=True)
    require(local.resolve()==local,'Unexpected local directory')
    kit=Path(tempfile.mkdtemp(prefix='Kaggle-private-',dir=local))
    for name in ['development','submission']:
        (kit/name).mkdir(mode=0o700)
        launcher=kit/('核对演练结果.command' if name=='development' else '核对正式结果.command')
        launcher.write_text('''#!/bin/zsh
cd -- "${0:A:h}" || exit 1
python3 -B ../../ops/reproduce/private_kit.py '''+name+'''
status_code=$?
if [[ -t 0 ]]; then read -r "?按回车键关闭窗口。"; fi
exit "$status_code"
''')
        launcher.chmod(0o700)
    (kit/'Dev-only.ipynb').write_text(json.dumps(build(),ensure_ascii=False,indent=1)+'\n')
    (kit/'先读我.md').write_text("""# Kaggle 私人复现台

本目录只能在原项目 local-run 下使用。不要上传目录、脚本、结果或数据集。以下外部步骤仅在资格、授权和历史 AI 使用边界确认后进行。

1. **先演练**。在新的私有 CPU 会话中关闭联网，只挂载比赛允许的 Adoption Prediction 数据。只导入 Dev-only.ipynb，运行全部七个代码单元。此文件不评估留出集，不可附到参赛稿。若显示 REVIEW 或任何错误，先停止并保留差异。
2. **下载再核对**。把运行后保留输出的 ipynb 和解压出的 pawrelay-dev-check 文件夹一起放入 development。双击“核对演练结果”。工具在本机只读校验，不运行下载的代码。不要把本地空白演练本当作运行结果。
3. **正式版单独处理**。仅在演练一致、另获明确授权后，在另一个干净会话使用原项目 ml/pawrelay.ipynb。它默认包含留出评估，不用于调参。把运行后的 ipynb 和 pawrelay-run 文件夹放入 submission，双击“核对正式结果”。不要把结果覆盖到原项目中。

两个结果文件夹里直接包含 export 和 report。每个收件目录只放一个 ipynb。exact 表示对应 JSON 字节相同且通过本地检查。review 表示格式或软件环境不同，需人工复核。drift 或拒绝时停止。工具无法验证文件来自何处、账号或公开可访问性。另核平台运行记录与版本。核对完成后请保留原件，切勿将含私人文件的目录整体上传。
""")
    manifest=''.join(hashlib.sha256(p.read_bytes()).hexdigest()+'  '+p.name+'\n'
                     for p in sorted(kit.iterdir()) if p.is_file())
    (kit/'SHA256SUMS').write_text(manifest)
    return kit


if __name__=='__main__':
    if len(sys.argv)==1:
        print(create())
    elif len(sys.argv)==2 and sys.argv[1] in ('submission','development'):
        try:
            result=receive(Path.cwd()/sys.argv[1])
        except (ValueError, KeyError, TypeError, IndexError, AttributeError, OSError, RecursionError):
            sys.exit('未通过。检查先读我中的模式、目录、代码和输出要求。请勿继续公开。')
        print(json.dumps(result,indent=2))
        print({'exact':'本地文件一致。仍需核对平台运行记录。','review':'格式或环境差异，请人工复核。','drift':'结果有差异，请停止。'}[result['status']])
        sys.exit({'exact':0,'review':2,'drift':1}[result['status']])
    else:
        sys.exit('Use no arguments to create a private kit.')
