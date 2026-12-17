import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { parseLeague } from './league';
import { displayTime, mergeLeague, updateStandings, resolvePlayer, validateStandings } from './model';
import { audit, load } from './store';
import { matchOutcome, recentForm, normalizeClub, isClubMatch, matchesScope, matchesURL, groupMatchesByCompetition } from '../../src/lib/football-results';
import { galleryImageURL } from '../../src/lib/gallery-images';

const root=process.cwd(), data=load(root);
const html=fs.readFileSync('scripts/content/fixtures/league.html','utf8');
const parsed=parseLeague(html,data.settings,'2026/27','2026-10-03',data.standings.rows.map(r=>r.team));
assert.equal(parsed.standings.rows.length,8);
assert.equal(parsed.matches.length,3);
assert.equal(parsed.standings.rows.filter(r=>r.isHighlighted).length,1);
assert.throws(()=>parseLeague('<html>Service unavailable</html>',data.settings,'2026/27','2026-10-03',[]));
assert.throws(()=>parseLeague(html.replaceAll('standing-table__points','changed'),data.settings,'2026/27','2026-10-03',[]));
assert.throws(()=>validateStandings({...parsed.standings,rows:parsed.standings.rows.map((r,i)=>i===0?{...r,points:123}:r)}));
// Refreshes preserve other seasons, and rollover archives the prior live table.
const historical={...parsed.standings,season:'2025/26',group:'A',source:data.settings.seasons['2025/26'].source};
const archived=updateStandings(parsed.standings,historical,'2026/27');
assert.equal(archived.season,'2026/27');
assert.deepEqual(archived.archives,[historical]);
assert.deepEqual(updateStandings(archived,parsed.standings,'2026/27'),archived);
assert.throws(()=>updateStandings(archived,{...historical,asOf:'2025-01-01'},'2026/27'),/older/);
const rollover=updateStandings(archived,{...parsed.standings,season:'2027/28'},'2027/28');
assert.deepEqual(rollover.archives?.map(table=>table.season),['2026/27','2025/26']);
assert.equal(parseLeague(html.replace('>B<','>Skupina B<'),data.settings,'2026/27','2026-10-03',[]).standings.group,'B');
const formMarkup='<span class="club-form__item-pro" data-match-id="100">z</span><span class="club-form__item-pro" data-match-id="101">n</span><span class="club-form__item-pro" data-match-id="102">p</span><span class="club-form__item-pro" data-match-id="103">&gt;</span>';
const withForm=parseLeague(html.replace('</a>','</a>'+formMarkup),data.settings,'2026/27','2026-10-03',[]);
assert.deepEqual(withForm.standings.rows[0].form,[{matchId:100,outcome:'win'},{matchId:101,outcome:'draw'},{matchId:102,outcome:'loss'}]);
assert.throws(()=>parseLeague(html.replace('</a>','</a>'+formMarkup.replace('>z<','>unknown<')),data.settings,'2026/27','2026-10-03',[]),/Unknown form/);
const merged=mergeLeague(data.matches,parsed.matches,'2026/27',Date.parse('2026-10-03T12:00Z'));
assert.deepEqual(merged.data.played.find(m=>m.id===6612),data.matches.played.find(m=>m.id===6612));
assert.deepEqual(merged.data.played.find(m=>m.id===6676)?.details,data.matches.played.find(m=>m.id===6676)?.details);
assert.deepEqual(mergeLeague(merged.data,parsed.matches,'2026/27',Date.parse('2026-10-03T12:00Z')).data,merged.data);
const confirmed=data.matches.played.find(m=>m.id===6612)!;
assert.equal(mergeLeague(data.matches,[{...confirmed,homeScore:9}],'2026/27',0).conflicts.length,1);
assert.equal(resolvePlayer('Gašper Martič',data.players,{}),'GM');
assert.equal(resolvePlayer('gasper',data.players,{gasper:'GM'}),'GM');
assert.throws(()=>resolvePlayer('Porenta',data.players,{}),/ambiguous/);
assert.equal(displayTime('2026-12-01T08:00:00+01:00'),'08:00');
assert.equal(displayTime('2026-07-01T08:00:00+02:00'),'08:00');
assert.equal(galleryImageURL('/images/a.jpg',640,'thumbnail',false),'/images/a.jpg');
assert.match(galleryImageURL('/images/a.jpg',640,'thumbnail',true),/fit=cover,width=640,height=640/);
assert.equal(galleryImageURL('https://example.com/a.jpg',640,'thumbnail',true),'https://example.com/a.jpg');
assert.equal(audit(root,data).errors.length,0);

