import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { Upload, FileText, ScanText, Check, LockKeyhole } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  prepareWorkImage,
  transcribeWorkImage,
  saveWorkGrade,
  getWorkImages,
} from "@/lib/work-review.functions";
import {
  imageError,
  skills,
  skillSchema,
  suggestWorkFeedback,
  type Skill,
} from "@/lib/work-review";
import type { Assignment } from "@/lib/miq";
import type { Workspace } from "@/lib/app.functions";
export function WorkImageGrading({
  assignment: a,
  workspace: w,
}: {
  assignment: Assignment;
  workspace: Workspace;
}) {
  const prepare = useServerFn(prepareWorkImage),
    transcribe = useServerFn(transcribeWorkImage),
    save = useServerFn(saveWorkGrade),
    list = useServerFn(getWorkImages),
    qc = useQueryClient(),
    input = useRef<HTMLInputElement>(null);
  const students = w.members
    .filter((m) => m.classroom_id === a.classroom_id)
    .map((m) => w.profiles.find((p) => p.id === m.student_id))
    .filter((p) => p !== undefined);
  const [student, setStudent] = useState(students[0]?.id ?? ""),
    [position, setPosition] = useState(a.questions[0]?.position ?? 0),
    [mode, setMode] = useState("text"),
    [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [imageId, setImageId] = useState(""),
    [uploadPath, setUploadPath] = useState(""),
    [uploaded, setUploaded] = useState(false),
    [text, setText] = useState(""),
    [body, setBody] = useState(""),
    [next, setNext] = useState(""),
    [skill, setSkill] = useState<Skill>("teacher_review"),
    [checked, setChecked] = useState(false),
    [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const { data: images } = useQuery({
    queryKey: ["work-images", a.id],
    queryFn: () => list({ data: a.id }),
  });
  const question = a.questions.find((q) => q.position === position);
  function reset() {
    setFile(null);
    setPreview("");
    setImageId("");
    setUploadPath("");
    setUploaded(false);
    setText("");
    setBody("");
    setNext("");
    setChecked(false);
    setSaved(false);
    setError("");
    setSkill("teacher_review");
  }
  function switchMode(nextMode: string) {
    if (mode === nextMode) return;
    reset();
    setMode(nextMode);
  }
  async function read(file: File) {
    const invalid = imageError(file.type, file.size);
    if (invalid) {
      setError(invalid);
      return;
    }
    reset();
    setBusy("Preparing preview…");
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(String(reader.result));
      setFile(file);
      setBusy("");
    };
    reader.onerror = () => {
      setError("The image could not be opened. Choose it again to retry.");
      setBusy("");
    };
    reader.readAsDataURL(file);
  }
  async function process() {
    if (!file) return;
    setBusy("Transcribing…");
    setError("");
    try {
      let id = imageId;
      let path = uploadPath;
      if (!id) {
        const mime =
          file.type === "image/jpeg"
            ? "image/jpeg"
            : file.type === "image/png"
              ? "image/png"
              : "image/webp";
        const record = await prepare({
          data: { assessmentId: a.id, studentId: student, position, mime },
        });
        id = record.id;
        path = record.storage_path;
        setImageId(id);
        setUploadPath(path);
      }
      if (!uploaded) {
        const storage = supabase.storage.from("student-work");
        const result = await storage.upload(path, file, { contentType: file.type });
        if (result.error && !(await storage.exists(path)).data) {
          throw new Error("Upload failed. Select Retry transcription to try again.");
        }
        setUploaded(true);
      }
      const result = await transcribe({ data: id });
      setText(result.text);
      setBody("");
      setNext("");
      setSkill("teacher_review");
      setChecked(false);
      setSaved(false);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to transcribe. Try again.");
    } finally {
      setBusy("");
    }
  }
  return (
    <section className="border-y border-border py-6 my-6">
      <div className="flex flex-wrap justify-between gap-3 items-center">
        <h2 className="text-xl">Grade student work</h2>
        <span className="text-xs text-muted-foreground flex gap-2 items-center">
          <LockKeyhole size={14} />
          Private teacher review
        </span>
      </div>
      <div className="flex gap-2 my-5">
        <Button
          variant={mode === "text" ? "secondary" : "outline"}
          disabled={!!busy}
          onClick={() => switchMode("text")}
        >
          <FileText />
          Text input
        </Button>
        <Button
          variant={mode === "image" ? "secondary" : "outline"}
          disabled={!!busy}
          onClick={() => switchMode("image")}
        >
          <Upload />
          Upload image
        </Button>
      </div>
      <div className="form-grid">
        <label>
          Student
          <select
            disabled={!!imageId || !!busy}
            value={student}
            onChange={(e) => setStudent(e.target.value)}
          >
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.full_name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Question
          <select
            disabled={!!imageId || !!busy}
            value={position}
            onChange={(e) => setPosition(Number(e.target.value))}
          >
            {a.questions.map((q) => (
              <option value={q.position} key={q.position}>
                Question {q.position + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      {question && (
        <div className="my-4 text-sm leading-6">
          <p>{question.prompt}</p>
          {question.passage && (
            <blockquote className="border-l-2 border-sage pl-4 mt-3 whitespace-pre-wrap">
              {question.passage}
            </blockquote>
          )}
          {question.rubric?.length ? (
            <p className="mt-3 text-muted-foreground">Rubric: {question.rubric.join(" · ")}</p>
          ) : null}
        </div>
      )}
      {mode === "image" && (
        <>
          <input
            ref={input}
            type="file"
            className="hidden"
            aria-label="Student work image"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void read(f);
              e.target.value = "";
            }}
          />
          <div className="flex gap-3 flex-wrap my-4">
            <Button variant="outline" disabled={!!busy} onClick={() => input.current?.click()}>
              <Upload />
              {file ? "Choose another image" : "Choose image"}
            </Button>
            <Button
              disabled={!file || !student || !question || !!busy || saved}
              onClick={() => void process()}
            >
              <ScanText />
              {busy || (error && file ? "Retry transcription" : "Transcribe image")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mb-4">JPG, PNG, WebP · up to 10 MB</p>
        </>
      )}
      <div className={preview && mode === "image" ? "grid md:grid-cols-2 gap-5" : "grid gap-5"}>
        {preview && mode === "image" && (
          <figure className="min-w-0">
            <img
              src={preview}
              alt="Student work preview"
              onError={() => {
                setFile(null);
                setPreview("");
                setError("This image cannot be opened. Choose another JPG, PNG, or WebP file.");
              }}
              className="w-full max-h-96 object-contain border border-border bg-card rounded-md"
            />
          </figure>
        )}
        <label>
          {mode === "image" ? "Editable transcription" : "Student response"}
          <textarea
            disabled={!!busy || saved}
            className="min-h-64 whitespace-pre-wrap"
            value={text}
            maxLength={24000}
            onChange={(e) => {
              setText(e.target.value);
              setChecked(false);
              setBody("");
              setNext("");
              setSkill("teacher_review");
            }}
          />
        </label>
      </div>
      {/\[illegible\]/i.test(text) && (
        <p className="notice mt-4">
          Some writing is unclear. Correct every [illegible] section before grading.
        </p>
      )}
      {text && (
        <>
          <label className="flex items-center gap-3 my-5">
            <input
              type="checkbox"
              className="w-4 h-4"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
            />
            {mode === "image"
              ? "I reviewed the transcription against the original work."
              : "I confirmed the student response."}
          </label>
          {a.subject !== "English Language Arts" && (
            <Button
              variant="outline"
              disabled={!checked || !!busy || saved || /\[illegible\]/i.test(text)}
              onClick={() => {
                if (!question) return;
                const d = suggestWorkFeedback(question, text);
                if (d) {
                  setBody(d.body);
                  setNext(d.nextStep);
                  setSkill(d.skill);
                  setError("");
                } else setError("This response needs teacher review. Enter feedback below.");
              }}
            >
              Check equation steps
            </Button>
          )}
          <div className="grid gap-4 mt-5">
            <label>
              Feedback
              <textarea value={body} maxLength={4000} onChange={(e) => setBody(e.target.value)} />
            </label>
            <label>
              Next step
              <input value={next} maxLength={2000} onChange={(e) => setNext(e.target.value)} />
            </label>
            <label>
              Misconception tag
              <select
                value={skill}
                onChange={(e) => {
                  const v = skillSchema.safeParse(e.target.value);
                  if (v.success) setSkill(v.data);
                }}
              >
                {Object.entries(skills).map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <Button
            className="mt-5"
            disabled={
              !checked ||
              !text.trim() ||
              !student ||
              !question ||
              (mode === "image" && !uploaded) ||
              !body.trim() ||
              !!busy ||
              saved ||
              /\[illegible\]/i.test(text) ||
              a.status !== "published"
            }
            onClick={async () => {
              setBusy("Saving grade…");
              setError("");
              try {
                let id = imageId;
                if (!id) {
                  const record = await prepare({
                    data: { assessmentId: a.id, studentId: student, position, mime: "image/png" },
                  });
                  id = record.id;
                  setImageId(id);
                }
                await save({ data: { imageId: id, text, body, next, skill } });
                setSaved(true);
                await qc.invalidateQueries({ queryKey: ["workspace"] });
                await qc.invalidateQueries({ queryKey: ["work-images", a.id] });
              } catch (e) {
                setError(e instanceof Error ? e.message : "Grade could not be saved.");
              } finally {
                setBusy("");
              }
            }}
          >
            <Check />
            {saved ? "Feedback saved · private" : busy || "Grade response"}
          </Button>
          {saved && (
            <p className="notice mt-4">
              Feedback and misconception saved. Review the draft in Feedback or find a video in Mini
              Lessons.
            </p>
          )}
        </>
      )}
      {saved && (
        <Button variant="outline" className="mt-4" onClick={reset}>
          Grade another response
        </Button>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {a.status !== "published" && (
        <p className="notice mt-4">Publish this assignment before saving grades.</p>
      )}
      {(images ?? [])
        .filter((img) => img.confirmed_text)
        .map((img) => (
          <details className="border-t border-border pt-4 mt-5" key={img.id}>
            <summary className="cursor-pointer text-sm">
              Reviewed work ·{" "}
              {students.find((s) => s.id === img.student_id)?.full_name ?? "Student"} · Question{" "}
              {img.question_position + 1}
            </summary>
            <div className="grid md:grid-cols-2 gap-5 mt-4">
              {img.url && (
                <img
                  src={img.url}
                  alt="Saved student work"
                  className="w-full max-h-80 object-contain"
                />
              )}
              <pre className="whitespace-pre-wrap text-sm">{img.confirmed_text}</pre>
            </div>
          </details>
        ))}
    </section>
  );
}
