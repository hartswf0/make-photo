"""Check exact agreement of guard predicates and named safety conditions.

Independent of the native Rattle prover. Restricted to straight-line guards.
Run after generate.py --check, which also checks control flow and types.
"""
from pathlib import Path
import re

src=(Path(__file__).resolve().parent/'src/lib.rt').read_text()
src=re.sub(r'//[^\n]*','',src)
count=0
for block in src.split('#[total]')[1:]:
    name=re.search(r'pub fn (\w+)',block)[1]
    clauses = re.findall(r'ensures \w+ \{ result ≡ 1 → (\w+) (≡|≤|<) (\w+) \}',block)
    if len(clauses) != block.count('ensures '):
        raise ValueError('Unsupported condition')
    guards = re.findall(r'if (\w+) (==|!=|>=|<=|>|<) (\w+) \{ return 0; \}',block)
    # Complement each rejecting guard to get the acceptance conjunction.
    expected=[]
    for x,op,y in guards:
        if op == '==' and y=='0':
            expected.append(('0','<',x))  # Inputs are unsigned.
        elif op in ('!=','>','>='):
            expected.append((x,{'!=':'≡','>':'≤','>=':'<'}[op],y))
        elif op in ('<','<='):
            expected.append((y,{'<':'≤','<=':'<'}[op],x))
        else:
            raise ValueError('Unsupported guard')
    if sorted(clauses) != sorted(expected) or not expected:
        raise ValueError(f'{name} mismatch: {clauses} vs {expected}')
    count+=len(expected)
print(f'Guard complements match all {count} named acceptance clauses')
