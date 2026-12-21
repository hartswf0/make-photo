import math,unittest
from tournament import screen, calculate, eligible, read, HERE, CORNERS
class Drive(unittest.TestCase):
    def test_units(self):
        q=screen('8-40',.5,'stock',0)
        self.assertAlmostEqual(q['budget'],114.24)
        self.assertAlmostEqual(q['gravity'],12.299292,5)
        self.assertEqual(q['motorRPM'],150)
        self.assertAlmostEqual(q['rpmLimit'],160.8)
        self.assertAlmostEqual(q['toothN']*20,q['required'])
        self.assertAlmostEqual(screen('8-24',1,'stock',0)['inertia'],5.1264,4)
    def test_drag_and_load(self):
        q=screen('8-40',.5,'stock',50)
        r=screen('8-40',.5,'stock',50,(.7,1,1.5,.25,0,1))
        self.assertAlmostEqual(q['margin']-r['margin'],16)
        self.assertGreater(q['required'],screen('8-40',.5,'move 40 g',50)['required'])
        self.assertGreater(q['margin'],screen('8-40',.5,'stock',60)['margin'])
    def test_cad_and_previous(self):
        _,r=calculate([])
        self.assertAlmostEqual(r['legacy']['original']['demand'],101.2885,4)
        self.assertAlmostEqual(r['legacy']['original']['pctOfCeiling'],11.3371,4)
        self.assertAlmostEqual(r['legacy']['oneNewtonAlternative']['pctOfDemand'],4.53,2)
        self.assertAlmostEqual(r['proposed']['gravity'],.1535,4)
        self.assertAlmostEqual(r['proposed']['inertia'],2.3548,4)
        q=r['comparison']['bothBanks']
        self.assertAlmostEqual(q['nominal']['contact'],32*r['peakBankN'])
        self.assertAlmostEqual(q['reference']['budget'],142.8)
        self.assertAlmostEqual(q['lowSupply']['budget'],91.392)
        self.assertAlmostEqual(q['adverse']['budget'],71.808)
    def test_complete_trace_context(self):
        _,r=calculate(sorted((HERE/'inputs').glob('flat*.json')))
        byname={x['file']:x for x in r['fullRuns']}
        self.assertTrue(byname['flatA.json']['deckCheck']['exceeds1mmInProbe'])
        self.assertFalse(byname['flatB.json']['deckCheck']['exceeds1mmInProbe'])
        self.assertTrue(byname['flatY5.json']['deckCheck']['exceeds1mmInProbe'])
        self.assertAlmostEqual(byname['flatY5.json']['paceTwicePeak']['required'],94.23,2)
    def test_matched(self):
        _,r=calculate([HERE/'inputs/flatA.json'])
        self.assertFalse(eligible(read(HERE/'failed-N.json')))
        self.assertAlmostEqual(r['comparison']['bothBanks']['nominal']['required'],111.14,2)
        self.assertAlmostEqual(r['nine']['bothBanks']['nominal']['required'],98.33,2)
        self.assertEqual(r['nine']['bothBanks']['passingCases'],126)
        self.assertAlmostEqual(r['nine']['screen']['adverse']['required'],103.65,2)
        self.assertAlmostEqual(r['gateA']['hypotheticalIfFullyAxialMNm'],43.69,2)
    def test_rejection(self):
        self.assertFalse(eligible(read(HERE/'rejected.json')))
        self.assertLess(screen('8-40',.5,'stock',0,(.7,.8,.5,.25,0,1))['speedMargin'],0)
    def test_table(self):
        rows,r=calculate([])
        self.assertEqual((len(rows),len(CORNERS)),(200,144))
        self.assertTrue(all(x['passes']>=y['passes'] for x,y in zip(rows,rows[1:])))
        self.assertTrue(all((x['passes']==144)==(x['worstSpare']>=0) for x in rows))
        self.assertAlmostEqual(r['jam']['extra4NAtAngleMNm'][90],64)
        self.assertLess(r['jam']['rejectedShelf']['margin'],0)
        self.assertLess(r['jam']['extraMidStrokeN'][4],0)
if __name__=='__main__':unittest.main()
