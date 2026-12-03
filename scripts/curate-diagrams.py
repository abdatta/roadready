"""Explicit, human-reviewed diagram placements. Topic IDs stay stable for saved progress."""
import copy,json,pathlib
import pymupdf
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parents[1]
path=ROOT/'handbook-deck.js'
data=json.loads(path.read_text(encoding='utf-8').removeprefix('const HANDBOOK_DECK = ').strip().removesuffix(';'))
topics=data['topics']; lookup={t['id']:t for t in topics}
doc=pymupdf.open(ROOT/'practice/handbook.pdf')

# Crop the individual illustrations, not adjacent paragraphs or a different example.
CROPS={
'19-0':(179.6,217.1,351,290.9),'20-0':(234,176,351,239),'20-1':(234,278,351,357),
'21-0':(162.6,24,311.6,87.8),'22-0':(247,245,351,383),'24-0':(208.6,62.7,350.9,113.6),
'25-0':(213.2,38.6,351,151.5),'25-1':(201,211.1,350.4,249.9),
'32-0':(285,25,351,165),'32-1':(285,165,351,300),'32-2':(285,300,351,445),
'33-0':(180,281,351,416),'34-0':(211.2,57.5,351,135.4),
'42-3':(27,414,351,490),'42-4':(27,493,195,565),'42-5':(215,493,351,565),
'43-3':(27,405,351,500),
'46-1':(27,289,130,390),'46-2':(137,289,240,390),'46-3':(247,289,351,390),
'48-0':(252,303,348,453),'50-0':(210,132.9,351,238.9),'51-0':(166.9,41,350.3,112.9),
'53-0':(204.6,173.5,351,269.1),'54-0':(70,207,145,319),'54-1':(232,207,307,319),
'56-0':(208,40,351,78),'56-1':(198.6,359,351,438.5),'63-0':(261,97,351,186),
'64-0':(207.4,202,350.5,273.7),'71-0':(228.3,73.8,342.5,185.9),'76-0':(226,181,351,281)
}
for stem,box in CROPS.items():
 page=int(stem.split('-')[0]);pix=doc[page-1].get_pixmap(matrix=pymupdf.Matrix(3,3),clip=pymupdf.Rect(box))
 Image.frombytes('RGB',[pix.width,pix.height],pix.samples).save(ROOT/'figures'/f'{stem}.webp',quality=90)

def clone_card(base,new_id,title,items):
 if new_id in lookup:return lookup[new_id]
 t=copy.deepcopy(lookup[base]);t.update(id=new_id,title=title,items=[{'text':x,'kind':'rule'} for x in items],figures=[])
 for field in ['part','parts','context','contextPage']:t.pop(field,None)
 index=topics.index(lookup[base]);topics.insert(index+1,t);lookup[new_id]=t;return t

# Two distinct turn instructions had been extracted into one card.
if 'topic-83-right-turn' not in lookup:
 right=lookup['topic-83']['items'].pop(1)
 clone_card('topic-83','topic-83-right-turn','2. Right turn',[right['text'].removeprefix('2. Right turn. ')])
for tid,title,prefix in [
 ('topic-84','3. Left turn from a two-way street onto a one-way street.','onto a one-way street. '),
 ('topic-85','4. Left turn from a one-way street onto a two-way street.','onto a two-way street. '),
 ('topic-86','5. Left turn from a one-way street onto a one-way street.','one-way street. '),
 ('topic-87','6. Right turn from a one-way street onto a one-way street.','one-way street. '),
 ('topic-88','7. Turn at a T intersection from a one-way street onto a two-way street.','a one-way street onto a two-way street. '),
]:
 lookup[tid]['title']=title
 lookup[tid]['items'][0]['text']=lookup[tid]['items'][0]['text'].removeprefix(prefix)