// Form uses kickoff order, the selected season and the club's perspective.
const sample=data.matches.played.find(match=>match.season==='2026/27' && match.category!=='other' && match.home===data.settings.club)!;
const confirmedForm=parseLeague(html,data.settings,sample.season,'2026-10-12',[],[sample]);
assert(confirmedForm.standings.rows.find(row=>row.isHighlighted)?.form?.some(entry=>entry.matchId===sample.id));
assert(confirmedForm.standings.rows.find(row=>normalizeClub(row.team)===normalizeClub(sample.away))?.form?.some(entry=>entry.matchId===sample.id));
assert.equal(matchOutcome({...sample,homeScore:2,awayScore:1}),'win');
assert.equal(matchOutcome({...sample,homeScore:1,awayScore:1}),'draw');
assert.equal(matchOutcome({...sample,home:data.settings.club,homeScore:0,awayScore:1}),'loss');
assert.equal(matchOutcome({...sample,home:'Other',away:data.settings.club,homeScore:1,awayScore:2}),'win');
assert.equal(normalizeClub('LISJAKI NAKLO'),normalizeClub('Lisjaki Naklo'));
assert(isClubMatch({...sample,away:'ŠD Gorje'},'SD GORJE'));
const nonLeagueMatch={...sample,id:999998,category:'other' as const};
assert(matchesScope(nonLeagueMatch,'other'));
assert(matchesScope(nonLeagueMatch,'all'));
assert(!matchesScope(nonLeagueMatch,sample.season));
assert(!matchesScope(sample,'other'));
assert(matchesScope(sample,'all'));
// All competitions share a timeline, and repeated competitions get separate headings.
const timeline = [
  {...sample, id: 1, kickoff: '2026-10-01T10:00:00+02:00'},
  {...sample, id: 2, kickoff: '2026-10-02T10:00:00+02:00'},
  {...nonLeagueMatch, id: 3, kickoff: '2026-10-03T10:00:00+02:00'},
  {...sample, id: 4, kickoff: '2026-10-04T10:00:00+02:00'},
  {...nonLeagueMatch, id: 5, kickoff: '2026-10-05T10:00:00+02:00'},
  {...sample, id: 6, kickoff: '2026-10-06T10:00:00+02:00'},
];
assert.deepEqual(groupMatchesByCompetition([timeline[2],timeline[0],timeline[5],timeline[1],timeline[4],timeline[3]]).map(group=>[group.competition,group.matches.map(match=>match.id)]),[
  [sample.season,[6]],['other',[5]],[sample.season,[4]],['other',[3]],[sample.season,[2,1]],
]);
assert.deepEqual(groupMatchesByCompetition([]),[]);
const allMatches = [...data.matches.played,...data.matches.pending,...data.matches.upcoming];
const allGroups = groupMatchesByCompetition(allMatches);
assert.deepEqual(allGroups.flatMap(group=>group.matches.map(match=>match.id)),[...allMatches].sort((a,b)=>Date.parse(b.kickoff)-Date.parse(a.kickoff)||b.id-a.id).map(match=>match.id));
assert(allGroups.some(group=>group.competition==='other'));
const nonLeagueForm=parseLeague(html,data.settings,sample.season,'2026-10-12',[],[nonLeagueMatch]);
assert(nonLeagueForm.standings.rows.every(row=>!row.form?.some(entry=>entry.matchId===nonLeagueMatch.id)));
const expectedForm=data.matches.played.filter(match=>match.category!=='other' && match.season===data.settings.activeSeason).sort((a,b)=>b.kickoff.localeCompare(a.kickoff)||b.id-a.id).slice(0,5).reverse();
assert.deepEqual(recentForm([...data.matches.played].reverse(),data.settings.activeSeason),expectedForm);
assert.deepEqual(recentForm(data.matches.played,'unknown'),[]);
const clubURL=new URL(matchesURL('2025/26','ŠD Podnart'),'https://example.com');
assert.equal(clubURL.searchParams.get('club'),'ŠD Podnart');
assert.equal(clubURL.searchParams.get('season'),'2025/26');
assert(!new URL(matchesURL('2025/26','LISJAKI NAKLO'),'https://example.com').searchParams.has('club'));
assert.equal(new URL(matchesURL('2026/27',undefined,123),'https://example.com').hash,'#tekma-123');
assert.equal(new URL(matchesURL('2026/27',undefined,123,'other'),'https://example.com').searchParams.get('view'),'other');

