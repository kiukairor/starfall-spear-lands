import sys,re,os
# Game folder: set STARFALL_ROOT, or run this script from <game>/versions/tests.
base=os.environ.get('STARFALL_ROOT') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))
if not os.path.exists(os.path.join(base,'index.html')): sys.exit('make.py: set STARFALL_ROOT to the game folder')
root='file://'+base.rstrip('/')+'/'
src=open(os.path.join(base,'index.html')).read()
src=src.replace('href="style.css"','href="'+root+'style.css"')
src=re.sub(r'src="(vendor|js|assets)/', lambda m:'src="'+root+m.group(1)+'/', src)
for name in sys.argv[1:]:
    page=src.replace('</body>','<script>window.onerror=(m,s,l,c,e)=>{(window.__errs=window.__errs||[]).push(m+" @"+(s||"").split("/").pop()+":"+l)};</script>\n<script src="file:///tmp/starfall-test/%s.js"></script>\n</body>'%name)
    # error hook must be before game scripts
    page=page.replace('<script src="'+root+'vendor/three.min.js"></script>','<script>window.AudioContext=undefined;window.webkitAudioContext=undefined;window.__errs=[];window.onerror=(m,s,l)=>{window.__errs.push(m+" @"+(s||"").split("/").pop()+":"+l)};</script>\n<script src="'+root+'vendor/three.min.js"></script>')
    open('/tmp/starfall-test/%s.html'%name,'w').write(page)