# Sign charts need their own named cards, rather than an unrelated gallery at the end.
lookup['topic-141']['title']='Red and white regulatory signs'
sign_cards=[
 ('topic-141-white','White regulatory signs',['Read and obey each posted message. These signs regulate movements, parking, lane use, and who must yield.']),
 ('topic-141-work','Construction and maintenance signs',['Look for traffic-control changes, road work, workers, and closed or merging lanes. Slow down and obey work-zone directions.']),
 ('topic-141-guide','Guide signs',['Guide signs identify services and destinations, such as airports, recreation areas, and rest areas.']),
 ('topic-141-hazard','Hazardous-load placards',['Placards identify dangerous loads such as flammable, radioactive, or explosive materials. Vehicles displaying hazardous-load placards must stop before railroad tracks.']),
 ('topic-141-slow','Slow-moving vehicle sign',['The orange-and-red triangle marks a slow-moving vehicle. Expect a vehicle traveling at 25 mph or less and adjust your speed safely.'])
]
anchor='topic-141'
for tid,title,items in sign_cards:clone_card(anchor,tid,title,items);anchor=tid
lookup['topic-142']['title']='Warning signs: road surface and traffic flow'
warning_cards=[
 ('topic-142-lanes','Warning signs: lanes, signals, and crossings',['Lane Ends: prepare to merge safely.','End Divided Highway: the road ahead is no longer divided.','Traffic Signal Ahead: prepare for the signal.','Pedestrian Crossing: watch for people crossing.']),
 ('topic-142-junctions','Warning signs: added lanes and junctions',['Added Lane: an additional lane joins the road.','Crossroad: watch for intersecting traffic.','Stop Ahead: prepare to stop.','Yield Ahead: prepare to yield.']),
 ('topic-142-curves','Warning signs: direction and curves',['Directional Arrow: follow the indicated direction.','Curve: adjust speed before the curve.','T Intersection: the road meets another road at a T.','Winding Road: expect a series of curves.'])
]
anchor='topic-142'
for tid,title,items in warning_cards:clone_card(anchor,tid,title,items);anchor=tid

