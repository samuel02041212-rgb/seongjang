"use client";

import { useState } from "react";

import { Button, Dialog } from "@/components/ui";
import { api, errorText } from "@/lib/client";

const REASONS = ["스팸·광고", "욕설·비방", "음란·선정적인 내용", "이단·사이비 홍보", "기타"];

type Target = { postId?: string; commentId?: string; userId?: string; boardPostId?: string; boardCommentId?: string };

/** 신고·차단. 반환된 dialog를 화면에 함께 그린다. */
export function useModeration() {
  const [target, setTarget] = useState<Target | null>(null);

  async function send(reason: string) {
    const t = target;
    setTarget(null);
    try {
      await api("/api/reports", "POST", { ...t, reason });
      alert("신고가 접수되었습니다. 관리자가 확인 후 처리합니다.");
    } catch (e) {
      alert(errorText(e));
    }
  }

  async function block(user: { id: string; nickname: string | null }, onDone: () => void) {
    if (!confirm(`${user.nickname ?? "이 사용자"}님을 차단할까요?\n서로의 글과 댓글이 보이지 않게 됩니다. 설정에서 해제할 수 있어요.`)) return;
    try {
      await api(`/api/users/${user.id}/block`, "PUT");
      onDone();
    } catch (e) {
      alert(errorText(e));
    }
  }

  const dialog = (
    <Dialog open={!!target} onClose={() => setTarget(null)} title="신고하기">
      <p className="mb-3 text-sm text-muted">신고 사유를 골라 주세요. 관리자가 확인 후 처리합니다.</p>
      <div className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <Button key={r} kind="outline" onClick={() => void send(r)}>
            {r}
          </Button>
        ))}
        <Button kind="text" onClick={() => setTarget(null)}>
          취소
        </Button>
      </div>
    </Dialog>
  );

  return { report: setTarget, block, dialog };
}
