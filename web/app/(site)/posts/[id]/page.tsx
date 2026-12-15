"use client";

import { useRouter } from "next/navigation";
import { use, useEffect } from "react";

import { openPost } from "@/components/post-modal";
import { Loading } from "@/components/ui";

/** 글 주소로 바로 들어오면 홈 위에 팝업으로 연다. */
export default function PostDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  useEffect(() => {
    openPost(id);
    router.replace("/");
  }, [id, router]);
  return <Loading />;
}