# Every illustration was reviewed against the actual explanation, not just its page number.
# (asset, card, after item, caption, why it belongs here)
PLACEMENTS=[
('16-0','topic-39',0,'Hand-and-arm signals','The paragraph introduces hand signals when electric signals cannot be used.'),
('19-0','topic-50',3,'Double-yellow turning exceptions','The rule distinguishes passing restrictions from permitted turns.'),
('20-0','topic-55',0,'End-of-lane markings','Split from the yield-line illustration; belongs with the lane-ending explanation.'),
('20-1','topic-56',0,'A yield line of white triangles','The text explains the triangles and where to yield.'),
('21-0','topic-57',0,'Numbered traffic lanes','The text names lanes 1, 2, and 3.'),
('22-0','topic-63',0,'Center left-turn lane','Move from part 2 to the first definition of this lane.'),
('24-0','topic-69',1,'Right-turn lane position','Show the diagram as soon as right-turn positioning is introduced.'),
('25-0','topic-74',0,'A dedicated right-turn lane','This road layout is the dedicated-lane case, not an ordinary left turn.'),
('25-1','topic-75',1,'Starting position for a left turn','Show the layout in the first left-turn card.'),
('25-1','topic-76',4,'Avoid cutting the corner','Repeat the relevant diagram at the warning about entering oncoming traffic.'),
('27-0','topic-83',0,'Two-way left turn: follow car 1','Car 1 illustrates the left-turn rule. The shared image also contains car 2.'),
('27-0','topic-83-right-turn',0,'Right turn: follow car 2','The shared intersection is repeated beside its separate right-turn rule.'),
('27-1','topic-84',0,'Two-way to one-way: follow car 3','Matches numbered turn example 3.'),
('27-2','topic-85',0,'One-way to two-way: follow car 4','Matches numbered turn example 4, not the overview card.'),
('28-0','topic-86',0,'One-way left turn: follow car 5','Move away from Braking to its exact turn example.'),
('28-1','topic-87',0,'One-way right turn: follow car 6','Move away from Braking to its exact turn example.'),
('28-2','topic-88',0,'T-intersection turn: follow car 7','Move away from Braking to its exact turn example.'),
('32-0','topic-101',0,'Parallel parking: line up','Split the tall sequence so each stage remains readable on a phone.'),
('32-1','topic-101',1,'Parallel parking: begin backing','The second portion belongs beside blind-spot checks and backing.'),
('32-2','topic-101',2,'Parallel parking: straighten','The third stage belongs beside straightening and curb distance.'),
('33-0','topic-104',4,'Wheel direction when parking on a hill','All three cases are explained in this same card.'),
('34-0','topic-105',0,'Colored curbs','Move from the blue-curb continuation to the first colored-curb explanation.'),
('42-0','topic-141',0,'Red and white regulatory signs','This card names this sign family.'),
('42-1','topic-141-white',0,'White regulatory signs','Separate the regulatory chart from other sign families.'),
('42-2','topic-141-work',0,'Work-zone signs','Separate work-zone warnings from regulatory signs.'),
('42-3','topic-141-guide',0,'Guide signs','Split the combined guide/hazard/slow-vehicle image.'),
('42-4','topic-141-hazard',0,'Hazardous-load placards','Keep the dangerous-load symbols with their own explanation.'),
('42-5','topic-141-slow',0,'Slow-moving vehicle triangle','Keep the triangle with its own meaning.'),
('43-0','topic-142',0,'Surface and traffic-flow warnings','First warning-sign row matches this topic.'),
('43-1','topic-142-lanes',3,'Lanes, signals, and crossings','Each symbol is named in this card.'),
('43-2','topic-142-junctions',3,'Added lanes and junctions','Each symbol is named in this card.'),
('43-3','topic-142-curves',3,'Direction and curves','Each symbol is named in this card.'),
('44-0','topic-143',0,'Do not enter','Already matched; retained directly after its explanation.'),
('44-1','topic-144',0,'Wrong way','Already matched; retained directly after its explanation.'),
('44-2','topic-145',0,'A prohibited action','Already matched; retained directly after its explanation.'),
('44-3','topic-146',0,'Railroad warning','Already matched; retained directly after its explanation.'),
('44-4','topic-147',0,'Five-sided school warning','Already matched; retained directly after its explanation.'),
('46-0','topic-154',0,'Roundabout overview','Move the overview to the first roundabout explanation.'),
('46-1','topic-155',3,'Roundabout: turn right','The yellow path belongs immediately after the right-turn instruction.'),
('46-2','topic-155',4,'Roundabout: go straight','The red path belongs immediately after the straight-through instruction.'),
('46-3','topic-156',0,'Roundabout: turn left','The blue path belongs immediately after the left-turn instruction.'),
('48-0','topic-163',0,'A truck’s blind spots','Correct topic, but recrop the full No Zone diagram instead of clipping it.'),
('50-0','topic-170',2,'Do not turn in front of light rail','Place at the exact warning, rather than after all the other advice.'),
('51-0','topic-173',0,'Yield to an approaching emergency vehicle','Place beside the pull-right-and-stop rule.'),
('53-0','topic-181',4,'Turn examples for bicyclists','Move from the brakes/use-a-bike-lane continuation to the turning instruction.'),
('54-0','topic-186',1,'Safe bicycle passing space','Move from the next card to the three-foot clearance rule.'),
('54-1','topic-186',1,'Unsafe bicycle passing space','The incorrect example is paired with the safe example at the same rule.'),
('56-0','topic-192',0,'Hazardous-load placards','Already matched; retain beside the dangerous-load rule.'),
('56-1','topic-196',0,'School bus red lights','Move from school-area speed to the school-bus stopping rule and its exceptions.'),
('63-0','topic-219',4,'Space around your vehicle','The image colors match this card’s four-part legend.'),
('64-0','topic-224',0,'Blind spots beside your car','Move from the next action-list card to the definition of blind spots.'),
('71-0','topic-253',1,'Why seat belts matter','Move away from pregnancy advice to the collision/seat-belt explanation.'),
('76-0','topic-274',1,'Rail-crossing escape route and orange crash area','The train-approaching case explains this diagram; recrop the whole escape scene.'),
('79-0','topic-286',2,'Original BAC estimates: not a safe-driving calculator','Place beside the chart introduction, before the separate boating note.'),
('87-0','topic-309',0,'Example priority reexamination notice','The paragraph explains the pictured notice.')
]
for t in topics:t['figures']=[]
audit=[]
for stem,tid,after,caption,reason in PLACEMENTS:
 t=lookup[tid];assert 0<=after<len(t['items']),(stem,tid,after)
 figure={'src':f'figures/{stem}.webp','page':int(stem.split('-')[0]),'title':caption,'afterItem':after}
 assert (ROOT/figure['src']).exists(),figure['src']
 t['figures'].append(figure)
 audit.append(dict(figure,topicId=tid,topic=t['title'],reason=reason))
data['topics']=topics;data['figures']=len(set(f['src'] for f in audit));data['figurePlacements']=len(audit)
path.write_text('const HANDBOOK_DECK = '+json.dumps(data,ensure_ascii=False)+';\n',encoding='utf-8')
(ROOT/'diagram-placement-audit.json').write_text(json.dumps({'reviewed':'2026-12-02','method':'Every original figure was compared with its source page and the rule text. Placements are explicit, not based on heading similarity. Combined figures were split; shared intersections are deliberately repeated for the numbered case.','uniqueIllustrations':data['figures'],'placements':audit},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
coverage=json.loads((ROOT/'coverage.json').read_text(encoding='utf-8'));coverage.update(topics=len(topics),figures=data['figures'],figurePlacements=len(audit));(ROOT/'coverage.json').write_text(json.dumps(coverage,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({'cards':len(topics),'uniqueIllustrations':data['figures'],'placements':len(audit)}))
