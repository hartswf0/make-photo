"""Take edits that someone made straight in ../index.html back into the source.
   python3 adopt.py OLD_SRC_DIR OLD_PAGE NEW_PAGE   (old source builds exactly the old page)
Files of the game's own closure are merged one by one; everything before them goes to yard_edits.json, which build.py applies last."""
import sys,re,os,json,subprocess,tempfile,difflib
HERE=os.path.dirname(os.path.abspath(__file__))+'/'
OLD,OP,NP=sys.argv[1]+'/',open(sys.argv[2]).read(),open(sys.argv[3]).read()
names=re.findall(r"open\(M\+'([\w.]+\.js)'\)\.read\(\)",open(OLD+'build.py').read());S={n:open(OLD+n).read() for n in names}
S['head.js']=S['head.js'].replace('/*EDITION*/{}',open(OLD+'edition.json').read().strip())
# the build quiets some sounds after joining the files, so take each file as it stands in the old page
p=0;st=[]
for n in names:p=OP.index(S[n][:90],p);st.append(p);p+=len(S[n])//2
e=OP.index(S[names[-1]][-200:],st[-1])+200;a=st[0];tail_=OP[e:];S={n:OP[st[i]:(st+[e])[i+1]] for i,n in enumerate(names)}
cut=lambda t:re.sub(r'([;{},()])',lambda m:m[1]+'\x01\n',t).split('\n')
join=lambda L:'\n'.join(L).replace('\x01\n','').replace('\x01','')
def merge(base,mine,new):
    f=[]
    for t in(mine,base,new):
        p=tempfile.mktemp();open(p,'w').write('\n'.join(cut(t)));f.append(p)
    r=subprocess.run(['git','merge-file','-p','--diff3',*f],capture_output=True,text=True);return join(r.stdout.split('\n')),r.returncode
# where does each file begin in the new page: line it up by its text
O,N=OP.split('\n'),NP.split('\n');sm=difflib.SequenceMatcher(None,O,N,autojunk=False);mp={}
for i,j,n in sm.get_matching_blocks():
    for k in range(n):mp[i+k]=j+k
starts=[];pos=a
for n in names:starts.append(pos);pos+=len(S[n])
ln=lambda p:OP.count('\n',0,p)
def here(p):
    l=ln(p);k=l
    while k not in mp:k+=1
    q=sum(len(x)+1 for x in N[:mp[k]]);return q if k==l else q  # a file always starts a line
B=[here(p) for p in starts]+[len(NP)-len(tail_)];assert NP.endswith(tail_),'the page changed after the game too'
bad=0
for i,n in enumerate(names):
    new=NP[B[i]:B[i+1]]
    if new==S[n]:continue
    m,c=merge(S[n],open(HERE+n).read() if n!='head.js' else open(HERE+n).read().replace('/*EDITION*/{}',open(HERE+'edition.json').read().strip()),new);bad+=c
    if n=='head.js':m=m.replace(open(HERE+'edition.json').read().strip(),'/*EDITION*/{}')
    open(HERE+n,'w').write(m);print(n,len(new)-len(S[n]),'characters more,',c,'conflicts')
o,w=OP[:a],NP[:B[0]];x,y=o.split('\n'),w.split('\n');E=[]
H=[]
for t,i,j,k,l in difflib.SequenceMatcher(None,x,y,autojunk=False).get_opcodes():
    if t=='equal':continue
    while True:
        while H and i<=H[-1][1]:a0,b0,c0,d0=H.pop();i,k=min(i,a0),min(k,c0)   # touching the one before: make them one
        if i<j and o.count('\n'.join(x[i:j])+'\n')==1:break
        i-=1;k-=1
    H.append((i,j,k,l))
E=[['\n'.join(x[i:j])+'\n','\n'.join(y[k:l])+'\n'] for i,j,k,l in H[::-1]]  # last first, so that no edit can be mistaken for another
P=HERE+'yard_edits.json';was=json.load(open(P)) if os.path.exists(P) else [];json.dump(was+E,open(P,'w'),ensure_ascii=False,indent=0);print('yard edits',len(E),'conflicts in all',bad)
