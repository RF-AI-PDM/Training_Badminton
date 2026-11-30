import React, { useState } from 'react';
import { Award, Check, Copy, Download, Heart, Send, Share2, X } from 'lucide-react';
import {
  ATHLETE_AVATAR_1,
  BADGE_DEFINITIONS,
  BADGE_EMBLEM_IMAGE,
  formatMinutesToHours,
} from '../data/badgesAndDefaults';
import { CommunityPost, TrainingSession, UserProfile } from '../types/training';
import { downloadSessionShareCardPng } from '../utils/wearableSync';

interface CommunityBadgesPanelProps {
  profile: UserProfile;
  sessions: TrainingSession[];
  posts: CommunityPost[];
  likedPostIds: string[];
  isSignedIn: boolean;
  onPublishPost: (payload: {
    session: TrainingSession;
    caption: string;
    badgeEarned: string;
  }) => Promise<void>;
  onToggleKudos: (post: CommunityPost) => Promise<void>;
  onSignInPrompt: () => Promise<void>;
  activeShareSession: TrainingSession | null;
  onCloseShareModal: () => void;
  onOpenShareSession: (session: TrainingSession) => void;
}

export const CommunityBadgesPanel: React.FC<CommunityBadgesPanelProps> = ({
  profile,
  sessions,
  posts,
  likedPostIds,
  isSignedIn,
  onPublishPost,
  onToggleKudos,
  onSignInPrompt,
  activeShareSession,
  onCloseShareModal,
  onOpenShareSession,
}) => {
  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    sessions[0]?.id || ''
  );
  const [caption, setCaption] = useState(
    'Baru menyelesaikan sesi latihan badminton terukur hari ini. Fokus menjaga ritme footwork dan kecepatan smash!'
  );
  const [publishing, setPublishing] = useState(false);
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  const badgeResults = BADGE_DEFINITIONS.map((badge) => ({
    badge,
    progress: badge.evaluateProgress(sessions, profile),
  }));
  const unlockedBadges = badgeResults.filter((b) => b.progress.unlocked);
  const latestUnlockedTitle =
    unlockedBadges[unlockedBadges.length - 1]?.badge.title || 'Langkah Pertama';

  const selectedSession =
    sessions.find((s) => s.id === selectedSessionId) || sessions[0] || null;

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSession || !caption.trim()) return;
    setPublishing(true);
    setPublishFeedback(null);
    try {
      await onPublishPost({
        session: selectedSession,
        caption: caption.trim().slice(0, 400),
        badgeEarned: latestUnlockedTitle,
      });
      setPublishFeedback('Pencapaian berhasil dibagikan ke komunitas pemain!');
    } catch (err) {
      setPublishFeedback(
        err instanceof Error ? err.message : 'Gagal membagikan ke komunitas.'
      );
    } finally {
      setPublishing(false);
    }
  };

  const buildShareText = (session: TrainingSession) =>
    `Baru menyelesaikan "${session.title}" di KortMetrik: ${session.durationMinutes} menit · Smash puncak ${session.smashSpeedKmh} km/jam · Detak jantung ${session.avgHeartRate} bpm · Lencana: ${latestUnlockedTitle}.`;

  const handleNativeShare = async (session: TrainingSession) => {
    const text = buildShareText(session);
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Pencapaian Latihan Badminton — KortMetrik',
          text,
        });
      } catch {
        // user cancelled native share
      }
    } else {
      await navigator.clipboard.writeText(text);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2500);
    }
  };

  const handleCopyText = async (session: TrainingSession) => {
    await navigator.clipboard.writeText(buildShareText(session));
    setCopiedText(true);
    window.setTimeout(() => setCopiedText(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Gamification Badge System */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center pb-6 border-b border-slate-100">
          <div className="lg:col-span-8">
            <div className="text-xs font-semibold text-emerald-700">
              Sistem Gamifikasi Pencapaian
            </div>
            <h2 className="text-xl font-bold text-slate-900 mt-1">
              Lencana Target Latihan ({unlockedBadges.length}/{BADGE_DEFINITIONS.length} Terbuka)
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
              Setiap kali Anda mencapai target durasi, kecepatan smash, konsistensi footwork, atau sinkronisasi wearable, lencana terbuka otomatis dan siap dibagikan ke sesama pemain.
            </p>
          </div>
          <div className="lg:col-span-4 flex items-center gap-4 bg-slate-900 text-white rounded-xl p-4">
            <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-800 border border-slate-700">
              <img
                src={BADGE_EMBLEM_IMAGE}
                alt="Emblem lencana badminton KortMetrik"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-slate-400">Lencana Terbaru</div>
              <div className="text-sm font-bold text-white truncate mt-0.5">
                {latestUnlockedTitle}
              </div>
              <div className="text-xs font-mono text-amber-400 mt-1 tabular-nums">
                {unlockedBadges.length} dari {BADGE_DEFINITIONS.length} target tercapai
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badgeResults.map(({ badge, progress }) => {
            const pct = Math.round((progress.current / progress.target) * 100);
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                  progress.unlocked
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-slate-50/60 border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-semibold ${
                        progress.unlocked ? 'text-emerald-800' : 'text-slate-500'
                      }`}
                    >
                      Tingkat {badge.tier}
                    </span>
                    <span
                      className={`font-medium ${
                        progress.unlocked ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {progress.unlocked ? 'Tercapai' : 'Terkunci'}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                        progress.unlocked
                          ? 'bg-emerald-700 text-white'
                          : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      <Award className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {badge.title}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {badge.criteriaLabel}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                    {badge.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70">
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 mb-1.5">
                    <span>
                      {progress.current}/{progress.target} {progress.unit}
                    </span>
                    <span>{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        progress.unlocked ? 'bg-emerald-600' : 'bg-slate-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Social Media & Community Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Publish Achievement Form */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-slate-900">
            Bagikan ke Komunitas & Media Sosial
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Publikasikan sesi terbaik Anda ke papan komunitas atau ekspor kartu pencapaian ke WhatsApp & X.
          </p>

          {sessions.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">
              Catat minimal 1 sesi latihan terlebih dahulu untuk dibagikan ke komunitas.
            </p>
          ) : (
            <form onSubmit={handlePublish} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Sesi Latihan
                </label>
                <select
                  value={selectedSession?.id || ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
                >
                  {sessions.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.date} — {s.title} ({s.durationMinutes} mnt)
                    </option>
                  ))}
                </select>
              </div>

              {selectedSession && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex flex-wrap items-center gap-2 font-mono tabular-nums">
                  <span>{formatMinutesToHours(selectedSession.durationMinutes)}</span>
                  <span aria-hidden="true">·</span>
                  <span>Smash {selectedSession.smashSpeedKmh} km/j</span>
                  <span aria-hidden="true">·</span>
                  <span>HR {selectedSession.avgHeartRate} bpm</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-sans font-semibold text-emerald-700">
                    Lencana: {latestUnlockedTitle}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Catatan Pencapaian
                </label>
                <textarea
                  rows={3}
                  required
                  maxLength={400}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>

              {publishFeedback && (
                <p className="text-xs font-medium text-emerald-700">
                  {publishFeedback}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {isSignedIn ? (
                  <button
                    type="submit"
                    disabled={publishing || !selectedSession}
                    className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                    {publishing ? 'Mengirim...' : 'Posting ke Komunitas'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSignInPrompt}
                    className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                  >
                    Masuk Google untuk Posting
                  </button>
                )}

                {selectedSession && (
                  <button
                    type="button"
                    onClick={() => onOpenShareSession(selectedSession)}
                    className="min-h-[44px] px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-xl inline-flex items-center gap-2 transition-colors"
                  >
                    <Share2 className="w-4 h-4" />
                    Bagikan ke Medsos
                  </button>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Community Feed */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                Komunitas Pemain Badminton
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Pencapaian latihan terbaru dari sesama pemain
              </p>
            </div>
            <span className="text-xs text-slate-500 font-mono tabular-nums">
              {posts.length} kiriman
            </span>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {posts.map((post) => {
              const hasLiked = likedPostIds.includes(post.id);
              return (
                <article key={post.id} className="py-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0">
                        <img
                          src={post.authorAvatar || ATHLETE_AVATAR_1}
                          alt={post.authorName}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {post.authorName}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span>{post.authorLevel}</span>
                          {post.createdAtLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{post.createdAtLabel}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {post.badgeEarned && (
                      <div className="text-xs font-semibold text-amber-700 shrink-0">
                        Lencana: {post.badgeEarned}
                      </div>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="text-sm font-semibold text-slate-900">
                      {post.sessionTitle}
                    </div>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      {post.caption}
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="text-xs text-slate-500 font-mono tabular-nums flex flex-wrap items-center gap-2">
                      <span>{post.durationMinutes} menit</span>
                      <span aria-hidden="true">·</span>
                      <span>Smash {post.smashSpeedKmh} km/j</span>
                      <span aria-hidden="true">·</span>
                      <span>HR {post.avgHeartRate} bpm</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleKudos(post)}
                      className={`min-h-[38px] px-3.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        hasLiked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${hasLiked ? 'fill-emerald-700 text-emerald-700' : ''}`}
                      />
                      <span className="font-mono tabular-nums">{post.kudosCount}</span>
                      <span>Apresiasi</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Social Media Share Modal */}
      {activeShareSession && (
        <ShareSessionModal
          session={activeShareSession}
          athleteName={profile.displayName}
          latestUnlockedTitle={latestUnlockedTitle}
          onClose={onCloseShareModal}
        />
      )}
    </div>
  );
};

export interface ShareSessionModalProps {
  session: TrainingSession;
  athleteName: string;
  latestUnlockedTitle: string;
  onClose: () => void;
}

export const ShareSessionModal: React.FC<ShareSessionModalProps> = ({
  session,
  athleteName,
  latestUnlockedTitle,
  onClose,
}) => {
  const [copiedText, setCopiedText] = useState(false);

  const shareText = `Baru menyelesaikan "${session.title}" di KortMetrik: ${session.durationMinutes} menit · Smash puncak ${session.smashSpeedKmh} km/jam · Detak jantung ${session.avgHeartRate} bpm · Lencana: ${latestUnlockedTitle}.`;

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Pencapaian Latihan Badminton — KortMetrik',
          text: shareText,
        });
      } catch {
        // cancelled
      }
    } else {
      await navigator.clipboard.writeText(shareText);
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2500);
    }
  };

  const handleCopyText = async () => {
    await navigator.clipboard.writeText(shareText);
    setCopiedText(true);
    window.setTimeout(() => setCopiedText(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <h3 id="share-modal-title" className="text-base font-bold text-slate-900">
            Bagikan Pencapaian Latihan
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
            aria-label="Tutup jendela bagikan"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 p-4 bg-emerald-950 text-white rounded-xl">
          <div className="text-xs text-emerald-300 font-semibold">
            KortMetrik · {session.date}
          </div>
          <div className="text-base font-bold mt-1">{session.title}</div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
            <div>
              <div className="text-emerald-300/80 font-sans">Durasi</div>
              <div className="text-sm font-bold">{session.durationMinutes} mnt</div>
            </div>
            <div>
              <div className="text-emerald-300/80 font-sans">Smash</div>
              <div className="text-sm font-bold">{session.smashSpeedKmh} km/j</div>
            </div>
            <div>
              <div className="text-emerald-300/80 font-sans">Detak</div>
              <div className="text-sm font-bold">{session.avgHeartRate} bpm</div>
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            Bagikan ke WhatsApp
          </a>

          <a
            href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            Bagikan ke X
          </a>

          <button
            type="button"
            onClick={handleNativeShare}
            className="min-h-[44px] px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Share2 className="w-4 h-4" />
            Bagikan Langsung
          </button>

          <button
            type="button"
            onClick={handleCopyText}
            className="min-h-[44px] px-4 py-2.5 border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            {copiedText ? (
              <Check className="w-4 h-4 text-emerald-700" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
            {copiedText ? 'Tersalin!' : 'Salin Teks'}
          </button>

          <button
            type="button"
            onClick={() =>
              downloadSessionShareCardPng(
                session,
                athleteName,
                latestUnlockedTitle
              )
            }
            className="sm:col-span-2 min-h-[44px] px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            Unduh Kartu Gambar (.PNG)
          </button>
        </div>
      </div>
    </div>
  );
};
