"""D6 candidate. Run alongside machine.py to reproduce d6.glb with motion."""
from machine import (Spec, s, paint, block, cabinet, deck, rack, carriage, crank, vane, gauges,
                     clip, INK, MINT, TEAL, RED, SUN, IVORY)
from pathlib import Path
from math import tan, radians
import argparse

H, STIR, ANGLE=16.,4.,55.
C=Spec(sleeve_id=20.,bin_height=112.)
TIP=H+29
MOUTH=TIP+(C.bin_width-C.sleeve_id)/2*tan(radians(ANGLE))
Z=TIP+13

def feed():
    tube=block("square_sleeve",-11,11,-11,11,H+.8,TIP,MINT,.45)
    s.cut(tube,block("through",-10,10,-10,10,H,TIP+1,INK))
    shim=block("low_mask",-14,74,-19.6,19.6,H+.8,22.4,MINT,.55)
    s.cut(shim,block("fit",-11.2,11.2,-11.2,11.2,H,23,INK))
    funnel=s.loft("square_funnel",s.at(s.rect(24,24),z=TIP),s.at(s.rect(132,132),z=MOUTH))
    k=2/tan(radians(ANGLE))
    s.cut(funnel,s.loft("void",s.at(s.rect(20-k,20-k),z=TIP-1),s.at(s.rect(128+k,128+k),z=MOUTH+1)))
    s.cut(funnel,s.at(s.cylinder("lateral_guide",3,24),-32,0,Z,ry=90))
    paint(funnel,TEAL,.35)
    return cabinet(C,tube,funnel,MOUTH),shim

def stirrer():
    # A guide envelope reserves the second drive. Force, bearings and actuation are open.
    p=block("stir_paddle",-13.5,-10.5,-6,6,Z-3.5,Z+3.5,SUN)
    rod=paint(s.at(s.cylinder("pushrod",2,29.5),-43,0,Z,ry=90),INK)
    guide=paint(s.at(s.tube("rod_guide",6,2.5,8),-43,0,Z,ry=90),IVORY)
    drive=block("auxiliary_drive_envelope",-74,-43,-7,7,Z-4,Z+8,RED)
    support=block("drive_beam",-92,-74,-64,64,Z-4,Z+4,TEAL)
    return s.group("08_stir",p,rod),s.group("09_stir_mount",guide,drive,support)

def build(fill=True):
    s.empty_scene()
    s.units("mm")
    s.facets(24,smooth=True)
    feed_bin,mask=feed()
    wheel,carrier,flag=crank(C),carriage(C,H),vane()
    agitator,support=stirrer()
    parts=[deck(C),mask,feed_bin,rack(C,MOUTH),carrier,wheel,flag,agitator,support]
    if fill: parts.append(gauges(C,MOUTH,[]))
    m=s.assembly("D6",*parts,origin=s.Frame(),pivot=s.Frame((34,-16,-34)),shaft=s.Frame((C.shaft,-64,9.6)))
    s.joint("slide_X",carrier,m.origin,kind="prismatic",axis="+X",range=(0,C.throw))
    s.joint("crank_CW",wheel,m.shaft,kind="continuous",axis="+Y")
    s.joint("exit_vane",flag,m.pivot,axis="-X",range=(0,80))
    s.joint("stir_X",agitator,m.origin,kind="prismatic",axis="+X",range=(0,STIR))
    return m

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--empty",action="store_true")
    parser.add_argument("--out",default="d6.glb")
    a=parser.parse_args()
    if not a.out.endswith(".glb"): parser.error("Requires a GLB")
    m=build(not a.empty)
    s.export(m,a.out,trace=True)
    clip(Path(a.out),C,stir=STIR,seconds=2.4)