const sandbox=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'lisjaki-content-integration-')));
try {
  fs.cpSync(path.join(root,'src/data'),path.join(sandbox,'src/data'),{recursive:true});
  fs.writeFileSync(path.join(sandbox,'wrangler.jsonc'),'{}');
  // Only referenced files are needed; symlink-free byte copies preserve the audit boundary.
  const refs=new Set([...data.gallery.featured.map(i=>i.src),...data.gallery.events.flatMap(g=>[g.coverImage,...g.images.map(i=>i.src)]),...data.news.map(n=>n.image)].filter(s=>s.startsWith('/')));
  for(const url of refs){const file=path.join(sandbox,'public',url);fs.mkdirSync(path.dirname(file),{recursive:true});fs.copyFileSync(path.join(root,'public',url),file);}
  const cli=process.argv[2];
  const run=(args:string[],success=true)=>{const r=spawnSync(process.execPath,[cli,...args,'--root',sandbox],{encoding:'utf8'});assert.equal(r.status,success?0:1,r.stdout+r.stderr);return r;};
  const input=(name:string,value:unknown)=>{const file=path.join(sandbox,name+'.json');fs.writeFileSync(file,JSON.stringify(value));return file;};
  // Keep the result-transition test independent of the live fixture schedule.
  const fixture={id:999999,season:data.settings.activeSeason,kickoff:'2026-10-18T09:15:00+02:00',home:'Test opponent',away:data.settings.club,date:'18. okt. 2026',time:'09:15',location:'Test venue'};
  const sandboxMatches=load(sandbox).matches;
  sandboxMatches.upcoming.push(fixture);
  fs.writeFileSync(path.join(sandbox,'src/data/content/matches.json'),JSON.stringify(sandboxMatches,null,2)+'\n');
  const clubSide=fixture.home===data.settings.club?'home':'away';
  const clubDetails={lineup:['Gašper Martič','Blaž Logonder','Tomaž Hribernik'],goalscorers:[{player:'Blaž Logonder'}]};
  const opponentDetails={lineup:[],goalscorers:[]};
  const details=clubSide==='home'?{home:clubDetails,away:opponentDetails}:{home:opponentDetails,away:clubDetails};
  const update=input('match',{id:fixture.id,homeScore:clubSide==='home'?1:0,awayScore:clubSide==='away'?1:0,details,absent:['Tomaž Hribernik']});
  const before=fs.readFileSync(path.join(sandbox,'src/data/content/matches.json'));
  run(['match','upsert',update,'--dry-run']);assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/matches.json')),before);
  run(['match','upsert',update]);const once=fs.readFileSync(path.join(sandbox,'src/data/content/matches.json'));
  assert(!load(sandbox).matches.upcoming.some(m=>m.id===fixture.id));
  assert.deepEqual(load(sandbox).matches.played.find(m=>m.id===fixture.id)?.details?.[clubSide].lineup,['GM','BL']);
  run(['match','upsert',update]);assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/matches.json')),once);
  const bad=input('bad',{id:fixture.id,homeScore:0,awayScore:0,details});run(['match','upsert',bad],false);
  assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/matches.json')),once);
  const batch=input('batch',{actions:[{command:'roster upsert',input:{initials:'GM',number:99}},{command:'match upsert',input:{id:fixture.id,homeScore:-1}}]});
  const roster=fs.readFileSync(path.join(sandbox,'src/data/content/players.json'));run(['batch',batch],false);assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/players.json')),roster);
  const source=path.join(sandbox,'source');fs.mkdirSync(source);fs.copyFileSync(path.join(root,'public',data.gallery.featured[0].src),path.join(source,'photo.jpg'));
  const importFile=input('gallery',{slug:'test-event',title:'Test event',date:'2026-10-03',source,cover:'photo.jpg'});
  run(['gallery','import',importFile]);const galleryOnce=fs.readFileSync(path.join(sandbox,'src/data/content/gallery.json'));run(['gallery','import',importFile]);assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/gallery.json')),galleryOnce);
  const album=load(sandbox).gallery.events.find(g=>g.slug==='test-event')!;
  assert(fs.existsSync(path.join(source,'photo.jpg')));assert.match(album.images[0].src,/photo-[a-f0-9]{16}\.jpg$/);
  const articleFile=input('article',{slug:'test-event',title:'Test event',excerpt:'Known facts only.',publishedAt:'2026-10-03',image:album.coverImage,content:'# Test event\n\nKnown facts only.'});
  run(['article','add',articleFile]);assert.equal(load(sandbox).news.find(n=>n.slug==='test-event')?.gallerySlug,'test-event');
  const coverInput=input('cover',{slug:'standalone-report',title:'Standalone',excerpt:'Supplied photo.',publishedAt:'2026-10-03',imageSource:path.join(source,'photo.jpg'),content:'# Standalone\n\nSupplied photo.'});
  run(['article','add',coverInput]);assert.match(load(sandbox).news.find(n=>n.slug==='standalone-report')!.image,/^\/images\/news\/photo-/);
  assert(fs.existsSync(path.join(source,'photo.jpg')));
  const mediaInput=input('media',{source:path.join(source,'photo.jpg')});run(['media','import',mediaInput,'--dry-run']);
  const rosterInput=input('roster',{initials:'JJES',number:50,aliases:['Jesenko']});run(['roster','upsert',rosterInput]);assert.equal(load(sandbox).settings.playerAliases.Jesenko,'JJES');
  run(['roster','upsert',input('conflicting-alias',{initials:'GM',aliases:['Jan Jesenko']})],false);
  const articleOnce=fs.readFileSync(path.join(sandbox,'src/data/content/news.json'));run(['article','add',articleFile]);assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/news.json')),articleOnce);
  const rawHTML=input('html',{...JSON.parse(fs.readFileSync(articleFile,'utf8')),content:'<script>alert(1)</script>'});run(['article','add',rawHTML],false);
  assert.deepEqual(fs.readFileSync(path.join(sandbox,'src/data/content/news.json')),articleOnce);
  const reorder=input('reorder',{slug:'test-event',order:['not-there']});run(['gallery','reorder',reorder],false);
  const escape=input('escape',{...JSON.parse(fs.readFileSync(importFile,'utf8')),slug:'../../escape'});run(['gallery','import',escape],false);
  const season=input('season',{actions:[{command:'season set',input:{season:'2027/28',source:'https://sport-radovljica.si/tekmovanje/new/',group:'C'}}]});run(['batch',season]);assert.equal(load(sandbox).settings.activeSeason,'2027/28');assert(load(sandbox).matches.played.length>0);
} finally {fs.rmSync(sandbox,{recursive:true,force:true});}
console.log('Content tests passed: league parsing, protected corrections, name resolution, DST, batch rollback, dry runs, repeat imports, galleries, articles, path boundaries, season rollover.');
