"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  MessageCircle,
  MapPin,
  Bike,
  Trash2,
  Send,
  User as UserIcon,
  ExternalLink,
  AlertTriangle,
} from "lucide-react";
import type { PostItem, PostCommentItem } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/contexts/I18nContext";
import { formatRelativeTime } from "@/lib/utils";

interface PostCardProps {
  post: PostItem;
  onDeleted?: (postId: string) => void;
}

const STATUS_DOT: Record<string, string> = {
  riding: "bg-emerald-500",
  available: "bg-brand-500",
  break: "bg-amber-400",
  garage: "bg-slate-400",
  emergency: "bg-red-600 animate-ping",
};

export function PostCard({ post, onDeleted }: PostCardProps) {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const router = useRouter();

  const [liked, setLiked] = useState(post.likedByMe);
  const [likesCount, setLikesCount] = useState(post.likesCount);
  const [comments, setComments] = useState<PostCommentItem[]>(post.comments || []);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount);
  const [showComments, setShowComments] = useState((post.comments || []).length > 0);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const canDelete = user && (user.id === post.userId || user.role === "ADMIN");
  const isEmergencyPost = Boolean(
    post.bikeTag?.includes("ACİL") ||
      post.content.includes("ACİL DURUM") ||
      post.content.includes("SOS")
  );
  const googleMapsUrl =
    post.latitude != null && post.longitude != null
      ? `https://www.google.com/maps?q=${post.latitude},${post.longitude}`
      : post.location
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(post.location)}`
      : null;

  const handleToggleLike = async () => {
    if (!user) {
      router.push("/login?redirect=/");
      return;
    }
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => (nextLiked ? c + 1 : Math.max(0, c - 1)));

    const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login?redirect=/");
      return;
    }
    const content = commentText.trim();
    if (!content) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/posts/${post.id}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (res.ok) {
        const data = await res.json();
        setComments((prev) => [...prev, data.comment]);
        setCommentsCount(data.commentsCount);
        setCommentText("");
        setShowComments(true);
      }
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const res = await fetch(`/api/posts/${post.id}/comments/${commentId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      setCommentsCount((c) => Math.max(0, c - 1));
    }
  };

  const handleDeletePost = async () => {
    if (!confirm(t.social.confirmDeletePost)) return;
    const res = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
    if (res.ok && onDeleted) {
      onDeleted(post.id);
    }
  };

  return (
    <article
      className={`rounded-3xl border overflow-hidden shadow-sm transition-colors ${
        isEmergencyPost
          ? "border-2 border-red-500 bg-red-500/5 dark:bg-red-950/20 shadow-lg shadow-red-500/10"
          : "border-slate-200 dark:border-carbon-800 bg-white dark:bg-carbon-900 hover:border-brand-500/30"
      }`}
    >
      {isEmergencyPost && (
        <div className="bg-red-600 text-white px-4 py-2 text-xs font-black flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="w-4 h-4 animate-pulse" />
            {lang === "tr" ? "ACİL DURUM BİLDİRİMİ (SOS)" : "EMERGENCY SOS ALERT"}
          </span>
          {googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white text-red-600 hover:bg-red-50 text-[11px] font-black transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              {lang === "tr" ? "Google Maps'te Aç" : "Open in Google Maps"}
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      )}
      {/* Header */}
      <div className="p-4 sm:p-5 flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link href={`/sellers/${post.user.id}`} className="relative shrink-0">
            {post.user.avatarUrl ? (
              <img
                src={post.user.avatarUrl}
                alt={post.user.fullName}
                className="w-11 h-11 rounded-full object-cover border-2 border-brand-500/40"
              />
            ) : (
              <div className="w-11 h-11 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center border-2 border-brand-500/30">
                <UserIcon className="w-5 h-5" />
              </div>
            )}
            <span
              className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white dark:ring-carbon-900 ${
                STATUS_DOT[post.user.ridingStatus || "available"] || "bg-brand-500"
              }`}
            />
          </Link>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/sellers/${post.user.id}`}
                className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white hover:text-brand-500 truncate"
              >
                {post.user.fullName}
              </Link>
              {post.user.bikeInfo && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-brand-500/10 text-brand-600 dark:text-brand-400">
                  <Bike className="w-3 h-3" />
                  {post.user.bikeInfo}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              <span>{formatRelativeTime(post.createdAt, lang)}</span>
              {post.location && (
                <>
                  <span>•</span>
                  {googleMapsUrl ? (
                    <a
                      href={googleMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-400 hover:underline font-bold"
                      title={lang === "tr" ? "Google Maps'te aç" : "Open in Google Maps"}
                    >
                      <MapPin className="w-3 h-3 text-red-500" />
                      {post.location}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 font-medium">
                      <MapPin className="w-3 h-3 text-brand-500" />
                      {post.location}
                    </span>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {canDelete && (
          <button
            type="button"
            onClick={handleDeletePost}
            title={t.social.deletePost}
            className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Content */}
      {post.content && (
        <div className="px-4 sm:px-5 pb-4">
          <p className="text-sm sm:text-[15px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-line">
            {post.content}
          </p>
          {isEmergencyPost && googleMapsUrl && (
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold shadow-md shadow-red-600/25 transition-colors"
            >
              <MapPin className="w-4 h-4" />
              <span>
                {post.location || (lang === "tr" ? "Konumu Gör" : "View Location")} — Google Maps
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {post.bikeTag && !isEmergencyPost && post.bikeTag !== post.user.bikeInfo && (
            <span className="mt-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 dark:bg-carbon-800 text-slate-700 dark:text-slate-300">
              <Bike className="w-3.5 h-3.5 text-brand-500" />
              {post.bikeTag}
            </span>
          )}
        </div>
      )}

      {/* Photo */}
      {post.imageUrl && (
        <div className="bg-carbon-950 max-h-[480px] overflow-hidden border-y border-slate-100 dark:border-carbon-800">
          <img
            src={post.imageUrl}
            alt={post.bikeTag || post.user.fullName}
            className="w-full max-h-[480px] object-cover"
          />
        </div>
      )}

      {/* Actions Bar */}
      <div className="px-4 sm:px-5 py-3 flex items-center gap-3 border-t border-slate-100 dark:border-carbon-800">
        <button
          type="button"
          onClick={handleToggleLike}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all ${
            liked
              ? "bg-red-500/15 text-red-500"
              : "bg-slate-100 dark:bg-carbon-850 text-slate-600 dark:text-slate-300 hover:text-red-500"
          }`}
        >
          <Heart className={`w-4 h-4 ${liked ? "fill-current scale-110" : ""}`} />
          <span>{likesCount}</span>
          <span className="hidden sm:inline">{t.social.likes}</span>
        </button>

        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-100 dark:bg-carbon-850 text-slate-600 dark:text-slate-300 hover:text-brand-500 transition-colors"
        >
          <MessageCircle className="w-4 h-4" />
          <span>{commentsCount}</span>
          <span className="hidden sm:inline">{t.social.comments}</span>
        </button>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-slate-100 dark:border-carbon-800 bg-slate-50/70 dark:bg-carbon-950/50 space-y-3">
          {comments.length > 0 && (
            <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
              {comments.map((c) => {
                const canDelComment =
                  user && (user.id === c.userId || user.role === "ADMIN");
                return (
                  <div key={c.id} className="flex items-start gap-2.5 group">
                    <Link href={`/sellers/${c.user.id}`} className="shrink-0 mt-0.5">
                      {c.user.avatarUrl ? (
                        <img
                          src={c.user.avatarUrl}
                          alt={c.user.fullName}
                          className="w-7 h-7 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-brand-500/15 text-brand-500 flex items-center justify-center">
                          <UserIcon className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </Link>
                    <div className="flex-1 min-w-0 rounded-2xl bg-white dark:bg-carbon-900 border border-slate-200/80 dark:border-carbon-800 px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Link
                            href={`/sellers/${c.user.id}`}
                            className="text-xs font-extrabold text-slate-900 dark:text-white hover:text-brand-500 truncate"
                          >
                            {c.user.fullName}
                          </Link>
                          <span className="text-[10px] text-slate-400">
                            {formatRelativeTime(c.createdAt, lang)}
                          </span>
                        </div>
                        {canDelComment && (
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 mt-0.5">
                        {c.content}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Comment Form */}
          <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder={
                user ? t.social.commentPlaceholder : t.social.loginToPost
              }
              className="flex-1 rounded-xl border border-slate-200 dark:border-carbon-700 bg-white dark:bg-carbon-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:border-brand-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={submittingComment || !commentText.trim()}
              className="px-3.5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.social.sendComment}</span>
            </button>
          </form>
        </div>
      )}
    </article>
  );
}
