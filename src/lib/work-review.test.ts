import { describe,it,expect } from 'vitest';
import { imageError,youtubeId,genericVideoQuery,confirmedTextSchema,suggestWorkFeedback } from './work-review';
describe('student image rules',()=>{
 it.each(['image/jpeg','image/png','image/webp'])('accepts %s',type=>expect(imageError(type,200)).toBe(''));
 it('rejects other file formats',()=>expect(imageError('application/pdf',200)).not.toBe(''));
 it('requires teachers to resolve illegible transcription',()=>expect(confirmedTextSchema.safeParse('x = [illegible]').success).toBe(false));
 it('preserves corrected math text and line breaks',()=>expect(confirmedTextSchema.parse('2x = 14\nx = 7')).toBe('2x = 14\nx = 7'));
 it('preserves original English spelling',()=>expect(confirmedTextSchema.parse('The charecter says “leave.”\nThis is my claim.')).toBe('The charecter says “leave.”\nThis is my claim.'));
 it('uses existing equation checks for shown steps',()=>{const feedback=suggestWorkFeedback({position:0,type:'math',prompt:'2x + 3 = 11',answerKey:'x = 4'},'2x = 14\nx = 7');expect(feedback?.body).toBeTruthy();});
 it('does not automatically interpret English responses',()=>expect(suggestWorkFeedback({position:0,type:'explain',prompt:'Explain the claim.',answerKey:null},'She says “leave”.')).toBe(null));
});
describe('real video safety',()=>{
 it('accepts actual YouTube watch ids',()=>expect(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe('dQw4w9WgXcQ'));
 it('rejects non-YouTube hosts',()=>expect(youtubeId('https://youtube.com.evil.test/watch?v=dQw4w9WgXcQ')).toBe(null));
 it('requires a video rather than a search page',()=>expect(youtubeId('https://www.youtube.com/results?search_query=math')).toBe(null));
 it('targets negative distribution specifically',()=>expect(genericVideoQuery('Math',7,'negative_distribution')).toBe('Math grade 7 Distributing a negative factor to every term lesson'));
 it('targets explaining evidence specifically',()=>expect(genericVideoQuery('English Language Arts',10,'textual_evidence')).toBe('English language arts grade 10 Explaining how textual evidence supports a claim lesson'));
 it('never sends arbitrary feedback or personal information as a query',()=>expect(genericVideoQuery('Math',7,'Jane Smith wrote x=7')).not.toContain('Jane'));
});
