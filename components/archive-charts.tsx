'use client';
import {Bar,BarChart,CartesianGrid,Cell,Pie,PieChart,ResponsiveContainer,Tooltip,XAxis,YAxis} from 'recharts';
import {ChartNoAxesColumn} from 'lucide-react';
import type {Ranked,Stats} from '@/lib/archive-types';

const violet='#a494ff',rose='#ee85b5';
export function ArchiveCharts({stats}:{stats:Stats}) {
  const charts:[string,Ranked[],boolean][]=[
    ['Performances by month',stats.months,false],['Music and dance',[{name:'Music',count:stats.music},{name:'Dance',count:stats.dance}],true],
    ['Event participation',stats.event_participation,false],['Most active performers',stats.active_performers,false],
    ['Music roles',stats.role_distribution,false],['Dance crew activity',stats.active_crews,false],['Most performed songs',stats.top_songs,false]
  ];
  return <div className="ar-charts">{charts.map(([title,data,pie])=><section className="ar-panel ar-chart" key={title}><h2>{title}</h2>{data.some(r=>r.count>0)?
    <><div className="ar-plot"><ResponsiveContainer width="100%" height="100%">{pie?
    <PieChart><Pie data={data} dataKey="count" nameKey="name" innerRadius="52%" outerRadius="82%" strokeWidth={0} isAnimationActive={false}>{data.map((v,i)=><Cell key={v.name} fill={i?rose:violet}/>)}</Pie><Tooltip/></PieChart>:
    <BarChart data={data} margin={{top:10,right:6,bottom:12,left:-12}}><CartesianGrid vertical={false} stroke="var(--ar-line)" strokeDasharray="3 4"/><XAxis dataKey="name" tick={{fill:'var(--ar-muted)',fontSize:11}} tickFormatter={v=>String(v).length>12?String(v).slice(0,10)+'…':v} axisLine={false} tickLine={false}/><YAxis allowDecimals={false} tick={{fill:'var(--ar-muted)',fontSize:11}} tickLine={false} axisLine={false}/><Tooltip cursor={{fill:'var(--ar-line)'}}/><Bar name="Count" dataKey="count" fill={violet} radius={[4,4,0,0]} maxBarSize={42} isAnimationActive={false}/></BarChart>}</ResponsiveContainer></div>
    <details><summary>View chart data</summary><dl>{data.map((r,i)=><div key={r.id??r.name+i}><dt>{r.name}</dt><dd>{r.count}</dd></div>)}</dl></details></>:<div className="ar-chart-empty"><ChartNoAxesColumn size={22}/><p>No matching activity</p></div>}</section>)}</div>;
}