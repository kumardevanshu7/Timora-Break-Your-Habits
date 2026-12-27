import React, { useEffect, useRef, useState } from 'react';
import { Award, Check, Lock, Sparkles, X } from 'lucide-react';
import {
  SHOP_CARD_THEMES,
  SHOP_TITLE_BADGES,
} from '../config/xpShop';
import { useModalEffects } from '../hooks/useModalEffects';
import { useSheetDragClose } from '../hooks/useSheetDragClose';
import { GreetingTicketCard } from './GreetingTicketCard';
import { hapticSuccess, hapticTap } from '../utils/haptics';

interface XpShopModalProps {
  open: boolean;
  totalEarnedXp: number;
  overallLevel: number;
  spentXp: number;
  unlockedShopIds: string[];
  equippedCardId: string;
  equippedTitleId: string;
  userName: string;
  onUnlock: (id: string) => { ok: boolean; reason?: 'owned' | 'insufficient_xp' | 'invalid_item' };
  onEquip: (id: string, kind: 'card' | 'title') => void;
  onClose: () => void;
}

export const XpShopModal: React.FC<XpShopModalProps> = ({
  open,
  totalEarnedXp,
  overallLevel,
  spentXp,
  unlockedShopIds,
  equippedCardId,
  equippedTitleId,
  userName,
  onUnlock,
  onEquip,
  onClose,
}) => {
  const [tab, setTab] = useState<'cards' | 'titles'>('cards');
  const [feedback, setFeedback] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);
  useModalEffects(open, onClose);
  const drag = useSheetDragClose({ onClose });

  useEffect(() => {
    if (!open) {
      setFeedback(null);
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
        flashTimerRef.current = null;
      }
    }
  }, [open]);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current !== null) {
        window.clearTimeout(flashTimerRef.current);
      }
    };
  }, []);

  if (!open) return null;

  const spendableXp = Math.max(0, totalEarnedXp - spentXp);

  const flashMsg = (msg: string) => {
    setFeedback(msg);
    if (flashTimerRef.current !== null) {
      window.clearTimeout(flashTimerRef.current);
    }
    flashTimerRef.current = window.setTimeout(() => {
      flashTimerRef.current = null;
      setFeedback(null);
    }, 2200);
  };

  const handleAction = (id: string, name: string, costXp: number, kind: 'card' | 'title') => {
    const owned = unlockedShopIds.includes(id);
    if (owned) {
      hapticTap();
      onEquip(id, kind);
      flashMsg(`${name} equipped!`);
      return;
    }
    const res = onUnlock(id);
    if (res.ok) {
      hapticSuccess();
      onEquip(id, kind);
      flashMsg(`Unlocked & equipped ${name}!`);
    } else {
      hapticTap();
      flashMsg(`Need ${Math.max(0, costXp - spendableXp).toLocaleString()} more XP`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="XP Cosmetic Shop"
      style={drag.backdropStyle}
      onClick={onClose}
    >
      {/* Sleek dark museum backdrop so the glowing Pic-1 ticket cards pop! */}
      <div
        className="w-full max-w-[460px] max-h-[92vh] bg-[#1C1C1E] text-white rounded-t-[32px] overflow-hidden flex flex-col animate-sheet-up shadow-2xl border-t border-white/10"
        style={{ ...drag.sheetStyle, paddingBottom: 'calc(var(--sab) + 18px)' }}
        onTransitionEnd={drag.onSheetTransitionEnd}
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        {/* Drag handle & Header */}
        <div
          className="shrink-0 touch-none cursor-grab active:cursor-grabbing border-b border-white/10"
          {...drag.handleTouchProps}
        >
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-11 h-1.5 rounded-full bg-white/25" />
          </div>
          <div className="px-5 pt-1.5 pb-3.5 flex items-center justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold uppercase tracking-widest text-orange-400">
                <Sparkles className="w-3.5 h-3.5" />
                XP Shop • No Real Money
              </div>
              <h2 className="font-serif text-[25px] leading-tight text-white">
                Collectible Cards
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close XP shop"
              className="-mr-1.5 w-11 h-11 rounded-full flex items-center justify-center active:scale-95 transition shrink-0"
            >
              <span className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center">
                <X className="w-[18px] h-[18px] text-white" />
              </span>
            </button>
          </div>
        </div>

        {/* Balance banner + Tabs */}
        <div className="px-5 pt-3 pb-2.5 shrink-0 space-y-3 bg-[#1C1C1E]">
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 px-4 py-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[10.5px] font-semibold text-white/60 uppercase tracking-wider">
                Available XP
              </p>
              <p className="text-[20px] font-extrabold text-white tabular-nums leading-tight">
                {spendableXp.toLocaleString()} XP
              </p>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] font-semibold text-emerald-400">
                Level {overallLevel} stays safe
              </p>
              <p className="text-[10.5px] text-white/50">
                Spending never lowers level
              </p>
            </div>
          </div>

          <div className="flex gap-2 p-1 rounded-full bg-white/[0.07] border border-white/10">
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setTab('cards');
              }}
              className={`flex-1 py-2 rounded-full text-[12px] font-bold transition ${
                tab === 'cards' ? 'bg-white text-[#171717]' : 'text-white/70'
              }`}
            >
              Greeting Cards ({SHOP_CARD_THEMES.length})
            </button>
            <button
              type="button"
              onClick={() => {
                hapticTap();
                setTab('titles');
              }}
              className={`flex-1 py-2 rounded-full text-[12px] font-bold transition ${
                tab === 'titles' ? 'bg-white text-[#171717]' : 'text-white/70'
              }`}
            >
              Title Badges ({SHOP_TITLE_BADGES.length})
            </button>
          </div>

          {feedback && (
            <div className="px-3.5 py-2 rounded-full bg-white text-[#171717] text-[12px] font-bold text-center animate-fade-pop">
              {feedback}
            </div>
          )}
        </div>

        {/* Showcase body */}
        <div
          className="flex-1 overflow-y-auto no-scrollbar px-5 pt-4 pb-6 overscroll-contain"
          {...drag.bodyScrollTouchHandlers}
        >
          {tab === 'cards' ? (
            <div className="space-y-6">
              {SHOP_CARD_THEMES.map((card) => {
                const owned = unlockedShopIds.includes(card.id);
                const equipped = equippedCardId === card.id;
                const canAfford = spendableXp >= card.costXp;
                return (
                  <div key={card.id} className="space-y-2.5">
                    <GreetingTicketCard
                      theme={card}
                      notchBg="#1C1C1E"
                      plateBadge={`${userName || 'Timora'} • Lv ${overallLevel}`}
                      stateKind={equipped ? 'equipped' : owned ? 'owned' : 'locked'}
                      stateLabel={
                        equipped
                          ? 'Equipped'
                          : owned
                            ? 'Owned'
                            : card.costXp === 0
                              ? 'Free'
                              : `${card.costXp} XP`
                      }
                      onClick={() => handleAction(card.id, card.name, card.costXp, 'card')}
                    />
                    <button
                      type="button"
                      onClick={() => handleAction(card.id, card.name, card.costXp, 'card')}
                      className={`w-full h-11 rounded-full text-[13px] font-extrabold flex items-center justify-center gap-1.5 transition active:scale-[0.98] ${
                        equipped
                          ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                          : owned
                            ? 'bg-white text-[#171717]'
                            : canAfford
                              ? 'bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-lg'
                              : 'bg-white/10 text-white/50 border border-white/10'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4 stroke-[3]" />
                          Equipped on Profile
                        </>
                      ) : owned ? (
                        'Equip Card'
                      ) : canAfford ? (
                        card.costXp === 0
                          ? 'Claim Free & Equip'
                          : `Unlock & Equip • ${card.costXp.toLocaleString()} XP`
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5" />
                          Need {Math.max(0, card.costXp - spendableXp).toLocaleString()} more XP
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {SHOP_TITLE_BADGES.map((badge) => {
                const owned = unlockedShopIds.includes(badge.id);
                const equipped = equippedTitleId === badge.id;
                const canAfford = spendableXp >= badge.costXp;
                return (
                  <div
                    key={badge.id}
                    className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border"
                        style={{
                          backgroundColor: badge.badgeBg,
                          color: badge.badgeText,
                          borderColor: badge.borderColor,
                        }}
                      >
                        <Award className="w-3 h-3" />
                        {badge.name}
                      </span>
                      <p className="text-[11.5px] text-white/65 leading-snug">
                        {badge.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAction(badge.id, badge.name, badge.costXp, 'title')}
                      className={`shrink-0 h-9 px-3.5 rounded-full text-[11.5px] font-extrabold transition active:scale-95 ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          : owned
                            ? 'bg-white text-[#171717]'
                            : canAfford
                              ? 'bg-orange-500 text-white'
                              : 'bg-white/10 text-white/45'
                      }`}
                    >
                      {equipped
                        ? 'Active'
                        : owned
                          ? 'Equip'
                          : badge.costXp === 0
                            ? 'Free'
                            : `${badge.costXp} XP`}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
