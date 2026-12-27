"""Recompute passenger guides from the same editions and hourly cells as the explorer."""
from html import escape
from urllib.parse import urlencode
import json

ROUTES = {
    'alderney-weekdays': ('Alderney ferry weekday rush hours in Halifax', 'FerryDH','FerryHD','work'),
    'woodside-weekdays': ('Woodside ferry morning and afternoon passenger counts', 'FerryWH','FerryHW','work'),
    'alderney-weekends': ('Halifax to Alderney ferry on Saturdays and Sundays', 'FerryHD','FerryHD','weekend'),
    'seabus-summer': ('Vancouver SeaBus passenger peaks in summer', 'Southbound','Northbound','MF'),
}
HRM = 'https://services2.arcgis.com/11XBiaBYA9Ep0yNJ/arcgis/rest/services/Transit_Ferry_Passenger_Counts/FeatureServer/0'


def clock(h):
    return f'{h:02}:00'


def hourly(rows, route, days):
    totals = {}
    for code,month,weekday,hour,n,count in rows:
        if code != route or weekday not in days:
            continue
        if count <= 0 or n < 0 or hour not in range(24):
            raise ValueError('Invalid boarding or observed date count')
        x, d = totals.get(hour,(0,0))
        totals[hour] = (x+n,d+count)
    return {h:(n/d,d) for h,(n,d) in totals.items()}


def peak(series, hours):
    available = [h for h in hours if h in series]
    if not available:
        raise ValueError('No observations for this comparison')
    return max(available,key=lambda h:(series[h][0],-h))


def halifax(stage,slug,first,second,day):
    status = json.loads((stage/'data/status.json').read_text())
    rows = json.loads((stage/'data/profile.json').read_text())
    inbound, outbound = range(6,11),range(15,19)
    work = day=='work'
    left = hourly(rows,first,range(5) if work else [5])
    right = hourly(rows,second,range(5) if work else [6])
    params = dict(harbour='halifax',route=first,comparison=second,weekday=day,month='all')
    if work:
        a,b = peak(left,inbound),peak(right,outbound)
        terminal = 'Woodside' if first=='FerryWH' else 'Alderney'
        names = [f'From {terminal}',f'From Halifax']
        lead = (f'On weekdays the busiest morning hour from {terminal} to Halifax started at {clock(a)} '
                f'({left[a][0]:,.1f} boardings per observed date). The return peak in the afternoon started at {clock(b)} ({right[b][0]:,.1f}).')
        sub = 'Comparing the two sides of a commute'
        note = (f'The {clock(a)} average from {terminal} uses {left[a][1]} observed weekdays. '
                f'The {clock(b)} return average uses {right[b][1]}. We looked at departures from 06:00 to before 11:00 '
                'towards Halifax and 15:00 to before 19:00 for the trip back. These windows keep an isolated late sailing from setting the commuter peak.')
        if first == 'FerryWH':
            sub = 'How different is the next hour?'
            if a+1 in left:
                note += (f' From Woodside, the hour starting at {clock(a+1)} averaged {left[a+1][0]:,.1f} boardings, '
                         f'{left[a][0]-left[a+1][0]:,.1f} fewer than the morning peak.' if left[a+1][0]<left[a][0] else
                         f' The next hour averaged {left[a+1][0]:,.1f} boardings.')
        elif 0 in right:
            note += (f' The midnight hour from Halifax averaged {right[0][0]:,.1f} boardings across '
                     f'{right[0][1]} observed {"date" if right[0][1]==1 else "dates"}. Check the sample size beside each hour.')
        headings=['Morning to Halifax','Afternoon return']
        args=[params,dict(params,route=second,comparison=first)]
    else:
        names=['Saturday','Sunday']
        a,b = peak(left,range(24)),peak(right,range(24))
        lead = (f'From Halifax to Alderney, Saturday boardings peaked at {clock(a)} and Sunday boardings at {clock(b)}. '
                f'The two hourly averages were {left[a][0]:,.1f} and {right[b][0]:,.1f} respectively.')
        overlap=sorted(set(left)&set(right)&set(range(10,19)))
        gap=max(overlap,key=lambda h:abs(left[h][0]-right[h][0]))
        sub = 'When do Saturday and Sunday differ most?'
        note = (f'Among shared daytime hours from 10:00 to before 19:00, the widest gap was at {clock(gap)}. '
                f'The Saturday average was {left[gap][0]:,.1f} and the Sunday average was {right[gap][0]:,.1f} boardings. '
                'The table includes every reported hour, even when only one day has service recorded. The explorer also shows the return direction.')
        headings=['Saturday departures','Sunday departures']
        args=[dict(params,weekday=str(k),comparison='FerryDH') for k in (5,6)]
    method = ('Halifax Transit reports local boarding hours. Each average divides all boardings in that direction and hour by the number of dates with a record for it. '
              'Several departures can contribute to one date. Counts in parentheses give observed dates. Recorded zeroes stay in the calculation. A dash means no observation. '
              'The source uses Dartmouth for Alderney. The last partial month is excluded.')
    if work:
        method += ' Weekdays include Monday through Friday, even on holidays.'
    source = f'<a href="{HRM}">Halifax Transit passenger counts</a> · <a href="../../data/profile.json">Hourly counts (JSON)</a>'
    period = f'Halifax time · {status["start"]} to {status["end"]} · Retrieved {status["retrieved"]}'
    return names,headings,lead,sub,note,period,source,method,[left,right],[a,b],args


