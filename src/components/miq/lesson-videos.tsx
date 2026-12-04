import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Play, Plus, Search, ExternalLink, Check } from 'lucide-react';
import { getLessonVideos, addLessonVideo, listSavedVideos } from '@/lib/work-review.functions';
import type { Workspace } from '@/lib/app.functions';
import type { LessonVideo } from '@/lib/work-review';
export function VideoPreview({video}:{video:LessonVideo}) {
 const [preview,setPreview]=useState(false);
 return <><h3 className="break-words">{video.title}</h3><p className="text-xs text-muted-foreground mt-2">{video.channel}</p><p className="text-sm mt-3 leading-6">{video.explanation}</p><Button variant="outline" className="mt-4" onClick={()=>setPreview(!preview)}><Play/>{preview?'Close preview':'Preview video'}</Button>{preview&&<iframe className="w-full aspect-video mt-4 border-0" src={`https://www.youtube-nocookie.com/embed/${video.videoId}`} title={video.title} allow="encrypted-media; picture-in-picture" allowFullScreen/>}</>;
}
export function VideoRecommendations({clusterId,workspace:w}:{clusterId:string;workspace:Workspace}) {
 const find=useServerFn(getLessonVideos),add=useServerFn(addLessonVideo),qc=useQueryClient();
 const [result,setResult]=useState<Awaited<ReturnType<typeof getLessonVideos>>|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[lesson,setLesson]=useState(''),[added,setAdded]=useState<string[]>([]);
 const cluster=w.clusters.find(c=>c.id===clusterId),run=w.runs.find(r=>r.id===cluster?.run_id),assignment=w.assessments.find(a=>a.id===run?.assessment_id);
 const lessons=w.lessons.filter(l=>l.subject===(assignment?.subject==='English Language Arts'?'English Language Arts':'Math'));
 return <section className="py-6 border-t border-border"><div className="flex flex-wrap justify-between gap-4 items-start"><div><p className="eyebrow mb-2">YouTube reteach</p><h2 className="text-xl">{cluster?.title}</h2><p className="text-sm text-muted-foreground mt-2">{assignment?.title}</p></div><Button variant="outline" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{setResult(await find({data:clusterId}));}catch(e){setError(e instanceof Error?e.message:'Search failed.');}finally{setBusy(false);}}}><Search/>{busy?'Finding videos…':'Find videos'}</Button></div>
 {error&&<p className="error" role="alert">{error}</p>}
 {result&&<><p className="text-xs text-muted-foreground mt-4">{result.query}</p>{result.error&&<p className="error" role="alert">{result.error}</p>}{result.videos.length===0&&<p className="text-sm my-4">No relevant videos found.</p>}<div className="grid gap-5 lg:grid-cols-3 mt-5">{result.videos.map(v=><article key={v.videoId} className="border border-border rounded-lg p-5 min-w-0 bg-card"><VideoPreview video={v}/><label className="mt-4">Mini lesson<select aria-label={`Mini lesson for ${v.title}`} value={lesson} onChange={e=>setLesson(e.target.value)}><option value="">Choose mini lesson</option>{lessons.map(l=><option value={l.id} key={l.id}>{l.title}</option>)}</select></label><Button className="mt-3 w-full" disabled={busy||!lesson||added.includes(`${lesson}:${v.videoId}`)} onClick={async()=>{setBusy(true);try{await add({data:{clusterId,lessonId:lesson,videoId:v.videoId}});setAdded(old=>[...old,`${lesson}:${v.videoId}`]);await qc.invalidateQueries({queryKey:['saved-videos']});}catch(e){setError(e instanceof Error?e.message:'Could not add video.');}finally{setBusy(false);}}}>{added.includes(`${lesson}:${v.videoId}`)?<Check/>:<Plus/>}{added.includes(`${lesson}:${v.videoId}`)?'Added':'Add to mini lesson'}</Button></article>)}</div><Button variant="ghost" asChild className="mt-4"><a target="_blank" rel="noopener noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(result.query)}`}>Search YouTube<ExternalLink/></a></Button></>}
 </section>;
}
export function SavedLessonVideos({lessonId}:{lessonId:string}) {
 const list=useServerFn(listSavedVideos);const {data}=useQuery({queryKey:['saved-videos'],queryFn:()=>list()});const videos=data?.filter(v=>v.lesson_id===lessonId)??[];
 if(!videos.length)return null;
 return <section className="mt-6 border-t border-border pt-5"><h3 className="mb-4">Lesson videos</h3><div className="grid gap-5">{videos.map(v=><div key={v.id}><VideoPreview video={{videoId:v.video_id,title:v.title,channel:v.channel,explanation:v.explanation}}/></div>)}</div></section>;
}
