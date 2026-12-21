import zipfile,re
z=zipfile.ZipFile(__import__('os').environ.get('LDRAW_ZIP','complete.zip'))
files={f.lower():f for f in z.namelist()}
def read(p): return z.read(files['ldraw/'+p.lower()]).decode('utf8','replace').replace('\r','')
def part(n):return read('parts/'+str(n)+'.dat')
if __name__=='__main__':
 with open('names','w') as o:
  for f in files:
   if re.match('^ldraw/parts/[^/]+\\.dat$',f):print(f.split('/')[-1],read(f[6:]).split('\n')[0][2:],file=o)