def vancouver(stage):
    sea=json.loads((stage/'data/seabus.json').read_text())
    year=max(sea['years'])
    directions=['Southbound','Northbound']
    def pair(day):
        data=sea['entries'][f'{year}|Summer|{day}']
        return [{int(h):(v,None) for h,v in data[key].items() if v is not None} for key in directions]
    series=pair('MF')
    peaks=[peak(s,range(24)) for s in series]
    names=['To Waterfront','To Lonsdale Quay']
    headings=['From Lonsdale Quay','From Waterfront']
    lead=(f'In summer {year}, average weekday SeaBus volume peaked at {clock(peaks[0])} towards Waterfront '
          f'and {clock(peaks[1])} towards Lonsdale Quay. The peak hours averaged {series[0][peaks[0]][0]:,.1f} and '
          f'{series[1][peaks[1]][0]:,.1f} passengers respectively.')
    args=[dict(harbour='vancouver',syear=year,sseason='Summer',sday='MF') for _ in directions]
    if not sea['source'].startswith('https://www.translink.ca/'):
        raise ValueError('Check TransLink download URL')
    source = (f'<a href="{escape(sea["source"])}">TransLink seasonal passenger volumes (CSV)</a> · '
              '<a href="../../data/seabus.json">All published profiles (JSON)</a> · <a href="../../seabusclock/">Check the SeaBus timetable</a>')
    method = ('TransLink publishes average passenger volume by clock hour, direction, season and type of day. '
              'It does not supply a count of observed dates for these averages. Dashes mark unpublished hours. Each direction is ranked separately.')
    sub='How do weekends compare?'
    notes=[]
    for key,label in [('Sat','Saturday'),('Sun/Hol','Sunday and holiday')]:
        result=pair(key)
        x,y=(peak(s,range(24)) for s in result)
        url=escape(urlencode(dict(args[0],sday=key,hour=x)))
        notes.append(f'<a href="../../?{url}">{label} peaks</a> were {clock(x)} to Waterfront ({result[0][x][0]:,.1f}) and {clock(y)} to Lonsdale Quay ({result[1][y][0]:,.1f}).')
    period=f'Pacific time · Summer {year} · Retrieved {sea["retrieved"]}'
    return names,headings,lead,sub,' '.join(notes),period,source,method,series,peaks,args


