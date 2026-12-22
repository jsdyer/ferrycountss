import json
import sys
import unittest
from html import unescape
from pathlib import Path
from urllib.parse import parse_qs
import re

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from build import build,ROOT
from crossings import ROUTES, hourly, peak


class Counts(unittest.TestCase):
    def test_sample_size_matters(self):
        data=[['a','2025-01',0,8,400,4],['a','2025-02',0,8,0,1],
              ['a','2025-02',1,8,880,4],['a','2025-01',0,0,300,1],
              ['a','2025-01',0,9,90,1]]
        rows=hourly(data,'a',[0])
        self.assertEqual(rows[8],(80,5))
        self.assertNotIn(7,rows)
        self.assertEqual(peak(rows,range(6,11)),9)
        self.assertEqual(peak(rows,range(24)),0)
        with self.assertRaises(ValueError):
            peak({},range(24))

    def test_guides_link_to_reported_peaks(self):
        build()
        root=ROOT/'dist'
        for slug in ROUTES:
            route=f'hours/{slug}/'
            text=unescape((root/route/'index.html').read_text())
            self.assertIn('./'+route,(root/'index.html').read_text())
            self.assertIn('https://coolcode.ca/ferrycountss/'+route,text)
            options=[{k:v[0] for k,v in parse_qs(q).items()} for q in re.findall(r'href="../../\?([^"]+)"',text)]
            self.assertGreater(len(options),2)
            for q in options:
                hour=int(q['hour'])
                if q['harbour']=='vancouver':
                    sea=json.loads((root/'data/seabus.json').read_text())
                    values=sea['entries']['|'.join(q[k] for k in ('syear','sseason','sday'))]
                    self.assertTrue(any(str(hour) in s for s in values.values()))
                else:
                    data=json.loads((root/'data/profile.json').read_text())
                    days=range(5) if q['weekday']=='work' else [int(q['weekday'])]
                    val,n=hourly(data,q['route'],days)[hour]
                    self.assertIn(f'{val:,.1f}',text)
                    self.assertIn(f'({n})',text)
