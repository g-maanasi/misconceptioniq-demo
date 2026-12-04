import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import {
  confirmedTextSchema,
  genericVideoQuery,
  misconceptionSkill,
  skillSchema,
  skills,
  videoSchema,
} from "./work-review";
export const prepareWorkImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        assessmentId: z.string().uuid(),
        studentId: z.string().uuid(),
        position: z.number().int().min(0),
        mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const own = await context.supabase.rpc("owns_assessment", { a: data.assessmentId });
    if (!own.data) throw new Error("Teacher access required.");
    const path = `${context.userId}/${crypto.randomUUID()}.${data.mime === "image/jpeg" ? "jpg" : data.mime === "image/png" ? "png" : "webp"}`;
    const r = await context.supabase
      .from("work_images")
      .insert({
        owner_id: context.userId,
        assessment_id: data.assessmentId,
        student_id: data.studentId,
        question_position: data.position,
        storage_path: path,
      })
      .select("id,storage_path")
      .single();
    if (r.error) throw new Error("Choose an enrolled student and assignment question.");
    return r.data;
  });
export const transcribeWorkImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.string().uuid().parse(v))
  .handler(async ({ data, context }) => {
    const img = await context.supabase.from("work_images").select("*").eq("id", data).single();
    if (img.error) throw new Error("Image unavailable.");
    const blob = await context.supabase.storage
      .from("student-work")
      .download(img.data.storage_path);
    if (blob.error) throw new Error("Upload failed. Choose the image again.");
    const { transcribe } = await import("./work-review.server");
    const text = await transcribe(blob.data);
    const r = await context.supabase
      .from("work_images")
      .update({ transcription: text })
      .eq("id", data);
    if (r.error) throw new Error("Transcription could not be saved.");
    return { text };
  });
export const saveWorkGrade = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        imageId: z.string().uuid(),
        text: confirmedTextSchema,
        body: z.string().min(1).max(4000),
        next: z.string().max(2000),
        skill: skillSchema,
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const r = await context.supabase.rpc("save_work_image_grade", {
      p_image: data.imageId,
      p_text: data.text,
      p_body: data.body,
      p_next: data.next,
      p_family: data.skill,
      p_title: skills[data.skill],
    });
    if (r.error)
      throw new Error("Grade could not be saved. Check the transcription and assignment status.");
    return { feedbackId: r.data };
  });
export const getWorkImages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.string().uuid().parse(v))
  .handler(async ({ data, context }) => {
    const r = await context.supabase
      .from("work_images")
      .select("*")
      .eq("assessment_id", data)
      .order("created_at", { ascending: false })
      .limit(100);
    if (r.error) throw new Error("Images unavailable.");
    return Promise.all(
      r.data.map(async (img) => {
        const signed = await context.supabase.storage
          .from("student-work")
          .createSignedUrl(img.storage_path, 300);
        return { ...img, url: signed.data?.signedUrl ?? null };
      }),
    );
  });
