import { z } from 'zod';
import { analyzeDeterministic, draftFeedback } from './engine/analyze';
import type { Question } from './miq';
export const skills = {
  inverse_operations: 'Solving two-step equations with inverse operations',
  negative_distribution: 'Distributing a negative factor to every term',
  textual_evidence: 'Explaining how textual evidence supports a claim',
  claim_evidence_reasoning: 'Connecting claims, textual evidence and reasoning',
  fractions: 'Solving equations with fractions',
  teacher_review: 'Reviewing written responses against a rubric',
} as const;
export const skillSchema = z.enum(['inverse_operations','negative_distribution','textual_evidence','claim_evidence_reasoning','fractions','teacher_review']);
export type Skill = z.infer<typeof skillSchema>;
export const videoSchema = z.object({videoId:z.string().regex(/^[A-Za-z0-9_-]{11}$/),title:z.string().min(1).max(500),channel:z.string().min(1).max(300),explanation:z.string().max(1000)});
export type LessonVideo = z.infer<typeof videoSchema>;
export const confirmedTextSchema = z.string().min(1).max(24000).refine(t=>t.trim().length>0 && !/\[illegible\]/i.test(t),'Review unclear transcription before grading.');
export function imageError(type:string,size:number) {
 if(!['image/jpeg','image/png','image/webp'].includes(type)) return 'Choose a JPG, PNG, or WebP image.';
 if(size===0 || size>10*1024*1024) return 'Choose a nonempty image below 10 MB.';
 return '';
}
export function youtubeId(raw:string) {
 try {const u=new URL(raw); if(!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(u.hostname))return null;
 const id=u.hostname==='youtu.be'?u.pathname.slice(1):u.pathname==='/watch'?u.searchParams.get('v'):null;
 return id && /^[A-Za-z0-9_-]{11}$/.test(id)?id:null;}catch{return null;}
}
export function genericVideoQuery(subject:string,grade:number|null,family:string) {
 const skill=skillSchema.safeParse(family);
 const topic=skill.success?skills[skill.data]:subject==='English Language Arts'?skills.textual_evidence:skills.inverse_operations;
 return `${subject==='English Language Arts'?'English language arts':'Math'} ${grade?`grade ${grade}`:'secondary school'} ${topic} lesson`;
}
export function suggestWorkFeedback(q:Question,text:string) {
 const final=text.trim().split('\n').filter(Boolean).at(-1) ?? text;
 const r=analyzeDeterministic([ {...q,position:0} ],[{submissionId:'review',studentId:'review',studentName:'Student',answers:[final],work:[text],marks:[]}]);
 const ev=r.individual[0]?.evidence[0] ?? r.clusters[0]?.members[0]?.evidence[0];
 return ev?draftFeedback(ev):null;
}
