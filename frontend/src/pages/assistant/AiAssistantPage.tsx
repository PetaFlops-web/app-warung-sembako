import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import useSWR, { useSWRConfig } from 'swr';
import {
  Bot,
  History,
  Loader2,
  MessageSquarePlus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { normalizeApiError } from '../../api/client';
import { ApplicationLayout } from '../../components/layout/ApplicationLayout';
import { NAVIGATION_ITEMS, type NavigationKey } from '../../components/layout/navigationItems';
import { Button } from '../../components/ui/Button';
import { AI_CONVERSATIONS_DUMMY, AI_MESSAGES_DUMMY } from '../../data/mock/ai';
import {
  deleteAiConversation,
  getAiConversationMessages,
  getAiConversations,
  sendAiChatMessage,
} from '../../services/ai.service';
import type { AiConversationSummary, AiMessageItem } from '../../types/ai';
import type { UserRole } from '../../types/auth';
import { AiMessageContent } from './AiMessageContent';
import { AiStructuredDataCard } from './AiStructuredDataCard';

export interface AiAssistantPageProps {
  userRole: UserRole;
  userName: string;
  isPreviewMode?: boolean;
  onNavSelect?: (key: NavigationKey) => void;
}

const MAX_MESSAGE_LENGTH = 500;
const CONVERSATIONS_LIST_PARAMS = { halaman: 1, limit: 30 } as const;

let localEntitySequence = 0;
function createLocalEntityId(prefix: string): string {
  localEntitySequence += 1;
  return `${prefix}-${localEntitySequence}`;
}

const STARTER_PROMPTS: readonly { title: string; prompt: string }[] = [
  {
    title: 'Cek Risiko Stok Warung',
    prompt:
      'Tampilkan analisis risiko stok saat ini dan produk mana yang paling mendesak untuk dibeli ulang.',
  },
  {
    title: 'Produk Kritis & Waspada',
    prompt: 'Produk apa saja yang saat ini masuk kategori Kritis dan Waspada?',
  },
  {
    title: 'Prioritas Belanja Restock',
    prompt: 'Buatkan daftar prioritas belanja restock hari ini beserta jumlah kekurangannya.',
  },
  {
    title: 'Ringkasan Kondisi Stok',
    prompt: 'Bagaimana ringkasan kondisi seluruh stok warung saat ini?',
  },
];

// Memformat timestamp pesan/percakapan ke format singkat bahasa Indonesia.
function formatShortTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

// Halaman Chatbot Asisten AI operasional warung & klasterisasi ML di rute terpisah (/assistant).
export function AiAssistantPage({
  userRole,
  userName,
  isPreviewMode = false,
  onNavSelect,
}: AiAssistantPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { mutate: globalMutate } = useSWRConfig();

  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const initialQuery = searchParams.get('q');
    if (initialQuery && initialQuery.trim().length > 0) {
      return null;
    }
    return isPreviewMode ? (AI_CONVERSATIONS_DUMMY[0]?.id ?? null) : null;
  });
  const [draftInput, setDraftInput] = useState<string>(() => {
    const initialQuery = searchParams.get('q');
    return initialQuery ? initialQuery.trim().slice(0, MAX_MESSAGE_LENGTH) : '';
  });
  const [isSending, setIsSending] = useState<boolean>(false);
  const [pendingUserMessage, setPendingUserMessage] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [deletingConversationId, setDeletingConversationId] = useState<string | null>(null);
  const [isMobileHistoryOpen, setIsMobileHistoryOpen] = useState<boolean>(false);
  const [navNotice, setNavNotice] = useState<string | null>(null);

  // State lokal khusus mode DEV preview agar pengguna dapat mencoba percakapan simulasi.
  const [previewConversations, setPreviewConversations] =
    useState<AiConversationSummary[]>(AI_CONVERSATIONS_DUMMY);
  const [previewMessagesMap, setPreviewMessagesMap] =
    useState<Record<string, AiMessageItem[]>>(AI_MESSAGES_DUMMY);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);

  // Membersihkan parameter ?q dari URL setelah nilai awalnya dibaca ke state composer.
  useEffect(() => {
    const queryPrompt = searchParams.get('q');
    if (typeof queryPrompt === 'string' && queryPrompt.trim().length > 0) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('q');
      setSearchParams(nextParams, { replace: true });
      composerRef.current?.focus();
    }
  }, [searchParams, setSearchParams]);

  const {
    data: conversationsData,
    error: conversationsError,
    isLoading: isConversationsLoading,
    mutate: mutateConversations,
  } = useSWR(
    !isPreviewMode ? (['ai-conversations', userRole, CONVERSATIONS_LIST_PARAMS] as const) : null,
    ([, , params]) => getAiConversations(params),
  );

  const {
    data: activeMessagesData,
    error: activeMessagesError,
    isLoading: isMessagesLoading,
    mutate: mutateActiveMessages,
  } = useSWR(
    !isPreviewMode && activeConversationId
      ? (['ai-conversation-messages', userRole, activeConversationId] as const)
      : null,
    ([, , convId]) => getAiConversationMessages(convId),
  );

  const conversations = useMemo(
    () => (isPreviewMode ? previewConversations : (conversationsData?.percakapan ?? [])),
    [isPreviewMode, previewConversations, conversationsData],
  );

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  );

  const visibleMessages = useMemo(() => {
    const rawMessages = isPreviewMode
      ? activeConversationId
        ? (previewMessagesMap[activeConversationId] ?? [])
        : []
      : (activeMessagesData?.pesan ?? []);

    // Hanya tampilkan pesan USER dan ASSISTANT; data TOOL sudah terikat ke data_terstruktur milik ASSISTANT.
    return rawMessages.filter((msg) => msg.peran === 'USER' || msg.peran === 'ASSISTANT');
  }, [isPreviewMode, activeConversationId, previewMessagesMap, activeMessagesData]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [visibleMessages.length, pendingUserMessage, isSending]);

  const handleStartNewConversation = () => {
    setActiveConversationId(null);
    setChatError(null);
    setPendingUserMessage(null);
    setIsMobileHistoryOpen(false);
    composerRef.current?.focus();
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setChatError(null);
    setPendingUserMessage(null);
    setIsMobileHistoryOpen(false);
  };

  const handleDeleteConversation = async (conversationId: string) => {
    if (deletingConversationId) {
      return;
    }

    if (isPreviewMode) {
      setPreviewConversations((prev) => prev.filter((item) => item.id !== conversationId));
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
      }
      return;
    }

    setDeletingConversationId(conversationId);
    setChatError(null);
    try {
      await deleteAiConversation(conversationId);
      if (activeConversationId === conversationId) {
        setActiveConversationId(null);
      }
      await mutateConversations();
    } catch (error) {
      setChatError(normalizeApiError(error).message);
    } finally {
      setDeletingConversationId(null);
    }
  };

  const submitMessage = async (rawText: string) => {
    const text = rawText.trim();
    if (!text || isSending) {
      return;
    }

    if (text.length > MAX_MESSAGE_LENGTH) {
      setChatError(`Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`);
      return;
    }

    setChatError(null);
    setDraftInput('');
    setPendingUserMessage(text);
    setIsSending(true);

    if (isPreviewMode) {
      const targetId = activeConversationId ?? createLocalEntityId('preview-conv');
      const nowIso = new Date().toISOString();

      if (!activeConversationId) {
        const newConv: AiConversationSummary = {
          id: targetId,
          judul: text.length > 48 ? `${text.slice(0, 45)}...` : text,
          dibuat_pada: nowIso,
          diperbarui_pada: nowIso,
        };
        setPreviewConversations((prev) => [newConv, ...prev]);
        setActiveConversationId(targetId);
      }

      const userMsg: AiMessageItem = {
        id: createLocalEntityId('mock-u'),
        peran: 'USER',
        konten: text,
        nama_tool: null,
        data_tool: null,
        dibuat_pada: nowIso,
      };
      const botMsg: AiMessageItem = {
        id: createLocalEntityId('mock-a'),
        peran: 'ASSISTANT',
        konten:
          'Ini adalah balasan simulasi Asisten AI pada mode DEV preview. Pada mode terhubung backend, asisten akan memanggil data stok dan hasil ML clustering secara langsung.',
        nama_tool: null,
        data_tool: null,
        dibuat_pada: nowIso,
      };

      setPreviewMessagesMap((prev) => ({
        ...prev,
        [targetId]: [...(prev[targetId] ?? []), userMsg, botMsg],
      }));
      setPendingUserMessage(null);
      setIsSending(false);
      return;
    }

    try {
      const response = await sendAiChatMessage({
        ...(activeConversationId ? { id_percakapan: activeConversationId } : {}),
        pesan: text,
      });

      const nowIso = new Date().toISOString();
      const targetConvId = response.id_percakapan;
      const targetKey = ['ai-conversation-messages', userRole, targetConvId] as const;

      const optimisticUserMsg: AiMessageItem = {
        id: createLocalEntityId('local-u'),
        peran: 'USER',
        konten: text,
        nama_tool: null,
        data_tool: null,
        dibuat_pada: nowIso,
      };
      const optimisticAssistantMsg: AiMessageItem = {
        id: createLocalEntityId('local-a'),
        peran: 'ASSISTANT',
        konten: response.balasan,
        nama_tool: null,
        data_tool: null,
        data_terstruktur: response.data_terstruktur,
        dibuat_pada: nowIso,
      };

      await globalMutate(
        targetKey,
        (current) => {
          const prevMessages =
            current && typeof current === 'object' && 'pesan' in current && Array.isArray(current.pesan)
              ? (current.pesan as AiMessageItem[])
              : [];
          return {
            percakapan: {
              id: targetConvId,
              judul: response.judul,
              dibuat_pada: nowIso,
              diperbarui_pada: nowIso,
            },
            pesan: [...prevMessages, optimisticUserMsg, optimisticAssistantMsg],
          };
        },
        { revalidate: true },
      );

      setActiveConversationId(targetConvId);
      setPendingUserMessage(null);
      await mutateConversations();
    } catch (error) {
      setChatError(normalizeApiError(error).message);
      setDraftInput(text);
      setPendingUserMessage(null);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(draftInput);
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitMessage(draftInput);
    }
  };

  const handleNavSelect = (key: NavigationKey) => {
    if (onNavSelect) {
      onNavSelect(key);
      return;
    }
    if (key === 'ai-assistant') {
      return;
    }
    const targetItem = NAVIGATION_ITEMS.find((item) => item.key === key);
    setNavNotice(
      `Simulasi: navigasi ke menu "${targetItem?.label ?? key}" belum dihubungkan ke router.`,
    );
  };

  const renderConversationHistoryList = () => (
    <div className="flex h-full flex-col">
      <div className="border-b border-border p-3.5">
        <Button
          type="button"
          variant="primary"
          fullWidth
          onClick={handleStartNewConversation}
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Percakapan Baru</span>
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-2.5">
        <p className="px-2 pb-2 text-caption font-semibold uppercase tracking-wider text-text-muted">
          Riwayat Percakapan
        </p>

        {!isPreviewMode && isConversationsLoading && !conversationsData ? (
          <div className="space-y-2 p-2" role="status">
            {[1, 2, 3].map((row) => (
              <div key={row} className="h-12 animate-pulse rounded-control bg-surface-subtle" />
            ))}
          </div>
        ) : !isPreviewMode && conversationsError && !conversationsData ? (
          <div className="p-2 text-caption text-feedback-danger">
            <p>{normalizeApiError(conversationsError).message}</p>
            <button
              type="button"
              onClick={() => void mutateConversations()}
              className="mt-1 font-semibold text-primary hover:underline cursor-pointer"
            >
              Muat ulang
            </button>
          </div>
        ) : conversations.length === 0 ? (
          <p className="px-2 py-4 text-caption text-text-secondary">
            Belum ada riwayat percakapan. Mulai tanya Asisten AI di sebelah kanan.
          </p>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conv) => {
              const isSelected = conv.id === activeConversationId;
              const isDeletingThis = deletingConversationId === conv.id;

              return (
                <li
                  key={conv.id}
                  className={`group flex items-center gap-1 rounded-control border transition-colors ${
                    isSelected
                      ? 'border-primary/30 bg-primary-soft'
                      : 'border-transparent hover:bg-surface-subtle'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectConversation(conv.id)}
                    className="min-w-0 flex-1 px-2.5 py-2 text-left cursor-pointer"
                  >
                    <p
                      className={`truncate text-caption font-semibold ${
                        isSelected ? 'text-primary' : 'text-text-primary'
                      }`}
                    >
                      {conv.judul}
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-muted">
                      {formatShortTime(conv.diperbarui_pada)}
                    </p>
                  </button>

                  <button
                    type="button"
                    disabled={isDeletingThis}
                    onClick={() => void handleDeleteConversation(conv.id)}
                    aria-label={`Hapus percakapan ${conv.judul}`}
                    className="mr-1.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-text-muted transition-colors hover:bg-feedback-danger-bg hover:text-feedback-danger disabled:opacity-50 cursor-pointer"
                  >
                    {isDeletingThis ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <ApplicationLayout
      pageTitle="Asisten AI"
      userName={userName}
      userRole={userRole}
      activeNavKey="ai-assistant"
      onNavSelect={handleNavSelect}
    >
      <div className="space-y-4">
        {navNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-between gap-3 rounded-large border border-border bg-surface px-4 py-3 text-body text-text-primary"
          >
            <span>{navNotice}</span>
            <button
              type="button"
              onClick={() => setNavNotice(null)}
              aria-label="Tutup pemberitahuan"
              className="rounded-control p-1 text-text-secondary hover:bg-surface-subtle cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-heading-page text-text-primary">Asisten AI Warung</h1>
              <span className="inline-flex items-center gap-1 rounded-pill bg-primary-soft px-2.5 py-0.5 text-caption font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stok & Analisis Risiko</span>
              </span>
              {isPreviewMode && (
                <span className="inline-flex items-center rounded-pill border border-border bg-surface px-2.5 py-0.5 text-caption text-text-secondary">
                  DATA SIMULASI
                </span>
              )}
            </div>
            <p className="mt-1 text-body text-text-secondary">
              Tanyakan kondisi stok, barang yang perlu dibeli ulang, atau produk yang berisiko
              habis secara langsung.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:hidden">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setIsMobileHistoryOpen((prev) => !prev)}
            >
              <History className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Riwayat ({conversations.length})</span>
            </Button>
          </div>
        </header>

        {/* Panel riwayat khusus mobile saat dibuka */}
        {isMobileHistoryOpen && (
          <section
            aria-label="Riwayat percakapan mobile"
            className="max-h-72 overflow-hidden rounded-dialog border border-border bg-surface lg:hidden"
          >
            {renderConversationHistoryList()}
          </section>
        )}

        {/* Workspace split-pane chatbot */}
        <section
          aria-label="Ruang percakapan Asisten AI"
          className="grid min-h-[580px] grid-cols-1 overflow-hidden rounded-dialog border border-border bg-surface lg:h-[calc(100vh-15rem)] lg:grid-cols-12"
        >
          {/* Sidebar riwayat percakapan desktop */}
          <aside className="hidden border-r border-border lg:col-span-4 lg:block xl:col-span-3">
            {renderConversationHistoryList()}
          </aside>

          {/* Area chat utama */}
          <div className="flex min-h-[540px] flex-col lg:col-span-8 xl:col-span-9">
            {/* Header percakapan aktif */}
            <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-subtle/60 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary">
                  <Bot className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-label text-text-primary">
                    {activeConversation?.judul ?? 'Percakapan Baru'}
                  </p>
                  <p className="text-caption text-text-muted">
                    Mode baca-saja · Terhubung ke data warung & analisis stok
                  </p>
                </div>
              </div>
            </div>

            {/* Area daftar pesan */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              {!isPreviewMode && activeConversationId && isMessagesLoading && !activeMessagesData ? (
                <div className="flex h-full items-center justify-center gap-2.5 text-body text-text-secondary">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" aria-hidden="true" />
                  <span>Memuat riwayat pesan…</span>
                </div>
              ) : !isPreviewMode && activeMessagesError && !activeMessagesData ? (
                <div
                  role="alert"
                  className="flex flex-col items-center justify-between gap-3 rounded-large border border-feedback-danger/30 bg-feedback-danger-bg p-4 sm:flex-row"
                >
                  <p className="text-body text-feedback-danger">
                    {normalizeApiError(activeMessagesError).message}
                  </p>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => void mutateActiveMessages()}
                  >
                    Coba Lagi
                  </Button>
                </div>
              ) : visibleMessages.length === 0 && !pendingUserMessage ? (
                <div className="flex h-full flex-col justify-center">
                  <div className="mx-auto w-full max-w-2xl space-y-5">
                    <div className="space-y-1.5">
                      <p className="text-heading-section text-text-primary">
                        Apa yang ingin Anda periksa hari ini?
                      </p>
                      <p className="text-body text-text-secondary">
                        Pilih salah satu contoh pertanyaan cepat atau tulis pertanyaan Anda sendiri
                        di bawah.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {STARTER_PROMPTS.map((item) => (
                        <button
                          key={item.title}
                          type="button"
                          onClick={() => void submitMessage(item.prompt)}
                          className="rounded-large border border-border bg-surface-subtle p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-primary-soft/40 cursor-pointer"
                        >
                          <p className="text-label text-text-primary">{item.title}</p>
                          <p className="mt-1 text-caption text-text-secondary">{item.prompt}</p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleMessages.map((msg) => {
                    const isUser = msg.peran === 'USER';

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[92%] rounded-dialog px-4 py-3 sm:max-w-[82%] ${
                            isUser
                              ? 'bg-primary text-surface'
                              : 'border border-border bg-surface-subtle text-text-primary'
                          }`}
                        >
                          <AiMessageContent content={msg.konten} isUser={isUser} />

                          {!isUser &&
                            Array.isArray(msg.data_terstruktur) &&
                            msg.data_terstruktur.length > 0 && (
                              <div className="space-y-2">
                                {msg.data_terstruktur.map((structuredItem, idx) => (
                                  <AiStructuredDataCard
                                    key={`${msg.id}-sd-${idx}`}
                                    item={structuredItem}
                                    isPreviewMode={isPreviewMode}
                                  />
                                ))}
                              </div>
                            )}
                        </div>
                        <span className="mt-1 px-1 text-[11px] text-text-muted">
                          {isUser ? userName : 'Asisten AI'} · {formatShortTime(msg.dibuat_pada)}
                        </span>
                      </div>
                    );
                  })}

                  {pendingUserMessage && (
                    <div className="flex flex-col items-end">
                      <div className="max-w-[92%] rounded-dialog bg-primary px-4 py-3 text-surface sm:max-w-[82%]">
                        <p className="whitespace-pre-wrap text-body leading-relaxed">
                          {pendingUserMessage}
                        </p>
                      </div>
                    </div>
                  )}

                  {isSending && (
                    <div className="flex items-start">
                      <div
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-2.5 rounded-dialog border border-border bg-surface-subtle px-4 py-3 text-body text-text-secondary"
                      >
                        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                        <span>Asisten sedang memeriksa data stok warung…</span>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Error banner & Composer input */}
            <div className="border-t border-border bg-surface p-3.5 md:p-4">
              {chatError && (
                <div
                  role="alert"
                  className="mb-3 flex items-center justify-between gap-3 rounded-control border border-feedback-danger/30 bg-feedback-danger-bg px-3.5 py-2 text-caption text-feedback-danger"
                >
                  <span>{chatError}</span>
                  <button
                    type="button"
                    onClick={() => setChatError(null)}
                    aria-label="Tutup pesan error"
                    className="shrink-0 font-semibold hover:underline cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              )}

              <form onSubmit={handleFormSubmit} className="space-y-2">
                <div className="flex items-end gap-2.5">
                  <div className="flex-1">
                    <label htmlFor="ai-chat-input" className="sr-only">
                      Tulis pertanyaan untuk Asisten AI
                    </label>
                    <textarea
                      ref={composerRef}
                      id="ai-chat-input"
                      rows={2}
                      maxLength={MAX_MESSAGE_LENGTH}
                      value={draftInput}
                      disabled={isSending}
                      onChange={(event) => setDraftInput(event.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      placeholder="Tanyakan stok produk, daftar belanja restock, atau risiko barang habis…"
                      className="w-full resize-none rounded-control border border-control-border-accessible bg-surface px-3 py-2 text-body text-text-primary placeholder:text-text-muted disabled:bg-surface-subtle disabled:opacity-60"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    disabled={isSending || draftInput.trim().length === 0}
                    isLoading={isSending}
                    loadingText="Mengirim…"
                    className="shrink-0"
                  >
                    <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Kirim</span>
                  </Button>
                </div>

                <div className="flex items-center justify-between text-[11px] text-text-muted">
                  <span>Enter untuk kirim · Shift+Enter untuk baris baru</span>
                  <span className="tabular-nums">
                    {draftInput.length}/{MAX_MESSAGE_LENGTH}
                  </span>
                </div>
              </form>
            </div>
          </div>
        </section>
      </div>
    </ApplicationLayout>
  );
}
