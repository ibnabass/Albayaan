import "server-only";
/**
 * Requêtes de contenu public. Si Supabase n'est pas configuré → contenu d'exemple (marqué is_sample).
 * Les politiques RLS ne renvoient que le contenu publié.
 */
import { cache } from "react";
import { env } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import * as S from "./sample";
import type { Conference, Discipline, Level, LibraryItem, NewsCategory, NewsPost, Notice, Program, PublicQuestion, Speaker, Teacher } from "./types";

const mediaUrl = (path: string | null) => (path ? `${env.supabaseUrl}/storage/v1/object/public/media/${path}` : null);

async function db() { return createClient(); }

export const getDisciplines = cache(async (): Promise<Discipline[]> => {
  const s = await db(); if (!s) return S.SAMPLE_DISCIPLINES;
  const { data, error } = await s.from("disciplines").select("id, name, sort_order").order("sort_order");
  if (error) throw error;
  return data as Discipline[];
});

export const getLevels = cache(async (): Promise<Level[]> => {
  const s = await db(); if (!s) return S.SAMPLE_LEVELS;
  const { data, error } = await s.from("levels").select("discipline_id, rank, name").order("rank");
  if (error) throw error;
  return data as Level[];
});

// ── Enseignants ──
const mapTeacher = (r: any): Teacher => ({ ...r, photo_url: mediaUrl(r.photo_path), subjects: r.subjects ?? [] });

export const getTeachers = cache(async (): Promise<Teacher[]> => {
  const s = await db(); if (!s) return S.SAMPLE_TEACHERS;
  const { data, error } = await s.from("teachers")
    .select("id, slug, name, name_ar, honorific, monogram, photo_path, bio, subjects, specialties, teaching_languages, levels, formats, is_sample")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []).map(mapTeacher);
});

export async function getTeacher(slug: string) {
  return (await getTeachers()).find((t) => t.slug === slug) ?? null;
}

// ── Formations ──
export const getPrograms = cache(async (): Promise<Program[]> => {
  const s = await db(); if (!s) return S.SAMPLE_PROGRAMS;
  const { data, error } = await s.from("programs")
    .select("id, slug, discipline_id, title, summary, objectives, rhythm, levels, formats, is_sample, program_teachers(teachers(slug))")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ ...r, teacher_slugs: (r.program_teachers ?? []).map((pt: any) => pt.teachers?.slug).filter(Boolean) }));
});

export async function getProgram(slug: string) {
  return (await getPrograms()).find((p) => p.slug === slug) ?? null;
}

// ── Actualités ──
export const getNews = cache(async (): Promise<NewsPost[]> => {
  const s = await db();
  const list = s
    ? ((await s.from("news_posts").select("id, slug, category, title, excerpt, body, is_pinned, published_at, is_sample").order("published_at", { ascending: false })).data as NewsPost[] ?? [])
    : [...S.SAMPLE_NEWS].sort((a, b) => b.published_at.localeCompare(a.published_at));
  return list;
});

export async function getNewsByCategory(category?: NewsCategory) {
  const all = await getNews();
  return category ? all.filter((n) => n.category === category) : all;
}

export async function getNewsPost(slug: string) {
  return (await getNews()).find((n) => n.slug === slug) ?? null;
}

export const getNotices = cache(async (): Promise<Notice[]> => {
  const s = await db(); if (!s) return S.SAMPLE_NOTICES;
  const { data } = await s.from("notices").select("id, text, is_sample").order("sort_order");
  return (data ?? []) as Notice[];
});

// ── Al-Minbar ──
export const getSpeakers = cache(async (): Promise<Speaker[]> => {
  const s = await db(); if (!s) return S.SAMPLE_SPEAKERS;
  const { data, error } = await s.from("minbar_speakers")
    .select("id, slug, name, name_ar, honorific, monogram, bio, topics, is_sample, teachers(slug)").order("sort_order");
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ ...r, teacher_slug: r.teachers?.slug ?? null }));
});

export const getConferences = cache(async (): Promise<Conference[]> => {
  const s = await db();
  if (!s) return [...S.SAMPLE_CONFERENCES].sort((a, b) => b.starts_at.localeCompare(a.starts_at));
  const { data, error } = await s.from("minbar_conferences")
    .select("id, slug, title, summary, theme, starts_at, duration_min, stream_url, replay_url, is_sample, minbar_speakers(slug)")
    .order("starts_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ ...r, speaker_slug: r.minbar_speakers?.slug ?? null }));
});

export async function getConference(slug: string) {
  return (await getConferences()).find((c) => c.slug === slug) ?? null;
}

/** Questions du questionnaire, sans la bonne réponse (vue minbar_questions_public) */
export async function getPublicQuestions(conference: Conference): Promise<PublicQuestion[]> {
  const s = await db();
  if (!s) return S.sampleQuestionsFull(conference.slug).map(({ correct_index: _c, ...q }) => q);
  const { data } = await s.from("minbar_questions_public").select("id, position, kind, prompt, options").eq("conference_id", conference.id).order("position");
  return (data ?? []) as PublicQuestion[];
}

// ── Bibliothèque ──
export const getLibrary = cache(async (): Promise<LibraryItem[]> => {
  const s = await db(); if (!s) return S.SAMPLE_LIBRARY;
  const { data, error } = await s.from("library_items")
    .select("id, slug, kind, discipline_id, level_rank, language, title, author, description, pages, duration_min, access, file_path, external_url, published_at, is_sample")
    .order("published_at", { ascending: false });
  if (error) throw error;
  // Le chemin du fichier ne quitte jamais le serveur : on expose seulement « has_file »
  return (data ?? []).map(({ file_path, external_url, ...r }: any) => ({ ...r, has_file: Boolean(file_path || external_url) }));
});
