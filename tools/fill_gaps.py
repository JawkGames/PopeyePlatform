import re,sys
stage=sys.argv[1]; p=f'src/levels/{stage}.js'; s=open(p).read()
lines=s.split('\n'); out=[]; i=0
# ekran bloklarını bul:  name: [ 12 satır ]
rowre=re.compile(r'^(\s*)"([^"]{20})",?\s*$')
n=0
while i<len(lines):
    if lines[i].strip().endswith(': [') and i+12<len(lines) and all(rowre.match(lines[i+1+k]) for k in range(12)):
        rows=[list(rowre.match(lines[i+1+k]).group(2)) for k in range(12)]
        for ry in (11,):
            x=0
            while x<20:
                if rows[ry][x]=='.' :
                    a=x
                    while x<20 and rows[ry][x]=='.': x+=1
                    b=x-1; w=b-a+1
                    if w>=3 and (a==0 or rows[ry][a-1]=='#') and (b==19 or rows[ry][b+1]=='#'):
                        # çukur: M/V'yi kaldır, blokları koy
                        for r in (9,10):
                            for c in range(a,b+1):
                                if rows[r][c] in 'MV': rows[r][c]='.'
                        if w<=4: cols=[a+w//2]
                        else: cols=[]; c=a+1
                        if w>4:
                            while c+1<=b-0: cols+=[c,c+1]; c+=4
                            cols=[c for c in cols if c<=b]
                        for c in cols: rows[10][c]='#'
                        n+=1
                else: x+=1
        for k in range(12):
            m=rowre.match(lines[i+1+k]); lines[i+1+k]=f'{m.group(1)}"{"".join(rows[k])}"'+(',' if lines[i+1+k].rstrip().endswith(',') else '')
    i+=1
open(p,'w').write('\n'.join(lines)); print(stage,n,'cukur dolduruldu')
