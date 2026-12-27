import re,subprocess,os,tempfile
s=open(os.path.dirname(os.path.abspath(__file__))+'/../index.html').read()
for i,m in enumerate(re.finditer(r'<script>([\s\S]*?)</script>',s)):
    f=tempfile.mktemp('.js');open(f,'w').write(m[1]);r=subprocess.run(['node','--check',f],capture_output=True,text=True);os.remove(f)
    if r.returncode:print(i,r.stderr[:700])
