"""Build the embedded model or import a compatible pair of exported pages."""
import base64, gzip, re, subprocess, sys
from pathlib import Path
if len(sys.argv) != 2:
    raise SystemExit('Usage: python tools/prepare.py --model | EXPORT_DIRECTORY')
root=Path(__file__).resolve().parents[1]
output=root/'app/src/main/assets/site'
source=None if sys.argv[1]=='--model' else Path(sys.argv[1])
output.mkdir(exist_ok=True,parents=True)
def save(name,html):
    assert html.lower().startswith('<!doctype html>') and 'type="password"' not in html
    (output/(name+'.html.gz')).write_bytes(gzip.compress(html.encode(),compresslevel=9,mtime=0))
def shrink(m):
    # Keep small JPEGs and use WebP only for textures that actually shrink.
    if len(m[0]) < 265000:
        return m[0]
    img=base64.b64decode(m[1],validate=True)
    data=subprocess.run(['ffmpeg','-v','error','-threads','2','-i','pipe:0','-frames:v','1',
        '-c:v','libwebp','-quality','92','-compression_level','5','-f','webp','pipe:1'],
        input=img,stdout=subprocess.PIPE,check=True).stdout
    if not data.startswith(b'RIFF') or data[8:12]!=b'WEBP':
        raise ValueError('Invalid WebP output')
    return m[0] if len(data)>=len(img) else 'data:image/webp;base64,'+base64.b64encode(data).decode()

if source is None:
    subprocess.run(['node','build.js'],cwd=root/'model',check=True)
    html=(root/'model/web/index.html').read_text(encoding='utf-8')
    html=re.sub(r'data:image/jpeg;base64,([A-Za-z0-9+/=]+)',shrink,html)
    buttons='<div class="formFoot"><button id="comparison">厨房改动对比</button><button id="signout">回到客厅</button></div>'
    html=html.replace('<h3>按实拍重建',buttons+'<h3>按实拍重建',1)
    assert 'id="comparison"' in html and (output/'compare.html.gz').is_file()
    html=html[:html.rindex('</body>')]+'<script>\n'
else:
    html=gzip.decompress((source/'index.gz').read_bytes()).decode()
    html=html[:html.index("document.getElementById('comparison').onclick=")]
assert html.count('data-file="data:image') in ((18,) if source is None else (15,18))
html=html.replace('退出访问','回到客厅').replace('此浏览器无法启动三维漫游，请开启 WebGL 2 和硬件加速。','三维模式需要 WebGL 2，请更新系统 WebView。')
html=html.replace('拖动画面环视，用左下角摇杆、WASD 或方向键移动。按 Q / E 转向，按 V 切换人称，按 R 回到起点。下方地点可以直接跳转。','用一根手指拖动画面环视，按住左下角摇杆移动。点「全部空间」可跳转到房间。用系统返回键关闭弹窗。')
html=html.replace('按实拍重建 · 尺寸待校准','离线版 · 按实拍重建')
html=html.replace('<script>',"""<script>if(!Object.hasOwn)Object.hasOwn=function(o,k){return Object.prototype.hasOwnProperty.call(o,k)};</script><script>""",1)
html += """
document.getElementById('comparison').onclick=()=>{
 document.getElementById('help').close()
 const d=document.getElementById('comparePage')
 d.querySelector('iframe').src='/compare.html'
 d.showModal()
}
document.getElementById('signout').onclick=()=>{
 document.getElementById('help').close()
 document.getElementById('reset').click()
}
</script>
<dialog id="comparePage" aria-label="厨房改动对比" style="width:100vw;height:100%;max-width:100%;max-height:100%;padding:0;border:0;border-radius:0;background:#f6f4ee">
<button data-close onclick="this.parentElement.close()" style="color:#493529;padding:0 18px;height:42px;text-align:left;width:100%;font-size:15px">‹　返回漫游</button>
<iframe title="冰箱旁白墙改动" style="display:block;width:100%;height:calc(100% - 42px);border:0"></iframe></dialog>
</body></html>"""
save('index',html)
if source is not None:
    save('compare',gzip.decompress((source/'compare.gz').read_bytes()).decode())