export const getLessonVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) => z.string().uuid().parse(v))
  .handler(async ({ data, context }) => {
    const db = context.supabase;
    const cl = await db
      .from("misconception_clusters")
      .select("family,run_id")
      .eq("id", data)
      .single();
    if (cl.error) throw new Error("Pattern unavailable.");
    const run = await db
      .from("analysis_runs")
      .select("assessment_id")
      .eq("id", cl.data.run_id)
      .single();
    if (run.error) throw new Error("Assignment unavailable.");
    const [assignment, members, questions] = await Promise.all([
      db
        .from("assessments")
        .select("subject,grade,skill")
        .eq("id", run.data.assessment_id)
        .single(),
      db.from("cluster_members").select("evidence").eq("cluster_id", data),
      db
        .from("assessment_questions")
        .select("position,prompt")
        .eq("assessment_id", run.data.assessment_id),
    ]);
    if (assignment.error || members.error || questions.error)
      throw new Error("Assignment unavailable.");
    const { subject, grade, skill: objective } = assignment.data;
    const evidence = z.array(z.object({ position: z.number().int(), kind: z.string().optional() }));
    const counts = new Map<keyof typeof skills, number>();
    for (const member of members.data) {
      const skillsForMember = new Set(
        (evidence.safeParse(member.evidence).data ?? []).map((entry) =>
          misconceptionSkill(
            cl.data.family,
            entry.kind,
            questions.data.find((q) => q.position === entry.position)?.prompt,
          ),
        ),
      );
      for (const skill of skillsForMember) {
        if (skill) counts.set(skill, (counts.get(skill) ?? 0) + 1);
      }
    }
    const skill =
      [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? misconceptionSkill(cl.data.family);
    const query = genericVideoQuery(subject, grade, skill ?? "teacher_review", objective);
    if (!skill || skill === "teacher_review") return { query, videos: [], error: null };
    // A provider marker forces old Firecrawl-only cache entries to refresh.
    const cacheKey = `youtube-v3:${query}`;
    const cached = await db
      .from("video_searches")
      .select("videos,query,searched_at")
      .eq("cluster_id", data)
      .eq("owner_id", context.userId)
      .maybeSingle();
    const recent = Date.now() - Date.parse(cached.data?.searched_at ?? "") < 24 * 60 * 60 * 1000;
    const videosFromCache = z.array(videoSchema).max(3).safeParse(cached.data?.videos).data;
    if (cached.data?.query === cacheKey && recent && videosFromCache?.length) {
      return { query, videos: videosFromCache, error: null };
    }
    try {
      const { searchVideos } = await import("./work-review.server");
      const videos = await searchVideos(query, skills[skill]);
      const saved = await db.from("video_searches").upsert(
        {
          owner_id: context.userId,
          cluster_id: data,
          query: cacheKey,
          videos,
          searched_at: new Date().toISOString(),
        },
        { onConflict: "owner_id,cluster_id" },
      );
      if (saved.error) throw new Error("Video results could not be saved.");
      return { query, videos, error: null };
    } catch (error) {
      console.error("Video search failed", error instanceof Error ? error.message : "unknown");
      return {
        query,
        videos: [],
        error: "Video search is unavailable. Try again or search YouTube.",
      };
    }
  });
export const addLessonVideo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v) =>
    z
      .object({
        clusterId: z.string().uuid(),
        lessonId: z.string().max(120),
        videoId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
      })
      .parse(v),
  )
  .handler(async ({ data, context }) => {
    const cached = await context.supabase
      .from("video_searches")
      .select("videos,query")
      .eq("cluster_id", data.clusterId)
      .eq("owner_id", context.userId)
      .single();
    if (cached.error || !cached.data.query.startsWith("youtube-v3:"))
      throw new Error("Search for videos first.");
    const v = z
      .array(videoSchema)
      .parse(cached.data.videos)
      .find((v) => v.videoId === data.videoId);
    if (!v) throw new Error("Only verified search results can be added.");
    const { verifiedVideo } = await import("./work-review.server");
    const metadata = await verifiedVideo(v.videoId);
    if (!metadata) throw new Error("This video is no longer available to preview.");
    const r = await context.supabase
      .from("lesson_videos")
      .upsert(
        {
          cluster_id: data.clusterId,
          lesson_id: data.lessonId,
          video_id: v.videoId,
          title: metadata.title,
          channel: metadata.channel,
          explanation: v.explanation,
        },
        { onConflict: "cluster_id,lesson_id,video_id", ignoreDuplicates: true },
      );
    if (r.error) throw new Error("Video could not be added.");
    return { ok: true };
  });
export const listSavedVideos = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const r = await context.supabase.from("lesson_videos").select("*").order("title").limit(300);
    if (r.error) throw new Error("Saved videos unavailable.");
    return r.data;
  });