def publish(stage,tool):
    for slug,(title,first,second,day) in ROUTES.items():
        sea=slug=='seabus-summer'
        names,headings,lead,sub,note,period,source,method,series,peaks,args=(
            vancouver(stage) if sea else halifax(stage,slug,first,second,day))
        def url(i,h):
            return '../../?'+escape(urlencode(dict(args[i],hour=h)))
        def value(i,h):
            if h not in series[i]:
                return '<td>—</td>'
            mean,n=series[i][h]
            sample=f' <small>({n})</small>' if n else ''
            return f'<td><a href="{url(i,h)}">{mean:,.1f}</a>{sample}</td>'
        summaries=''.join(f'<a href="{url(i,h)}">{headings[i]}<strong>{clock(h)}</strong>{series[i][h][0]:,.1f} per hour →</a>' for i,h in enumerate(peaks))
        annual=''.join(f'<tr><th scope="row">{clock(h)}</th>{value(0,h)}{value(1,h)}</tr>'
                       for h in sorted(set(series[0])|set(series[1])))
        related=''.join(f'<li><a href="../{k}/">{v[0]}</a></li>' for k,v in ROUTES.items() if k!=slug)
        location = 'Vancouver Harbour' if sea else 'Halifax Harbour'
        route=f'hours/{slug}/'
        inputs = 'Average passengers per hour on summer weekdays' if sea else 'Mean boardings per hour (observed dates)'
        doc=f"""<!doctype html><html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · CoolCode</title><meta name="description" content="{escape(lead)}">
<meta name="referrer" content="no-referrer"><meta property="og:type" content="website"><meta property="og:site_name" content="CoolCode">
<meta property="og:title" content="{title}"><meta property="og:description" content="{escape(lead)}">
<meta property="og:url" content="https://coolcode.ca{tool['url']}{route}">
<link rel="canonical" href="https://coolcode.ca{tool['url']}{route}"><link rel="icon" href="../../ferry.svg">
<link rel="stylesheet" href="../../passengers.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body><header><a href="../../"><img src="../../ferry.svg" alt="" width="38" height="38"> Ferry Counts</a><a href="#counts">Hourly table</a><a href="#source">Source</a></header>
<main data-no-coolcode-discovery><div class="port">{location} / Passenger archive</div>
<h1>{title}</h1><p>{escape(period)}</p><p class="lead">{escape(lead)}</p>
<div class="departures">{summaries}</div><p class="fine">Choose a peak to open the chart. These are historical clock hours. A passenger count cannot tell you how full a particular sailing was or when the next ferry leaves.</p>
<section><h2>{sub}</h2><p>{note}</p></section>
<section id="counts"><h2>By departure hour</h2><p>Choose a figure to see the hour in the explorer. For example, 08:00 covers 08:00 to just before 09:00.</p>
<table><caption>{inputs}</caption><thead><tr><th scope="col">Hour</th><th scope="col">{names[0]}</th><th scope="col">{names[1]}</th></tr></thead><tbody>{annual}</tbody></table></section>
<section id="source"><h2>Reading the source</h2><p>{method}</p><p>{source}</p></section>
<section><h2>Other ferry comparisons</h2><ul>{related}</ul></section></main>
<footer>By Jeffrey Dyer · <a href="../../">Ferry Counts</a> · <a href="https://coolcode.ca/">CoolCode.ca</a></footer></body></html>"""
        folder=stage/route
        folder.mkdir(parents=True)
        (folder/'index.html').write_text(doc,encoding='utf-8')
    home=stage/'index.html'
    links=''.join(f'<li><a href="./hours/{slug}/">{r[0]}</a></li>' for slug,r in ROUTES.items())
    home.write_text(home.read_text().replace('<!-- passenger-guides -->',f'<section><h2>Compare ferry traffic by hour</h2><ul>{links}</ul></section>'))
